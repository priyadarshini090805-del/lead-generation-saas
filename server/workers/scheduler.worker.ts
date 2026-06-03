import { Worker, Job } from "bullmq";
import { SchedulerService } from "../services/SchedulerService";
import dotenv from "dotenv";

dotenv.config();

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

export function startSchedulerWorker() {
  try {
    // Register BullMQ task repeat checks
    const worker = new Worker(
      "FollowUpQueue", // Can double-use this line to manage recurring cron polls
      async (job: Job) => {
        if (job.name === "CronCampaignCheck") {
          console.log("[SchedulerWorker] Running repeated cron checks on campaign channels.");
          await SchedulerService.pollAndProcessTasks();
        }
      },
      {
        connection: { url: REDIS_URL }
      }
    );

    console.log("[SchedulerWorker] Real-time BullMQ repeat/cron worker successfully launched.");
    return worker;
  } catch (err: any) {
    console.warn("[SchedulerWorker] Unable to initialize BullMQ repeat worker; fallback active:", err.message);
    return null;
  }
}
