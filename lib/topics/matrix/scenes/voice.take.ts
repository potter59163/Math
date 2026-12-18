import { createHash } from 'node:crypto';
import { th } from '@/lib/content/th';
import type { VoiceTake } from './voice';
import type { VoiceTopic } from './voice.record';

// What goes to ElevenLabs: each group of lines in one take, so that they sound like one person speaking,
// with a pause to cut them apart at. The hash lets a test notice a line changed, or its voice did,
// without being recorded again.

/** The matrix voice (George): the one of the M09 clip Potter listened to and accepted. */
export const VOICE_ID = 'JBFqnCBsd6RMkjVDRZzb';
export const VOICE_MODEL = 'eleven_v3';
/**
 * The vector voice (Zie, a Thai library voice), which Potter picked by ear on 18 Dec 2026 over George,
 * who mispronounced Thai, and five other Thai voices. Only the vector takes were re-recorded in it.
 */
export const VECTOR_VOICE_ID = 'bcdIY58WBBzAMmef52NW';
export const VECTOR_VOICE_MODEL = 'eleven_v4';
export const VOICE_STABILITY = 0;
export const VOICE_PAUSE = '[pause]';

/** Takes of another topic, which have their own manifest and folder (docs/VECTORS.md §5). */
const OTHER_TOPIC = /^v_/;

/** Who reads a take, and with which model: a vector take in the vector voice, the rest as always. */
export function voiceOf(take: VoiceTake): { id: string; model: string } {
  return OTHER_TOPIC.test(take)
    ? { id: VECTOR_VOICE_ID, model: VECTOR_VOICE_MODEL }
    : { id: VOICE_ID, model: VOICE_MODEL };
}

/** The matrix takes. Vector takes (v_*) are recorded by lib/topics/vector/scenes/voice.run.ts. */
export const VOICE_TAKES = (Object.keys(th.voice) as VoiceTake[]).filter(
  (take) => !OTHER_TOPIC.test(take),
);

export function linesOf(take: VoiceTake): string[] {
  return Object.keys(th.voice[take]);
}

export function spokenOf(take: VoiceTake): string[] {
  return Object.values(th.voice[take]);
}

export function takeText(take: VoiceTake): string {
  return spokenOf(take).join(` ${VOICE_PAUSE} `);
}

export function takeHash(take: VoiceTake): string {
  const { id, model } = voiceOf(take);
  return createHash('sha256')
    .update(JSON.stringify([id, model, VOICE_STABILITY, takeText(take)]))
    .digest('hex')
    .slice(0, 12);
}

/** Where `npm run voice -- matrix` puts what it records: the manifest and folder the clips have always used. */
export const MATRIX_VOICE: VoiceTopic = {
  name: 'matrix',
  takes: VOICE_TAKES,
  manifest: 'lib/topics/matrix/scenes/voice.json',
  folder: 'voice',
};
