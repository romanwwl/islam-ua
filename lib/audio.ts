/* Аудио букв алфавита — локальные mp3 из бандла, один общий плеер. */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { LETTER_AUDIO } from './letterAudio';

let player: AudioPlayer | null = null;

function getPlayer(): AudioPlayer {
  if (player) return player;
  setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' }).catch(() => {});
  player = createAudioPlayer(null);
  return player;
}

/* Проиграть букву: путь вида «…/07.mp3» → файл из карты LETTER_AUDIO */
export function playLetter(audioPath?: string) {
  if (!audioPath) return;
  const m = audioPath.match(/(\d{2})\.mp3$/); const key = m?.[1];
  const src = key ? LETTER_AUDIO[key] : undefined;
  if (!src) return;
  const p = getPlayer();
  try { p.replace(src); p.play(); } catch { /* ignore */ }
}
