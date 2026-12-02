"""Synthesizes an original ambient pad (no samples, no third-party audio) for the trailer.
Run: python scripts/make-music.py   ->   public/music.wav (then ffmpeg converts it to mp3 in the render step).
Original work; released under the project's MIT license.
"""
import wave
import numpy as np

SR = 44100
DUR = 46.0  # seconds; the trailer is 44 s, the tail fades out
rng = np.random.default_rng(7)

def note(freq, t):
    # soft pad: a few detuned sines plus a quiet octave
    out = np.zeros_like(t)
    for det, amp in ((0.0, 1.0), (0.004, 0.6), (-0.004, 0.6), (1.0, 0.25)):
        f = freq * (2 ** det) if det in (1.0,) else freq * (1 + det)
        out += amp * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28))
    return out

# Am - F - C - G, one chord per 5.75 s, two voicings per cycle
chords = [
    [110.00, 220.00, 261.63, 329.63],   # Am
    [87.31, 174.61, 261.63, 349.23],    # F
    [130.81, 196.00, 261.63, 329.63],   # C
    [98.00, 196.00, 246.94, 293.66],    # G
]
n = int(SR * DUR)
t = np.arange(n) / SR
mix = np.zeros(n)
seg = 5.75
for i in range(int(DUR / seg) + 1):
    start = int(i * seg * SR)
    end = min(n, int((i + 1) * seg * SR + 2.5 * SR))  # overlap into the next chord
    if start >= n:
        break
    tt = t[start:end]
    local = tt - tt[0]
    env = np.minimum(1, local / 2.2) * np.minimum(1, (local[-1] - local) / 2.5)
    chord = sum(note(f, tt) for f in chords[i % 4]) / 4
    mix[start:end] += chord * env

# gentle shimmer: slow tremolo and a soft high drone
mix *= 0.85 + 0.15 * np.sin(2 * np.pi * 0.17 * t)
mix += 0.05 * np.sin(2 * np.pi * 659.26 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.09 * t))

# cheap reverb: a few decaying echoes
wet = np.zeros_like(mix)
for delay, gain in ((0.23, 0.35), (0.41, 0.25), (0.67, 0.18), (0.97, 0.12)):
    d = int(delay * SR)
    wet[d:] += gain * mix[:-d]
mix = mix + wet

# fades and normalise
fade_in, fade_out = int(3 * SR), int(5 * SR)
mix[:fade_in] *= np.linspace(0, 1, fade_in)
mix[-fade_out:] *= np.linspace(1, 0, fade_out)
mix = mix / np.max(np.abs(mix)) * 0.8

pcm = (mix * 32767).astype("<i2")
stereo = np.column_stack([pcm, np.roll(pcm, int(0.012 * SR))]).ravel()  # slight stereo width
with wave.open("public/music.wav", "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(stereo.tobytes())
print("wrote public/music.wav")
