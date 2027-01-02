import { useEffect, useRef, type ReactNode } from "react";
export default function Dialog({ judul, onTutup, children }: { judul: string; onTutup: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} aria-label={judul} onCancel={e => { e.preventDefault(); onTutup(); }} className="mx-auto mb-0 max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-0 text-slate-900 backdrop:bg-black/40 sm:mb-auto sm:rounded-3xl">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-gradient-to-r from-emerald-100 to-sky-100 px-4 py-2">
        <h2 className="text-xl">{judul}</h2>
        <button type="button" className="min-h-11 px-2 underline" onClick={onTutup}>Tutup</button>
      </div>
      <div className="space-y-3 p-4">{children}</div>
    </dialog>
  );
}
