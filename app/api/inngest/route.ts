import { serve } from "inngest/next";
import { inngest } from "../../../inngest/client";
import { processTask } from "@/inngest/functions/helloworld";
import { generateScreens } from "@/inngest/functions/generateScreen";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    processTask,
    generateScreens
  ],
});