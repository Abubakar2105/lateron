"use client";

/**
 * app/(routes)/project/[id]/_common/canvas-shell.tsx
 *
 * Client shell for the project canvas. The route's page.tsx is now a Server
 * Component that fetches the project + its messages in one ownership-scoped
 * query and passes them here as `initialProject` / `initialMessages`. This shell
 * seeds the React Query cache with that server payload before the canvas mounts,
 * so the interactive canvas hydrates with data on first paint instead of the old
 * spinner → mount → second spinner → fetch waterfall (App H2 + M4).
 */

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useGetProjectById } from "@/features/project/api/use-project-id";
import Header from "./header";
import Canvas from "@/features/canvas/components";
import { CanvasProvider } from "@/features/canvas/context/canvas-context";
import { useUpdateCreditsFromResponse } from "@/features/credits/api/use-credits";
import { AlertCircle } from "lucide-react";
import { ScreenImage } from "@/features/canvas/types/screens";

export interface ProjectFrame {
  id: string;
  title: string | null;
  imageUrl: string;
  x: number;
  y: number;
  displayW?: number | null;
  displayH?: number | null;
  createdAt?: string;
}

export interface ProjectMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  isError: boolean;
  frameId?: string | null;
}

export interface InitialProject {
  id: string;
  name: string;
  thumbnail: string | null;
  createdAt: string;
  frames: ProjectFrame[];
}

// Map persisted DB frames into the canvas's ScreenImage shape.
function framesToScreenImages(frames?: ProjectFrame[] | null): ScreenImage[] {
  if (!Array.isArray(frames)) return [];
  return frames.map((f) => ({
    id: f.id,
    name: f.title ?? "Untitled",
    prompt: f.title ?? "",
    imageUrl: f.imageUrl,
    status: "done",
    createdAt: f.createdAt ? new Date(f.createdAt) : new Date(0),
    x: f.x,
    y: f.y,
    displayW: f.displayW ?? undefined,
    displayH: f.displayH ?? undefined,
  }));
}

export default function ProjectCanvasShell({
  projectId,
  initialProject,
  initialMessages,
}: {
  projectId: string;
  initialProject: InitialProject;
  initialMessages: ProjectMessage[];
}) {
  const queryClient = useQueryClient();

  // Seed the React Query cache with the server-fetched payload exactly once,
  // before any child observer (useGetProjectById here, useGetProjectMessages
  // inside CanvasProvider) subscribes. The useState initializer runs a single
  // time per mount on both the SSR pass and the client hydration pass, so the
  // canvas reads data straight from cache — no mount-time fetch or spinner. The
  // hooks carry a staleTime so this seed doesn't trigger an immediate refetch.
  useState(() => {
    queryClient.setQueryData(["project", projectId], initialProject);
    queryClient.setQueryData(["project", projectId, "messages"], initialMessages);
    return true;
  });

  const { data: project } = useGetProjectById(projectId);
  const updateCreditsFromResponse = useUpdateCreditsFromResponse();

  const resolved = project ?? initialProject;

  const initialImages = useMemo(
    () => framesToScreenImages(resolved?.frames),
    [resolved?.frames]
  );

  // The server component already verified ownership and existence before
  // rendering this shell, so this guard is a defensive fallback only.
  if (!resolved) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-[#020202] text-[#FAFAFA] font-sans antialiased p-6">
        <div className="bg-[#000000] border border-[#2A2A2A] rounded-2xl p-8 max-w-sm w-full text-center space-y-4">
          <div className="mx-auto size-10 bg-red-500/10 border border-red-500/20 rounded-xl grid place-items-center">
            <AlertCircle className="size-5 text-red-400" />
          </div>
          <div>
            <h3 className="text-[15px] font-medium text-[#FAFAFA] tracking-[-0.01em]">Project Not Found</h3>
            <p className="text-[13px] text-[#A8A8A8] mt-2 leading-[1.5]">
              The project you are trying to access could not be located or has been deleted.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-full flex flex-col overflow-hidden bg-[#020202] text-[#FAFAFA] font-sans antialiased">
      <Header projectId={projectId} projectName={resolved.name} />

      <CanvasProvider
        projectId={projectId}
        projectName={resolved.name}
        initialImages={initialImages}
        // Hydrate TanStack credits cache from the generate API response body
        // — avoids a second GET /api/user/credits after every generation
        onCreditUpdate={updateCreditsFromResponse}
      >
        <Canvas projectId={projectId} isPending={false} hasThumbnail={!!resolved.thumbnail} />
      </CanvasProvider>
    </div>
  );
}
