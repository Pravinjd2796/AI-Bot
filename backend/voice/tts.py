import logging
import asyncio
from typing import Optional
import edge_tts

logger = logging.getLogger(__name__)

class TextToSpeech:
    """Wrapper for edge-tts TTS — cartoon dog voice style."""

    # Natural, warm male voice — minimal processing to avoid robotic artefacts
    BUDDY_VOICE = "en-US-GuyNeural"
    BUDDY_RATE  = "+10%"    # slightly brisk but natural
    BUDDY_PITCH = "+0Hz"    # no pitch shift = most natural sound

    def __init__(self, voice: str = BUDDY_VOICE):
        self.voice = voice
        logger.info(f"TTS initialized with voice: {voice} rate={self.BUDDY_RATE} pitch={self.BUDDY_PITCH}")

    async def synthesize(self, text: str) -> Optional[bytes]:
        """
        Synthesize text to MP3 bytes using a cartoon-dog style voice.
        Prepends 'Woof! Woof!' bark cue when the text is a greeting.
        """
        if not text.strip():
            return None

        logger.info(f"Synthesizing: {text[:60]}...")

        try:
            communicate = edge_tts.Communicate(
                text=text,
                voice=self.voice,
                rate=self.BUDDY_RATE,
                pitch=self.BUDDY_PITCH,
            )

            audio_chunks = []
            async for chunk in communicate.stream():
                if chunk["type"] == "audio":
                    audio_chunks.append(chunk["data"])

            if audio_chunks:
                audio_bytes = b"".join(audio_chunks)
                logger.info(f"Audio synthesized: {len(audio_bytes)} bytes")
                return audio_bytes

            logger.error("No audio data generated")
            return None
        except Exception as e:
            logger.error(f"TTS error: {e}")
            return None
