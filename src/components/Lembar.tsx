import { useEffect, useRef, type ReactNode } from "react";
import { Plus } from "lucide-react";

type Props = { buka: boolean; onBuka: () => void; onTutup: () => void; label: string; children: ReactNode };

/** Tombol melayang + lembar isian: muncul dari bawah di HP, di tengah pada layar lebar. */
export default function Lembar({ buka, onBuka, onTutup, label, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (buka && d && !d.open) d.showModal();
    if (!buka && d?.open) d.close();
  }, [buka]);
  return (<>
    <button type="button" className="tombol fixed bottom-20 right-4 z-10 flex items-center gap-2 shadow-lg md:bottom-6 md:right-6" onClick={onBuka}><Plus size={20} />{label}</button>
    <dialog ref={ref} onClose={onTutup} aria-label={label} className="mx-auto mb-0 max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-kertas p-0 text-inherit backdrop:bg-black/40 sm:mb-auto sm:rounded-2xl">
      <div className="flex justify-end px-3 pt-2"><button type="button" className="min-h-11 px-2 underline" onClick={onTutup}>Tutup</button></div>
      <div className="px-4 pb-6">{children}</div>
    </dialog>
  </>);
}
