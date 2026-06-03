import { Worker, Job } from "bullmq";
import { WorkflowEngine } from "../services/WorkflowEngine";
import dotenv from "dotenv";

dotenv.config();

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

export function startWorkflowWorker() {
  try {
    const worker = new Worker(
      "WorkflowQueue",
      async (job: Job) => {
        const { leadId, workflowId, stepIndex } = job.data;
        console.log(`[WorkflowWorker] Consuming job count: ${job.id}. Processing step ${stepIndex} for lead ${leadId}`);
        await WorkflowEngine.executeStep(leadId, workflowId, stepIndex);
      },
      {
        connection: { url: REDIS_URL },
        concurrency: 2
      }
    );

    worker.on("completed", (job) => {
      console.log(`[WorkflowWorker] Task completed successfully for job ${job.id}`);
    });

    worker.on("failed", (job, err) => {
      console.error(`[WorkflowWorker] System job failed for ${job?.id}:`, err.message);
    });

    console.log("[WorkflowWorker] Real-time BullMQ Workflow worker successfully launched.");
    return worker;
  } catch (err: any) {
    console.warn("[WorkflowWorker] Cannot start BullMQ workflow worker. Relying on default DB runner:", err.message);
    return null;
  }
}
