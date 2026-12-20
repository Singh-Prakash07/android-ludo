"""Generate the short game sounds as mono PCM WAV files."""

from io import BytesIO
from math import sin, tau
from struct import pack
import wave

SAMPLE_RATE = 24000
NOTES = {
    "tap": (660,),
    "roll": (320, 490, 380, 620),
    "move": (520, 750),
    "capture": (780, 520, 320),
    "win": (523, 659, 784, 1047),
}

EVENT_SOUNDS = {
    "ROLL": "roll",
    "NO_MOVES": "roll",
    "THREE_SIXES": "roll",
    "MOVE": "move",
    "CAPTURE": "capture",
    "WIN": "win",
}


def _render(notes: tuple[int, ...], spacing: float) -> bytes:
    # Preserve the timing and exponential fade of the original Web Audio tones.
    gap = round(spacing * SAMPLE_RATE)
    duration = round(0.19 * SAMPLE_RATE)
    samples = [0.0] * (gap * (len(notes) - 1) + duration)
    for index, frequency in enumerate(notes):
        for frame in range(duration):
            t = frame / SAMPLE_RATE
            gain = 0.055 * (0.0001 / 0.055) ** min(t / 0.18, 1)
            samples[index * gap + frame] += gain * sin(tau * frequency * t)

    output = BytesIO()
    with wave.open(output, "wb") as audio:
        audio.setnchannels(1)
        audio.setsampwidth(2)
        audio.setframerate(SAMPLE_RATE)
        audio.writeframes(pack(f"<{len(samples)}h", *(round(value * 32767) for value in samples)))
    return output.getvalue()


# Render once per server process. Requests only read these small, immutable clips.
SOUNDS = {cue: _render(notes, 0.12 if cue == "win" else 0.06) for cue, notes in NOTES.items()}
