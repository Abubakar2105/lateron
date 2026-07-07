"use client"

import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion";
import PromptInput from "@/components/prompt-input";
import React, { memo, useState } from "react";
import { formatDistanceToNow } from "date-fns"
import Header from "./header";
import { useCreateProject, useGetProjects } from "@/features/use-project";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { Spinner } from "@/components/ui/spinner";
import { ProjectType } from "@/types/projects";
import { useRouter } from "next/navigation";
import { FolderOpenIcon } from "lucide-react";

const Landing = () => {
    const { user } = useKindeBrowserClient();
    const [promptText, setPromptText] = useState<string>("")
    const userId = user?.id;

    const { data: projects, isLoading, isError } = useGetProjects(userId);
    const { mutate, isPending } = useCreateProject()
    const router = useRouter();

    const suggestions = [
        {
            label: "Finance Tracker",
            icon: "A",
            value: "Finance app statistics screen. Current balance at top with dollar amount, bar chart showing spending over months (Oct-Mar) with month selector pills below, transaction list with app icons, amounts, and categories. Bottom navigation bar. Mobile app, single screen. Style: Light mode, bold and colorful. Dark gray/almost black background, no gradients, chunky rounded cards, playful but professional, modern sans-serif typography, Gen Z fintech vibe. Fun and fresh, not corporate."
        },
        {
            label: "Fitness Activity",
            icon: "B",
            value: "Fitness tracking dashboard. Daily steps progress ring, calories burned, workout summary cards, weekly activity chart, heart rate widget, and goal completion badges. Bottom navigation with Home, Activity, Progress, Profile. Mobile app, single screen. Style: Dark mode, neon accent colors, rounded cards, sporty and energetic, Apple Fitness inspired but more playful."
        },
        {
            label: "Food Delivery",
            icon: "C",
            value: "Food delivery home screen. Search bar at top, promotional banner, cuisine category chips, nearby restaurants with ratings and delivery times, floating cart button. Mobile app, single screen. Style: Vibrant orange and cream palette, rounded cards, modern illustrations, friendly and appetizing."
        },
        {
            label: "Travel Planner",
            icon: "D",
            value: "Travel booking dashboard. Upcoming trip card with destination image, flight details, itinerary timeline, hotel booking section, and explore recommendations. Mobile app, single screen. Style: Premium dark theme, large destination photography, glassmorphism cards, elegant typography."
        },
        {
            label: "Music Streaming",
            icon: "E",
            value: "Music streaming app home screen. Recently played carousel, trending playlists, favorite artists grid, mini-player docked at bottom, search and library tabs. Mobile app, single screen. Style: Dark mode, vibrant album artwork, Spotify-inspired but cleaner, modern rounded UI."
        },
        {
            label: "Recipe Finder",
            icon: "F",
            value: "Recipe discovery app. Search bar, featured recipe hero card, cuisine filters, recipe grid with photos, cooking time badges, saved recipes section. Bottom navigation. Mobile app, single screen. Style: Warm earthy colors, clean cards, food photography focus, modern and inviting."
        },
    ]

    const handleSuggestionClick = (val: string) => {
        setPromptText(val)
    }

    const handleSubmit = (text: string) => {
        if (!text.trim()) return;
        
        // Store prompt in sessionStorage so canvas can pick it up
        sessionStorage.setItem("pendingPrompt", text);
        
        mutate(text, {
            onSuccess: (data) => {
                if (data?.id) {
                    router.push(`/project/${data.id}`);
                }
            }
        });
    }

    return (
        <div className="min-h-screen w-full bg-[#0a0a0a]">
            <div className="flex flex-col">
                <Header />

                <div className="relative pt-24 pb-20">
                    <div className="absolute inset-0 pointer-events-none"
                        style={{
                            backgroundImage: `linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)`,
                            backgroundSize: '64px 64px'
                        }}
                    />

                    <div className="relative z-10 max-w-5xl mx-auto px-6 flex flex-col items-center">
                        <div className="text-center max-w-3xl">
                            <h1 className="text-[40px] sm:text-[52px] lg:text-[60px] font-semibold tracking-tight text-[#f5f5f5] leading-[1.08]">
                                Design mobile apps
                                <br />
                                <span className="text-[#525252]">in minutes</span>
                            </h1>
                        </div>

                        {/* Prompt Input Section - The Hero */}
                        <div className="mt-12 w-full max-w-2xl">
                            <PromptInput
                                className="border-[#222222] focus-within:border-[#555555]"
                                promptText={promptText}
                                setPromptText={setPromptText}
                                isLoading={isPending}
                                onSubmit={handleSubmit}
                            />

                            <div className="mt-4 flex flex-wrap justify-center gap-2">
                                <Suggestions>
                                    {suggestions.map((s) => (
                                        <Suggestion
                                            key={s.label}
                                            suggestion={s.label}
                                            className="group text-xs h-7 px-3 bg-[#111111] border border-[#222222] hover:border-[#555555] hover:bg-[#1a1a1a] text-[#737373] hover:text-[#e5e5e5] transition-all cursor-pointer rounded-md active:scale-[0.97]"
                                            onClick={() => handleSuggestionClick(s.value)}
                                        >
                                            <span className="text-[#444444] font-mono mr-2 group-hover:text-[#888888] transition-colors">{s.icon}</span>
                                            <span>{s.label}</span>
                                        </Suggestion>
                                    ))}
                                </Suggestions>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="py-16">
                    <div className="max-w-3xl mx-auto px-6">
                        <div className="flex items-center justify-between mb-8">
                            {userId && (
                                <div>
                                    <h1 className="text-lg font-semibold text-[#f5f5f5]">Recent Projects
                                    </h1>
                                    {isLoading ? (
                                        <div className="flex items-center justify-center py-2">
                                            <Spinner className="size-10" />
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 mt-3">
                                            {projects?.map((project: ProjectType) => (
                                                <ProjectCard
                                                    key={project.id}
                                                    project={project}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                            {isError && <p className="text-red-500">Failed to load projects</p>}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

const ProjectCard = memo(({ project }: { project: ProjectType }) => {
    const router = useRouter();
    const createdAtDate = new Date(project.createdAt)
    const timeAgo = formatDistanceToNow(createdAtDate, { addSuffix: true })
    const thumbnail = project.thumbnail || null;

    const onRoute = () => {
        router.push(`/project/${project.id}`)
    };
    
    return <div
        role="button"
        className="w-full flex flex-col border rounded-xl cursor-pointer hover:shadow-md overflow-hidden"
        onClick={onRoute}
    >
        <div className="h-40 bg-[#eee] relative overflow-hidden flex items-center justify-center">
            {thumbnail ? (
                <img src={thumbnail}
                    className="w-full h-full object-cover object-left scale-110"
                />
            ) : (
                <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                    <FolderOpenIcon />
                </div>
            )}
        </div>
        <div className="p-4 flex flex-col">
            <h3 className="font-semibold text-sm truncate w-full mb-1 line-clamp-1">
                {project.name}
            </h3>
            <p className="text-xs text-muted-foreground">{timeAgo}</p>
        </div>
    </div>
})

export default Landing