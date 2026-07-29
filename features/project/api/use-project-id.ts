import { useMutation, useQuery,useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { toast } from "sonner";

export const useGetProjectById = (projectId: string) => {
  return useQuery({
    queryKey: ["project", projectId],
    queryFn: async () => {
      const res = await axios.get(`/api/project/${projectId}`);
      return res.data;
    },
    enabled: !!projectId,
    // The project route seeds this cache from a server-side fetch (see
    // canvas-shell.tsx). A staleTime keeps that seed from triggering an
    // immediate duplicate GET on mount — the whole point of the H2 fix.
    staleTime: 60_000,
  });
};

interface ProjectMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  isError: boolean;
  frameId?: string | null;
}

export const useGetProjectMessages = (projectId: string) => {
  return useQuery({
    queryKey: ["project", projectId, "messages"],
    queryFn: async () => {
      const res = await axios.get<{ messages: ProjectMessage[] }>(
        `/api/project/${projectId}/messages`
      );
      return res.data.messages ?? [];
    },
    enabled: !!projectId,
    retry: (failureCount, error) =>
      !(axios.isAxiosError(error) && error.response?.status === 404) && failureCount < 1,
    // Seeded from the server payload by canvas-shell.tsx; hold it fresh briefly
    // so the canvas mount doesn't re-fetch history it already has.
    staleTime: 60_000,
  });
};

export const useRenameProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) =>
      await axios.patch(`/api/project/${id}`, { name }).then((res) => res.data),
    onSuccess: (data, variable) => {
      // Patch the single-project cache…
      queryClient.setQueryData<{ name: string }>(["project", variable.id], (old) =>
        old ? { ...old, name: variable.name } : old
      );
      // …and keep the dashboard list in sync (was showing a stale name).
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Project renamed");
    },
    onError: () => {
      toast.error("Failed to rename project");
    },
  });
};

export const useDeleteProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string }) =>
      await axios.delete(`/api/project/${id}`).then((res) => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Project deleted");
    },
    onError: () => {
      toast.error("Failed to delete project");
    },
  });
};