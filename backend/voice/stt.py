import io
import logging
import numpy as np
from faster_whisper import WhisperModel

logger = logging.getLogger(__name__)

class SpeechToText:
    """Wrapper for faster-whisper STT. Accepts any browser audio format via PyAV."""

    def __init__(self, model_size: str = "tiny.en", device: str = "cpu", compute_type: str = "int8"):
        logger.info(f"Loading Whisper model: {model_size}")
        self.model = WhisperModel(model_size_or_path=model_size, device=device, compute_type=compute_type)

    def transcribe(self, audio_bytes: bytes, language: str = "en") -> str:
        """
        Transcribe audio bytes (webm, ogg, wav, mp3 — whatever the browser sends).
        Uses PyAV to decode to 16 kHz mono float32 PCM before passing to Whisper.
        """
        if not audio_bytes:
            return ""
        try:
            audio_array = self._decode_audio(audio_bytes)
            if audio_array is None or len(audio_array) < 1600:   # < 0.1 s at 16 kHz
                logger.warning("Audio too short or empty after decode")
                return ""

            segments, _ = self.model.transcribe(audio_array, language=language)
            text = " ".join(seg.text.strip() for seg in segments).strip()
            logger.info(f"Transcribed: {text!r}")
            return text
        except Exception as e:
            logger.error(f"Transcription error: {e}", exc_info=True)
            return ""

    @staticmethod
    def _decode_audio(audio_bytes: bytes, target_sample_rate: int = 16000) -> np.ndarray:
        """Decode any audio format to 16 kHz mono float32 using PyAV."""
        import av

        buf = io.BytesIO(audio_bytes)
        audio_frames: list[np.ndarray] = []

        with av.open(buf, mode="r") as container:
            resampler = av.AudioResampler(
                format="fltp",      # float32 planar — what Whisper expects
                layout="mono",
                rate=target_sample_rate,
            )
            for frame in container.decode(audio=0):
                for resampled in resampler.resample(frame):
                    audio_frames.append(resampled.to_ndarray()[0])  # first (only) channel

            # Flush resampler
            for resampled in resampler.resample(None):
                audio_frames.append(resampled.to_ndarray()[0])

        if not audio_frames:
            return np.array([], dtype=np.float32)

        return np.concatenate(audio_frames).astype(np.float32)
