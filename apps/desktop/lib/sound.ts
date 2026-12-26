const MUTED = "overlay_muted"

export const isMuted = () => typeof window !== "undefined" && localStorage.getItem(MUTED) === "true"
export const setMuted = (muted: boolean) => localStorage.setItem(MUTED, String(muted))

let context: AudioContext | null = null

/** Ölümde tok bir vuruş, zaferde üç notalık bir çıngı. Ses dosyası gerekmez. */
export function playSound(kind: "death" | "slay") {
  if (isMuted()) return
  context ??= new AudioContext()
  const now = context.currentTime
  const oscillator = context.createOscillator()
  const volume = context.createGain()
  oscillator.connect(volume).connect(context.destination)
  oscillator.start(now)
  if (kind === "death") {
    oscillator.type = "sine"
    oscillator.frequency.setValueAtTime(150, now)
    oscillator.frequency.exponentialRampToValueAtTime(40, now + 0.15)
    volume.gain.setValueAtTime(0.3, now)
    volume.gain.exponentialRampToValueAtTime(0.01, now + 0.15)
    oscillator.stop(now + 0.15)
  } else {
    oscillator.type = "triangle"
    ;[440, 554.37, 659.25].forEach((note, index) => oscillator.frequency.setValueAtTime(note, now + index * 0.1))
    volume.gain.setValueAtTime(0.1, now)
    volume.gain.linearRampToValueAtTime(0.2, now + 0.1)
    volume.gain.exponentialRampToValueAtTime(0.01, now + 0.5)
    oscillator.stop(now + 0.5)
  }
}
