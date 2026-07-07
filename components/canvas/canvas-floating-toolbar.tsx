"use client";

import { useCanvas } from "@/context/canvas-context";
import React, { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Button } from "../ui/button";
import {
  Code2,
  Pencil,
  Save,
  Copy,
} from "lucide-react";
import PromptInput from "../prompt-input";
import { cn } from "@/lib/utils";
import ThemeSelector from "./theme-selector";
import { Separator } from "../ui/separator";
import { useGenerationById, useUpdateProject } from "@/features/use-project-id";
import { Spinner } from "../ui/spinner";

const CanvasFloatingToolbar = ({
  projectId,
  onOpenHtmlDialog,
}: {
  projectId: string;
  onOpenHtmlDialog: () => void;
}) => {
  const { theme: currentTheme, selectedFrame, editMode, setEditMode } = useCanvas();
  const [promptText, setPromptText] = useState<string>("");
  const { mutate, isPending } = useGenerationById(projectId);
  const update = useUpdateProject(projectId);

  const handleAiGenerate = () => {
    if (!promptText) return;
    mutate(promptText);
  };

  const handleUpdate = () => {
    if (!currentTheme) return;
    update.mutate(currentTheme.id);
  };

  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50">
      <div className="flex items-center gap-2 bg-background border rounded-full px-3 py-2 shadow-xl">
        
        {/* Connected Edit Mode Button */}
        <Button
          variant={editMode ? "default" : "outline"}
          size="sm"
          disabled={!selectedFrame}
          onClick={() => setEditMode(!editMode)}
          className={cn(
            "gap-1.5 transition-colors",
            editMode && "bg-blue-600 hover:bg-blue-700 text-white border-transparent"
          )}
        >
          <Pencil className="size-4" />
          {editMode ? "Editing Mode" : "Edit"}
        </Button>

        <Button
          variant="outline"
          size="sm"
          disabled={!selectedFrame}
          onClick={onOpenHtmlDialog}
          className="gap-1.5"
        >
          <Code2 className="size-4" />
          View Code
        </Button>

        <Button
          variant="outline"
          size="sm"
          disabled={!selectedFrame}
          className="gap-1.5"
        >
          <Copy className="size-4" />
          Copy to Figma
        </Button>

        <Button
          onClick={handleUpdate}
          disabled={update.isPending}
          size="sm"
          className="gap-1.5"
        >
          {update.isPending ? (
            <Spinner />
          ) : (
            <>
              <Save className="size-4" />
              Save
            </>
          )}
        </Button>

      </div>
    </div>
  );
};

export default CanvasFloatingToolbar;