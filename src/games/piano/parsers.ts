import JSZip from 'jszip';

export interface ImportedTrack {
  label: string;
  abc: string;
}

const FIFTHS_TO_KEY: Record<string, string> = {
  '-7': 'Cb',
  '-6': 'Gb',
  '-5': 'Db',
  '-4': 'Ab',
  '-3': 'Eb',
  '-2': 'Bb',
  '-1': 'F',
  '0': 'C',
  '1': 'G',
  '2': 'D',
  '3': 'A',
  '4': 'E',
  '5': 'B',
  '6': 'F#',
  '7': 'C#',
};

function midiToAbcToken(midi: number): string {
  const names = ['C', '^C', 'D', '^D', 'E', 'F', '^F', 'G', '^G', 'A', '^A', 'B'];
  const note = names[((midi % 12) + 12) % 12];
  const oct = Math.floor(midi / 12) - 1;
  if (oct === 4) return note;
  if (oct === 5) return note.toLowerCase();
  if (oct > 5) return note.toLowerCase() + "'".repeat(oct - 5);
  return note + ','.repeat(4 - oct);
}

function durationToAbcLen(unitsInEighths: number): string {
  const q = Math.max(0.5, Math.round(unitsInEighths * 2) / 2);
  if (q === 1) return '';
  if (q === 0.5) return '/2';
  if (Number.isInteger(q)) return String(q);
  const num = Math.round(q * 2);
  return `${num}/2`;
}

