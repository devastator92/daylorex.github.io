import { useId, useState, type ReactNode } from 'react';

/** Zona para elegir o soltar un archivo. El archivo se lee en el navegador; nada se sube. */
export function FileDrop({ accept, button, children, onFile }: { accept: string; button: string; children?: ReactNode; onFile: (f: File) => void }) {
  const id = useId();
  const [over, setOver] = useState(false);
  return (
    <div
      className={`flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center ${over ? 'border-text bg-surface' : 'border-line-strong'}`}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const f = e.dataTransfer.files[0];
        if (f) onFile(f);
      }}
    >
      <input
        id={id}
        type="file"
        accept={accept}
        className="peer sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = '';
        }}
      />
      <label htmlFor={id} className="btn-primary cursor-pointer peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-text">
        {button}
      </label>
      <div className="text-sm text-muted">{children}</div>
    </div>
  );
}
