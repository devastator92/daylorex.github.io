import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';

type Btn = { label: string; value: string; variant?: 'primary' | 'danger' };
export type AskRequest = {
  title: string;
  message?: ReactNode;
  input?: { label: string; value?: string; required?: boolean; placeholder?: string };
  buttons: Btn[];
};
export type AskResult = { value: string | null; input: string };
type Pending = AskRequest & { n: number; resolve: (r: AskResult) => void };
let seq = 0;

let queue: Pending[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Diálogo modal accesible (elemento <dialog> nativo). Devuelve el botón elegido, o null si se cancela con Escape. */
export function ask(req: AskRequest): Promise<AskResult> {
  return new Promise((resolve) => {
    queue = [...queue, { ...req, n: ++seq, resolve }];
    emit();
  });
}

export const confirmAction = async (title: string, message: ReactNode, okLabel: string, danger = false) =>
  (await ask({ title, message, buttons: [{ label: 'Cancelar', value: 'no' }, { label: okLabel, value: 'si', variant: danger ? 'danger' : 'primary' }] })).value === 'si';

export const promptText = async (title: string, label: string, value = '', okLabel = 'Aceptar', message?: ReactNode) => {
  const r = await ask({ title, message, input: { label, value, required: true }, buttons: [{ label: 'Cancelar', value: 'no' }, { label: okLabel, value: 'si', variant: 'primary' }] });
  return r.value === 'si' ? r.input.trim() : null;
};

export function DialogHost() {
  const current = useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => queue[0],
  );
  return current ? <AskDialog key={current.n} req={current} /> : null;
}

function AskDialog({ req }: { req: Pending }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState(req.input?.value ?? '');
  const [error, setError] = useState('');
  const id = useId();

  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    const input = d.querySelector('input');
    if (input) input.select();
    return () => d.close();
  }, []);

  const finish = (value: string | null) => {
    queue = queue.slice(1);
    req.resolve({ value, input: text });
    emit();
  };
  const choose = (b: Btn) => {
    if (b.variant !== 'danger' && b.value !== 'no' && req.input?.required && !text.trim()) {
      setError('Este campo es obligatorio.');
      return;
    }
    finish(b.value);
  };
  const primary = req.buttons.find((b) => b.variant === 'primary');

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-t`}
      aria-describedby={req.message ? `${id}-m` : undefined}
      className="m-auto w-[min(92vw,30rem)] rounded-2xl border border-line bg-surface p-0 text-text shadow-2xl"
      onCancel={(e) => {
        e.preventDefault();
        finish(null);
      }}
    >
      <form
        method="dialog"
        className="flex flex-col gap-4 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (primary) choose(primary);
        }}
      >
        <h2 id={`${id}-t`} className="text-lg font-bold">{req.title}</h2>
        {req.message && <div id={`${id}-m`} className="text-sm text-muted">{req.message}</div>}
        {req.input && (
          <label className="flex flex-col gap-1 text-sm font-semibold">
            {req.input.label}
            <input
              className="field font-normal"
              value={text}
              maxLength={80}
              placeholder={req.input.placeholder}
              aria-invalid={!!error}
              aria-describedby={error ? `${id}-e` : undefined}
              onChange={(e) => {
                setText(e.target.value);
                setError('');
              }}
            />
            {error && <span id={`${id}-e`} className="font-normal text-danger">{error}</span>}
          </label>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          {req.buttons.map((b) => (
            <button
              key={b.value}
              type={b === primary ? 'submit' : 'button'}
              className={b.variant === 'primary' ? 'btn-primary' : b.variant === 'danger' ? 'btn-danger' : 'btn'}
              onClick={(e) => {
                if (b !== primary) {
                  e.preventDefault();
                  choose(b);
                }
              }}
            >
              {b.label}
            </button>
          ))}
        </div>
      </form>
    </dialog>
  );
}
