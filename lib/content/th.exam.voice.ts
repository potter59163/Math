import { examVoice1 } from './th.exam.voice.1';
import { examVoice2 } from './th.exam.voice.2';
import { examVoice3 } from './th.exam.voice.3';
import { examVoice4 } from './th.exam.voice.4';

// The narration of the mock-midterm clips (lib/topics/vector/scenes/examClip.ts): one take for each
// item of each set, v_x<set>_<item>, with one line for each step of its worked solution, s1, s2, …
// They are spread into th.voice, so they are recorded in the vector voice like every other v_ take.
// Spoken Thai only: numbers as words, names as said (ยู วี, เอบี, ไอ เจ เค), no digit or Latin letter.
export const thExamVoice = {
  ...examVoice1,
  ...examVoice2,
  ...examVoice3,
  ...examVoice4,
} as const;
