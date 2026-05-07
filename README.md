# Freshpet Buddy — AI Talking Dog Video Agent

A complete working web app featuring "Buddy," a friendly AI dog that recommends Freshpet products via voice/text conversation using RAG (Retrieval-Augmented Generation).

## Architecture

```
Browser Mic → WebSocket → Faster-Whisper STT → BuddyAgent (RAG + Google Gemini API) → Edge-TTS → Audio + Animated Dog Avatar
```

## Tech Stack

- **Backend:** Python 3.11, FastAPI, Socket.IO, LangChain, ChromaDB, Google Generative AI SDK
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, socket.io-client
- **LLM:** Google Gemini 1.5 Flash
- **STT:** faster-whisper (tiny.en, CPU only)
- **TTS:** edge-tts (free, no GPU)
- **Embeddings:** sentence-transformers (all-MiniLM-L6-v2)
- **Vector DB:** ChromaDB with file persistence
- **Avatar:** Animated SVG dog with audio-reactive mouth sync

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+
- Google Gemini API key (get it at https://aistudio.google.com/app/apikey)
- M2 Pro (or any Mac/Linux with 16GB+ RAM)

### 1. Setup Environment

```bash
cd /Users/pravinjadhav/Desktop/freshpet/AI\ Bot

# Create .env from template
cp .env.example .env

# Edit .env with your Google API key
export GOOGLE_API_KEY=AIza...

export CHROMA_PERSIST_DIR=./data/chroma_db
```

### 2. Install Backend Dependencies

```bash
# Activate existing virtual environment
source venv/bin/activate

# Install packages
cd backend
pip install -r requirements.txt
```

> **Note:** The venv already exists in your workspace. Make sure it's using Python 3.11+.

### 3. Prepare Data

```bash
# Run scraper to generate product data (uses mock data as fallback)
cd backend
python -m scraper.freshpet_scraper

# Ingest products into ChromaDB
python -m rag.ingest
```

This creates:
- `./data/products/` — JSON files for each product
- `./data/chroma_db/` — Vector database

### 4. Start Backend Server

```bash
cd backend
python -m uvicorn main:app --reload --port 8000
```

Server runs at: **http://localhost:8000**

Check health: **http://localhost:8000/health**

### 5. Install & Run Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: **http://localhost:3000**

### 6. Open in Browser

- Navigate to **http://localhost:3000**
- You should see Buddy waiting to chat!

## Usage

### Voice Chat
1. Click the 🎤 button or press **SPACEBAR** and hold
2. Speak naturally (e.g., "Hi! I need help choosing dog food for my puppy")
3. Release to send
4. Buddy responds with voice + animated mouth + product recommendations

### Text Chat
1. Type in the text input box
2. Press Enter or click Send
3. Buddy responds with voice + products

### How It Works

1. **Conversation**: Speak/type to Buddy
2. **STT**: Audio → Text (faster-whisper)
3. **RAG**: Text → relevant products (ChromaDB vector search)
4. **LLM**: Generate response (Claude API with RAG context)
5. **Dog Profile Extraction**: Learn about user's dog (age, breed, size)
6. **TTS**: Text response → audio (edge-tts)
7. **Avatar Sync**: Mouth moves with audio amplitude

## Project Structure

```
freshpet-buddy/
├── backend/
│   ├── main.py                    # FastAPI + Socket.IO server
│   ├── config.py                  # Environment config
│   ├── requirements.txt
│   ├── scraper/
│   │   ├── __init__.py
│   │   └── freshpet_scraper.py   # Product scraper (mock data fallback)
│   ├── rag/
│   │   ├── __init__.py
│   │   ├── ingest.py             # RAG pipeline (chunk + embed + store)
│   │   └── retriever.py          # Vector search with filters
│   ├── agent/
│   │   ├── __init__.py
│   │   ├── buddy_agent.py        # Conversation manager + Claude API
│   │   ├── prompts.py            # System prompt for Buddy
│   │   └── dog_profile.py        # Pydantic dog info model
│   ├── voice/
│   │   ├── __init__.py
│   │   ├── stt.py                # Speech-to-text (faster-whisper)
│   │   └── tts.py                # Text-to-speech (edge-tts)
│   └── data/
│       ├── products/             # Generated product JSON files
│       └── chroma_db/            # Vector database
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx          # Main page
│   │   │   ├── layout.tsx        # Root layout
│   │   │   └── globals.css       # Tailwind config
│   │   ├── components/
│   │   │   ├── DogAvatar.tsx     # Animated SVG dog
│   │   │   ├── ChatPanel.tsx     # Message history
│   │   │   ├── VoiceButton.tsx   # Push-to-talk button
│   │   │   └── ProductCard.tsx   # Product recommendation card
│   │   └── hooks/
│   │       ├── useSocket.ts      # Socket.IO client
│   │       └── useAudioPlayback.ts # Audio playback + amplitude
│   ├── package.json
│   └── next.config.ts
├── scripts/
│   ├── scrape.py                 # Standalone scraper
│   └── ingest.py                 # Standalone RAG ingest
├── .env.example
└── README.md (this file)
```

## API Reference

### REST Endpoints

```
GET /health
  Returns: {"status": "healthy", "version": "1.0"}

GET /api/products/search?q=chicken&dog_size=small&dog_age=puppy
  Returns: {"products": [{"name": "...", "content": "...", ...}]}

POST /api/chat
  Body: {"message": "Help me find dog food"}
  Returns: {"text": "...", "products": [...], "dog_profile": {...}}
```

### WebSocket Events

**Client → Server:**
- `text_message` — {text: string}
- `audio_data` — binary audio bytes (16kHz mono WAV)

**Server → Client:**
- `connection_response` — {status: "connected"}
- `transcription` — {text: string}
- `agent_response` — {text: string, products: [...], audio_base64: string}
- `error` — {message: string}

## Features Implemented

✅ **Backend**
- FastAPI + Socket.IO real-time communication
- RAG pipeline: product ingestion, vector search with filters
- Buddy agent with Claude API integration
- Dog profile extraction from conversation
- Faster-whisper STT (CPU, int8 quantized)
- Edge-tts TTS (free, no GPU)
- Mock product database (18 realistic products)

✅ **Frontend**
- Animated golden retriever avatar (SVG)
- Audio-reactive mouth synchronized with TTS
- Real-time chat with message history
- Push-to-talk microphone button
- Text input fallback
- Product recommendation cards
- Tailwind CSS with Freshpet brand colors

✅ **Features**
- Full voice conversation support
- Multi-turn conversation with history
- Dog profile learning (age, breed, size, health)
- Metadata-filtered product search
- Warm, friendly personality
- Mobile responsive design

## Troubleshooting

### "Module not found" errors on backend startup

This means dependencies aren't installed. Run:
```bash
source venv/bin/activate
cd backend && pip install -r requirements.txt
```

### Microphone not working on frontend

1. Check browser permissions (allow microphone)
2. Test in browser DevTools: `navigator.mediaDevices.getUserMedia({audio: true})`
3. Make sure you're on HTTPS or localhost

### No audio output from TTS

1. Check browser audio is not muted
2. Verify `audio_base64` is being sent from backend
3. Check browser console for decoding errors

### ChromaDB not persisting

Ensure `./data/chroma_db/` directory exists and is writable:
```bash
mkdir -p ./data/chroma_db
chmod 755 ./data/chroma_db
```

### Backend crashes on startup

Make sure:
1. `.env` file exists with valid `ANTHROPIC_API_KEY`
2. Python 3.11+ is being used
3. All dependencies are installed: `pip list | grep -E "(fastapi|anthropic|chromadb)"`

## Performance Notes

- **STT:** ~500ms per 10s audio (CPU, faster-whisper tiny.en)
- **LLM:** ~1-2s response time (Claude API)
- **TTS:** ~500ms per 20 words (edge-tts, streaming)
- **Total latency:** ~2-4s end-to-end

## Customization

### Change Dog Avatar
Edit `DogAvatar.tsx` SVG to customize colors, expressions, animations.

### Change Buddy's Personality
Edit `backend/agent/prompts.py` `BUDDY_SYSTEM_PROMPT` to adjust tone/behavior.

### Add More Products
1. Add JSON files to `./data/products/`
2. Run `python scripts/ingest.py` to re-ingest
3. Restart backend

### Change Colors
- **Tailwind**: Edit `frontend/tailwind.config.ts`
- **SVG avatar**: Edit hex colors in `DogAvatar.tsx`

## Future Enhancements

- [ ] Video generation for avatar (requires ML model)
- [ ] Multi-language support
- [ ] Analytics dashboard
- [ ] Admin panel for product management
- [ ] User accounts and chat history
- [ ] More animation states (jumping, tail wagging)

## License

MIT

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review terminal logs on backend
3. Check browser console (F12) on frontend
4. Verify `.env` and dependencies

---

**Enjoy chatting with Buddy! 🐕💚**
