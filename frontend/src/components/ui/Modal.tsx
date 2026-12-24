"use client";

import { useEffect, useRef, ReactNode, useId } from "react";
import { X } from "lucide-react";

export function Modal({isOpen, onClose, title, children}: {
  isOpen: boolean; onClose: () => void; title: string; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current!;
    if (isOpen) dialog.showModal();
    return () => dialog.close();
  }, [isOpen]);
  return <dialog ref={ref} aria-labelledby={id} onCancel={e => { e.preventDefault(); onClose(); }}
    className="m-auto w-[94%] max-w-lg max-h-[92dvh] rounded-2xl text-gray-900 backdrop:bg-black/50 backdrop:backdrop-blur-sm">
    <div className="flex items-center justify-between p-5 border-b border-gray-100">
      <h2 id={id} className="font-serif text-2xl">{title}</h2>
      <button aria-label="Close" onClick={onClose} className="p-2"><X size={20}/></button>
    </div>
    <div className="p-5">{children}</div>
  </dialog>;
}
