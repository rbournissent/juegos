export type CategoryKey =
  | 'objeto'
  | 'accion'
  | 'animal'
  | 'lugar'
  | 'persona'
  | 'dificil';

export interface PictionaryCategory {
  id: CategoryKey;
  name: string;
  color: string;
  lightBg: string;
  border: string;
  icon: string;
}

export const CATEGORIES: Record<CategoryKey, PictionaryCategory> = {
  objeto: {
    id: 'objeto',
    name: 'Objeto',
    color: '#2563EB',
    lightBg: '#EFF6FF',
    border: '#BFDBFE',
    icon: '💡',
  },
  accion: {
    id: 'accion',
    name: 'Acción',
    color: '#EA580C',
    lightBg: '#FFF7ED',
    border: '#FED7AA',
    icon: '⚡',
  },
  animal: {
    id: 'animal',
    name: 'Animal',
    color: '#16A34A',
    lightBg: '#F0FDF4',
    border: '#BBF7D0',
    icon: '🐾',
  },
  lugar: {
    id: 'lugar',
    name: 'Lugar',
    color: '#7C3AED',
    lightBg: '#F5F3FF',
    border: '#DDD6FE',
    icon: '📍',
  },
  persona: {
    id: 'persona',
    name: 'Persona / Personaje',
    color: '#DC2626',
    lightBg: '#FEF2F2',
    border: '#FECACA',
    icon: '🎭',
  },
  dificil: {
    id: 'dificil',
    name: 'Difícil',
    color: '#B45309',
    lightBg: '#FFFBEB',
    border: '#FDE68A',
    icon: '⭐',
  },
};

export const CATEGORY_KEYS = Object.keys(CATEGORIES) as CategoryKey[];

export type WordBank = Record<CategoryKey, string[]>;

