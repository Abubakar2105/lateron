// src/inngest/functions.ts
import { inngest } from "../client";

export const processTask = inngest.createFunction(
  { id: "process-task" },
  { event: "test/hello.world" },
  async ({ event, step }) => {

    await step.sleep("wait-a-moment", "1s");

    return { message: `Task ${event.data.email}!`};
  }
);