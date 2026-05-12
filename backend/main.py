import logging
import base64
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from socketio import AsyncServer, ASGIApp
from config import settings
from agent.buddy_agent import BuddyAgent
from agent.conversation_store import parse_intake_form, make_session_key
from rag.retriever import ProductRetriever
from rag.ingest import RAGPipeline
from voice.stt import SpeechToText
from voice.tts import TextToSpeech

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Shared resources (initialised once at startup)
retriever:   ProductRetriever = None
stt_engine:  SpeechToText     = None
tts_engine:  TextToSpeech     = None

# Per-dog persistent agents  { session_key → BuddyAgent }
dog_agents: dict[str, BuddyAgent] = {}

# Per-socket session mapping  { sid → session_key }
# Also stores the fallback default agent key for sockets that never sent an intake form
socket_sessions: dict[str, str] = {}

DEFAULT_SESSION_KEY = "_default_"


def get_agent(sid: str) -> BuddyAgent:
    """Return the BuddyAgent for this socket, creating a default one if needed."""
    key = socket_sessions.get(sid, DEFAULT_SESSION_KEY)
    if key not in dog_agents:
        dog_agents[key] = BuddyAgent(retriever=retriever, session_key=key)
    return dog_agents[key]


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize shared resources on startup."""
    global retriever, stt_engine, tts_engine

    logger.info("Starting Freshpet Buddy server…")

    # Auto-ingest products if ChromaDB is empty
    try:
        pipeline = RAGPipeline(settings.chroma_persist_dir)
        pipeline.ingest_products()
        logger.info("RAG pipeline ready")
    except Exception as e:
        logger.warning(f"RAG init: {e}")

    retriever  = ProductRetriever(settings.chroma_persist_dir)
    stt_engine = SpeechToText(model_size=settings.whisper_model, device="cpu", compute_type="int8")
    tts_engine = TextToSpeech(voice=settings.edge_tts_voice)

    logger.info("Server ready!")
    yield
    logger.info("Shutting down…")


# ── FastAPI app ────────────────────────────────────────────────────────────────

app = FastAPI(title="Freshpet Buddy", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Socket.IO ──────────────────────────────────────────────────────────────────

sio = AsyncServer(
    async_mode="asgi",
    cors_allowed_origins="*",
    ping_timeout=60,
    ping_interval=25,
)

asgi_app = ASGIApp(sio, app)

# ── REST endpoints ─────────────────────────────────────────────────────────────

@app.get("/health")
async def health():
    return {"status": "healthy", "version": "1.0"}


@app.get("/api/products/search")
async def search_products(q: str = "", dog_size: str = "", dog_age: str = ""):
    if not retriever:
        raise HTTPException(status_code=500, detail="Retriever not initialized")
    products = retriever.retrieve_products(
        query=q,
        dog_size=dog_size or None,
        dog_age=dog_age or None,
        top_k=10,
    )
    return {
        "products": [
            {
                "name":     p["metadata"].get("product_name", ""),
                "content":  p["content"][:300],
                "url":      p["metadata"].get("product_url", ""),
                "category": p["metadata"].get("category", ""),
                "protein":  p["metadata"].get("protein_source", ""),
                "score":    float(p["score"]),
            }
            for p in products
        ]
    }


@app.post("/api/chat")
async def chat_endpoint(request: dict):
    message = request.get("message", "").strip()
    if not message:
        raise HTTPException(status_code=400, detail="Message required")
    agent = dog_agents.get(DEFAULT_SESSION_KEY) or BuddyAgent(retriever=retriever)
    result = await agent.chat(message)
    return result


# ── Socket.IO events ───────────────────────────────────────────────────────────

@sio.event
async def connect(sid, environ):
    logger.info(f"Client connected: {sid}")
    socket_sessions[sid] = DEFAULT_SESSION_KEY
    await sio.emit("connection_response", {"status": "connected"}, to=sid)


@sio.event
async def disconnect(sid):
    logger.info(f"Client disconnected: {sid}")
    socket_sessions.pop(sid, None)


async def _build_and_send_response(sid: str, text: str, user_text: str = None):
    """
    Core pipeline: text → BuddyAgent → TTS → emit agent_response.
    If the incoming text is an [INTAKE_FORM], the correct per-dog agent is
    selected (or created) before processing.
    """
    # ── Resolve the right agent ────────────────────────────────────────────
    intake = parse_intake_form(text)
    if intake:
        session_key = make_session_key(
            intake["dog_name"],
            intake["breed"],
            intake["owner_name"],
        )
        socket_sessions[sid] = session_key          # bind this socket to the dog
        if session_key not in dog_agents:
            dog_agents[session_key] = BuddyAgent(
                retriever=retriever,
                session_key=session_key,
            )
            is_returning = len(dog_agents[session_key].full_history) > 0
            if is_returning:
                logger.info(
                    f"Returning dog '{session_key}' reconnected — "
                    f"{len(dog_agents[session_key].full_history)} prior messages loaded"
                )
            else:
                logger.info(f"New dog session created: '{session_key}'")

    agent = get_agent(sid)

    # ── Get Buddy's reply ──────────────────────────────────────────────────
    result = await agent.chat(text)

    # ── Text-to-speech ─────────────────────────────────────────────────────
    audio_bytes = None
    if tts_engine:
        audio_bytes = await tts_engine.synthesize(result["text"])

    # ── Emit response ──────────────────────────────────────────────────────
    response = {
        "text":         result["text"],
        "products":     result.get("products", []),
        "audio_base64": base64.b64encode(audio_bytes).decode() if audio_bytes else None,
    }
    if user_text:
        response["user_text"] = user_text  # voice transcription fallback

    await sio.emit("agent_response", response, to=sid)


@sio.event
async def text_message(sid, data):
    try:
        text = data.get("text", "").strip()
        if not text:
            return
        logger.info(f"Text from {sid}: {text[:60]}…")
        await _build_and_send_response(sid, text)
    except Exception as e:
        logger.error(f"text_message error: {e}")
        await sio.emit("error", {"message": str(e)}, to=sid)


@sio.event
async def audio_data(sid, data):
    try:
        if not isinstance(data, bytes):
            logger.warning("Expected bytes for audio_data")
            return
        logger.info(f"Audio from {sid}: {len(data)} bytes")

        if not stt_engine:
            await sio.emit("error", {"message": "STT engine not initialized"}, to=sid)
            return

        text = stt_engine.transcribe(data)
        if not text:
            await sio.emit("error", {"message": "Could not transcribe audio"}, to=sid)
            return

        # Emit transcription immediately so the voice bubble updates
        await sio.emit("transcription", {"text": text}, to=sid)

        await _build_and_send_response(sid, text, user_text=text)

    except Exception as e:
        logger.error(f"audio_data error: {e}")
        await sio.emit("error", {"message": str(e)}, to=sid)


if __name__ == "__main__":
    import uvicorn
    import os
    uvicorn.run(asgi_app, host="0.0.0.0", port=int(os.environ.get("PORT", 8010)))
