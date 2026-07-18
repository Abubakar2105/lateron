"use client";

import React, { useState, useEffect, useRef, memo } from "react";

interface Props {
  initialValue: string;
  onSave: (val: string) => void;
  onCancel: () => void;
}

const InlineRename = memo(function InlineRename({ initialValue, onSave, onCancel }: Props) {
  const [value, setValue] = useState(initialValue);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);

  const commit = () => (value.trim() ? onSave(value.trim()) : onCancel());

  return (
    <input
      ref={ref}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
        if (e.key === "Escape") onCancel();
      }}
      onClick={(e) => e.stopPropagation()}
      className="w-full bg-[#09090B] border border-amber-500 rounded px-2 py-1 text-xs text-white outline-none font-medium transition-colors font-mono"
    />
  );
});

export default InlineRename;