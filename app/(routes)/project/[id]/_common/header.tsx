"use client";

import { Pencil, Check, Loader2 } from "lucide-react";
import React, { useState, useRef, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { useRenameProject } from "@/features/project/api/use-project-id";
import Link from "next/link";

interface HeaderProps {
  projectId: string;
  projectName?: string;
}

const Header: React.FC<HeaderProps> = ({ projectId, projectName: initialName }) => {
  const renameProject = useRenameProject();

  const [name, setName] = useState(initialName || "Untitled Project");
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(name);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync name when parent provides updated name
  useEffect(() => {
    if (initialName && initialName !== name) {
      setName(initialName);
    }
  }, [initialName]); // eslint-disable-line react-hooks/exhaustive-deps

  const startEditing = useCallback(() => {
    setEditValue(name);
    setIsEditing(true);
  }, [name]);

  const commitEdit = useCallback(() => {
    const trimmed = editValue.trim();
    const finalName = trimmed || "Untitled Project";

    if (finalName === name) {
      setIsEditing(false);
      return;
    }

    // Optimistically update local state
    setName(finalName);
    setIsEditing(false);
    
    // Send to server
    renameProject.mutate({ id: projectId, name: finalName });
  }, [editValue, name, projectId, renameProject]);

  const cancelEdit = useCallback(() => {
    setIsEditing(false);
    setEditValue(name);
  }, [name]);

  // Auto-focus and select input when editing starts
  useEffect(() => {
    if (!isEditing) return;
    
    // Small delay to ensure DOM is ready
    const timer = setTimeout(() => {
      const input = inputRef.current;
      if (input) {
        input.focus();
        input.select();
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [isEditing]);

  // Handle keyboard shortcuts
  useEffect(() => {
    if (!isEditing) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        commitEdit();
      }
      if (e.key === "Escape") {
        e.preventDefault();
        cancelEdit();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isEditing, commitEdit, cancelEdit]);

  const isMutating = renameProject.isPending;

  return (
    <div className="sticky top-0 z-50">
      <header className="border-b border-[#2A2A2A] bg-[rgba(10,10,10,0.8)] backdrop-blur-md">
        <div className="flex items-center justify-between px-4 sm:px-6 h-12">
          {/* Left: Logo */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Link href="/dashboard" className="flex items-center gap-2.5 font-semibold text-[15px] tracking-[-0.01em]">
              <div className="w-6 h-6 bg-[#FFB800] rounded-md grid place-items-center font-mono font-bold text-[13px] text-[#0A0A0A]">
                L
              </div>
              <span className="text-[#FAFAFA] hidden sm:inline">Lateron<span className="text-[#FFB800]"> . </span>AI</span>
            </Link>
          </div>

          {/* Center: Project Name */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            {isEditing ? (
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onBlur={commitEdit}
                  disabled={isMutating}
                  spellCheck={false}
                  maxLength={100}
                  className="bg-[#000000] border border-[#2A2A2A] rounded-lg px-3 py-1.5 text-[13px] font-medium text-[#FAFAFA] text-center outline-none focus:border-[#FFB800] transition-colors w-48 sm:w-64 placeholder:text-[#5C5C5C] disabled:opacity-60"
                  placeholder="Project name…"
                />
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault(); // Prevent blur from firing first
                    commitEdit();
                  }}
                  disabled={isMutating}
                  className="size-7 rounded-lg flex items-center justify-center text-[#0A0A0A] bg-[#FFB800] hover:bg-[#FFB800]/90 transition-all cursor-pointer active:scale-[0.95] shrink-0 disabled:opacity-60 disabled:cursor-not-allowed"
                  aria-label="Confirm rename"
                >
                  {isMutating ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Check className="size-3.5" />
                  )}
                </button>
              </div>
            ) : (
              <div
                className="group flex items-center gap-2 cursor-default py-1.5 px-2.5 -mx-2.5 rounded-lg hover:bg-[rgba(255,255,255,0.03)] transition-colors"
                onDoubleClick={startEditing}
              >
                <p className="max-w-[180px] sm:max-w-[260px] truncate text-[13px] font-medium text-[#A8A8A8] group-hover:text-[#FAFAFA] transition-colors select-none">
                  {name}
                </p>

                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    startEditing();
                  }}
                  className={cn(
                    "size-6 rounded-md flex items-center justify-center transition-all duration-150 shrink-0",
                    "text-[#5C5C5C] bg-[#2A2A2A]/80 border border-[#3A3A3A]/60",
                    "opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100",
                    "hover:bg-[#3A3A3A] hover:text-[#FAFAFA] active:scale-90 cursor-pointer"
                  )}
                  title="Rename project"
                  aria-label="Rename project"
                >
                  <Pencil className="size-3" />
                </button>
              </div>
            )}
          </div>

          {/* Right: Spacer for balance */}
          <div className="min-w-0 flex-1" />
        </div>
      </header>
    </div>
  );
};

export default Header;