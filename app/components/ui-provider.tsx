"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from "lucide-react";

type Tone = "success" | "error" | "warning" | "info";

type ToastOptions = {
  title: string;
  message?: string;
  tone?: Tone;
  duration?: number;
};

type DialogOptions = {
  title: string;
  message?: string;
  tone?: Tone;
  confirmText?: string;
  /** Default "Cancel". Pass null to hide the cancel button. */
  cancelText?: string | null;
  /** Makes the confirm button red (delete, clear, etc). */
  destructive?: boolean;
};

type SizeOptions = {
  title?: string;
  subtitle?: string;
  sizes: number[];
  confirmText?: string;
};

type UIContextValue = {
  toast: (options: ToastOptions) => void;
  dialog: (options: DialogOptions) => Promise<boolean>;
  pickSize: (options: SizeOptions) => Promise<number | null>;
};

const UIContext = createContext<UIContextValue | null>(null);

export function useUI() {
  const context = useContext(UIContext);
  if (!context) throw new Error("useUI must be used inside <UIProvider>");
  return context;
}

const toneStyles: Record<
  Tone,
  { icon: typeof Info; accent: string; bar: string; iconWrap: string }
> = {
  success: {
    icon: CheckCircle2,
    accent: "border-l-[#8cae38]",
    bar: "bg-[#c7f36b]",
    iconWrap: "bg-[#e9f3d8] text-[#4d6b14]",
  },
  error: {
    icon: XCircle,
    accent: "border-l-red-500",
    bar: "bg-red-500",
    iconWrap: "bg-red-100 text-red-600",
  },
  warning: {
    icon: AlertTriangle,
    accent: "border-l-amber-500",
    bar: "bg-amber-400",
    iconWrap: "bg-amber-100 text-amber-700",
  },
  info: {
    icon: Info,
    accent: "border-l-[#171717]",
    bar: "bg-[#171717]",
    iconWrap: "bg-[#f0f0eb] text-[#171717]",
  },
};

/** Flips to true on the next frame so CSS transitions can play on mount. */
function useEntered() {
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return entered;
}

/** Locks page scroll and listens for Escape while a modal is open. */
function useModalBehavior(onEscape: () => void) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onEscape();
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onEscape]);
}

/* ------------------------------ Toast ------------------------------ */

type ToastItem = Required<Pick<ToastOptions, "title" | "tone">> & {
  id: number;
  message?: string;
};