export const DEFAULT_WORDS: WordBank = {
  objeto: [
    'Bicicleta',
    'Paraguas',
    'Telescopio',
    'Microondas',
    'Guitarra',
    'Lámpara',
    'Maleta',
    'Brújula',
    'Sartén',
    'Reloj de arena',
    'Cepillo de dientes',
    'Gafas de sol',
    'Submarino',
    'Cámara de fotos',
    'Tijeras',
    'Escalera',
    'Globo terráqueo',
    'Mochila',
    'Termómetro',
    'Anillo',
    'Martillo',
    'Escoba',
    'Televisor',
    'Ventilador',
    'Candado',
    'Zapatilla',
    'Botella',
    'Taza de café',
    'Libro',
    'Semáforo',
  ],
  accion: [
    'Bailar salsa',
    'Nadar',
    'Cocinar',
    'Cantar',
    'Saltar la cuerda',
    'Dormir',
    'Esquiar',
    'Pescar',
    'Pintar un cuadro',
    'Tomar una foto',
    'Escribir una carta',
    'Correr una maratón',
    'Volar una cometa',
    'Patinar',
    'Jugar al tenis',
    'Lavar los platos',
    'Regar las plantas',
    'Manejar un auto',
    'Aplaudir',
    'Bostezar',
    'Estornudar',
    'Soplar velas',
    'Subir escaleras',
    'Hacer malabares',
    'Bucear',
    'Planchar',
    'Llorar de risa',
    'Cavar un hoyo',
    'Barrear el piso',
    'Tocar el piano',
  ],
  animal: [
    'Elefante',
    'Jirafa',
    'Pingüino',
    'Canguro',
    'Delfín',
    'Pulpo',
    'Cocodrilo',
    'Flamingo',
    'Camello',
    'Koala',
    'Oso panda',
    'Murciélago',
    'Erizo',
    'Camaleón',
    'Tucán',
    'Tiburón',
    'Hipopótamo',
    'Cebra',
    'León',
    'Ardilla',
    'Caracol',
    'Mariposa',
    'Búho',
    'Rana',
    'Pavo real',
    'Rinoceronte',
    'Caballo de mar',
    'Zorro',
    'Lobo',
    'Ballena',
  ],
  lugar: [
    'Playa',
    'Biblioteca',
    'Aeropuerto',
    'Supermercado',
    'Parque de diversiones',
    'Castillo',
    'Desierto',
    'Volcán',
    'Hospital',
    'Museo',
    'Estadio de fútbol',
    'Cine',
    'Restaurante',
    'Bosque',
    'Granja',
    'Igloo',
    'Faro',
    'Isla desierta',
    'Subterráneo / Metro',
    'Zoológico',
    'Peluquería',
    'Gimnasio',
    'Escuela',
    'Estación de tren',
    'Cueva',
    'Pirámide',
    'Puente colgante',
    'Campamento',
    'Circo',
    'Acuario',
  ],
  persona: [
    'Astronauta',
    'Bombero',
    'Pirata',
    'Científico',
    'Payaso',
    'Chef / Cocinero',
    'Mago',
    'Detective',
    'Superhéroe',
    'Bailarina',
    'Médico',
    'Vampiro',
    'Fantasma',
    'Sirena',
    'Ninja',
    'Rey',
    'Vaquero',
    'Piloto',
    'Fotógrafo',
    'Jardinero',
    'Arquitecto',
    'Músico',
    'Árbitro',
    'Explorador',
    'Faraón',
    'Pescador',
    'Cartero',
    'Pintor',
    'Cantante',
    'Robot',
  ],
  dificil: [
    'Gravedad',
    'Nostalgia',
    'Democracia',
    'Electricidad',
    'Eco',
    'Silencio',
    'Laberinto',
    'Espejismo',
    'Paciencia',
    'Libertad',
    'Pesadilla',
    'Telepatía',
    'Adivinanza',
    'Sombra',
    'Caos',
    'Recuerdo',
    'Hipnosis',
    'Equilibrio',
    'Infinito',
    'Secreto',
    'Promesa',
    'Huracán',
    'Eclipse',
    'Camuflaje',
    'Invisibilidad',
    'Viaje en el tiempo',
    'Aceleración',
    'Vértigo',
    'Imaginación',
    'Suerte',
  ],
};

export const PICTIONARY_STORAGE_KEY = 'pictionary_studio_words_v1';

export function loadWordBank(): WordBank {
  try {
    const saved = localStorage.getItem(PICTIONARY_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<WordBank>;
      const merged: WordBank = { ...DEFAULT_WORDS };
      CATEGORY_KEYS.forEach((k) => {
        const list = parsed[k];
        if (Array.isArray(list) && list.length > 0) {
          merged[k] = list.map(String);
        } else {
          merged[k] = [...DEFAULT_WORDS[k]];
        }
      });
      return merged;
    }
  } catch {
    // ignore storage errors
  }
  return cloneDefaultWords();
}

export function saveWordBank(bank: WordBank): void {
  try {
    localStorage.setItem(PICTIONARY_STORAGE_KEY, JSON.stringify(bank));
  } catch {
    // ignore storage errors
  }
}