export function parseMusicXmlToTracks(
  xmlString: string,
  fileName: string,
): ImportedTrack[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, 'application/xml');
  if (doc.querySelector('parsererror')) {
    throw new Error('El archivo XML no es válido.');
  }

  const title =
    doc.querySelector('work-title')?.textContent?.trim() ||
    doc.querySelector('movement-title')?.textContent?.trim() ||
    fileName.replace(/\.[^.]+$/, '');

  const partListNames: Record<string, string> = {};
  doc.querySelectorAll('part-list score-part').forEach((sp) => {
    const id = sp.getAttribute('id') || '';
    const nm = sp.querySelector('part-name')?.textContent?.trim() || id;
    if (id) partListNames[id] = nm;
  });

  const parts = Array.from(doc.querySelectorAll('part'));
  const tracks: ImportedTrack[] = [];

  parts.forEach((part, pIdx) => {
    const partId = part.getAttribute('id') || `P${pIdx + 1}`;
    const partName = partListNames[partId] || `Parte ${pIdx + 1}`;

    let divisions = 1;
    let beats = 4;
    let beatType = 4;
    let fifths = 0;

    const measures = Array.from(part.querySelectorAll('measure'));
    const staffNumbers = new Set<string>();
    measures.forEach((m) => {
      m.querySelectorAll('note staff').forEach((s) => {
        if (s.textContent) staffNumbers.add(s.textContent.trim());
      });
    });
    const staves = staffNumbers.size > 0 ? Array.from(staffNumbers).sort() : ['1'];

    staves.forEach((staffNum) => {
      const abcLines: string[] = [];
      let currentMeasureNotes: string[] = [];
      let currentMeasureLyrics: string[] = [];
      let measureCountInLine = 0;

      measures.forEach((m) => {
        const attr = m.querySelector('attributes');
        if (attr) {
          const divEl = attr.querySelector('divisions');
          if (divEl?.textContent) {
            divisions = Math.max(1, parseInt(divEl.textContent, 10));
          }
          const keyEl = attr.querySelector('key fifths');
          if (keyEl?.textContent) fifths = parseInt(keyEl.textContent, 10) || 0;
          const timeEl = attr.querySelector('time');
          if (timeEl) {
            beats =
              parseInt(timeEl.querySelector('beats')?.textContent || '4', 10) || 4;
            beatType =
              parseInt(timeEl.querySelector('beat-type')?.textContent || '4', 10) || 4;
          }
        }

        let pendingChord = '';
        const mNotes: string[] = [];
        const mLyrics: string[] = [];

        for (const child of Array.from(m.children)) {
          if (child.tagName === 'harmony') {
            const root = child.querySelector('root-step')?.textContent?.trim() || '';
            const alt = parseInt(
              child.querySelector('root-alter')?.textContent || '0',
              10,
            );
            const kind = child.querySelector('kind')?.textContent?.trim() || '';
            if (root) {
              const accStr = alt === 1 ? '#' : alt === -1 ? 'b' : '';
              const kindStr = kind.includes('minor')
                ? 'm'
                : kind.includes('dominant')
                  ? '7'
                  : '';
              pendingChord = `"${root}${accStr}${kindStr}"`;
            }
          } else if (child.tagName === 'note') {
            if (child.querySelector('chord')) continue;
            const nStaff = child.querySelector('staff')?.textContent?.trim() || '1';
            if (nStaff !== staffNum) continue;

            const dur = parseInt(
              child.querySelector('duration')?.textContent || String(divisions),
              10,
            );
            const eighths = (dur / divisions) * 2;
            const lenStr = durationToAbcLen(eighths);

            if (child.querySelector('rest')) {
              mNotes.push(`z${lenStr}`);
            } else {
              const step = child.querySelector('pitch step')?.textContent?.trim() || 'C';
              const alter = parseInt(
                child.querySelector('pitch alter')?.textContent || '0',
                10,
              );
              const octave = parseInt(
                child.querySelector('pitch octave')?.textContent || '4',
                10,
              );

              let accPrefix = '';
              if (alter === 1) accPrefix = '^';
              else if (alter === -1) accPrefix = '_';
              else if (alter === 2) accPrefix = '^^';
              else if (alter === -2) accPrefix = '__';

              let noteStr = step;
              if (octave === 5) noteStr = step.toLowerCase();
              else if (octave > 5) noteStr = step.toLowerCase() + "'".repeat(octave - 5);
              else if (octave < 4) noteStr = step + ','.repeat(4 - octave);

              const tieStart = child.querySelector('tie[type="start"]') ? '-' : '';
              mNotes.push(`${pendingChord}${accPrefix}${noteStr}${lenStr}${tieStart}`);
              pendingChord = '';

              const lyricText = child.querySelector('lyric text')?.textContent?.trim();
              const syllabic = child.querySelector('lyric syllabic')?.textContent?.trim();
              if (lyricText) {
                const sep = syllabic === 'begin' || syllabic === 'middle' ? '-' : ' ';
                mLyrics.push(lyricText + sep);
              } else {
                mLyrics.push('* ');
              }
            }
          }
        }

        if (mNotes.length > 0) {
          currentMeasureNotes.push(`${mNotes.join(' ')} |`);
          if (mLyrics.some((l) => l !== '* ')) {
            currentMeasureLyrics.push(mLyrics.join(''));
          }
          measureCountInLine++;
          if (measureCountInLine >= 4) {
            abcLines.push(currentMeasureNotes.join(' '));
            if (currentMeasureLyrics.length > 0) {
              abcLines.push(`w: ${currentMeasureLyrics.join(' ')}`);
            }
            currentMeasureNotes = [];
            currentMeasureLyrics = [];
            measureCountInLine = 0;
          }
        }
      });

      if (currentMeasureNotes.length > 0) {
        abcLines.push(`${currentMeasureNotes.join(' ')}]`);
        if (currentMeasureLyrics.length > 0) {
          abcLines.push(`w: ${currentMeasureLyrics.join(' ')}`);
        }
      }

      if (abcLines.length > 0) {
        const keyStr = FIFTHS_TO_KEY[String(fifths)] || 'C';
        const abc = `X:1\nT:${title}\nM:${beats}/${beatType}\nL:1/8\nQ:1/4=116\nK:${keyStr}\n${abcLines.join('\n')}`;
        const label =
          staves.length > 1 ? `${partName} (Pentagrama ${staffNum})` : partName;
        tracks.push({ label, abc });
      }
    });
  });

  if (tracks.length === 0) {
    throw new Error('No se encontraron notas en el archivo MusicXML.');
  }
  return tracks;
}

