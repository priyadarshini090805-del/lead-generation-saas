import { Worker, Job } from "bullmq";
import { generatePersonalizedMessage } from "../ai-service";
import { dbSim } from "../db";
import { NotificationService } from "../services/NotificationService";
import dotenv from "dotenv";

dotenv.config();

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

export function startOutreachWorker() {
  try {
    const worker = new Worker(
      "MessageQueue",
      async (job: Job) => {
        const { leadId, templateId, senderName, workflowId, stepIndex } = job.data;
        console.log(`[OutreachWorker] Processing message copy for lead: ${leadId}`);

        const leads = await dbSim.getLeads();
        const lead = leads.find(l => l.id === leadId);
        const prompts = await dbSim.getPrompts();
        const template = prompts.find(p => p.id === templateId) || prompts[0];

        if (!lead) throw new Error("Lead data missing from directory.");

        const result = await generatePersonalizedMessage(
          lead,
          template.template,
          template.systemInstructions,
          template.type,
          senderName
        );

        // Record AI usage and draft approvals securely
        await dbSim.logAI(leadId, templateId, template.title, result.text, template.type, result.cost, result.tokenCount);
        
        await dbSim.addApproval({
          leadId,
          leadName: `${lead.firstName} ${lead.lastName}`,
          leadCompany: lead.company,
          leadEmail: lead.email,
          leadTitle: lead.title,
          workflowId: workflowId || "",
          workflowName: "Custom Manual Outbound Link",
          stepId: "custom-step",
          stepIndex: stepIndex || 0,
          type: template.type,
          draftText: result.text,
          orgDraftText: result.text,
          status: "pending"
        });

        await NotificationService.notify(
          lead.assignedTo || "user-admin",
          "AI Personalization Draft Generated",
          `Manual personalization of outreach draft completed for ${lead.firstName} ${lead.lastName}.`,
          "info"
        );
      },
      {
        connection: { url: REDIS_URL },
        concurrency: 2
      }
    );

    console.log("[OutreachWorker] Real-time BullMQ Outreach worker successfully launched.");
    return worker;
  } catch (err: any) {
    console.warn("[OutreachWorker] Unable to initialize BullMQ outreach worker. Standard fallback ready:", err.message);
    return null;
  }
}
