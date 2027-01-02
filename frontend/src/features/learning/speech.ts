import type { Line } from './types'

/** Reads English aloud with the device's own voices, so listening costs no data. */
export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window

function englishVoices() {
  const voices = window.speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith('en'))
  // A British and an American voice are the easiest two to tell apart.
  const first = voices.find((voice) => voice.lang.includes('GB')) ?? voices[0]
  return [first, voices.find((voice) => voice !== first && voice.lang !== first?.lang) ?? voices.find((voice) => voice !== first)]
}

export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel()
}

/** Plays lines one after another. Resolves when finished, stopped or refused. */
export async function play(lines: Line[], rate = 0.95): Promise<void> {
  if (!canSpeak()) return
  stopSpeaking()
  const [one, two] = englishVoices()
  for (const [speaker, text] of lines) {
    const finished = await new Promise<boolean>((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text)
      const voice = speaker === 'B' ? (two ?? one) : one
      utterance.lang = voice?.lang ?? 'en-US'
      if (voice) utterance.voice = voice
      utterance.rate = rate
      // With a single voice on the device, pitch still separates two speakers.
      utterance.pitch = speaker === 'B' ? 0.85 : 1.1
      utterance.onend = () => resolve(true)
      utterance.onerror = () => resolve(false)
      window.speechSynthesis.speak(utterance)
    })
    if (!finished) return
  }
}
export const say = (text: string, rate?: number) => play([['A', text]], rate)
