export interface PianoKeyInfo {
  name: string;
  short: string;
  shape: 'circle' | 'triangle';
  color: string;
}

export interface MidiInfo {
  type: 'white' | 'black' | 'out_low' | 'out_high';
  name: string;
  short: string;
  color: string;
  shape?: 'circle' | 'triangle';
}

export const PIANO_MAP: Record<number, PianoKeyInfo> = {
  53: { name: 'Fa3', short: 'Fa', shape: 'triangle', color: '#769923' },
  55: { name: 'Sol3', short: 'Sol', shape: 'triangle', color: '#0077b6' },
  57: { name: 'La3', short: 'La', shape: 'triangle', color: '#24306e' },
  59: { name: 'Si3', short: 'Si', shape: 'triangle', color: '#7b4b8a' },
  60: { name: 'Do4', short: 'Do', shape: 'circle', color: '#c1121f' },
  62: { name: 'Re4', short: 'Re', shape: 'circle', color: '#e08e1b' },
  64: { name: 'Mi4', short: 'Mi', shape: 'circle', color: '#f2c91d' },
  65: { name: 'Fa4', short: 'Fa', shape: 'circle', color: '#769923' },
  67: { name: 'Sol4', short: 'Sol', shape: 'circle', color: '#0077b6' },
  69: { name: 'La4', short: 'La', shape: 'circle', color: '#24306e' },
  71: { name: 'Si4', short: 'Si', shape: 'circle', color: '#7b4b8a' },
  72: { name: 'Do5', short: 'Do', shape: 'triangle', color: '#c1121f' },
  74: { name: 'Re5', short: 'Re', shape: 'triangle', color: '#e08e1b' },
  76: { name: 'Mi5', short: 'Mi', shape: 'triangle', color: '#f2c91d' },
};

export const WHITE_MIDIS = [
  53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76,
] as const;

export const BLACK_KEYS_CONFIG = [
  { midi: 54, name: 'Fa#3', afterWhiteIndex: 0 },
  { midi: 56, name: 'Sol#3', afterWhiteIndex: 1 },
  { midi: 58, name: 'La#3', afterWhiteIndex: 2 },
  { midi: 61, name: 'Do#4', afterWhiteIndex: 4 },
  { midi: 63, name: 'Re#4', afterWhiteIndex: 5 },
  { midi: 66, name: 'Fa#4', afterWhiteIndex: 7 },
  { midi: 68, name: 'Sol#4', afterWhiteIndex: 8 },
  { midi: 70, name: 'La#4', afterWhiteIndex: 9 },
  { midi: 73, name: 'Do#5', afterWhiteIndex: 11 },
  { midi: 75, name: 'Re#5', afterWhiteIndex: 12 },
] as const;

export const MIN_MIDI = 53;
export const MAX_MIDI = 76;

const NOTE_NAMES_ES = [
  'Do',
  'Do#',
  'Re',
  'Re#',
  'Mi',
  'Fa',
  'Fa#',
  'Sol',
  'Sol#',
  'La',
  'La#',
  'Si',
] as const;

export function getNoteNameEs(midi: number): string {
  const oct = Math.floor(midi / 12) - 1;
  const idx = ((midi % 12) + 12) % 12;
  return NOTE_NAMES_ES[idx] + oct;
}

export function getMidiInfo(midi: number): MidiInfo {
  if (midi < MIN_MIDI) {
    return { type: 'out_low', name: getNoteNameEs(midi), short: '↓', color: '#94a3b8' };
  }
  if (midi > MAX_MIDI) {
    return { type: 'out_high', name: getNoteNameEs(midi), short: '↑', color: '#94a3b8' };
  }
  const white = PIANO_MAP[midi];
  if (white) return { type: 'white', ...white };
  return { type: 'black', name: getNoteNameEs(midi), short: '#', color: '#475569' };
}

export interface PresetSong {
  label: string;
  title: string;
  composer: string;
  defaultTranspose: number;
  defaultBpm: number;
  abc: string;
}

