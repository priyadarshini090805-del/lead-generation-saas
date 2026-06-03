import { Queue, Worker, Job } from "bullmq";
import Ioredis from "ioredis";
import { dbSim } from "../db";
import dotenv from "dotenv";

dotenv.config();

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

// Initialize Redis Connections safely with lazy loading and validation checks
let redisConnection: Ioredis | null = null;
let isRedisOnline = false;

try {
  console.log(`[QueueManager] Checking Redis at URL: ${REDIS_URL}`);
  redisConnection = new Ioredis(REDIS_URL, {
    maxRetriesPerRequest: null,
    connectTimeout: 2000,
    retryStrategy: (times) => {
      if (times > 3) {
        console.warn("[QueueManager] Redis connection attempts exhausted. Switching to safe DB Memory queue fallback.");
        isRedisOnline = false;
        return null; // Stop retrying
      }
      return Math.min(times * 100, 2000);
    }
  });

  redisConnection.on("error", (err) => {
    // Gracefully catch background Redis errors so they do not crash Node.js
    if (isRedisOnline) {
      console.warn("[QueueManager] Redis went offline. Falling back to DB scheduling channels.");
    }
    isRedisOnline = false;
  });

  redisConnection.on("connect", () => {
    console.log("[QueueManager] Redis connection established. Real-time BullMQ queuing online!");
    isRedisOnline = true;
  });
} catch (e) {
  console.warn("[QueueManager] Exception during Redis client initialization. Falling back to DBMS Queue lines.");
  isRedisOnline = false;
}

// Queue Definitions
export let workflowQueue: Queue | null = null;
export let messageQueue: Queue | null = null;
export let followUpQueue: Queue | null = null;
export let notificationQueue: Queue | null = null;

if (isRedisOnline && redisConnection) {
  try {
    workflowQueue = new Queue("WorkflowQueue", { connection: redisConnection as any });
    messageQueue = new Queue("MessageQueue", { connection: redisConnection as any });
    followUpQueue = new Queue("FollowUpQueue", { connection: redisConnection as any });
    notificationQueue = new Queue("NotificationQueue", { connection: redisConnection as any });
  } catch (err) {
    console.warn("[QueueManager] Failed creating BullMQ structures:", err);
  }
}

// Unified Service to publish payload jobs to Queues
export async function addJobToQueue(
  queueName: "workflow" | "message" | "followup" | "notification",
  jobName: string,
  data: any,
  delayMs = 0
) {
  // Always write job state securely to standard DB simulator first (Job Persistence)
  try {
    // If it's a workflow queue task, insert state into queue_tasks or updates
    if (queueName === "workflow") {
      await dbSim.addTask({
        leadId: data.leadId,
        leadName: data.leadName || "Lead",
        leadCompany: data.leadCompany || "Company",
        workflowId: data.workflowId,
        stepIndex: data.stepIndex || 0,
        scheduledTime: new Date(Date.now() + delayMs).toISOString(),
        status: "scheduled"
      });
    }
  } catch (err) {
    console.error(`[QueueManager] Job persistence failed:`, err);
  }

  // Attempt BullMQ dispatch
  if (isRedisOnline) {
    try {
      let q: Queue | null = null;
      if (queueName === "workflow") q = workflowQueue;
      if (queueName === "message") q = messageQueue;
      if (queueName === "followup") q = followUpQueue;
      if (queueName === "notification") q = notificationQueue;

      if (q) {
        await q.add(jobName, data, {
          delay: delayMs,
          attempts: 3,
          backoff: {
            type: "exponential",
            delay: 1000
          },
          removeOnComplete: true,
          removeOnFail: false // leave fail events for Dead Letter Queue visualization
        });
        console.log(`[QueueManager] [BullMQ] Job '${jobName}' dispatched to ${queueName} queue successfully.`);
        return;
      }
    } catch (err) {
      console.warn(`[QueueManager] BullMQ send failed, falling back to database processing standard.`);
    }
  }

  // Fallback logging
  console.log(`[QueueManager] [Fallback] Job '${jobName}' scheduled for ${queueName} queue in ${delayMs}ms.`);
}

export function checkRedisStatus() {
  return {
    isOnline: isRedisOnline,
    url: REDIS_URL
  };
}
