import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';

export type ToastVariant =
  | 'info'
  | 'success'
  | 'warning'
  | 'error'
  | 'milestone'
  | 'celebration';

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant, durationMs?: number) => void;
  clearToasts: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const VARIANT_STYLES: Record<ToastVariant, string> = {
  info: 'border-slate-300 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 text-slate-800 dark:text-slate-100',
  success:
    'border-emerald-300 dark:border-emerald-500/50 bg-emerald-50/95 dark:bg-emerald-950/90 text-emerald-900 dark:text-emerald-100',
  warning:
    'border-amber-300 dark:border-amber-500/50 bg-amber-50/95 dark:bg-amber-950/90 text-amber-900 dark:text-amber-100',
  error:
    'border-rose-300 dark:border-rose-500/60 bg-rose-50/95 dark:bg-rose-950/90 text-rose-900 dark:text-rose-100',
  milestone:
    'border-amber-400 dark:border-amber-500 bg-amber-50/95 dark:bg-slate-900/95 text-amber-950 dark:text-amber-200',
  celebration:
    'border-amber-400 dark:border-amber-400 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/95 dark:to-slate-900/95 text-amber-950 dark:text-amber-100 shadow-amber-500/25',
};

function ToastIcon({ variant }: { variant: ToastVariant }) {
  const cls = 'w-4 h-4 shrink-0';
  switch (variant) {
    case 'success':
      return <CheckCircle2 className={`${cls} text-emerald-500`} />;
    case 'warning':
      return <AlertTriangle className={`${cls} text-amber-500`} />;
    case 'error':
      return <XCircle className={`${cls} text-rose-500`} />;
    case 'milestone':
      return <Sparkles className={`${cls} text-amber-500`} />;
    case 'celebration':
      return <Trophy className={`${cls} text-amber-500`} />;
    default:
      return <Info className={`${cls} text-indigo-500`} />;
  }
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = 'info', durationMs = 3600) => {
      const id = Date.now() + Math.floor(Math.random() * 10000);
      setToasts((prev) => [{ id, message, variant }, ...prev.slice(0, 3)]);
      const timer = setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
        timersRef.current.delete(id);
      }, durationMs);
      timersRef.current.set(id, timer);
    },
    [],
  );

  const clearToasts = useCallback(() => {
    timersRef.current.forEach((timer) => clearTimeout(timer));
    timersRef.current.clear();
    setToasts([]);
  }, []);

  useEffect(() => {
    const map = timersRef.current;
    return () => {
      map.forEach((timer) => clearTimeout(timer));
      map.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, clearToasts }}>
      {children}
      <div
        aria-live="polite"
        className="no-print print:hidden fixed top-20 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto p-3 rounded-xl border backdrop-blur-md shadow-xl text-xs font-semibold animate-pop flex items-start gap-2.5 ${VARIANT_STYLES[toast.variant]}`}
          >
            <ToastIcon variant={toast.variant} />
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Cerrar notificación"
              className="opacity-60 hover:opacity-100 transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
