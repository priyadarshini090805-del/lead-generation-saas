import { dbSim } from "../db";
import { generatePersonalizedMessage } from "../ai-service";
import { addJobToQueue } from "../queues/queue-manager";
import { NotificationService } from "./NotificationService";
import { Lead, Workflow, LeadStatus } from "../../src/types";

export class WorkflowEngine {
  /**
   * Enrolls a specific lead into an active outreach campaign.
   */
  static async enrollLead(leadId: string, workflowId: string): Promise<boolean> {
    const lead = (await dbSim.getLeads()).find(l => l.id === leadId);
    const workflow = (await dbSim.getWorkflows()).find(w => w.id === workflowId);

    if (!lead || !workflow) {
      console.warn(`[WorkflowEngine] Lead ${leadId} or Workflow ${workflowId} not found.`);
      return false;
    }

    if (!workflow.isActive) {
      console.warn(`[WorkflowEngine] Cannot enroll lead to inactive workflow: ${workflow.name}`);
      return false;
    }

    // Set lead status matching sequence startup
    await dbSim.updateLead(lead.id, {
      status: LeadStatus.ASSIGNED
    });

    // Schedule the first campaign step
    console.log(`[WorkflowEngine] Enrolling ${lead.firstName} ${lead.lastName} into workflow: ${workflow.name}`);
    await dbSim.logActivity(
      lead.id,
      "system",
      "Sequence Engine",
      "Enrolled in Workflow",
      `Lead enrolled in outreach workflow: '${workflow.name}'.`
    );

    // Increment workflow statistics active count
    await dbSim.updateWorkflow(workflow.id, {
      activeLeadsCount: (workflow.activeLeadsCount || 0) + 1
    });

    // Add first step to scheduling pipeline (stepIndex: 0)
    await addJobToQueue("workflow", "ProcessWorkflowStep", {
      leadId: lead.id,
      workflowId: workflow.id,
      stepIndex: 0
    }, 1000); // Trigger in 1 second

    return true;
  }

  /**
   * Executes a specific campaign step for a lead. Handles delay processing vs actual content personalizations.
   */
  static async executeStep(leadId: string, workflowId: string, stepIndex: number): Promise<boolean> {
    const lead = (await dbSim.getLeads()).find(l => l.id === leadId);
    const workflow = (await dbSim.getWorkflows()).find(w => w.id === workflowId);

    if (!lead || !workflow) {
      console.warn(`[WorkflowEngine] Cannot execute step ${stepIndex}; missing lead/workflow.`);
      return false;
    }

    if (stepIndex >= workflow.steps.length) {
      // Sequence completed successfully!
      console.log(`[WorkflowEngine] Lead ${lead.firstName} completed sequence: ${workflow.name}`);
      
      await dbSim.updateWorkflow(workflow.id, {
        activeLeadsCount: Math.max(0, (workflow.activeLeadsCount || 1) - 1)
      });

      await dbSim.logActivity(
        lead.id,
        "system",
        "Sequence Engine",
        "Sequence Completed",
        `Lead completed all steps for campaign: '${workflow.name}'`
      );

      await NotificationService.notify(
        lead.assignedTo || "user-admin",
        "Campaign Completed",
        `Outreach sequence completed successfully for ${lead.firstName} ${lead.lastName}.`,
        "success"
      );
      return true;
    }

    const step = workflow.steps[stepIndex];
    console.log(`[WorkflowEngine] Executing step index ${stepIndex} (${step.type}) for ${lead.firstName} ${lead.lastName}`);

    if (step.type === "wait_delay") {
      // Delays are processed by scheduling next step after 'delayDays'
      const delayMs = step.delayDays * 24 * 60 * 60 * 1000;
      console.log(`[WorkflowEngine] Scheduling wait-delay of ${step.delayDays} days for step index ${stepIndex + 1}`);

      await dbSim.logActivity(
        lead.id,
        "system-scheduler",
        "Outreach Scheduler",
        "Delay Started",
        `Time throttle initiated: waiting ${step.delayDays} day(s) before launching next outreach step.`
      );

      // Create wait step completed task
      await addJobToQueue("workflow", "ProcessWorkflowStep", {
        leadId: lead.id,
        workflowId: workflow.id,
        stepIndex: stepIndex + 1
      }, delayMs);

      return true;
    }

    // AI personalization generation required (send_connection / send_email actions)
    const prompts = await dbSim.getPrompts();
    const template = prompts.find(p => p.id === step.templateId) || prompts[0];

    // Identify standard dispatch identity
    const users = await dbSim.getUsers();
    const sender = users.find(u => u.id === lead.assignedTo) || users[2] || users[0];

    try {
      console.log(`[WorkflowEngine] Generating personalization copy template '${template.title}'`);
      const result = await generatePersonalizedMessage(
        lead,
        template.template,
        template.systemInstructions,
        template.type,
        sender.name
      );

      // Persist AI completion trace
      await dbSim.logAI(
        lead.id,
        template.id,
        template.title,
        result.text,
        template.type,
        result.cost,
        result.tokenCount
      );

      // Create Approval Queue Draft for outbound dispatch verification
      await dbSim.addApproval({
        leadId: lead.id,
        leadName: `${lead.firstName} ${lead.lastName}`,
        leadCompany: lead.company,
        leadEmail: lead.email,
        leadTitle: lead.title,
        workflowId: workflow.id,
        workflowName: workflow.name,
        stepId: step.id,
        stepIndex,
        type: template.type,
        draftText: result.text,
        orgDraftText: result.text,
        status: "pending"
      });

      await dbSim.logActivity(
        lead.id,
        "system-scheduler",
        "AI outreach Engine",
        "AI Draft Generated",
        `AI draft built using '${template.title}'. Queued in Approval screen.`
      );

      await NotificationService.notify(
        lead.assignedTo || "user-admin",
        "Outreach Draft Ready for Review",
        `AI generated a customized draft for ${lead.firstName} ${lead.lastName} (${lead.company}).`,
        "info"
      );

      return true;
    } catch (err: any) {
      console.error("[WorkflowEngine] Message generation crashed during step:", err);
      // Handle fail traces in queue scheduler
      throw err;
    }
  }
}