function ToastView({
  item,
  onClose,
}: {
  item: ToastItem;
  onClose: () => void;
}) {
  const entered = useEntered();
  const style = toneStyles[item.tone];
  const Icon = style.icon;

  return (
    <div
      role="status"
      className={`pointer-events-auto flex w-full items-start gap-3 border border-l-4 border-black/10 bg-white p-4 shadow-xl transition-all duration-300 ${
        style.accent
      } ${entered ? "translate-x-0 opacity-100" : "translate-x-6 opacity-0"}`}
    >
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center ${style.iconWrap}`}
      >
        <Icon size={17} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-black uppercase tracking-widest">
          {item.title}
        </p>
        {item.message && (
          <p className="mt-1 text-xs leading-5 text-black/55">
            {item.message}
          </p>
        )}
      </div>

      <button
        onClick={onClose}
        aria-label="Dismiss notification"
        className="text-black/30 transition hover:text-black"
      >
        <X size={15} />
      </button>
    </div>
  );
}

/* ----------------------------- Dialog ------------------------------ */

function DialogView({
  options,
  onClose,
}: {
  options: DialogOptions;
  onClose: (result: boolean) => void;
}) {
  const entered = useEntered();
  const confirmRef = useRef<HTMLButtonElement>(null);
  const tone = options.tone ?? "info";
  const style = toneStyles[tone];
  const Icon = style.icon;
  const cancelText =
    options.cancelText === undefined ? "Cancel" : options.cancelText;

  const handleEscape = useCallback(() => onClose(false), [onClose]);
  useModalBehavior(handleEscape);

  useEffect(() => {
    confirmRef.current?.focus();
  }, []);

  return (
    <div
      className={`fixed inset-0 z-100 flex items-end justify-center bg-black/60 backdrop-blur-sm transition-opacity duration-200 sm:items-center sm:p-6 ${
        entered ? "opacity-100" : "opacity-0"
      }`}
      onClick={() => onClose(false)}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="ui-dialog-title"
        onClick={(event) => event.stopPropagation()}
        className={`w-full max-w-md overflow-hidden bg-[#f5f5f2] shadow-2xl transition-all duration-300 ${
          entered
            ? "translate-y-0 opacity-100 sm:scale-100"
            : "translate-y-8 opacity-0 sm:scale-95"
        }`}
      >
        <div className={`h-1.5 ${style.bar}`} />

        <div className="p-7 text-center sm:p-8">
          <div
            className={`mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full ${style.iconWrap}`}
          >
            <Icon size={28} />
          </div>

          <h2
            id="ui-dialog-title"
            className="text-xl font-black uppercase tracking-[-0.5px]"
          >
            {options.title}
          </h2>

          {options.message && (
            <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-black/55">
              {options.message}
            </p>
          )}

          <div
            className={`mt-8 grid gap-3 ${
              cancelText ? "sm:grid-cols-2" : "grid-cols-1"
            }`}
          >
            {cancelText && (
              <button
                type="button"
                onClick={() => onClose(false)}
                className="border border-black/20 px-5 py-4 text-[10px] font-black uppercase tracking-widest transition hover:border-black hover:bg-black hover:text-white sm:order-1"
              >
                {cancelText}
              </button>
            )}

            <button
              ref={confirmRef}
              type="button"
              onClick={() => onClose(true)}
              className={`px-5 py-4 text-[10px] font-black uppercase tracking-widest transition sm:order-2 ${
                options.destructive
                  ? "bg-red-600 text-white hover:bg-red-700"
                  : "bg-[#171717] text-white hover:bg-[#c7f36b] hover:text-black"
              }`}
            >
              {options.confirmText ?? "OK"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* --------------------------- Size picker --------------------------- */

function SizePickerView({
  options,
  onClose,
}: {
  options: SizeOptions;
  onClose: (size: number | null) => void;
}) {
  const entered = useEntered();
  const [selected, setSelected] = useState<number | null>(null);

  const handleEscape = useCallback(() => onClose(null), [onClose]);
  useModalBehavior(handleEscape);

  return (
    <div
      className={`fixed inset-0 z-100 flex items-end justify-center bg-black/60 backdrop-blur-sm transition-opacity duration-200 sm:items-center sm:p-6 ${
        entered ? "opacity-100" : "opacity-0"
      }`}
      onClick={() => onClose(null)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ui-size-title"
        onClick={(event) => event.stopPropagation()}
        className={`w-full max-w-md overflow-hidden bg-[#f5f5f2] shadow-2xl transition-all duration-300 ${
          entered
            ? "translate-y-0 opacity-100 sm:scale-100"
            : "translate-y-8 opacity-0 sm:scale-95"
        }`}
      >
        <div className="flex items-start justify-between bg-[#171717] px-6 py-5 text-white">
          <div className="min-w-0">
            <h2
              id="ui-size-title"
              className="text-xl font-black uppercase tracking-[-0.5px]"
            >
              {options.title ?? "Select your size"}
              <span className="text-[#c7f36b]">.</span>
            </h2>
            {options.subtitle && (
              <p className="mt-1 truncate text-xs text-white/60">
                {options.subtitle}
              </p>
            )}
          </div>

          <button
            onClick={() => onClose(null)}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 transition hover:bg-[#c7f36b] hover:text-black"
          >
            <X size={17} />
          </button>
        </div>

        <div className="p-6">
          <p className="mb-4 text-[10px] font-black uppercase tracking-widest text-black/40">
            Size (EU)
          </p>

          <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
            {options.sizes.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setSelected(size)}
                className={`h-12 border text-xs font-black transition ${
                  selected === size
                    ? "border-black bg-black text-white"
                    : "border-black/15 bg-white hover:border-black"
                }`}
              >
                {size}
              </button>
            ))}
          </div>

          <p className="mt-4 flex h-5 items-center gap-2 text-xs font-bold text-[#71952a]">
            {selected && (
              <>
                <Check size={14} />
                EU {selected} selected
              </>
            )}
          </p>

          <button
            type="button"
            disabled={selected === null}
            onClick={() => selected !== null && onClose(selected)}
            className="mt-4 flex h-14 w-full items-center justify-center bg-[#171717] text-[10px] font-black uppercase tracking-widest text-white transition hover:bg-[#c7f36b] hover:text-black disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-[#171717] disabled:hover:text-white"
          >
            {options.confirmText ?? "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------- Provider ---------------------------- */

export function UIProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [dialogState, setDialogState] = useState<{
    options: DialogOptions;
    resolve: (value: boolean) => void;
  } | null>(null);
  const [sizeState, setSizeState] = useState<{
    options: SizeOptions;
    resolve: (value: number | null) => void;
  } | null>(null);

  const idRef = useRef(0);

  const dismissToast = useCallback((id: number) => {
    setToasts((previous) => previous.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (options: ToastOptions) => {
      const id = ++idRef.current;

      setToasts((previous) => [
        ...previous.slice(-3),
        {
          id,
          title: options.title,
          message: options.message,
          tone: options.tone ?? "success",
        },
      ]);

      window.setTimeout(() => dismissToast(id), options.duration ?? 2800);
    },
    [dismissToast]
  );

  const dialog = useCallback(
    (options: DialogOptions) =>
      new Promise<boolean>((resolve) => setDialogState({ options, resolve })),
    []
  );

  const pickSize = useCallback(
    (options: SizeOptions) =>
      new Promise<number | null>((resolve) =>
        setSizeState({ options, resolve })
      ),
    []
  );

  const closeDialog = useCallback(
    (result: boolean) => {
      dialogState?.resolve(result);
      setDialogState(null);
    },
    [dialogState]
  );

  const closeSize = useCallback(
    (result: number | null) => {
      sizeState?.resolve(result);
      setSizeState(null);
    },
    [sizeState]
  );

  const value = useMemo(
    () => ({ toast, dialog, pickSize }),
    [toast, dialog, pickSize]
  );

  return (
    <UIContext.Provider value={value}>
      {children}

      {/* Toasts */}
      <div className="pointer-events-none fixed right-4 top-4 z-120 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-3 sm:right-6 sm:top-6">
        {toasts.map((item) => (
          <ToastView
            key={item.id}
            item={item}
            onClose={() => dismissToast(item.id)}
          />
        ))}
      </div>

      {dialogState && (
        <DialogView options={dialogState.options} onClose={closeDialog} />
      )}

      {sizeState && (
        <SizePickerView options={sizeState.options} onClose={closeSize} />
      )}
    </UIContext.Provider>
  );
}