export function cloneDefaultWords(): WordBank {
  return {
    objeto: [...DEFAULT_WORDS.objeto],
    accion: [...DEFAULT_WORDS.accion],
    animal: [...DEFAULT_WORDS.animal],
    lugar: [...DEFAULT_WORDS.lugar],
    persona: [...DEFAULT_WORDS.persona],
    dificil: [...DEFAULT_WORDS.dificil],
  };
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface BoardTile {
  type: 'start' | 'finish' | 'todos' | CategoryKey;
  label: string;
  num: number;
  color: string;
  icon: string;
  arrow: string;
}

export function buildSerpentineTiles(
  totalTiles: number,
  activeKeys: CategoryKey[],
): { cols: number; rows: number; tiles: BoardTile[] } {
  const cols = 7;
  const rows = Math.ceil(totalTiles / cols);
  const baseTiles: Omit<BoardTile, 'arrow'>[] = [];

  for (let i = 0; i < totalTiles; i++) {
    if (i === 0) {
      baseTiles.push({
        type: 'start',
        label: 'SALIDA',
        num: i + 1,
        color: '#059669',
        icon: '🚀',
      });
    } else if (i === totalTiles - 1) {
      baseTiles.push({
        type: 'finish',
        label: 'META',
        num: i + 1,
        color: '#E11D48',
        icon: '🏆',
      });
    } else if (i % 6 === 0) {
      baseTiles.push({
        type: 'todos',
        label: '¡TODOS!',
        num: i + 1,
        color: '#0F172A',
        icon: '👥',
      });
    } else {
      const cKey = activeKeys[(i - 1) % activeKeys.length];
      const cat = CATEGORIES[cKey];
      baseTiles.push({
        type: cKey,
        label: cat.name.split(' ')[0],
        num: i + 1,
        color: cat.color,
        icon: cat.icon,
      });
    }
  }

  const ordered: BoardTile[] = [];
  for (let r = 0; r < rows; r++) {
    const startIdx = r * cols;
    const endIdx = Math.min(startIdx + cols, totalTiles);
    let rowTiles = baseTiles.slice(startIdx, endIdx);
    const isReversed = r % 2 === 1;
    if (isReversed) rowTiles = [...rowTiles].reverse();

    rowTiles.forEach((tile, cIdx) => {
      let arrow = '';
      if (tile.type !== 'finish') {
        const isLastInRow =
          (!isReversed && cIdx === cols - 1) || (isReversed && cIdx === 0);
        if (isLastInRow && r < rows - 1) arrow = '↓';
        else if (!isReversed) arrow = '→';
        else arrow = '←';
      }
      ordered.push({ ...tile, arrow });
    });
  }

  return { cols, rows, tiles: ordered };
}

export interface ClassicCardData {
  kind: 'classic';
  number: number;
  entries: { cat: PictionaryCategory; word: string }[];
}

export interface SingleCardData {
  kind: 'single';
  number: number;
  cat: PictionaryCategory;
  word: string;
}

export type CardData = ClassicCardData | SingleCardData;

export function generateCardPages(params: {
  wordBank: WordBank;
  mode: 'classic' | 'single';
  singleCatKey: CategoryKey;
  perPage: 6 | 8;
  numPages: number;
  activeKeys: CategoryKey[];
}): CardData[][] {
  const { wordBank, mode, singleCatKey, perPage, numPages, activeKeys } = params;
  const pools: Record<CategoryKey, string[]> = {
    objeto: shuffle(wordBank.objeto),
    accion: shuffle(wordBank.accion),
    animal: shuffle(wordBank.animal),
    lugar: shuffle(wordBank.lugar),
    persona: shuffle(wordBank.persona),
    dificil: shuffle(wordBank.dificil),
  };

  const nextWord = (catKey: CategoryKey): string => {
    if (pools[catKey].length === 0) {
      const source =
        wordBank[catKey].length > 0 ? wordBank[catKey] : DEFAULT_WORDS[catKey];
      pools[catKey] = shuffle(source);
    }
    return pools[catKey].pop() ?? '';
  };

  const pages: CardData[][] = [];
  for (let p = 0; p < numPages; p++) {
    const page: CardData[] = [];
    for (let c = 0; c < perPage; c++) {
      const number = p * perPage + c + 1;
      if (mode === 'classic') {
        page.push({
          kind: 'classic',
          number,
          entries: activeKeys.map((k) => ({
            cat: CATEGORIES[k],
            word: nextWord(k),
          })),
        });
      } else {
        page.push({
          kind: 'single',
          number,
          cat: CATEGORIES[singleCatKey],
          word: nextWord(singleCatKey),
        });
      }
    }
    pages.push(page);
  }
  return pages;
}
