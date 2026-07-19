"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { Plus } from "lucide-react";
import { useGetProjects, useCreateProject } from "@/features/project/api/use-project";
import { useRenameProject, useDeleteProject } from "@/features/project/api/use-project-id";
import ProjectCard from "@/features/project/components/project-card";
import NewProjectCard from "@/features/project/components/new-project-card";
import CreateProjectModal from "@/features/project/components/create-project-modal";
import { SkeletonGrid } from "@/features/project/components/skeleton-cards";
import { claimPendingPrompt, setProjectDraft } from "@/features/project/lib/pending-prompt";
import { claimPendingPlan } from "@/features/credits/lib/pending-plan";
import { trackEvent } from "@/lib/umami";

interface Project { id: string; name: string; createdAt: string; thumbnail: string | null; screenCount: number }

export default function ProjectsPage() {
  const router = useRouter();
  const { data: projects = [], isLoading, isError, refetch } = useGetProjects();
  const createProject = useCreateProject();
  const renameProject = useRenameProject();
  const deleteProject = useDeleteProject();

  const [renamingId,      setRenamingId]      = useState<string | null>(null);
  const [modalOpen,       setModalOpen]       = useState(false);
  const [newProjectName,  setNewProjectName]  = useState("");

  const openModal = useCallback(() => {
    setNewProjectName("");
    setModalOpen(true);
  }, []);

  const handleCreate = useCallback(() => {
    if (!newProjectName.trim()) return;
    createProject.mutate(
      { name: newProjectName.trim() },
      { onSuccess: () => { setModalOpen(false); setNewProjectName(""); } }
    );
  }, [newProjectName, createProject]);

  const handleRename = useCallback((id: string, name: string) => {
    renameProject.mutate({ id, name }, { onSuccess: () => setRenamingId(null) });
  }, [renameProject]);

  const handleDelete = useCallback((id: string) => {
    deleteProject.mutate({ id });
  }, [deleteProject]);

  // Stable, id-based callbacks so ProjectCard's memo stays effective — otherwise
  // fresh inline closures here re-render the whole grid on every keystroke in
  // the create-modal input.
  const handleOpen = useCallback((id: string) => {
    router.push(`/project/${id}`);
  }, [router]);

  const handleRenameStart = useCallback((id: string) => setRenamingId(id), []);
  const handleRenameCancel = useCallback(() => setRenamingId(null), []);

  // ── Claim a landing-page prompt after login ────────────────────────────────
  // A visitor who typed a prompt on the landing page and hit Generate was sent
  // through login and back here. Claim that pending prompt once: ensure the DB
  // user exists, create a project named from the prompt, stash the prompt as a
  // project-scoped draft (the ChatPanel prefills its input from it), and open
  // the project. Claim semantics in the helper prevent a double-create on
  // refresh/StrictMode double-mount; the ref guards the in-flight window.
  const claimingRef = useRef(false);
  useEffect(() => {
    if (claimingRef.current) return;

    // A visitor who clicked a landing pricing button ("Get started with
    // Pro/Ultimate") was sent through signup with that plan stashed. Claim it
    // and go straight to Polar checkout — this is the paid intent they
    // expressed, so it takes priority over any pending prompt. Claim semantics
    // clear it, so a refresh can't re-trigger checkout.
    const plan = claimPendingPlan();

    // The arrival signal for the whole funnel: fired once when a visitor
    // actually lands on the dashboard. Compare its count against the landing
    // click events — if clicks fire but this doesn't, they dropped at the Kinde
    // signup wall (never made it back). `intent` records what carried them
    // here: a plan (headed to checkout), a prompt, or neither.
    trackEvent("dashboard-arrival", {
      intent: plan ? "plan" : "other",
      ...(plan ? { plan } : {}),
    });

    if (plan) {
      claimingRef.current = true;
      trackEvent("checkout-redirect", { plan });
      window.location.href = `/api/checkout?plan=${plan}`;
      return;
    }

    const pending = claimPendingPrompt();
    if (!pending) return;
    claimingRef.current = true;

    (async () => {
      try {
        // Project creation needs the local User row, which /api/auth/success
        // creates at login; POST /api/project also upserts it lazily via
        // getDbUserId, so no explicit sync is needed here.
        const name = pending.slice(0, 60);
        const res = await axios.post("/api/project", { name });
        const projectId = res.data?.data?.id;
        if (!projectId) throw new Error("no project id");
        setProjectDraft(projectId, pending);
        router.replace(`/project/${projectId}`);
      } catch {
        // Non-fatal: leave them on the dashboard. The prompt was already
        // claimed (cleared), so they just retype — acceptable for this edge.
        claimingRef.current = false;
      }
    })();
  }, [router]);

  return (
    <div className="min-h-screen bg-[#020202] text-[#FAFAFA] font-sans antialiased p-6 sm:p-12">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* ── Minimal Header ── */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#5C5C5C] mb-2.5">
              [ <span className="text-[#FFB800]">01</span> / DASHBOARD.PROJECTS ]
            </div>
            <h1 className="font-sans font-medium text-[clamp(24px,3vw,36px)] leading-none tracking-[-0.03em] text-[#FAFAFA]">
              Projects
            </h1>
            {!isLoading && (
              <p className="text-[13px] text-[#A8A8A8] leading-[1.5] mt-2">
                Monitor your workspace configurations and active project directories.
              </p>
            )}
          </div>
          <button
            onClick={openModal}
            className="font-sans text-[13px] font-semibold px-5 py-[9px] rounded-full border-none cursor-pointer transition-all hover:-translate-y-0.5 bg-[#FFB800] text-[#0A0A0A] flex items-center justify-center gap-1.5"
          >
            Create Project <Plus className="size-3.5" />
          </button>
        </div>

        {/* ── Grid Canvas ── */}
        {isLoading ? (
          <SkeletonGrid count={6} />
        ) : isError ? (
          <div className="border border-red-500/20 bg-red-500/5 rounded-xl p-8 text-center space-y-3">
            <p className="text-[13px] text-[#FAFAFA]">Couldn&apos;t load your projects.</p>
            <p className="text-[12px] text-[#A8A8A8]">Check your connection and try again.</p>
            <button
              onClick={() => refetch()}
              className="text-[12px] font-semibold px-4 py-2 rounded-full bg-[#FFB800] text-[#0A0A0A] cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-[18px] pt-2">
            <NewProjectCard onClick={openModal} />

            {(projects as Project[]).map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                isRenaming={renamingId === project.id}
                onOpen={handleOpen}
                onRenameStart={handleRenameStart}
                onRenameSave={handleRename}
                onRenameCancel={handleRenameCancel}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>

      <CreateProjectModal
        open={modalOpen}
        value={newProjectName}
        isPending={createProject.isPending}
        onChange={setNewProjectName}
        onSubmit={handleCreate}
        onClose={() => { setModalOpen(false); setNewProjectName(""); }}
      />
    </div>
  );
}