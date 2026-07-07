"use server"

import { openrouter } from "@openrouter/ai-sdk-provider"
import { generateText } from "ai"

export async function generateProjectName(prompt:string) {
    try {
        const {text} = await generateText({
            model: openrouter.chat("poolside/laguna-xs.2:free"),
            system:`You are an AI assistant that generate very short project name based in user's prompt 
            - Keep it under 5 words. 
            - Capitalize words appropriately. 
            - Do not include special characters`,
            prompt:prompt
        })
        return text?.trim() || "Untitled Project"
    } catch (error) {
        console.log(error);
        return "Untitled Project"
    }
}