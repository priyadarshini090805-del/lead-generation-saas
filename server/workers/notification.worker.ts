import { Worker, Job } from "bullmq";
import { NotificationService } from "../services/NotificationService";
import dotenv from "dotenv";

dotenv.config();

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

export function startNotificationWorker() {
  try {
    const worker = new Worker(
      "NotificationQueue",
      async (job: Job) => {
        const { userId, title, message, type, link } = job.data;
        console.log(`[NotificationWorker] Sending outbound alert '${title}' for metadata ID ${userId}`);
        await NotificationService.notify(userId, title, message, type, link);
      },
      {
        connection: { url: REDIS_URL },
        concurrency: 5
      }
    );

    console.log("[NotificationWorker] Real-time BullMQ Notification worker successfully launched.");
    return worker;
  } catch (err: any) {
    console.warn("[NotificationWorker] Unable to initialize BullMQ notification worker:", err.message);
    return null;
  }
}
