import logging
import asyncio
from typing import Optional, Dict, Any, List
from datetime import datetime, timezone
import openai
from openai import AsyncOpenAI
from agent.prompts import BUDDY_SYSTEM_PROMPT, INITIAL_MESSAGE
from agent.dog_profile import DogProfile
from agent.conversation_store import load_session, save_session
from rag.retriever import ProductRetriever
from config import settings

logger = logging.getLogger(__name__)


class BuddyAgent:
    """
    Buddy conversational agent using OpenAI (gpt-4o-mini).

    Each instance is tied to one dog session identified by `session_key`.
    Conversation history is loaded from disk on init and saved after every
    exchange — so the same dog is remembered across server restarts and years.
    """

    MODEL      = "gpt-4o-mini"
    MAX_RETRY  = 3
    MAX_CONTEXT_TURNS = 10   # turns sent to the LLM (keeps prompt short)

    def __init__(
        self,
        retriever: Optional[ProductRetriever] = None,
        session_key: Optional[str] = None,
    ):
        self.client      = AsyncOpenAI(api_key=settings.openai_api_key)
        self.retriever   = retriever or ProductRetriever(settings.chroma_persist_dir)
        self.session_key = session_key
        self.dog_profile = DogProfile()
        self._is_returning_user = False
        self._session_turns = 0

        # full_history  — every message ever, saved to disk
        # conversation_history — last MAX_CONTEXT_TURNS, fed to the LLM
        self.full_history: List[Dict[str, str]] = []
        self.conversation_history: List[Dict[str, str]] = []

        if session_key:
            self._load_from_disk()

    # ── Persistence helpers ────────────────────────────────────────────────

    def _load_from_disk(self) -> None:
        """Restore history and dog profile from a previous session."""
        saved = load_session(self.session_key)
        if not saved:
            return

        self.full_history = saved.get("conversation_history", [])
        # Restore conversation_history as the last N turns (strip timestamps for LLM)
        self.conversation_history = [
            {"role": m["role"], "content": m["content"]}
            for m in self.full_history[-self.MAX_CONTEXT_TURNS:]
        ]

        # Restore dog profile fields that were saved
        profile_data = saved.get("dog_profile", {})
        try:
            self.dog_profile = DogProfile(**{
                k: v for k, v in profile_data.items() if v is not None
            })
        except Exception:
            pass  # profile shape mismatch — start fresh

        self._is_returning_user = True
        logger.info(
            f"[{self.session_key}] Restored {len(self.full_history)} messages "
            f"from previous session"
        )

    def _save_to_disk(self) -> None:
        """Persist full history and current dog profile."""
        if not self.session_key:
            return
        save_session(
            self.session_key,
            self.full_history,
            self.dog_profile.model_dump(),
        )

    def _append(self, role: str, content: str) -> None:
        """Add a message to both full_history (disk) and conversation_history (LLM context)."""
        ts = datetime.now(timezone.utc).isoformat()
        self.full_history.append({"role": role, "content": content, "timestamp": ts})

        self.conversation_history.append({"role": role, "content": content})
        if len(self.conversation_history) > self.MAX_CONTEXT_TURNS:
            self.conversation_history = self.conversation_history[-self.MAX_CONTEXT_TURNS:]

    # ── Main chat method ───────────────────────────────────────────────────

    async def chat(self, user_message: str) -> Dict[str, Any]:
        """Process a user message and return { text, products, dog_profile }."""

        # Update dog profile from message
        self.dog_profile.extract_from_message(user_message)
        filters = self.dog_profile.to_filters()

        # RAG retrieval
        food_preferences = filters.get("food_preferences")
        top_k = 60 if food_preferences else 3  # all matching when type selected, top 3 otherwise
        products: List[Dict] = []
        knowledge: List[Dict] = []
        if user_message.strip():
            products = self.retriever.retrieve_products(
                query=user_message,
                dog_size=filters.get("dog_size"),
                dog_age=filters.get("dog_age"),
                food_preferences=food_preferences,
                top_k=top_k,
            )
            knowledge = self.retriever.retrieve_knowledge(user_message, top_k=2)

        # Build context for the LLM
        context_parts = [f"Current Dog Profile:\n{self.dog_profile.to_context_string()}"]

        if products:
            prod_ctx = "Relevant Freshpet Products:\n"
            for p in products:
                name = p["metadata"].get("product_name", "Unknown")
                desc = p["content"][:200]
                prod_ctx += f"- {name}: {desc}\n"
            context_parts.append(prod_ctx)

        if knowledge:
            know_ctx = "Knowledge Base:\n"
            for k in knowledge:
                know_ctx += f"- {k['content'][:150]}\n"
            context_parts.append(know_ctx)

        # Add returning-user context only on the FIRST message of a new session
        if self._is_returning_user and self._session_turns == 0 and "[INTAKE_FORM]" not in user_message:
            first_seen = next(
                (m["timestamp"][:10] for m in self.full_history if "timestamp" in m),
                None,
            )
            if first_seen:
                context_parts.append(
                    f"Returning user note: Buddy has spoken with this dog's owner before "
                    f"(first conversation: {first_seen}). "
                    f"Greet them warmly as an old friend — but only this once, do not repeat in follow-up messages."
                )

        context = "\n\n".join(context_parts)

        # Append current user message to history
        self._append("user", user_message)

        # Build OpenAI messages: system + prior history + current user message with context
        messages = [{"role": "system", "content": BUDDY_SYSTEM_PROMPT}]
        for msg in self.conversation_history[:-1]:
            messages.append({"role": msg["role"], "content": msg["content"]})
        messages.append({
            "role": "user",
            "content": f"Context:\n{context}\n\n{user_message}",
        })

        # Retry loop for rate-limit errors
        last_error = None
        for attempt in range(self.MAX_RETRY):
            try:
                response = await self.client.chat.completions.create(
                    model=self.MODEL,
                    messages=messages,
                    max_tokens=200,
                    temperature=0.8,
                )
                buddy_text = response.choices[0].message.content
                if not buddy_text:
                    raise ValueError(
                        f"OpenAI returned empty content "
                        f"(finish_reason={response.choices[0].finish_reason})"
                    )
                buddy_text = buddy_text.strip()

                # Save assistant reply and persist everything to disk
                self._append("assistant", buddy_text)
                self._save_to_disk()
                self._session_turns += 1

                return {
                    "text": buddy_text,
                    "products": [
                        {
                            "name":        p["metadata"].get("product_name", ""),
                            "description": p["content"][:200],
                            "url":         p["metadata"].get("product_url", ""),
                            "category":    p["metadata"].get("category", ""),
                            "protein":     p["metadata"].get("protein_source", ""),
                        }
                        for p in products
                    ],
                    "dog_profile": self.dog_profile.model_dump(),
                }

            except openai.RateLimitError as e:
                last_error = e
                delay = 10 * (attempt + 1)
                logger.warning(
                    f"Rate limited (attempt {attempt+1}/{self.MAX_RETRY}), "
                    f"retrying in {delay}s…"
                )
                await asyncio.sleep(delay)
            except Exception as e:
                import traceback
                last_error = e
                logger.error(f"OpenAI API error (attempt {attempt+1}): {e}\n{traceback.format_exc()}")
                break

        logger.error(f"OpenAI API error after retries: {last_error}")
        fallback = "I'm having a little trouble right now. Please try again in a moment!"
        self._append("assistant", fallback)
        self._save_to_disk()
        return {"text": fallback, "products": [], "dog_profile": self.dog_profile.model_dump()}

    def get_initial_message(self) -> str:
        return INITIAL_MESSAGE

    def reset(self) -> None:
        self.conversation_history = []
        self.full_history = []
        self.dog_profile = DogProfile()
