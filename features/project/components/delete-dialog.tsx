"use client";

import React, { useEffect, useRef } from "react";
import { AlertTriangle, X } from "lucide-react";

interface Props {
  open: boolean;
  title?: string;
  description?: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function DeleteDialog({
  open,
  title = "Delete project?",
  description = "This will permanently remove the project and all its screens. This cannot be undone.",
  confirmLabel = "Delete",
  onConfirm,
  onCancel,
}: Props) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onCancel()}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-desc"
        className="bg-[#18181B] border border-[#27272A] rounded-lg w-full max-w-sm mx-4  flex flex-col justify-between relative overflow-hidden"
      >

        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 rounded bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0 mt-0.5">
                <AlertTriangle className="size-4 text-red-400" />
              </div>
              <div>
                <h3 id="delete-dialog-title" className="text-base font-semibold text-white leading-snug">{title}</h3>
                <p id="delete-dialog-desc" className="text-xs text-[#71717A] mt-1.5 leading-normal">{description}</p>
              </div>
            </div>
            <button
              onClick={onCancel}
              aria-label="Close dialog"
              className="p-1 rounded text-[#71717A] hover:text-[#FAFAFA] hover:bg-[#27272A]/50 transition-colors shrink-0 cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div className="p-4 bg-[#202024]/40 border-t border-[#27272A] rounded-b-lg flex justify-end gap-2 items-center">
          <button
            ref={cancelRef}
            onClick={onCancel}
            className="px-3 py-2 rounded text-xs font-medium text-[#71717A] hover:text-white transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="py-2 px-4 rounded text-xs font-medium bg-red-500 text-white hover:bg-red-600 transition-colors active:scale-[0.99] cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}