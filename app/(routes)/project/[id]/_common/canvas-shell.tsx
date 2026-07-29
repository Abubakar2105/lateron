"use client";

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
  htmlContent: string | null;
  viewport: "web" | "mobile" | null;
  width: number | null;
  height: number | null;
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
  createdAt: string;
  frames: ProjectFrame[];
}

function framesToScreenImages(frames?: ProjectFrame[] | null): ScreenImage[] {
  if (!Array.isArray(frames)) return [];
  return frames.map((frame) => ({
    id: frame.id,
    name: frame.title ?? "Untitled",
    prompt: frame.title ?? "",
    htmlContent: frame.htmlContent ?? "",
    viewport: frame.viewport === "mobile" ? "mobile" : "web",
    width: frame.width ?? (frame.viewport === "mobile" ? 390 : 1440),
    height: frame.height ?? (frame.viewport === "mobile" ? 844 : 900),
    status: "done",
    createdAt: frame.createdAt ? new Date(frame.createdAt) : new Date(0),
    x: frame.x,
    y: frame.y,
    displayW: frame.displayW ?? undefined,
    displayH: frame.displayH ?? undefined,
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
  useState(() => {
    queryClient.setQueryData(["project", projectId], initialProject);
    queryClient.setQueryData(["project", projectId, "messages"], initialMessages);
    return true;
  });

  const { data: project } = useGetProjectById(projectId);
  const updateCreditsFromResponse = useUpdateCreditsFromResponse();
  const resolved = project ?? initialProject;
  const initialImages = useMemo(() => framesToScreenImages(resolved?.frames), [resolved?.frames]);

  if (!resolved) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-[#020202] p-6 text-[#FAFAFA]">
        <div className="w-full max-w-sm rounded-lg border border-[#2A2A2A] bg-black p-8 text-center">
          <div className="mx-auto grid size-10 place-items-center rounded-lg border border-red-500/20 bg-red-500/10"><AlertCircle className="size-5 text-red-400" /></div>
          <h3 className="mt-4 text-[15px] font-medium">Project Not Found</h3>
          <p className="mt-2 text-[13px] leading-relaxed text-[#A8A8A8]">The project could not be located or has been deleted.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-screen w-full flex-col overflow-hidden bg-[#020202] text-[#FAFAFA]">
      <Header projectId={projectId} projectName={resolved.name} />
      <CanvasProvider projectId={projectId} projectName={resolved.name} initialImages={initialImages} onCreditUpdate={updateCreditsFromResponse}>
        <Canvas projectId={projectId} isPending={false} />
      </CanvasProvider>
    </div>
  );
}
