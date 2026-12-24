"use client";

import { Delete, X } from "lucide-react";
import {
  createContext,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState
} from "react";
import { fromMinor, money, toMinor } from "../lib/format";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "main" | "plain" | "quiet" | "danger";
  size?: "normal" | "large";
  wide?: boolean;
};

export function Btn({ tone = "plain", size = "normal", wide = false, className = "", type = "button", ...props }: ButtonProps): JSX.Element {
  return <button type={type} className={`w-btn w-btn-${tone} ${size === "large" ? "w-btn-lg" : ""} ${wide ? "w-wide" : ""} ${className}`} {...props} />;
}

export function Sheet({ title, onClose, children, footer, wide = false }: {
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}): JSX.Element {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`w-sheet ${wide ? "w-sheet-wide" : ""}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header className="w-sheet-head">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="w-icon-btn" onClick={onClose} aria-label="Close">
          <X size={24} />
        </button>
      </header>
      <div className="w-sheet-body">{children}</div>
      {footer ? <footer className="w-sheet-foot">{footer}</footer> : null}
    </dialog>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }): JSX.Element {
  return (
    <label className="w-field">
      <span className="w-label">{label}</span>
      {children}
      {hint ? <span className="w-hint">{hint}</span> : null}
    </label>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>): JSX.Element {
  return <input className="w-input" {...props} />;
}

export function Choice<T extends string | number>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: Array<{ value: T; label: ReactNode }>;
  onChange: (value: T) => void;
}): JSX.Element {
  return (
    <div className="w-choice" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Stepper({ label, value, min = 1, max = 99, onChange }: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
}): JSX.Element {
  return (
    <div className="w-stepper" role="group" aria-label={label}>
      <button type="button" aria-label={`Fewer: ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
      <output>{value}</output>
      <button type="button" aria-label={`More: ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}

export function Toggle({ label, hint, checked, disabled = false, onChange }: {
  label: string;
  hint?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}): JSX.Element {
  return (
    <label className="w-toggle">
      <span>
        <strong>{label}</strong>
        {hint ? <small>{hint}</small> : null}
      </span>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}

/** Number pad for screens without a keyboard. Digits fill from the right, as on a card machine. */
export function MoneyPad({ label, value, currency, onChange }: {
  label: string;
  value: number;
  currency: string;
  onChange: (value: number) => void;
}): JSX.Element {
  const press = (key: string): void => {
    const next = Number(`${value}${key}`);
    if (next <= 9_999_999) onChange(next);
  };
  return (
    <div className="w-pad">
      <div className="w-pad-value" aria-live="polite">
        <span>{label}</span>
        <strong>{money(value, currency)}</strong>
      </div>
      <div className="w-pad-keys">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "00", "0"].map((key) => (
          <button key={key} type="button" onClick={() => press(key)}>{key}</button>
        ))}
        <button type="button" aria-label="Delete last digit" onClick={() => onChange(Math.floor(value / 10))}>
          <Delete size={24} />
        </button>
      </div>
    </div>
  );
}

export function MoneyInput({ value, currency, onChange, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  value: number;
  currency: string;
  onChange: (minor: number) => void;
}): JSX.Element {
  const [text, setText] = useState(fromMinor(value, currency));
  return (
    <Input
      {...props}
      inputMode="decimal"
      value={text}
      onFocus={(event) => event.target.select()}
      onChange={(event) => {
        const next = event.target.value.replace(",", ".").replace(/[^\d.]/g, "");
        setText(next);
        onChange(toMinor(Number(next) || 0, currency));
      }}
    />
  );
}

export function Pill({ tone = "grey", children }: { tone?: "grey" | "green" | "amber" | "red" | "blue"; children: ReactNode }): JSX.Element {
  return <span className={`w-pill w-pill-${tone}`}>{children}</span>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }): JSX.Element {
  return (
    <div className="w-empty">
      <strong>{title}</strong>
      {children ? <div>{children}</div> : null}
    </div>
  );
}

export function LoadState({ error, retry, what }: { error: string | null; retry: () => void; what: string }): JSX.Element {
  if (!error) return <div className="w-empty" role="status">Loading {what}…</div>;
  return (
    <div className="w-empty" role="alert">
      <strong>We couldn&apos;t load {what}</strong>
      <div>{error}</div>
      <Btn onClick={retry}>Try again</Btn>
    </div>
  );
}

type Notice = { id: number; text: string; bad: boolean };
type Notify = {
  say: (text: string) => void;
  warn: (error: unknown) => void;
  /** Runs an action and shows its error, if any. Resolves to whether it worked. */
  attempt: (action: () => Promise<unknown>, done?: string) => Promise<boolean>;
};

const NoticeContext = createContext<Notify | null>(null);

export function NoticeProvider({ children }: { children: ReactNode }): JSX.Element {
  const [notice, setNotice] = useState<Notice | null>(null);
  const popover = useRef<HTMLDivElement>(null);
  const show = useCallback((text: string, bad: boolean) => setNotice({ id: Date.now(), text, bad }), []);
  useEffect(() => {
    if (!notice) return undefined;
    // Popovers share the top layer with dialogs, so messages stay visible over an open sheet.
    const element = popover.current;
    element?.hidePopover?.();
    element?.showPopover?.();
    const timer = window.setTimeout(() => setNotice(null), notice.bad ? 8000 : 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);
  const value = useMemo<Notify>(() => {
    const warn = (error: unknown): void => show(error instanceof Error ? error.message : "Something went wrong. Please try again.", true);
    return {
      say: (text) => show(text, false),
      warn,
      attempt: async (action, done) => {
        try {
          await action();
          if (done) show(done, false);
          return true;
        } catch (error) {
          warn(error);
          return false;
        }
      }
    };
  }, [show]);
  return (
    <NoticeContext.Provider value={value}>
      {children}
      {notice ? (
        <div ref={popover} popover="manual" className={`w-notice ${notice.bad ? "w-notice-bad" : ""}`} role={notice.bad ? "alert" : "status"}>
          {notice.text}
        </div>
      ) : null}
    </NoticeContext.Provider>
  );
}

export function useNotice(): Notify {
  const value = useContext(NoticeContext);
  if (!value) throw new Error("useNotice needs a NoticeProvider");
  return value;
}
