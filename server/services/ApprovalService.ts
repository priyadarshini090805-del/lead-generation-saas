import { dbSim } from "../db";
import { NotificationService } from "./NotificationService";
import { WorkflowEngine } from "./WorkflowEngine";
import { addJobToQueue } from "../queues/queue-manager";
import { LeadStatus } from "../../src/types";

export class ApprovalService {
  /**
   * Approves a specific outbound draft message. Logs standard activity audits, simulates dispatches, and triggers the next sequence index.
   */
  static async approveMessage(approvalId: string, reviewerId: string, reviewerName: string): Promise<boolean> {
    const approvalsList = await dbSim.getApprovals();
    const app = approvalsList.find(a => a.id === approvalId);
    if (!app) {
      throw new Error("Approval object not found.");
    }

    if (app.status === "approved") {
      return true; // Already approved
    }

    // Update status to approved
    await dbSim.updateApproval(app.id, {
      status: "approved"
    });

    // Update lead status to Contacted
    await dbSim.updateLead(app.leadId, {
      status: LeadStatus.CONTACTED
    });

    await dbSim.logActivity(
      app.leadId,
      reviewerId,
      reviewerName,
      "Message Dispatched",
      `Approved and dispatched ${app.type} outreach. Copy:\n"${app.draftText}"`
    );

    await dbSim.logAudit(
      reviewerId,
      reviewerName,
      "MESSAGE_APPROVED",
      `Approved outreach draft ${app.id} for lead ${app.leadId}`
    );

    // Simulate real communication channels (SMTP, API)
    await NotificationService.notify(
      reviewerId,
      "Outreach Dispatched Successful",
      `Outbound ${app.type} channel was sent to ${app.leadName} (${app.leadCompany}).`,
      "success"
    );

    // Dynamic campaign triggering! If there is a workflow attached, wake up the next step sequence!
    if (app.workflowId) {
      const workflowsList = await dbSim.getWorkflows();
      const wf = workflowsList.find(w => w.id === app.workflowId);
      if (wf && app.stepIndex + 1 < wf.steps.length) {
        const nextIdx = app.stepIndex + 1;
        console.log(`[ApprovalService] Scheduling next campaign step sequence (Index: ${nextIdx})`);
        
        // Push next job into queue with standard sequential delay
        await addJobToQueue("workflow", "ProcessWorkflowStep", {
          leadId: app.leadId,
          workflowId: app.workflowId,
          stepIndex: nextIdx
        }, 12000); // Trigger in 12s for demo sequencing preview speed
      }
    }

    return true;
  }

  /**
   * Rejects an outbound draft with critical revision feedback.
   */
  static async rejectMessage(approvalId: string, feedback: string, reviewerId: string, reviewerName: string) {
    const approvalsList = await dbSim.getApprovals();
    const app = approvalsList.find(a => a.id === approvalId);
    if (!app) throw new Error("Approval object not found.");

    await dbSim.updateApproval(app.id, {
      status: "rejected",
      criticFeedback: feedback
    });

    await dbSim.logActivity(
      app.leadId,
      reviewerId,
      reviewerName,
      "Draft Rejected",
      `Outreach draft rejected with feedback: "${feedback}"`
    );

    await dbSim.logAudit(
      reviewerId,
      reviewerName,
      "MESSAGE_REJECTED",
      `Draft rejection registered for ${app.leadName}: "${feedback}"`
    );

    await NotificationService.notify(
      reviewerId,
      "Outreach draft Rejected",
      `Campaign outreach draft for ${app.leadName} has been labeled as rejected.`,
      "warning"
    );
  }
}