export function parseMidiToTracks(
  arrayBuffer: ArrayBuffer,
  fileName: string,
): ImportedTrack[] {
  const data = new DataView(arrayBuffer);
  let pos = 0;

  const readStr = (n: number) => {
    let s = '';
    for (let i = 0; i < n; i++) s += String.fromCharCode(data.getUint8(pos++));
    return s;
  };
  const readU32 = () => {
    const v = data.getUint32(pos);
    pos += 4;
    return v;
  };
  const readU16 = () => {
    const v = data.getUint16(pos);
    pos += 2;
    return v;
  };
  const readVarLen = () => {
    let v = 0;
    let b = 0;
    do {
      b = data.getUint8(pos++);
      v = (v << 7) | (b & 0x7f);
    } while (b & 0x80);
    return v;
  };

  if (readStr(4) !== 'MThd') throw new Error('Archivo MIDI no válido.');
  readU32();
  readU16();
  const numTracks = readU16();
  const division = readU16();
  const title = fileName.replace(/\.[^.]+$/, '');
  const tracks: ImportedTrack[] = [];

  for (let t = 0; t < numTracks; t++) {
    if (pos + 8 > data.byteLength) break;
    if (readStr(4) !== 'MTrk') break;
    const trackLen = readU32();
    const endPos = pos + trackLen;
    let tick = 0;
    let runningStatus = 0;
    let trackName = `Pista ${t + 1}`;
    const activeNotes: Record<number, number> = {};
    const notes: { midi: number; start: number; dur: number }[] = [];

    while (pos < endPos) {
      tick += readVarLen();
      let status = data.getUint8(pos);
      if (status < 0x80) {
        status = runningStatus;
      } else {
        pos++;
        if (status < 0xf0) runningStatus = status;
      }

      if (status === 0xff) {
        const metaType = data.getUint8(pos++);
        const len = readVarLen();
        if (metaType === 0x03 && len > 0) {
          trackName = readStr(len).trim() || trackName;
        } else {
          pos += len;
        }
      } else if (status === 0xf0 || status === 0xf7) {
        pos += readVarLen();
      } else {
        const cmd = status & 0xf0;
        const d1 = data.getUint8(pos++);
        const d2 = cmd === 0xc0 || cmd === 0xd0 ? 0 : data.getUint8(pos++);
        if (cmd === 0x90 && d2 > 0) {
          activeNotes[d1] = tick;
        } else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) {
          const start = activeNotes[d1];
          if (start !== undefined) {
            notes.push({
              midi: d1,
              start,
              dur: Math.max(division / 4, tick - start),
            });
            delete activeNotes[d1];
          }
        }
      }
    }
    pos = endPos;

    if (notes.length > 0) {
      notes.sort((a, b) => a.start - b.start || b.midi - a.midi);
      const mono: { midi: number; start: number; dur: number }[] = [];
      for (const n of notes) {
        if (mono.length === 0 || n.start - mono[mono.length - 1].start > division * 0.15) {
          mono.push(n);
        }
      }

      let curTick = 0;
      let barEighths = 0;
      let barsInLine = 0;
      const abcLines: string[] = [];
      let curLine: string[] = [];

      for (const n of mono) {
        const gapEighths = ((n.start - curTick) / division) * 2;
        if (gapEighths >= 0.5) {
          const rLen = Math.min(8, Math.round(gapEighths));
          if (rLen > 0) {
            curLine.push(`z${durationToAbcLen(rLen)}`);
            barEighths += rLen;
          }
        }
        const durEighths = Math.max(0.5, Math.min(8, (n.dur / division) * 2));
        curLine.push(`${midiToAbcToken(n.midi)}${durationToAbcLen(durEighths)}`);
        barEighths += Math.round(durEighths * 2) / 2;
        curTick = n.start + n.dur;

        if (barEighths >= 8) {
          curLine.push('|');
          barEighths = 0;
          barsInLine++;
          if (barsInLine >= 4) {
            abcLines.push(curLine.join(' '));
            curLine = [];
            barsInLine = 0;
          }
        }
      }
      if (curLine.length > 0) abcLines.push(`${curLine.join(' ')} |]`);

      const abc = `X:1\nT:${title}\nM:4/4\nL:1/8\nQ:1/4=120\nK:C\n${abcLines.join('\n')}`;
      tracks.push({ label: `${trackName} (${mono.length} notas)`, abc });
    }
  }

  if (tracks.length === 0) {
    throw new Error('No se encontraron pistas con notas en el archivo MIDI.');
  }
  return tracks;
}

export async function parseScoreFile(file: File): Promise<ImportedTrack[]> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'abc' || ext === 'txt') {
    const text = await file.text();
    return [{ label: file.name, abc: text }];
  }
  if (ext === 'xml' || ext === 'musicxml') {
    const text = await file.text();
    return parseMusicXmlToTracks(text, file.name);
  }
  if (ext === 'mxl') {
    const zip = await JSZip.loadAsync(file);
    let xmlEntry: JSZip.JSZipObject | null = null;
    zip.forEach((relPath, entry) => {
      if (!xmlEntry && relPath.endsWith('.xml') && !relPath.startsWith('META-INF')) {
        xmlEntry = entry;
      }
    });
    if (!xmlEntry) {
      throw new Error('No se encontró ningún archivo MusicXML dentro del .mxl');
    }
    const xmlText = await (xmlEntry as JSZip.JSZipObject).async('string');
    return parseMusicXmlToTracks(xmlText, file.name);
  }
  if (ext === 'mid' || ext === 'midi') {
    const buf = await file.arrayBuffer();
    return parseMidiToTracks(buf, file.name);
  }
  throw new Error('Formato no soportado. Usa .musicxml, .xml, .mxl, .mid o .abc');
}
