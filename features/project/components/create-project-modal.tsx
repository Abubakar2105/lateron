"use client";

import React, { useEffect, useRef, memo } from "react";
import { Loader2, X } from "lucide-react";

interface Props {
  open: boolean;
  value: string;
  isPending: boolean;
  onChange: (v: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

const CreateProjectModal = memo(function CreateProjectModal({
  open, value, isPending, onChange, onSubmit, onClose,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-project-title"
        className="bg-[#18181B] border border-[#27272A] rounded-lg w-full max-w-sm mx-4  flex flex-col justify-between relative overflow-hidden"
      >

        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 id="create-project-title" className="text-base font-semibold text-white">
                Initialize Project Node
              </h3>
              <p className="text-xs text-[#71717A] mt-1 leading-normal">
                Define a configuration name for your environment directory.
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="Close dialog"
              className="p-1 rounded text-[#71717A] hover:text-[#FAFAFA] hover:bg-[#27272A]/50 transition-colors shrink-0 self-start mt-0.5 cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>

          <input
            ref={inputRef}
            type="text"
            placeholder="e.g., Cyberpunk Matte Concept"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") onSubmit();
              if (e.key === "Escape") onClose();
            }}
            className="w-full px-3 py-2 bg-[#09090B] border border-[#27272A] rounded text-xs text-white placeholder:text-[#52525B] outline-none focus:border-amber-500 transition-colors font-medium font-mono"
          />
        </div>

        <div className="p-4 bg-[#202024]/40 border-t border-[#27272A] rounded-b-lg mt-auto flex justify-end gap-2 items-center">
          <button
            onClick={onClose}
            className="px-3 py-2 rounded text-xs font-medium text-[#71717A] hover:text-white transition-colors cursor-pointer"
          >
            Cancel
          </button>
          
          <button
            onClick={onSubmit}
            disabled={isPending || !value.trim()}
            className="py-2 px-4 rounded text-xs font-medium bg-amber-500 text-[#09090B] hover:bg-amber-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.99]"
          >
            {isPending && <Loader2 className="size-3.5 animate-spin text-[#09090B]" />}
            <span>Create Environment</span>
          </button>
        </div>

      </div>
    </div>
  );
});

export default CreateProjectModal;