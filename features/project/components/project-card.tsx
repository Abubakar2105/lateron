"use client";

import React, { useState, useEffect, useRef, memo, useCallback } from "react";
import { cn } from "@/lib/utils";
import { ArrowUpRight, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import ProjectThumbnail from "./project-thumbnail";
import InlineRename from "./inline-rename";
import DeleteDialog from "./delete-dialog";

interface Project {
  id: string;
  name: string;
  createdAt: string;
  // Single per-project dashboard preview (canvas snapshot), null until the
  // first generation captures one. `screenCount` drives the "N SCREENS" label.
  thumbnail: string | null;
  screenCount: number;
}

function timeAgo(dateString: string) {
  const s = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
  if (s < 60)       return "Just now";
  if (s < 3600)     return `${Math.floor(s / 60)}m ago`;
  if (s < 86400)    return `${Math.floor(s / 3600)}h ago`;
  if (s < 2592000)  return `${Math.floor(s / 86400)}d ago`;
  if (s < 31536000) return `${Math.floor(s / 2592000)}mo ago`;
  return `${Math.floor(s / 31536000)}y ago`;
}

interface Props {
  project: Project;
  isRenaming: boolean;
  // Callbacks take the project id so the parent can pass STABLE (non-inline)
  // handlers and keep this memo effective. Previously the parent passed fresh
  // inline closures every render, so the whole grid re-rendered on each
  // keystroke in the create-modal input.
  onOpen: (id: string) => void;
  onRenameStart: (id: string) => void;
  onRenameSave: (id: string, name: string) => void;
  onRenameCancel: () => void;
  onDelete: (id: string) => void;
}

const ProjectCard = memo(function ProjectCard({
  project, isRenaming, onOpen, onRenameStart, onRenameSave, onRenameCancel, onDelete,
}: Props) {
  const [menuOpen,   setMenuOpen]   = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const btnRef  = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      if (
        !menuRef.current?.contains(e.target as Node) &&
        !btnRef.current?.contains(e.target as Node)
      ) setMenuOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [menuOpen]);

  const handleMenuToggle = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setMenuOpen((o) => !o);
  }, []);

  const handleRename = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setMenuOpen(false);
    onRenameStart(project.id);
  }, [onRenameStart, project.id]);

  const handleDeleteClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setMenuOpen(false);
    setDeleteOpen(true);
  }, []);

  return (
    <>
      <div
        className={cn(
          "group relative bg-[#18181B] border rounded-lg flex flex-col justify-between overflow-visible transition-colors duration-150",
          isRenaming ? "border-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.1)]" : "border-[#27272A] hover:border-amber-500/50"
        )}
      >
        <div className="relative rounded-t-lg overflow-hidden border-b border-[#27272A]">
          <button
            onClick={() => onOpen(project.id)}
            aria-label={`Open ${project.name}`}
            className="w-full text-left block bg-[#09090B] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-inset"
          >
            <ProjectThumbnail thumbnail={project.thumbnail} />
          </button>

          <div className="absolute top-2 right-2 z-30">
            <button
              ref={btnRef}
              onClick={handleMenuToggle}
              aria-label={`${project.name} options`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className={cn(
                "p-1 rounded bg-[#09090B]/80 border border-[#27272A] text-[#71717A] hover:text-[#FAFAFA] hover:bg-[#09090B] transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500",
                menuOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100"
              )}
            >
              <MoreHorizontal className="size-3.5" />
            </button>

            {menuOpen && (
              <div
                ref={menuRef}
                className="absolute top-full right-0 mt-1 w-32 py-1 bg-[#18181B] border border-[#27272A] rounded  z-50"
              >
                <button
                  onClick={handleRename}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] text-[#A1A1AA] hover:text-amber-500 hover:bg-[#27272A]/50 transition-colors text-left cursor-pointer"
                >
                  <Pencil className="size-3 text-[#71717A]" /> Rename
                </button>
                <div className="mx-2 my-1 h-px bg-[#27272A]" />
                <button
                  onClick={handleDeleteClick}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] text-red-400 hover:bg-red-500/10 transition-colors text-left cursor-pointer"
                >
                  <Trash2 className="size-3" /> Delete
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="p-4 space-y-3.5 flex-1">
          {isRenaming ? (
            <InlineRename
              initialValue={project.name}
              onSave={(name) => onRenameSave(project.id, name)}
              onCancel={onRenameCancel}
            />
          ) : (
            <div>
              <h3 className="text-sm font-medium text-[#E4E4E7] group-hover:text-white truncate leading-tight">
                {project.name}
              </h3>
              <p className="text-[10px] font-mono text-[#52525B] tracking-wide mt-1 uppercase">
                {project.screenCount} {project.screenCount === 1 ? "SCREEN" : "SCREENS"} · {timeAgo(project.createdAt)}
              </p>
            </div>
          )}
        </div>

        <div className="p-3 bg-[#202024]/40 border-t border-[#27272A] rounded-b-lg mt-auto">
          <button
            onClick={() => onOpen(project.id)}
            className="w-full py-1.5 rounded text-[11px] font-medium bg-amber-500 text-[#09090B] hover:bg-amber-600 transition-colors flex items-center justify-center gap-1 cursor-pointer active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#18181B]"
          >
            Open Project <ArrowUpRight className="size-3.5" />
          </button>
        </div>
      </div>

      <DeleteDialog
        open={deleteOpen}
        title={`Delete "${project.name}"?`}
        description="This action removes the project cluster and associated assets from memory pipelines permanently."
        confirmLabel="Delete permanently"
        onConfirm={() => { setDeleteOpen(false); onDelete(project.id); }}
        onCancel={() => setDeleteOpen(false)}
      />
    </>
  );
});

export default ProjectCard;