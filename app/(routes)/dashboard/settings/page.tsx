"use client";

import React, { useState, useEffect } from "react";
import { Loader2, LogOut, Trash2, User, Check } from "lucide-react";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { LogoutLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { toast } from "sonner";
import { useUser, userKeys } from "@/features/user/api/use-user";

async function patchName(name: string) {
  const res = await axios.patch("/api/user", { name });
  return res.data;
}

// ─── Account section ──────────────────────────────────────────────────────────

function AccountSection() {
  const queryClient = useQueryClient();

  const { data: user, isLoading } = useUser();

  const [name, setName] = useState("");
  const [isDirty, setIsDirty] = useState(false);

  // Sync once DB data arrives
  useEffect(() => {
  
    
    if (user?.name && !isDirty) {
      setName(user.name);
    } else if (!user?.name && !name) {
      setName("User");
    }
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const mutation = useMutation({
    mutationFn: patchName,
    onSuccess: (data) => {
      queryClient.setQueryData(userKeys.profile(), (old: any) => ({
        ...old,
        name: data.user.name,
      }));
      setIsDirty(false);
      toast.success("Name updated");
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.error ?? "Failed to update name");
    },
  });

  const handleSave = () => {
    if (!isDirty || !name.trim()) return;
    mutation.mutate(name.trim());
  };

  const handleCancel = () => {
    setName(user?.name || "User");
    setIsDirty(false);
  };

  // Safely calculate initials
  const initials = name
    ? name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()
    : user?.email?.[0]?.toUpperCase() ?? "U";

  return (
    <div className="space-y-6">
      {/* Avatar + info row */}
      <div className="flex items-center gap-4 pb-6 border-b border-[#2A2A2A]">
        <div className="h-14 w-14 rounded-xl bg-[#1C1C1C] border border-[#2A2A2A] flex items-center justify-center shrink-0 text-[14px] font-bold text-[#FAFAFA] font-mono">
          {isLoading ? <User className="size-6 text-[#5C5C5C]" /> : initials}
        </div>
        <div>
          {isLoading ? (
            <div className="space-y-2">
              <div className="h-4 w-28 bg-[#2A2A2A] rounded-md animate-pulse" />
              <div className="h-3 w-36 bg-[#2A2A2A]/60 rounded-md animate-pulse" />
            </div>
          ) : (
            <>
              <p className="text-[14px] font-semibold text-[#FAFAFA]">{name || "No name set"}</p>
              <p className="text-[12px] text-[#5C5C5C] mt-0.5 font-mono">{user?.email || "—"}</p>
            </>
          )}
        </div>
      </div>

      {/* Fields */}
      <div className="space-y-5">
        <div>
          <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C5C5C] mb-2.5">
            // display name
          </label>
          <input
            type="text"
            value={name}
            maxLength={64}
            disabled={isLoading || mutation.isPending}
            onChange={(e) => {
              const val = e.target.value;
              setName(val);
              setIsDirty(val.trim() !== (user?.name || "").trim());
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSave();
            }}
            className="w-full px-4 py-2.5 bg-[#020202] border border-[#2A2A2A] rounded-lg text-[13px] text-[#FAFAFA] outline-none focus:border-[#FFB800] transition-colors placeholder:text-[#5C5C5C] disabled:opacity-50 font-sans"
            placeholder="Your display name"
          />
          <p className="text-[10px] text-[#5C5C5C] mt-1.5 ml-0.5 font-mono">
            {name.length}/64
          </p>
        </div>

        <div>
          <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C5C5C] mb-2.5">
            // email address
          </label>
          <div className="w-full px-4 py-2.5 bg-[#020202]/50 border border-[#2A2A2A]/50 rounded-lg text-[13px] text-[#5C5C5C] select-none cursor-not-allowed font-mono">
            {user?.email || "—"}
          </div>
          <p className="text-[11px] text-[#5C5C5C] mt-1.5 ml-0.5 font-mono">
            Managed by your login provider.
          </p>
        </div>
      </div>

      {/* Save */}
      <div className="flex items-center gap-3 pt-1">
        <button
          onClick={handleSave}
          disabled={!isDirty || mutation.isPending || !name.trim()}
          className="flex items-center gap-2 bg-[#FFB800] text-[#0A0A0A] text-[13px] font-semibold px-5 py-2.5 rounded-full hover:bg-[#FFB800]/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-[0_4px_16px_-4px_rgba(255,184,0,0.35)] hover:shadow-[0_6px_20px_-4px_rgba(255,184,0,0.5)] hover:-translate-y-0.5 disabled:hover:translate-y-0"
        >
          {mutation.isPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Check className="size-3.5" />
          )}
          Save changes
        </button>

        {isDirty && !mutation.isPending && (
          <button
            onClick={handleCancel}
            className="text-[12px] text-[#5C5C5C] hover:text-[#A8A8A8] transition-colors cursor-pointer bg-transparent border-none"
          >
            Cancel
          </button>
        )}
      </div>

      {/* Danger zone */}
      <div className="pt-6 border-t border-[#2A2A2A] space-y-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#5C5C5C]">
          // danger zone
        </p>

        <div className="flex items-center justify-between py-3 border-b border-[#2A2A2A]/50">
          <div>
            <p className="text-[13px] font-medium text-[#FAFAFA]">Sign out</p>
            <p className="text-[11px] text-[#A8A8A8] mt-0.5">End your current session</p>
          </div>
          <LogoutLink>
            <button className="flex items-center gap-2 text-[12px] font-medium text-[#A8A8A8] bg-[#020202] border border-[#2A2A2A] hover:border-[#3A3A3A] hover:text-[#FAFAFA] px-3.5 py-2 rounded-lg transition-colors cursor-pointer">
              <LogOut className="size-3.5" />
              Sign out
            </button>
          </LogoutLink>
        </div>

        <div className="flex items-center justify-between py-3">
          <div>
            <p className="text-[13px] font-medium text-red-400">Delete account</p>
            <p className="text-[11px] text-[#A8A8A8] mt-0.5">
              Permanently removes all data. Cannot be undone.
            </p>
          </div>
          <button className="flex items-center gap-2 text-[12px] font-medium text-red-400 border border-red-500/20 hover:border-red-500/40 hover:bg-red-500/5 px-3.5 py-2 rounded-lg transition-colors cursor-pointer">
            <Trash2 className="size-3.5" />
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  return (
    <div className="min-h-screen bg-[#020202] text-[#FAFAFA] font-sans antialiased p-6 sm:p-12">
      <div className="max-w-3xl mx-auto space-y-8">
        {/* ── Minimal Header ── */}
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#5C5C5C] mb-2.5">
            [ <span className="text-[#FFB800]">01</span> / DASHBOARD.SETTINGS ]
          </div>
          <h1 className="font-sans font-medium text-[clamp(24px,3vw,36px)] leading-none tracking-[-0.03em] text-[#FAFAFA]">
            Settings
          </h1>
          <p className="text-[13px] text-[#A8A8A8] leading-[1.5] mt-2">
            Manage your account configuration and security preferences.
          </p>
        </div>

        {/* ── Card ── */}
        <div className="bg-[#000000] border border-[#2A2A2A] rounded-2xl p-8 transition-all hover:border-[#3A3A3A]">
          <AccountSection />
        </div>
      </div>
    </div>
  );
}