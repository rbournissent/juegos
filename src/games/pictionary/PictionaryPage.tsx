import { useMemo, useState } from 'react';
import {
  Info,
  Layers,
  LayoutGrid,
  PencilLine,
  Printer,
  Shuffle,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { usePrintPageStyle } from '../../hooks/usePrintPageStyle';
import {
  CATEGORIES,
  CATEGORY_KEYS,
  DEFAULT_WORDS,
  buildSerpentineTiles,
  generateCardPages,
  loadWordBank,
  saveWordBank,
  type CategoryKey,
  type WordBank,
} from './data';

type Tab = 'board' | 'cards';

function parseWords(raw: string): string[] {
  return raw
    .split(/[\n,]+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 0);
}

export function PictionaryPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<Tab>('board');

  // Shared difficulty toggle
  const [includeDificil, setIncludeDificil] = useState(true);

  // Board state
  const [boardTitle, setBoardTitle] = useState('¡A Dibujar! - Gran Tablero');
  const [boardLength, setBoardLength] = useState<number>(35);
  const [boardStyle, setBoardStyle] = useState<'color' | 'ink-saver'>('color');

  // Cards state
  const [cardMode, setCardMode] = useState<'classic' | 'single'>('classic');
  const [singleCatKey, setSingleCatKey] = useState<CategoryKey>('objeto');
  const [cardsPerPage, setCardsPerPage] = useState<6 | 8>(6);
  const [cardPagesCount, setCardPagesCount] = useState<number>(2);
  const [includeBack, setIncludeBack] = useState(false);
  const [cardsInkSaver, setCardsInkSaver] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);

  // Word bank & modal
  const [wordBank, setWordBank] = useState<WordBank>(() => loadWordBank());
  const [modalOpen, setModalOpen] = useState(false);
  const [modalCat, setModalCat] = useState<CategoryKey>('objeto');
  const [modalText, setModalText] = useState('');

  // Dynamic @page orientation for printing
  usePrintPageStyle(
    activeTab === 'board'
      ? '@page { size: A4 landscape; margin: 0; }'
      : '@page { size: A4 portrait; margin: 0; }',
  );

  const activeCategoryKeys = useMemo(
    () => CATEGORY_KEYS.filter((k) => includeDificil || k !== 'dificil'),
    [includeDificil],
  );

  const handleToggleDificil = (enabled: boolean) => {
    setIncludeDificil(enabled);
    if (!enabled && singleCatKey === 'dificil') {
      setSingleCatKey('objeto');
    }
    showToast(
      enabled ? 'Categoría "Difícil" activada.' : 'Categoría "Difícil" desactivada.',
      'info',
    );
  };

  const board = useMemo(
    () => buildSerpentineTiles(boardLength, activeCategoryKeys),
    [boardLength, activeCategoryKeys],
  );

  const legendItems = useMemo(
    () => [
      ...activeCategoryKeys.map((k) => ({
        name: CATEGORIES[k].name,
        color: CATEGORIES[k].color,
        icon: CATEGORIES[k].icon,
      })),
      { name: '¡Todos Dibujan!', color: '#0F172A', icon: '👥' },
    ],
    [activeCategoryKeys],
  );

  const cardPages = useMemo(
    () =>
      generateCardPages({
        wordBank,
        mode: cardMode,
        singleCatKey,
        perPage: cardsPerPage,
        numPages: cardPagesCount,
        activeKeys: activeCategoryKeys,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      wordBank,
      cardMode,
      singleCatKey,
      cardsPerPage,
      cardPagesCount,
      activeCategoryKeys,
      shuffleSeed,
    ],
  );

  const openWordModal = () => {
    setModalOpen(true);
    setModalText((wordBank[modalCat] || []).join('\n'));
  };

  const selectModalCat = (cat: CategoryKey) => {
    setModalCat(cat);
    setModalText((wordBank[cat] || []).join('\n'));
  };

  const saveModalWords = () => {
    const words = parseWords(modalText);
    if (words.length === 0) {
      showToast('Añade al menos 1 palabra antes de guardar.', 'warning');
      return;
    }
    const next: WordBank = { ...wordBank, [modalCat]: words };
    setWordBank(next);
    saveWordBank(next);
    setShuffleSeed((s) => s + 1);
    showToast(
      `Guardadas ${words.length} palabras en "${CATEGORIES[modalCat].name}".`,
      'success',
    );
    setModalOpen(false);
  };

  const resetCategoryDefaults = () => {
    const defaults = [...DEFAULT_WORDS[modalCat]];
    const next: WordBank = { ...wordBank, [modalCat]: defaults };
    setWordBank(next);
    saveWordBank(next);
    setModalText(defaults.join('\n'));
    setShuffleSeed((s) => s + 1);
    showToast('Palabras predeterminadas restauradas.', 'info');
  };

  const modalWordCount = parseWords(modalText).length;
  const cardRows = cardsPerPage === 6 ? 3 : 4;
  const isBoardInkSaver = boardStyle === 'ink-saver';

  return (
    <div className="w-full print-reset">
      {/* Toolbar (Hidden on print) */}
      <div className="no-print print:hidden max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        <Card className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Tabs */}
          <div className="flex bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800 w-full md:w-auto">
            <button
              type="button"
              onClick={() => setActiveTab('board')}
              className={`flex-1 md:flex-initial px-4 py-2 rounded-lg text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'board'
                  ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              Tablero A4
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cards')}
              className={`flex-1 md:flex-initial px-4 py-2 rounded-lg text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'cards'
                  ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Layers className="w-4 h-4" />
              Tarjetas A4
            </button>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 w-full md:w-auto justify-end">
            <Button variant="secondary" onClick={openWordModal}>
              <PencilLine className="w-4 h-4 text-violet-500" />
              Editar Palabras
            </Button>
            <Button onClick={() => window.print()}>
              <Printer className="w-4 h-4" />
              Imprimir A4
            </Button>
          </div>
        </Card>

        {activeTab === 'board' ? (
          <Card className="flex flex-wrap items-end gap-4">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Título del Tablero
              </label>
              <input
                type="text"
                value={boardTitle}
                onChange={(e) => setBoardTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="w-44">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Cantidad de Casillas
              </label>
              <select
                value={boardLength}
                onChange={(e) => setBoardLength(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value={28}>28 casillas (Rápido)</option>
                <option value={35}>35 casillas (Clásico)</option>
                <option value={42}>42 casillas (Largo)</option>
              </select>
            </div>

            <div className="w-52">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Estilo de Impresión
              </label>
              <select
                value={boardStyle}
                onChange={(e) =>
                  setBoardStyle(e.target.value === 'ink-saver' ? 'ink-saver' : 'color')
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="color">Full Color</option>
                <option value="ink-saver">Económico (Ahorro Tinta)</option>
              </select>
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 hover:bg-amber-100 dark:hover:bg-amber-500/20 transition h-[38px]">
              <input
                type="checkbox"
                checked={includeDificil}
                onChange={(e) => handleToggleDificil(e.target.checked)}
                className="w-4 h-4 rounded accent-amber-600"
              />
              <span className="text-xs font-bold text-amber-900 dark:text-amber-300">
                Incluir categoría &ldquo;Difícil&rdquo;
              </span>
            </label>

            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 px-3 py-2 rounded-xl">
              <Info className="w-4 h-4 shrink-0" />
              Orientación al imprimir: <strong>Horizontal (A4)</strong>
            </div>
          </Card>
        ) : (
          <div className="space-y-2">
            <Card className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Modo de Tarjeta
                </label>
                <select
                  value={cardMode}
                  onChange={(e) =>
                    setCardMode(e.target.value === 'single' ? 'single' : 'classic')
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="classic">
                    Clásico ({includeDificil ? '6' : '5'} Categorías)
                  </option>
                  <option value="single">Una Sola Categoría</option>
                </select>
              </div>

              {cardMode === 'single' && (
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Elegir Categoría
                  </label>
                  <select
                    value={singleCatKey}
                    onChange={(e) => setSingleCatKey(e.target.value as CategoryKey)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {activeCategoryKeys.map((k) => (
                      <option key={k} value={k}>
                        {CATEGORIES[k].name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Tarjetas por Hoja A4
                </label>
                <select
                  value={cardsPerPage}
                  onChange={(e) =>
                    setCardsPerPage(Number(e.target.value) === 8 ? 8 : 6)
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value={6}>6 tarjetas (2 x 3 Grande)</option>
                  <option value={8}>8 tarjetas (2 x 4 Clásico)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Cantidad de Hojas
                </label>
                <select
                  value={cardPagesCount}
                  onChange={(e) => setCardPagesCount(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'hoja' : 'hojas'}
                    </option>
                  ))}
                </select>
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer select-none h-10">
                <input
                  type="checkbox"
                  checked={includeBack}
                  onChange={(e) => setIncludeBack(e.target.checked)}
                  className="w-4 h-4 rounded accent-blue-600"
                />
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Incluir Reverso (Doble faz)
                </span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer select-none h-10">
                <input
                  type="checkbox"
                  checked={cardsInkSaver}
                  onChange={(e) => setCardsInkSaver(e.target.checked)}
                  className="w-4 h-4 rounded accent-blue-600"
                />
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Ahorro de Tinta
                </span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer select-none h-10">
                <input
                  type="checkbox"
                  checked={includeDificil}
                  onChange={(e) => handleToggleDificil(e.target.checked)}
                  className="w-4 h-4 rounded accent-amber-600"
                />
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Incluir &ldquo;Difícil&rdquo;
                </span>
              </label>

              <div className="flex justify-end">
                <Button
                  variant="success"
                  className="w-full"
                  onClick={() => setShuffleSeed((s) => s + 1)}
                >
                  <Shuffle className="w-4 h-4" />
                  Barajar / Generar
                </Button>
              </div>
            </Card>
            <p className="text-xs text-slate-500 dark:text-slate-400 px-1">
              <strong>Tip de impresión:</strong> Al imprimir en A4 vertical, recuerda marcar
              &ldquo;Gráficos de fondo&rdquo; y desactivar &ldquo;Encabezados y pies de
              página&rdquo; en tu navegador.
            </p>
          </div>
        )}
      </div>

      {/* Printable Preview Wrapper (always crisp white sheets) */}
      <div className="print-reset w-full overflow-x-auto px-4 py-6">
        {activeTab === 'board' ? (
          <div
            className={`a4-sheet-landscape flex flex-col justify-between ${
              isBoardInkSaver ? 'ink-saver' : ''
            }`}
          >
            <div className="board-bg w-full h-full rounded-2xl bg-gradient-to-br from-sky-50 via-white to-amber-50 border-4 border-slate-800 p-4 flex flex-col justify-between gap-3">
              {/* Board Header */}
              <div className="flex items-center justify-between border-b-2 border-slate-200 pb-2">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center text-2xl shadow">
                    🎨
                  </div>
                  <div>
                    <h2 className="font-pictionary text-2xl font-bold text-slate-800 leading-none tracking-tight">
                      {boardTitle.trim() || '¡A Dibujar! - Tablero'}
                    </h2>
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mt-1">
                      Tira el dado • Avanza • Dibuja antes de que se acabe el tiempo
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="inline-block px-3 py-1 rounded-lg bg-slate-800 text-white text-[11px] font-bold uppercase tracking-wider">
                    Regla rápida
                  </span>
                  <p className="text-[10px] font-bold text-slate-600 mt-0.5">
                    En casilla <strong>👥 ¡TODOS!</strong> dibujan ambos equipos a la vez.
                  </p>
                </div>
              </div>

              {/* Serpentine Grid */}
              <div
                className="flex-1 grid gap-2.5"
                style={{
                  gridTemplateColumns: `repeat(${board.cols}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${board.rows}, minmax(0, 1fr))`,
                }}
              >
                {board.tiles.map((tile) => {
                  const isSpecial =
                    tile.type === 'start' || tile.type === 'finish';
                  return (
                    <div
                      key={tile.num}
                      className="tile-fill rounded-2xl border-2 p-2 flex flex-col items-center justify-between shadow-sm relative select-none"
                      style={
                        isBoardInkSaver
                          ? {
                              backgroundColor: '#ffffff',
                              borderColor: tile.color,
                              color: '#1e293b',
                            }
                          : {
                              backgroundColor: tile.color,
                              borderColor: 'rgba(255,255,255,0.45)',
                              color: '#ffffff',
                            }
                      }
                    >
                      <div className="w-full flex items-center justify-between text-[10px] font-extrabold opacity-90">
                        <span
                          className={`px-1.5 py-0.5 rounded-md ${
                            isBoardInkSaver
                              ? 'bg-slate-100 text-slate-700'
                              : 'bg-black/20 text-white'
                          }`}
                        >
                          {tile.num}
                        </span>
                        {tile.arrow && (
                          <span className="text-[11px] font-black opacity-75">
                            {tile.arrow}
                          </span>
                        )}
                      </div>
                      <div className="text-2xl sm:text-3xl leading-none my-0.5">
                        {tile.icon}
                      </div>
                      <div className="text-center leading-tight">
                        <span
                          className={`font-pictionary font-bold uppercase tracking-wide ${
                            isSpecial ? 'text-xs' : 'text-[10.5px]'
                          }`}
                        >
                          {tile.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="pt-2 border-t-2 border-slate-200 flex flex-wrap items-center justify-center gap-2">
                {legendItems.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-slate-200 bg-white shadow-sm"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/10"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-[11px] font-bold text-slate-700 whitespace-nowrap">
                      {item.icon} {item.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div>
            {cardPages.map((page, pIdx) => (
              <div key={`page-wrap-${pIdx}`}>
                {/* Front sheet */}
                <div
                  className={`a4-sheet-portrait flex flex-col ${
                    cardsInkSaver ? 'ink-saver' : ''
                  }`}
                >
                  <div
                    className="flex-1 grid gap-3"
                    style={{
                      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                      gridTemplateRows: `repeat(${cardRows}, minmax(0, 1fr))`,
                    }}
                  >
                    {page.map((card) =>
                      card.kind === 'classic' ? (
                        <div
                          key={card.number}
                          className="card-item cut-line rounded-xl p-2 flex flex-col justify-between bg-white overflow-hidden"
                        >
                          <div
                            className={`card-header-bg flex items-center justify-between px-2 py-1 mb-1 rounded-lg ${
                              cardsInkSaver
                                ? 'bg-slate-100 text-slate-800 border border-slate-300'
                                : 'bg-slate-800 text-white'
                            }`}
                          >
                            <span className="font-pictionary text-xs font-bold tracking-wide">
                              PICTIONARY
                            </span>
                            <span className="text-[9px] font-bold opacity-80">
                              #{card.number}
                            </span>
                          </div>
                          <div className="flex-1 flex flex-col justify-between gap-1">
                            {card.entries.map(({ cat, word }) => (
                              <div
                                key={cat.id}
                                className="flex items-center justify-between gap-2 px-2.5 rounded-lg border flex-1"
                                style={{
                                  backgroundColor: cardsInkSaver
                                    ? '#ffffff'
                                    : cat.lightBg,
                                  borderColor: cardsInkSaver
                                    ? '#e2e8f0'
                                    : cat.border,
                                }}
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span
                                    className="w-5 h-5 rounded-md flex items-center justify-center text-[11px] shrink-0"
                                    style={
                                      cardsInkSaver
                                        ? {
                                            border: `1.5px solid ${cat.color}`,
                                            color: cat.color,
                                            backgroundColor: '#ffffff',
                                          }
                                        : {
                                            backgroundColor: cat.color,
                                            color: '#ffffff',
                                          }
                                    }
                                  >
                                    {cat.icon}
                                  </span>
                                  <span
                                    className="text-[9.5px] font-extrabold uppercase tracking-wider truncate"
                                    style={{ color: cat.color }}
                                  >
                                    {cat.name.split(' ')[0]}
                                  </span>
                                </div>
                                <span className="text-xs font-extrabold text-slate-800 text-right leading-tight truncate max-w-[58%]">
                                  {word}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div
                          key={card.number}
                          className="card-item cut-line rounded-xl flex flex-col justify-between overflow-hidden"
                          style={{
                            backgroundColor: cardsInkSaver
                              ? '#ffffff'
                              : card.cat.lightBg,
                          }}
                        >
                          <div
                            className="px-3 py-2 flex items-center justify-between"
                            style={
                              cardsInkSaver
                                ? {
                                    borderBottom: `2px solid ${card.cat.color}`,
                                    color: card.cat.color,
                                    backgroundColor: '#ffffff',
                                  }
                                : {
                                    backgroundColor: card.cat.color,
                                    color: '#ffffff',
                                  }
                            }
                          >
                            <span className="font-pictionary text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                              <span>{card.cat.icon}</span> {card.cat.name}
                            </span>
                            <span className="text-[10px] font-bold opacity-85">
                              #{card.number}
                            </span>
                          </div>
                          <div className="flex-1 flex items-center justify-center p-4 text-center">
                            <span
                              className={`font-pictionary font-bold text-slate-800 leading-tight ${
                                cardsPerPage === 6 ? 'text-2xl' : 'text-xl'
                              }`}
                            >
                              {card.word}
                            </span>
                          </div>
                          <div className="px-3 py-1 text-center text-[9px] font-bold text-slate-400 uppercase tracking-widest border-t border-slate-200/60">
                            ¡A Dibujar!
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                  <div className="text-center text-[9px] text-slate-400 font-bold pt-1.5 uppercase tracking-widest">
                    Página {pIdx + 1} de {cardPages.length} • Corta por las líneas punteadas
                  </div>
                </div>

                {/* Optional double-sided back sheet */}
                {includeBack && (
                  <div
                    className={`a4-sheet-portrait flex flex-col ${
                      cardsInkSaver ? 'ink-saver' : ''
                    }`}
                  >
                    <div
                      className="flex-1 grid gap-3"
                      style={{
                        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                        gridTemplateRows: `repeat(${cardRows}, minmax(0, 1fr))`,
                      }}
                    >
                      {page.map((card) => (
                        <div
                          key={`back-${card.number}`}
                          className="card-item cut-line rounded-xl p-2 bg-white flex items-center justify-center overflow-hidden"
                        >
                          <div
                            className={`w-full h-full rounded-lg flex flex-col items-center justify-center text-center p-3 ${
                              cardsInkSaver
                                ? 'border-2 border-slate-400 bg-slate-50'
                                : 'card-back-pattern border-2 border-amber-400'
                            }`}
                          >
                            <div
                              className={`w-11 h-11 rounded-full flex items-center justify-center text-xl mb-1.5 ${
                                cardsInkSaver
                                  ? 'bg-white border-2 border-slate-700 text-slate-700'
                                  : 'bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-md'
                              }`}
                            >
                              ✏️
                            </div>
                            <span
                              className={`font-pictionary font-bold text-base tracking-wide ${
                                cardsInkSaver
                                  ? 'text-slate-800'
                                  : 'text-slate-900 bg-white/90 px-3 py-0.5 rounded-full shadow-sm'
                              }`}
                            >
                              PICTIONARY
                            </span>
                            <span
                              className={`text-[9px] font-extrabold uppercase tracking-widest mt-1 ${
                                cardsInkSaver ? 'text-slate-500' : 'text-amber-900/80'
                              }`}
                            >
                              ¡Adivina el dibujo!
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="text-center text-[9px] text-slate-400 font-bold pt-1.5 uppercase tracking-widest">
                      Reverso de tarjetas (Página {pIdx + 1}) • Impresión doble faz
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Word Bank Editor Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Editor de Banco de Palabras"
        subtitle="Edita o pega palabras separadas por coma o salto de línea. Se guardan automáticamente en tu navegador."
        maxWidthClass="max-w-3xl"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button size="sm" onClick={saveModalWords}>
              Guardar y Actualizar Tarjetas
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex gap-1.5 overflow-x-auto pb-1 border-b border-slate-200 dark:border-slate-800">
            {CATEGORY_KEYS.map((key) => {
              const cat = CATEGORIES[key];
              const isActive = key === modalCat;
              const disabledNote = key === 'dificil' && !includeDificil;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => selectModalCat(key)}
                  className={`px-3 py-2 text-xs font-bold rounded-t-xl border-b-2 transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                    isActive
                      ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400 bg-indigo-50/70 dark:bg-indigo-500/10'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.name}</span>
                  {disabledNote && (
                    <span className="text-[10px] font-medium opacity-70">
                      (Desactivada)
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between">
            <label className="text-sm font-bold text-slate-800 dark:text-slate-100">
              Palabras para{' '}
              <span style={{ color: CATEGORIES[modalCat].color }}>
                {CATEGORIES[modalCat].icon} {CATEGORIES[modalCat].name}
              </span>
              {modalCat === 'dificil' && !includeDificil && (
                <span className="text-xs font-medium text-slate-400 ml-1">
                  (Desactivada)
                </span>
              )}
            </label>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {modalWordCount} palabras
            </span>
          </div>

          <textarea
            rows={10}
            value={modalText}
            onChange={(e) => setModalText(e.target.value)}
            placeholder="Escribe o pega palabras separadas por líneas o comas..."
            className="w-full p-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <div className="flex justify-between items-center">
            <button
              type="button"
              onClick={resetCategoryDefaults}
              className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
            >
              Restaurar palabras predeterminadas
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