export const SONGS = {
  feliz_navidad: {
    label: '🎄 Feliz Navidad',
    title: 'Feliz Navidad',
    composer: 'José Feliciano',
    defaultTranspose: -2,
    defaultBpm: 140,
    abc: `X:1
T:Feliz Navidad
C:José Feliciano
M:4/4
L:1/8
Q:1/4=140
K:D
"D"z3 A d2 cd | "G"B8 | "A7"z3 B e2 dc | "D"A8 |
w: Fe-liz na-vi-dad, fe-liz na-vi-dad,
"D"z3 A d2 cd | "G"B3 G- GABG- | "A7"G A2 G A2 GF- | "D"F8 |
w: fe-liz na-vi-dad, prós-pe-ro a-ño y fe-li-ci-dad.
"D"z f2 f f2 ed | "G"e2 BB- B2 d2 | "A7"z e2 e e2 dB | "D"c2 AA- A2 A2 |
w: I wan-na wish you a me-rry Christ-mas, I wan-na wish you a me-rry Christ-mas,
"D"z f2 f f2 ed | "G"e2 BB- B2 dB | "A7"c2 c2 d2 e2 | "D"(3f2 g2 f2 e2 d2 |]
w: I wan-na wish you a me-rry Christ-mas from the bot-tom of my heart.`,
  },
  jingle_bells: {
    label: '🔔 Jingle Bells',
    title: 'Jingle Bells',
    composer: 'James Lord Pierpont',
    defaultTranspose: 0,
    defaultBpm: 132,
    abc: `X:1
T:Jingle Bells
C:James Lord Pierpont
M:4/4
L:1/4
Q:1/4=132
K:C
"C"E E E2 | E E E2 | E G C3/2 D/2 | E4 |
w: Jin-gle bells, jin-gle bells, jin-gle all the way!
"F"F F F3/2 F/2 | "C"F E E E/2E/2 | "D7"E D D E | "G7"D2 G2 |
w: Oh, what fun it is to ride in a one-horse o-pen sleigh!
"C"E E E2 | E E E2 | E G C3/2 D/2 | E4 |
w: Jin-gle bells, jin-gle bells, jin-gle all the way!
"F"F F F3/2 F/2 | "C"F E E E/2E/2 | "G7"G G F D | "C"C4 |]
w: Oh, what fun it is to ride in a one-horse o-pen sleigh!`,
  },
  noche_de_paz: {
    label: '✨ Noche de Paz',
    title: 'Noche de Paz',
    composer: 'Franz Xaver Gruber',
    defaultTranspose: 0,
    defaultBpm: 96,
    abc: `X:1
T:Noche de Paz
C:Franz Xaver Gruber
M:3/4
L:1/8
Q:1/4=96
K:C
"C"G3 A G2 | E6 | G3 A G2 | E6 |
w: No-che de paz, no-che de a-mor,
"G7"d4 d2 | B6 | "C"c4 c2 | G6 |
w: to-do duer-me en de-rre-dor.
"F"A4 A2 | c3 B A2 | "C"G3 A G2 | E6 |
w: En-tre los as-tros que es-par-cen su luz,
"F"A4 A2 | c3 B A2 | "C"G3 A G2 | E6 |
w: be-lla a-nun-cian-do al ni-ñi-to Je-sús,
"G7"d4 d2 | f3 d B2 | "C"c6 | e6 |
w: bri-lla la es-tre-lla de paz,
"C"c2 G2 E2 | "G7"G3 F D2 | "C"C6 |]
w: bri-lla la es-tre-lla de paz.`,
  },
  estrellita: {
    label: '⭐ Estrellita',
    title: 'Estrellita dónde estás',
    composer: 'Tradicional Infantil',
    defaultTranspose: 0,
    defaultBpm: 112,
    abc: `X:1
T:Estrellita dónde estás
C:Tradicional
M:4/4
L:1/4
Q:1/4=112
K:C
"C"C C G G | "F"A A "C"G2 | "F"F F "C"E E | "G7"D D "C"C2 |
w: Es-tre-lli-ta dón-de es-tás, me pre-gun-to qué se-rás.
"C"G G "F"F F | "C"E E "G7"D2 | "C"G G "F"F F | "C"E E "G7"D2 |
w: En el cie-lo o en el mar, un dia-man-te de ver-dad.
"C"C C G G | "F"A A "C"G2 | "F"F F "C"E E | "G7"D D "C"C2 |]
w: Es-tre-lli-ta dón-de es-tás, me pre-gun-to qué se-rás.`,
  },
} satisfies Record<string, PresetSong>;

export type SongKey = keyof typeof SONGS;
export const SONG_KEYS = Object.keys(SONGS) as SongKey[];

export function preprocessAbc(
  rawAbc: string,
  options: { showLyrics: boolean; showChords: boolean },
): string {
  const lines = rawAbc.split(/\r?\n/);
  const result: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^[TC]:/.test(trimmed)) continue;
    if (!options.showLyrics && /^[wW]:/.test(trimmed)) continue;

    if (!options.showChords && !/^[A-Za-z]:/.test(trimmed) && !/^%/.test(trimmed)) {
      result.push(line.replace(/"[^"]*"/g, ''));
    } else {
      result.push(line);
    }
  }
  return result.join('\n');
}

export function extractAbcMeta(abc: string): {
  title: string;
  composer: string;
  bpm: number;
} {
  const titleMatch = abc.match(/^T:\s*(.+)$/m);
  const compMatch = abc.match(/^C:\s*(.+)$/m);
  const tempoMatch = abc.match(/^Q:\s*(?:[\d/]+=)?(\d+)/m);
  return {
    title: titleMatch ? titleMatch[1].trim() : 'Partitura sin título',
    composer: compMatch ? compMatch[1].trim() : '',
    bpm: tempoMatch ? parseInt(tempoMatch[1], 10) : 120,
  };
}

export const DIATONIC_TO_SEMITONE = [0, 2, 4, 5, 7, 9, 11] as const;
export const LETTER_TO_STEP: Record<string, number> = {
  c: 0,
  d: 1,
  e: 2,
  f: 3,
  g: 4,
  a: 5,
  b: 6,
};
export const ACC_TO_SEMITONE: Record<string, number> = {
  dblflat: -2,
  flat: -1,
  natural: 0,
  sharp: 1,
  dblsharp: 2,
};

export function abcPitchToMidi(pitchIndex: number, accidentalSemitones = 0): number {
  const octaveOffset = Math.floor(pitchIndex / 7);
  const step = ((pitchIndex % 7) + 7) % 7;
  return 60 + octaveOffset * 12 + DIATONIC_TO_SEMITONE[step] + accidentalSemitones;
}

export function findBestWhiteKeyTranspose(baseMidiNotes: number[]): number {
  if (baseMidiNotes.length === 0) return 0;
  let bestShift = 0;
  let bestScore = Infinity;

  for (let shift = -12; shift <= 12; shift++) {
    let outOfRange = 0;
    let blackKeys = 0;
    for (const baseMidi of baseMidiNotes) {
      const m = baseMidi + shift;
      if (m < MIN_MIDI || m > MAX_MIDI) outOfRange++;
      else if (!PIANO_MAP[m]) blackKeys++;
    }
    const score = outOfRange * 1000 + blackKeys * 100 + Math.abs(shift);
    if (score < bestScore) {
      bestScore = score;
      bestShift = shift;
    }
  }
  return bestShift;
}
