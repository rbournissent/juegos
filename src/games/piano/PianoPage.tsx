import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import abcjs, { type AbcjsKey } from 'abcjs';
import {
  FileCode2,
  FileDown,
  FileText,
  Image as ImageIcon,
  Pause,
  Play,
  Printer,
  Sparkles,
  Square,
  Upload,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useToast } from '../../context/ToastContext';
import { usePrintPageStyle } from '../../hooks/usePrintPageStyle';
import { playNoteSound } from './audioEngine';
import { exportScorePdf, exportScorePng, exportScoreSvg } from './exporters';
import { parseScoreFile, type ImportedTrack } from './parsers';
import {
  ACC_TO_SEMITONE,
  BLACK_KEYS_CONFIG,
  LETTER_TO_STEP,
  PIANO_MAP,
  SONGS,
  SONG_KEYS,
  WHITE_MIDIS,
  abcPitchToMidi,
  extractAbcMeta,
  findBestWhiteKeyTranspose,
  getMidiInfo,
  getNoteNameEs,
  preprocessAbc,
  type SongKey,
} from './pianoData';

const SVG_NS = 'http://www.w3.org/2000/svg';

interface PlaybackEvent {
  startWhole: number;
  durWhole: number;
  midi: number;
  noteGroup: Element | null;
}

function createSvgEl(tag: string, attrs: Record<string, string | number>) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function buildKeySigMap(keyObj?: AbcjsKey): Record<number, number> {
  const map: Record<number, number> = {};
  if (!keyObj || !Array.isArray(keyObj.accidentals)) return map;
  for (const acc of keyObj.accidentals) {
    if (!acc.note) continue;
    const step = LETTER_TO_STEP[acc.note.toLowerCase()];
    if (step !== undefined && acc.acc && ACC_TO_SEMITONE[acc.acc] !== undefined) {
      map[step] = ACC_TO_SEMITONE[acc.acc];
    }
  }
  return map;
}

