import { Dices, Hash, Music, PencilRuler, Spade } from 'lucide-react';
import type { GameDefinition } from './types';
import { QwirklePage } from './qwirkle/QwirklePage';
import { PictionaryPage } from './pictionary/PictionaryPage';
import { BingoPage } from './bingo/BingoPage';
import { PianoPage } from './piano/PianoPage';
import { Flip7Page } from './flip7/Flip7Page';

export const GAMES: GameDefinition[] = [
  {
    id: 'qwirkle',
    slug: 'qwirkle',
    title: 'Anotador de Qwirkle',
    shortTitle: 'Qwirkle',
    description:
      'Marcador rápido de partidas para 1 a 4 jugadores con turnos automáticos, bono +6 Qwirkle, líder en vivo e historial.',
    category: 'mesa',
    tags: ['Marcador', 'Turnos', '1–4 jugadores'],
    icon: Hash,
    accent: 'violet',
    component: QwirklePage,
  },
  {
    id: 'pictionary',
    slug: 'pictionary',
    title: 'Pictionary Studio A4',
    shortTitle: 'Pictionary A4',
    description:
      'Genera tablero en serpentina (A4 horizontal) y tarjetas listas para cortar (A4 vertical) con editor de palabras.',
    category: 'imprimible',
    tags: ['A4', 'Doble faz', 'Ahorro tinta'],
    icon: PencilRuler,
    accent: 'blue',
    supportsPrint: true,
    component: PictionaryPage,
  },
  {
    id: 'bingo',
    slug: 'bingo',
    title: 'Gran Bingo 90',
    shortTitle: 'Bingo 90',
    description:
      'Sala virtual con bombo automático, voz en español, verificación de Línea y Bingo con tiempo de cortesía y cartones A4.',
    category: 'mesa',
    tags: ['Voz', 'WakeLock', 'Imprimible'],
    icon: Dices,
    accent: 'amber',
    supportsPrint: true,
    component: BingoPage,
  },
  {
    id: 'piano',
    slug: 'piano',
    title: 'Partituras Piano Infantil',
    shortTitle: 'Piano Infantil',
    description:
      'Mapea melodías a las 14 teclas blancas (Fa3–Mi5) con formas y colores, audio interactivo, importador MusicXML/MIDI y PDF.',
    category: 'musica',
    tags: ['ABC / MIDI', 'Audio', 'PDF A4'],
    icon: Music,
    accent: 'rose',
    supportsPrint: true,
    component: PianoPage,
  },
  {
    id: 'flip7',
    slug: 'flip7',
    title: 'Anotador de Flip 7',
    shortTitle: 'Flip 7',
    description:
      'Marcador oficial hasta 200 puntos con selector de cartas (0–12), modificadores ×2 y +2..+10, bono Flip 7 (+15) e historial.',
    category: 'mesa',
    tags: ['Marcador', 'Cartas', '200 pts'],
    icon: Spade,
    accent: 'emerald',
    component: Flip7Page,
  },
];
