import { dbSim } from "../db";
import { WorkflowEngine } from "./WorkflowEngine";
import { NotificationService } from "./NotificationService";

export class SchedulerService {
  private static isRunning = false;
  private static intervalInstance: NodeJS.Timeout | null = null;

  /**
   * Starts the high-frequency polling engine for backup DB queue tasks if BullMQ is disabled or runs as fallback.
   */
  static startPolling() {
    if (this.isRunning) return;
    this.isRunning = true;
    console.log("[SchedulerService] Database cron Scheduler polling started.");

    // Ticks every 5 seconds
    this.intervalInstance = setInterval(async () => {
      try {
        await this.pollAndProcessTasks();
      } catch (err: any) {
        console.error("[SchedulerService] Task poll loop exception:", err.message);
      }
    }, 5000);
  }

  static stopPolling() {
    if (this.intervalInstance) {
      clearInterval(this.intervalInstance);
      this.intervalInstance = null;
    }
    this.isRunning = false;
    console.log("[SchedulerService] Database Scheduler polling stopped.");
  }

  /**
   * Scans and dispatches pending scheduled queue tasks.
   */
  static async pollAndProcessTasks() {
    const tasks = await dbSim.getQueueTasks();
    const now = new Date();

    const tasksToProcess = tasks.filter(
      t => t.status === "scheduled" && new Date(t.scheduledTime) <= now
    );

    for (const task of tasksToProcess) {
      try {
        await dbSim.updateTask(task.id, { status: "processing" });
        console.log(`[SchedulerService] Processing fallback task ${task.id} for lead ${task.leadName}`);

        // Weekend Avoidance Constraint Check
        const currentDay = now.getDay(); // 0 is Sunday, 6 is Saturday
        const isWeekend = currentDay === 0 || currentDay === 6;

        if (isWeekend) {
          // Slide to Monday morning
          const offsetDays = currentDay === 6 ? 2 : 1;
          const mondayMorning = new Date();
          mondayMorning.setDate(mondayMorning.getDate() + offsetDays);
          mondayMorning.setHours(9, 0, 0, 0);

          await dbSim.updateTask(task.id, {
            status: "scheduled",
            scheduledTime: mondayMorning.toISOString()
          });

          await NotificationService.notify(
            "user-admin",
            "Task Rescheduled: Smart Weekend Avoidance",
            `Outbound sequence delay for ${task.leadName} slid to Monday business hours to maintain delivery performance.`,
            "warning"
          );
          continue;
        }

        // Execute task step
        const success = await WorkflowEngine.executeStep(task.leadId, task.workflowId, task.stepIndex);
        
        if (success) {
          await dbSim.updateTask(task.id, { status: "completed" });
        } else {
          throw new Error("Execution outcome reported failure.");
        }

      } catch (err: any) {
        console.error(`[SchedulerService] Error on task ${task.id}:`, err.message);
        
        // Retry logic with exponential index math
        const nextAttempt = task.attemptCount + 1;
        if (nextAttempt >= 3) {
          // Dead Letter Queue Transition (Exceeded retries limit)
          await dbSim.updateTask(task.id, {
            status: "failed",
            failureReason: `Exceeded retries maximum of 3. Root exception: ${err.message || "Unknown error."}`,
            attemptCount: nextAttempt
          });

          await NotificationService.notify(
            "user-admin",
            "Outreach Dispatch Failure (DLQ ALERT)",
            `Task sequence for ${task.leadName} permanently failed after 3 attempts. Transferred to Dead Letter directory.`,
            "error"
          );
        } else {
          // Push time outward
          const retryBackoffMs = Math.pow(2, nextAttempt) * 10000; // Exponential backoff scaling
          const nextScheduledTime = new Date(Date.now() + retryBackoffMs).toISOString();

          await dbSim.updateTask(task.id, {
            status: "scheduled",
            scheduledTime: nextScheduledTime,
            attemptCount: nextAttempt,
            failureReason: `Attempt ${nextAttempt} failed: ${err.message}`
          });

          console.log(`[SchedulerService] Job ${task.id} scheduled for retry in ${retryBackoffMs / 1000}s.`);
        }
      }
    }
  }
}