function MiniShape({ midi, size = 12 }: { midi: number; size?: number }) {
  const info = PIANO_MAP[midi];
  if (!info) return null;
  if (info.shape === 'circle') {
    return (
      <svg width={size} height={size} viewBox="0 0 20 20">
        <circle
          cx="10"
          cy="10"
          r="8"
          fill={info.color}
          stroke="#ffffff"
          strokeWidth="1.5"
        />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 20 20">
      <polygon
        points="10,2 18.5,17 1.5,17"
        fill={info.color}
        stroke="#ffffff"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PianoPage() {
  const { showToast } = useToast();
  usePrintPageStyle('@page { size: A4 portrait; margin: 12mm; }');

  const [currentSongKey, setCurrentSongKey] = useState<string>('feliz_navidad');
  const [abcText, setAbcText] = useState<string>(SONGS.feliz_navidad.abc);
  const [editorText, setEditorText] = useState<string>(SONGS.feliz_navidad.abc);
  const [transpose, setTranspose] = useState<number>(
    SONGS.feliz_navidad.defaultTranspose,
  );
  const [bpm, setBpm] = useState<number>(SONGS.feliz_navidad.defaultBpm);

  // Real-time visual options
  const [showShapes, setShowShapes] = useState(true);
  const [colorHeads, setColorHeads] = useState(true);
  const [showNoteNames, setShowNoteNames] = useState(false);
  const [showLyrics, setShowLyrics] = useState(true);
  const [showChords, setShowChords] = useState(true);

  // Editor & import state
  const [editorOpen, setEditorOpen] = useState(false);
  const [fileLabel, setFileLabel] = useState('Arrastra un archivo aquí o haz clic');
  const [dropActive, setDropActive] = useState(false);
  const [importedTracks, setImportedTracks] = useState<ImportedTrack[]>([]);
  const [selectedTrackIdx, setSelectedTrackIdx] = useState(0);

  // Diagnostics & feedback
  const [diagnostics, setDiagnostics] = useState({ blackCount: 0, outOfRangeCount: 0 });
  const [renderError, setRenderError] = useState<string | null>(null);
  const [lastPlayedNote, setLastPlayedNote] = useState('Toca una tecla');
  const [activeKeyMidi, setActiveKeyMidi] = useState<number | null>(null);

  // Playback state
  const [playStatus, setPlayStatus] = useState<'stopped' | 'playing' | 'paused'>(
    'stopped',
  );
  const playbackEventsRef = useRef<PlaybackEvent[]>([]);
  const baseMidiNotesRef = useRef<number[]>([]);
  const playbackTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const playStartWallRef = useRef(0);
  const playOffsetRef = useRef(0);
  const activeKeyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const paperRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const meta = useMemo(() => extractAbcMeta(abcText), [abcText]);
  const subtitleText = useMemo(() => {
    const transText =
      transpose === 0
        ? 'Tonalidad original'
        : `Transpuesta ${transpose > 0 ? '+' : ''}${transpose} semitonos`;
    return [meta.composer, transText].filter(Boolean).join(' · ');
  }, [meta.composer, transpose]);

  const highlightKey = useCallback((midi: number, durationMs = 300) => {
    setActiveKeyMidi(midi);
    if (activeKeyTimerRef.current) clearTimeout(activeKeyTimerRef.current);
    activeKeyTimerRef.current = setTimeout(() => {
      setActiveKeyMidi((cur) => (cur === midi ? null : cur));
    }, durationMs);
  }, []);

  const clearNoteGlows = useCallback(() => {
    paperRef.current
      ?.querySelectorAll('.note-active-glow')
      .forEach((el) => el.classList.remove('note-active-glow'));
  }, []);

  const stopPlayback = useCallback(() => {
    playbackTimersRef.current.forEach((id) => clearTimeout(id));
    playbackTimersRef.current = [];
    playOffsetRef.current = 0;
    setPlayStatus('stopped');
    clearNoteGlows();
  }, [clearNoteGlows]);

  const pausePlayback = useCallback(() => {
    setPlayStatus((prev) => {
      if (prev !== 'playing') return prev;
      playOffsetRef.current = performance.now() - playStartWallRef.current;
      playbackTimersRef.current.forEach((id) => clearTimeout(id));
      playbackTimersRef.current = [];
      clearNoteGlows();
      return 'paused';
    });
  }, [clearNoteGlows]);

  const startPlayback = useCallback(() => {
    const events = playbackEventsRef.current;
    if (events.length === 0) return;

    playbackTimersRef.current.forEach((id) => clearTimeout(id));
    playbackTimersRef.current = [];

    const msPerWhole = (60000 / bpm) * 4;
    const offsetMs = playStatus === 'paused' ? playOffsetRef.current : 0;

    setPlayStatus('playing');
    playStartWallRef.current = performance.now() - offsetMs;

    let maxEndDelay = 0;
    for (const ev of events) {
      const evStartMs = ev.startWhole * msPerWhole;
      const evDurMs = Math.max(120, ev.durWhole * msPerWhole);
      const delay = evStartMs - offsetMs;
      if (delay < -50) continue;

      const safeDelay = Math.max(0, delay);
      if (safeDelay + evDurMs > maxEndDelay) maxEndDelay = safeDelay + evDurMs;

      const tid = setTimeout(() => {
        playNoteSound(ev.midi, evDurMs / 1000);
        highlightKey(ev.midi, Math.min(evDurMs, 450));
        setLastPlayedNote(`Tocando: ${getNoteNameEs(ev.midi)}`);

        if (ev.noteGroup) {
          ev.noteGroup.classList.add('note-active-glow');
          const removeTid = setTimeout(() => {
            ev.noteGroup?.classList.remove('note-active-glow');
          }, Math.min(evDurMs, 500));
          playbackTimersRef.current.push(removeTid);
        }
      }, safeDelay);
      playbackTimersRef.current.push(tid);
    }

    const endTid = setTimeout(() => {
      stopPlayback();
    }, maxEndDelay + 250);
    playbackTimersRef.current.push(endTid);
  }, [bpm, playStatus, highlightKey, stopPlayback]);

  // Clean up all timers on unmount
  useEffect(() => {
    return () => {
      playbackTimersRef.current.forEach((id) => clearTimeout(id));
      playbackTimersRef.current = [];
      if (activeKeyTimerRef.current) clearTimeout(activeKeyTimerRef.current);
      if (editDebounceRef.current) clearTimeout(editDebounceRef.current);
    };
  }, []);

  // Render ABC score + SVG overlays
  useEffect(() => {
    stopPlayback();
    const paper = paperRef.current;
    if (!paper) return;
    paper.innerHTML = '';
    setRenderError(null);

    const processedAbc = preprocessAbc(abcText, { showLyrics, showChords });

    let visualObjs;
    try {
      visualObjs = abcjs.renderAbc(paper, processedAbc, {
        responsive: 'resize',
        add_classes: true,
        staffwidth: 820,
        paddingtop: 40,
        paddingbottom: 20,
        paddingleft: 15,
        paddingright: 15,
        visualTranspose: transpose,
        format: {
          staffsep: 72,
          sysstaffsep: 72,
          vocalfont: 'Inter 13',
          gchordfont: 'Inter bold 12',
        },
      });
    } catch (err) {
      setRenderError(
        err instanceof Error
          ? err.message
          : 'Error al interpretar la notación ABC.',
      );
      return;
    }

    const visualObj = visualObjs?.[0];
    const svg = paper.querySelector('svg');
    if (!visualObj || !svg) return;

    const overlayLayer = createSvgEl('g', { class: 'custom-overlays' });
    svg.appendChild(overlayLayer);

    const fallbackNoteNodes = Array.from(svg.querySelectorAll('.abcjs-note'));
    let fallbackIdx = 0;

    const topLineYs = Array.from(svg.querySelectorAll('.abcjs-top-line'))
      .map((el) => {
        try {
          return (el as SVGGraphicsElement).getBBox().y;
        } catch {
          return null;
        }
      })
      .filter((y): y is number => y !== null)
      .sort((a, b) => a - b);

    let blackCount = 0;
    let outOfRangeCount = 0;
    const playbackEvents: PlaybackEvent[] = [];
    const baseMidiNotes: number[] = [];

    let currentWholeBeats = 0;
    let minYUsed = Infinity;
    let staffLineCounter = 0;

    for (const line of visualObj.lines ?? []) {
      if (!line.staff?.length) continue;
      const staff = line.staff[0];
      const keySigMap = buildKeySigMap(staff.key);
      const staffTopY =
        topLineYs[staffLineCounter] !== undefined ? topLineYs[staffLineCounter] : null;
      staffLineCounter++;

      const voice = staff.voices?.[0];
      if (!voice) continue;

      let measureAccidentals: Record<number, number> = {};

      for (const el of voice) {
        if (el.el_type === 'bar') {
          measureAccidentals = {};
          continue;
        }
        if (el.el_type === 'key') {
          Object.assign(keySigMap, buildKeySigMap(el));
          continue;
        }
        if (el.el_type !== 'note') continue;

        const durWhole = typeof el.duration === 'number' ? el.duration : 0.25;
        if (el.rest || !el.pitches?.length) {
          currentWholeBeats += durWhole;
          continue;
        }

        let noteGroup: Element | null = null;
        if (el.abselem?.elemset?.length) {
          noteGroup = el.abselem.elemset[0];
        }
        if (!noteGroup && fallbackIdx < fallbackNoteNodes.length) {
          noteGroup = fallbackNoteNodes[fallbackIdx];
        }
        fallbackIdx++;

        let chosenPitch = el.pitches[0];
        for (const p of el.pitches) {
          if (p.pitch > chosenPitch.pitch) chosenPitch = p;
        }

        const step = ((chosenPitch.pitch % 7) + 7) % 7;
        let accSemi = keySigMap[step] || 0;
        if (
          chosenPitch.accidental &&
          ACC_TO_SEMITONE[chosenPitch.accidental] !== undefined
        ) {
          accSemi = ACC_TO_SEMITONE[chosenPitch.accidental];
          measureAccidentals[chosenPitch.pitch] = accSemi;
        } else if (measureAccidentals[chosenPitch.pitch] !== undefined) {
          accSemi = measureAccidentals[chosenPitch.pitch];
        }

        const midi = abcPitchToMidi(chosenPitch.pitch, accSemi);
        baseMidiNotes.push(midi - transpose);

        const info = getMidiInfo(midi);
        if (info.type === 'black') blackCount++;
        if (info.type === 'out_low' || info.type === 'out_high') outOfRangeCount++;

        const prevEvent = playbackEvents[playbackEvents.length - 1];
        if (chosenPitch.endTie && prevEvent && prevEvent.midi === midi) {
          prevEvent.durWhole += durWhole;
        } else {
          playbackEvents.push({
            startWhole: currentWholeBeats,
            durWhole,
            midi,
            noteGroup,
          });
        }
        currentWholeBeats += durWhole;

        if (!noteGroup) continue;

        let noteheadEl: Element | null = null;
        if (noteGroup.querySelector) {
          noteheadEl =
            noteGroup.querySelector('.abcjs-notehead') || noteGroup.querySelector('path');
        } else if (noteGroup.tagName.toLowerCase() === 'path') {
          noteheadEl = noteGroup;
        }

        let bbox: DOMRect;
        try {
          bbox = ((noteheadEl || noteGroup) as SVGGraphicsElement).getBBox();
        } catch {
          continue;
        }

        const centerX = bbox.x + bbox.width / 2;
        if (colorHeads && noteheadEl && info.type === 'white') {
          noteheadEl.setAttribute('fill', info.color);
        }

        if (showShapes || showNoteNames) {
          const baseStaffY = staffTopY !== null ? staffTopY : bbox.y;
          const chordOffset = showChords ? 26 : 18;
          const shapeY = Math.min(baseStaffY - chordOffset, bbox.y - 16);

          const topNeeded = shapeY - (showNoteNames ? 22 : 12);
          if (topNeeded < minYUsed) minYUsed = topNeeded;

          const gMarker = createSvgEl('g', {
            class: 'piano-shape-marker',
            'data-midi': midi,
            style: 'cursor: pointer;',
          });
          gMarker.addEventListener('click', () => {
            playNoteSound(midi, 0.5);
            highlightKey(midi, 350);
            setLastPlayedNote(`Nota: ${info.name}`);
          });

          if (showShapes) {
            if (info.type === 'white') {
              if (info.shape === 'circle') {
                gMarker.appendChild(
                  createSvgEl('circle', {
                    cx: centerX,
                    cy: shapeY,
                    r: 7.2,
                    fill: info.color,
                    stroke: '#ffffff',
                    'stroke-width': 1.5,
                  }),
                );
              } else {
                const r = 8.2;
                const p1 = `${centerX},${shapeY - r}`;
                const p2 = `${centerX + r * 0.92},${shapeY + r * 0.72}`;
                const p3 = `${centerX - r * 0.92},${shapeY + r * 0.72}`;
                gMarker.appendChild(
                  createSvgEl('polygon', {
                    points: `${p1} ${p2} ${p3}`,
                    fill: info.color,
                    stroke: '#ffffff',
                    'stroke-width': 1.4,
                    'stroke-linejoin': 'round',
                  }),
                );
              }
            } else {
              gMarker.appendChild(
                createSvgEl('circle', {
                  cx: centerX,
                  cy: shapeY,
                  r: 7,
                  fill: '#f1f5f9',
                  stroke: '#64748b',
                  'stroke-width': 1.3,
                  'stroke-dasharray': '2,1.5',
                }),
              );
              const txt = createSvgEl('text', {
                x: centerX,
                y: shapeY + 3.2,
                'text-anchor': 'middle',
                fill: '#475569',
                'font-size': '9',
                'font-weight': 'bold',
                'font-family': 'Inter, sans-serif',
              });
              txt.textContent = info.short;
              gMarker.appendChild(txt);
            }
          }

          if (showNoteNames) {
            const nameTxt = createSvgEl('text', {
              x: centerX,
              y: showShapes ? shapeY - 10.5 : shapeY + 3,
              'text-anchor': 'middle',
              fill: '#334155',
              'font-size': '8.5',
              'font-weight': '700',
              'font-family': 'Inter, sans-serif',
            });
            nameTxt.textContent = info.type === 'white' ? info.short : info.name;
            gMarker.appendChild(nameTxt);
          }

          overlayLayer.appendChild(gMarker);
        }
      }
    }

    const vbAttr = svg.getAttribute('viewBox');
    if (vbAttr && minYUsed < 4) {
      const parts = vbAttr.split(/\s+/).map(Number);
      if (parts.length === 4) {
        const extraTop = Math.ceil(10 - minYUsed);
        parts[1] -= extraTop;
        parts[3] += extraTop;
        svg.setAttribute('viewBox', parts.join(' '));
      }
    }

    playbackEventsRef.current = playbackEvents;
    baseMidiNotesRef.current = baseMidiNotes;
    setDiagnostics({ blackCount, outOfRangeCount });
  }, [
    abcText,
    transpose,
    showShapes,
    colorHeads,
    showNoteNames,
    showLyrics,
    showChords,
    editorOpen,
    stopPlayback,
    highlightKey,
  ]);

  const loadAbc = (abcStr: string, defaultTranspose = 0) => {
    setAbcText(abcStr);
    setEditorText(abcStr);
    setTranspose(defaultTranspose);
    const parsedMeta = extractAbcMeta(abcStr);
    setBpm(Math.max(60, Math.min(180, parsedMeta.bpm || 120)));
  };

  const handleSongSelect = (key: string) => {
    const song = SONGS[key as SongKey];
    if (!song) return;
    setCurrentSongKey(key);
    setImportedTracks([]);
    setSelectedTrackIdx(0);
    setFileLabel('Arrastra un archivo aquí o haz clic');
    loadAbc(song.abc, song.defaultTranspose);
  };

  const handleFileUpload = async (file: File) => {
    setFileLabel(file.name);
    try {
      const tracks = await parseScoreFile(file);
      setImportedTracks(tracks);
      setSelectedTrackIdx(0);
      setCurrentSongKey(file.name.replace(/\.[^.]+$/, ''));
      loadAbc(tracks[0].abc, 0);
      showToast(`Archivo cargado: ${file.name}`, 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Error al cargar el archivo',
        'warning',
      );
    }
  };

  const handleTransposeChange = (val: number) => {
    setTranspose(Math.max(-12, Math.min(12, val)));
  };

  const handleAutoFit = () => {
    const bestShift = findBestWhiteKeyTranspose(baseMidiNotesRef.current);
    setTranspose(bestShift);
    showToast(
      `Auto-ajustado (${bestShift > 0 ? '+' : ''}${bestShift} semitonos)`,
      'success',
    );
  };

  const getScoreSvg = () => paperRef.current?.querySelector('svg') ?? null;

  const handleExportPdf = async () => {
    try {
      showToast('Generando PDF A4...', 'info');
      await exportScorePdf({
        svgEl: getScoreSvg(),
        fileBase: currentSongKey,
        title: meta.title,
        subtitle: subtitleText,
      });
      showToast('PDF A4 descargado correctamente', 'success');
    } catch {
      showToast('Error al generar el PDF', 'error');
    }
  };

  const handleExportPng = async () => {
    try {
      await exportScorePng(getScoreSvg(), currentSongKey);
      showToast('Descargado en PNG de alta resolución', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al exportar PNG', 'warning');
    }
  };

  const handleExportSvg = () => {
    if (exportScoreSvg(getScoreSvg(), currentSongKey)) {
      showToast('Descargado en formato SVG', 'success');
    } else {
      showToast('No hay partitura renderizada.', 'warning');
    }
  };

  const handleEditorChange = (val: string) => {
    setEditorText(val);
    if (editDebounceRef.current) clearTimeout(editDebounceRef.current);
    editDebounceRef.current = setTimeout(() => {
      setAbcText(val);
    }, 250);
  };

  const whiteWidthPct = 100 / WHITE_MIDIS.length;
  const hasOutOrBlack = diagnostics.blackCount > 0 || diagnostics.outOfRangeCount > 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5 print-reset">
      {/* Export Toolbar */}
      <Card className="no-print print:hidden flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display font-bold text-base text-slate-900 dark:text-white leading-tight">
            Mapeo automático de 14 teclas blancas (Fa3 – Mi5)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Compatible con MusicXML (.xml, .mxl), MIDI (.mid) y ABC
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            className="bg-rose-600 hover:bg-rose-500 border-rose-500/30 text-white"
            onClick={() => void handleExportPdf()}
          >
            <FileDown className="w-4 h-4" />
            PDF (A4)
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void handleExportPng()}>
            <ImageIcon className="w-4 h-4" />
            PNG
          </Button>
          <Button variant="secondary" size="sm" onClick={handleExportSvg}>
            <FileCode2 className="w-4 h-4" />
            SVG
          </Button>
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <Printer className="w-4 h-4" />
            Imprimir
          </Button>
        </div>
      </Card>

      {/* Main Controls Panel */}
      <Card className="no-print print:hidden space-y-4">
        {/* Row 1: Song, Upload, Transpose */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-3">
            <label
              htmlFor="piano-song-select"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
            >
              Canción precargada
            </label>
            <select
              id="piano-song-select"
              value={currentSongKey in SONGS ? currentSongKey : ''}
              onChange={(e) => handleSongSelect(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              {SONG_KEYS.map((key) => (
                <option key={key} value={key}>
                  {SONGS[key].label}
                </option>
              ))}
              {!(currentSongKey in SONGS) && (
                <option value="">Archivo importado</option>
              )}
            </select>
          </div>

          <div className="lg:col-span-4">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Cargar partitura (.musicxml, .mxl, .mid, .abc)
            </label>
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDropActive(true);
              }}
              onDragLeave={() => setDropActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDropActive(false);
                const file = e.dataTransfer.files?.[0];
                if (file) void handleFileUpload(file);
              }}
              className={`flex items-center justify-between gap-2 rounded-xl border-2 border-dashed px-3 py-2 transition cursor-pointer ${
                dropActive
                  ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/30'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-sky-400'
              }`}
            >
              <span className="text-xs text-slate-600 dark:text-slate-300 truncate inline-flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5 shrink-0" />
                {fileLabel}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold shrink-0">
                Abrir
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".musicxml,.xml,.mxl,.mid,.midi,.abc,.txt"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFileUpload(file);
                  e.target.value = '';
                }}
              />
            </div>

            {importedTracks.length > 1 && (
              <div className="mt-2 flex items-center gap-2">
                <label className="text-xs font-bold text-slate-500 shrink-0">
                  Pista/Voz:
                </label>
                <select
                  value={selectedTrackIdx}
                  onChange={(e) => {
                    const idx = Number(e.target.value);
                    setSelectedTrackIdx(idx);
                    if (importedTracks[idx]) {
                      loadAbc(importedTracks[idx].abc, 0);
                    }
                  }}
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs font-semibold"
                >
                  {importedTracks.map((t, i) => (
                    <option key={i} value={i}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Transposición (-12 a +12)
              </label>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300">
                {transpose > 0 ? `+${transpose}` : transpose} semitonos
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {([-12, -1, 0, 1, 12] as const).map((delta) => (
                <button
                  key={delta}
                  type="button"
                  onClick={() =>
                    delta === 0
                      ? handleTransposeChange(0)
                      : handleTransposeChange(transpose + delta)
                  }
                  title={
                    delta === 0
                      ? 'Tonalidad original'
                      : `${delta > 0 ? 'Subir' : 'Bajar'} ${Math.abs(delta)} semitono(s)`
                  }
                  className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold transition cursor-pointer"
                >
                  {delta > 0 ? `+${delta}` : delta}
                </button>
              ))}
              <Button
                variant="success"
                size="sm"
                className="flex-1 min-w-[165px] py-2"
                onClick={handleAutoFit}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Auto-ajustar a blancas
              </Button>
            </div>
          </div>
        </div>

        {/* Row 2: Audio Playback + ABC Editor Toggle */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              className="bg-sky-600 hover:bg-sky-500 border-sky-500/30"
              onClick={startPlayback}
              disabled={playStatus === 'playing'}
            >
              <Play className="w-3.5 h-3.5" />
              Reproducir
            </Button>
            <Button
              variant="amber"
              size="sm"
              onClick={pausePlayback}
              disabled={playStatus !== 'playing'}
            >
              <Pause className="w-3.5 h-3.5" />
              Pausar
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={stopPlayback}
              disabled={playStatus === 'stopped'}
            >
              <Square className="w-3.5 h-3.5" />
              Detener
            </Button>
            <div className="flex items-center gap-2 ml-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5">
              <span className="text-xs font-bold text-slate-500">Tempo:</span>
              <input
                type="range"
                min={60}
                max={180}
                step={2}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                className="w-24 accent-sky-500 cursor-pointer"
              />
              <span className="text-xs font-bold w-14 text-right font-mono">
                {bpm} BPM
              </span>
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setEditorOpen((o) => !o)}
          >
            <FileText className="w-3.5 h-3.5" />
            {editorOpen ? 'Ocultar editor ABC' : 'Mostrar editor ABC'}
          </Button>
        </div>

        {/* Row 3: Visualization checkboxes */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showShapes}
              onChange={(e) => setShowShapes(e.target.checked)}
              className="rounded accent-sky-600 w-4 h-4"
            />
            <span>Mostrar formas y colores</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={colorHeads}
              onChange={(e) => setColorHeads(e.target.checked)}
              className="rounded accent-sky-600 w-4 h-4"
            />
            <span>Colorear cabeza de nota</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showNoteNames}
              onChange={(e) => setShowNoteNames(e.target.checked)}
              className="rounded accent-sky-600 w-4 h-4"
            />
            <span>Mostrar nombres (Do, Re, Mi...)</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showLyrics}
              onChange={(e) => setShowLyrics(e.target.checked)}
              className="rounded accent-sky-600 w-4 h-4"
            />
            <span>Mostrar letra</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showChords}
              onChange={(e) => setShowChords(e.target.checked)}
              className="rounded accent-sky-600 w-4 h-4"
            />
            <span>Mostrar acordes</span>
          </label>
        </div>

        {/* Diagnostic Banner */}
        <div
          className={`rounded-xl px-4 py-2.5 text-xs sm:text-sm font-medium flex flex-wrap items-center justify-between gap-2 border ${
            hasOutOrBlack
              ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30 text-amber-900 dark:text-amber-200'
              : 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
          }`}
        >
          {hasOutOrBlack ? (
            <>
              <span>
                ⚠️ Hay{' '}
                {[
                  diagnostics.blackCount > 0 &&
                    `${diagnostics.blackCount} nota(s) en tecla negra (#)`,
                  diagnostics.outOfRangeCount > 0 &&
                    `${diagnostics.outOfRangeCount} nota(s) fuera del rango Fa3–Mi5`,
                ]
                  .filter(Boolean)
                  .join(' y ')}
                . Usa <strong>&ldquo;Auto-ajustar a blancas&rdquo;</strong> para adaptarla.
              </span>
              <Button variant="amber" size="sm" onClick={handleAutoFit}>
                Auto-ajustar ahora
              </Button>
            </>
          ) : transpose !== 0 ? (
            <>
              <span>
                ✅ ¡Perfecto! Todas las notas caen en las 14 teclas blancas (transpuesta{' '}
                <strong>
                  {transpose > 0 ? `+${transpose}` : transpose} semitonos
                </strong>
                ).
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleTransposeChange(0)}
              >
                Volver a original
              </Button>
            </>
          ) : (
            <span>
              ✅ ¡Perfecto! Todas las notas están en teclas blancas y dentro del rango
              Fa3–Mi5.
            </span>
          )}
        </div>
      </Card>

      {/* Score Sheet (always crisp white for readability & printing) + Optional ABC Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start print-reset">
        <section
          className={`${
            editorOpen ? 'lg:col-span-8' : 'lg:col-span-12'
          } print-reset bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-sm dark:shadow-xl p-5 sm:p-8`}
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 mb-4 border-b border-slate-200">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {meta.title}
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">{subtitleText}</p>
            </div>

            {/* 14-Key Legend */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-[11px] leading-tight shrink-0">
              <div className="font-bold text-slate-700 mb-1.5 text-center uppercase tracking-wider text-[10px]">
                Guía del Piano (Fa3 – Mi5)
              </div>
              <div className="grid grid-cols-3 gap-x-3 gap-y-1 text-slate-700">
                <div className="space-y-1">
                  <div className="font-semibold text-slate-400 text-[9px] uppercase">
                    Grave (▲)
                  </div>
                  {[53, 55, 57, 59].map((m) => (
                    <div key={m} className="flex items-center gap-1">
                      <MiniShape midi={m} size={12} />
                      <span>{PIANO_MAP[m].name}</span>
                    </div>
                  ))}
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-slate-400 text-[9px] uppercase">
                    Central (●)
                  </div>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                    {[60, 67, 62, 69, 64, 71, 65].map((m) => (
                      <div key={m} className="flex items-center gap-1">
                        <MiniShape midi={m} size={12} />
                        <span>{PIANO_MAP[m].name}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-slate-400 text-[9px] uppercase">
                    Aguda (▲)
                  </div>
                  {[72, 74, 76].map((m) => (
                    <div key={m} className="flex items-center gap-1">
                      <MiniShape midi={m} size={12} />
                      <span>{PIANO_MAP[m].name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {renderError && (
            <div className="p-4 rounded-xl bg-rose-50 text-rose-700 text-sm mb-3">
              Error al interpretar la notación ABC: {renderError}
            </div>
          )}

          <div
            ref={paperRef}
            className="piano-paper w-full min-h-[220px] bg-white overflow-x-auto"
          />
        </section>

        {editorOpen && (
          <Card className="no-print print:hidden lg:col-span-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Editor ABC en vivo</h3>
              <span className="text-[11px] text-slate-400">Edición no destructiva</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Modifica notas, acordes (
              <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded">&quot;C&quot;</code>
              ) o letra (
              <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded">w:</code>). Los
              filtros de letra y acordes no alteran este código.
            </p>
            <textarea
              rows={16}
              spellCheck={false}
              value={editorText}
              onChange={(e) => handleEditorChange(e.target.value)}
              className="w-full font-mono text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 leading-relaxed"
            />
          </Card>
        )}
      </div>

      {/* Interactive Toy Piano */}
      <Card className="no-print print:hidden space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold">
              Piano Infantil Interactivo (14 teclas blancas · Fa3 a Mi5)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Haz clic o toca cualquier tecla para escucharla. Se ilumina automáticamente
              durante la reproducción.
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
            {lastPlayedNote}
          </span>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="piano-chassis min-w-[620px] max-w-4xl mx-auto">
            <div className="flex items-center justify-between px-2 mb-2">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-300" />
                <span className="w-2.5 h-2.5 rounded-full bg-sky-300" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-300" />
              </div>
              <span className="text-[11px] font-extrabold tracking-widest uppercase text-red-100 opacity-90">
                Mini Piano 14 Teclas
              </span>
            </div>

            <div className="piano-wrapper">
              {WHITE_MIDIS.map((midi) => {
                const info = PIANO_MAP[midi];
                return (
                  <button
                    key={midi}
                    type="button"
                    className={`piano-white-key ${activeKeyMidi === midi ? 'active' : ''}`}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      playNoteSound(midi, 0.55);
                      highlightKey(midi, 300);
                      setLastPlayedNote(`Nota: ${info.name}`);
                    }}
                  >
                    <div className="mb-1.5">
                      <MiniShape midi={midi} size={22} />
                    </div>
                    <span className="text-[11px] font-bold text-slate-700">
                      {info.short}
                    </span>
                    <span className="text-[9px] text-slate-400">{info.name}</span>
                  </button>
                );
              })}

              {BLACK_KEYS_CONFIG.map((bk) => (
                <button
                  key={bk.midi}
                  type="button"
                  style={{
                    left: `calc(${(bk.afterWhiteIndex + 1) * whiteWidthPct}% - 2.25%)`,
                  }}
                  className={`piano-black-key ${activeKeyMidi === bk.midi ? 'active' : ''}`}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    playNoteSound(bk.midi, 0.55);
                    highlightKey(bk.midi, 300);
                    setLastPlayedNote(`Nota: ${bk.name}`);
                  }}
                >
                  <span className="text-[9px] text-slate-400 font-bold">#</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
