import { dbSim } from "../db";
import { NotificationService } from "./NotificationService";
import { addJobToQueue } from "../queues/queue-manager";
import { LeadStatus } from "../../src/types";

export class FollowUpService {
  /**
   * Registers an external response reply from a lead. Automatically pauses active workflow tasks of that lead.
   */
  static async registerIncomingReply(leadId: string, replyBody: string) {
    const leadsList = await dbSim.getLeads();
    const lead = leadsList.find(l => l.id === leadId);
    if (!lead) return;

    // Transition status to Qualified/Response received
    await dbSim.updateLead(lead.id, {
      status: LeadStatus.QUALIFIED,
      notes: [...(lead.notes || []), `RESPONSE DETECTED: "${replyBody}"`]
    });

    // Disable queue tasks (cancel schedules) to prevent double contacting
    const tasks = await dbSim.getQueueTasks();
    const activeTasks = tasks.filter(t => t.leadId === leadId && t.status === "scheduled");
    for (const t of activeTasks) {
      await dbSim.updateTask(t.id, {
        status: "completed", // Complete/retire the task since they replied
        failureReason: "Auto-terminated. Lead successfully responded to campaign."
      });
    }

    await dbSim.logActivity(
      lead.id,
      "system-sequence",
      "Sequence Auto-Pause",
      "Response Detected",
      `Incoming response from ${lead.firstName} detected: "${replyBody}". Intercepted active schedules & paused campaign.`
    );

    await NotificationService.notify(
      lead.assignedTo || "user-admin",
      "Positive Outbound Reply!",
      `${lead.firstName} ${lead.lastName} emailed/replied back: "${replyBody.substring(0, 60)}..."`,
      "success",
      `/#leads`
    );
  }

  /**
   * Schedules a follow-up pitch sequence manually.
   */
  static async scheduleManualFollowUp(leadId: string, workflowId: string, customText: string, delayDays: number) {
    const leadsList = await dbSim.getLeads();
    const lead = leadsList.find(l => l.id === leadId);
    if (!lead) throw new Error("Lead not entered.");

    const delayMs = delayDays * 24 * 60 * 60 * 1000;
    
    // Add custom followup task directly to followUp queue tracker
    await addJobToQueue("followup", "ManualFollowUpExecution", {
      leadId,
      workflowId,
      customText
    }, delayMs);

    await dbSim.logActivity(
      leadId,
      "user-admin",
      "Campaign Manager",
      "Follow-Up Scheduled",
      `Enqueued follow-up task targeting ${lead.firstName} in ${delayDays} days.`
    );
  }
}
