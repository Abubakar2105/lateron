import { generateObject, streamText } from "ai";
import { inngest } from "../client";
import { z } from "zod";
import { openrouter } from "@/lib/openrouter";
import { FrameType } from "@/types/projects";
import { ANALYSIS_PROMPT, GENERATION_SYSTEM_PROMPT } from "@/lib/prompt";
import prisma from "@/lib/prisma";
import { BASE_VARIABLES, THEME_LIST } from "@/lib/themes";

const AnalysisSchema = z.object({
    theme: z.string(),
    screens: z.array(z.object({
        id: z.string(),
        name: z.string(),
        purpose: z.string(),
        visualDescription: z.string(),
    })).min(1).max(4)
});

export const generateScreens = inngest.createFunction(
    { id: "generate-ui-screens" },
    { event: "ui/generate.screens" },
    async ({ event, step, publish }) => {
        const { userId, projectId, prompt, frames, theme: existingTheme } = event.data;
        const CHANNEL = `user:${userId}`;
        const isExistingGeneration = Array.isArray(frames) && frames.length > 0;

        await publish({
            channel: CHANNEL,
            topic: "generation.start",
            data: { status: "running", projectId }
        });

        const analysis = await step.run("analyze-and-plan-screens", async () => {
            await publish({
                channel: CHANNEL,
                topic: "analysis.start",
                data: { status: "analyzing", projectId }
            });

            const contextHTML = isExistingGeneration
                ? frames.slice(0, 4).map((frame: FrameType) => frame.htmlContent).join("\n")
                : "";

            const analysisPrompt = isExistingGeneration
                ? `USER REQUEST: ${prompt}\nSELECTED THEME: ${existingTheme}\nCONTEXT HTML: ${contextHTML}`.trim()
                : `USER REQUEST: ${prompt}`;

            const { object } = await generateObject({
                schema: AnalysisSchema,
                model: openrouter.chat("poolside/laguna-xs.2:free"),
                system: ANALYSIS_PROMPT,
                prompt: analysisPrompt
            });

            const themeToUse = isExistingGeneration ? existingTheme : object.theme;

            if (!isExistingGeneration && themeToUse) {
                await prisma.project.update({
                    where: { id: projectId, userId },
                    data: { theme: themeToUse }
                });
            }

            await publish({
                channel: CHANNEL,
                topic: "analysis.complete",
                data: {
                    status: "generating",
                    theme: themeToUse,
                    isEdit: isExistingGeneration,
                    totalScreens: object.screens.length,
                    screens: object.screens,
                    projectId
                }
            });

            return { ...object, themeToUse, isExistingGeneration };
        });

        for (let i = 0; i < analysis.screens.length; i++) {
            const screenPlan = analysis.screens[i];
            const selectedTheme = THEME_LIST.find((t) => t.id === analysis.themeToUse);
            const fullThemeCSS = `${BASE_VARIABLES}\n${selectedTheme?.style || ""}`;

            await step.run(`generated-screen-${i}`, async () => {
                await publish({
                    channel: CHANNEL,
                    topic: "frame.streaming",
                    data: {
                        status: "streaming",
                        screenId: screenPlan.id,
                        screenName: screenPlan.name,
                        projectId,
                        html: "",
                        progress: 0.05,
                    }
                });

                const result = streamText({
                    model: openrouter.chat("poolside/laguna-xs.2:free"),
                    system: GENERATION_SYSTEM_PROMPT,
                    prompt: `
- Screen ${i + 1}/${analysis.screens.length}
- Screen ID: ${screenPlan.id}
- Screen Name: ${screenPlan.name}
- Screen Purpose: ${screenPlan.purpose}

VISUAL DESCRIPTION: ${screenPlan.visualDescription}
THEME STYLE: ${fullThemeCSS}

CRITICAL: Generate ONLY raw HTML markup. Use Tailwind classes. Use theme CSS variables for colors.
All content inside single root <div>. No overflow on root. Output raw HTML starting with <div>.
                    `.trim(),
                });

                let accumulatedHtml = "";
                let chunkCount = 0;

                for await (const chunk of result.textStream) {
                    accumulatedHtml += chunk;
                    chunkCount++;

                    if (chunkCount % 2 === 0 || accumulatedHtml.length > 300) {
                        let previewHtml = accumulatedHtml;
                        const openDivs = (previewHtml.match(/<div/g) || []).length;
                        const closeDivs = (previewHtml.match(/<\/div>/g) || []).length;
                        for (let j = 0; j < openDivs - closeDivs; j++) {
                            previewHtml += "</div>";
                        }

                        await publish({
                            channel: CHANNEL,
                            topic: "frame.streaming",
                            data: {
                                status: "streaming",
                                screenId: screenPlan.id,
                                screenName: screenPlan.name,
                                projectId,
                                html: previewHtml,
                                progress: Math.min(0.1 + (accumulatedHtml.length / 3000), 0.95),
                            }
                        });
                    }
                }

                let finalHtml = accumulatedHtml;
                const match = finalHtml.match(/<div[\s\S]*<\/div>/);
                finalHtml = match ? match[0] : finalHtml;
                finalHtml = finalHtml.replace(/```/g, "");

                const frame = await prisma.frame.create({
                    data: {
                        projectId,
                        title: screenPlan.name,
                        htmlContent: finalHtml
                    }
                });

                await publish({
                    channel: CHANNEL,
                    topic: "frame.created",
                    data: { frame, screenId: screenPlan.id, projectId }
                });

                return { success: true, frame };
            });
        }

        await publish({
            channel: CHANNEL,
            topic: "generation.complete",
            data: { status: "completed", projectId }
        });
    }
);