/**
 * Types and interfaces for the Hanexis Lead Generation Platform.
 * @license Apache-2.0
 */

export enum Role {
  ADMIN = "ADMIN",
  OUTREACH_MANAGER = "OUTREACH_MANAGER",
  SALES_REP = "SALES_REP",
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  avatarUrl?: string;
  permissions: string[];
  locale?: string;
  timezone?: string;
  headline?: string;
  companyInfo?: string;
  industryInfo?: string;
}

export enum LeadStatus {
  NEW = "New",
  ASSIGNED = "Assigned",
  CONTACTED = "Contacted",
  QUALIFIED = "Qualified",
  PROPOSAL_SENT = "Proposal Sent",
  NEGOTIATION = "Negotiation",
  CONVERTED = "Converted",
  LOST = "Lost",
  ARCHIVED = "Archived",
}

export interface Lead {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  company: string;
  title: string;
  industry: string;
  tags: string[];
  status: LeadStatus;
  notes: string[];
  assignedTo?: string; // User ID
  createdAt: string;
}

export interface ActivityHistory {
  id: string;
  leadId: string;
  userId: string;
  userName: string;
  action: string; // e.g. "Lead Created", "Status Updated", "AI Draft Generated", "Email Dispatched"
  details: string;
  timestamp: string;
}

export interface AIHistory {
  id: string;
  leadId: string;
  promptId: string;
  promptTitle: string;
  generatedText: string;
  type: "connection" | "followup" | "pitch";
  cost: number; // calculated cost in USD
  tokenCount: number;
  timestamp: string;
}

export interface AIPrompt {
  id: string;
  title: string;
  description: string;
  template: string;
  type: "connection" | "followup" | "pitch";
  systemInstructions: string;
}

export interface WorkflowAction {
  id: string;
  type: "send_connection" | "send_email" | "wait_delay" | "condition_reply";
  delayDays: number;
  subject?: string;
  templateId?: string; // AI Prompt ID for content gen
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  steps: WorkflowAction[];
  createdAt: string;
  convertedCount: number;
  activeLeadsCount: number;
}

export interface MessageApproval {
  id: string;
  leadId: string;
  leadName: string;
  leadCompany: string;
  leadEmail: string;
  leadTitle: string;
  workflowId: string;
  workflowName: string;
  stepId: string;
  stepIndex: number;
  type: "connection" | "followup" | "pitch";
  draftText: string;
  orgDraftText: string; // original generated draft
  status: "pending" | "approved" | "rejected" | "regenerated";
  criticFeedback?: string; // used for regeneration input
  createdAt: string;
}

export interface QueueTask {
  id: string;
  leadId: string;
  leadName: string;
  leadCompany: string;
  workflowId: string;
  stepIndex: number;
  scheduledTime: string;
  status: "scheduled" | "processing" | "failed" | "completed";
  failureReason?: string;
  attemptCount: number;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  ipAddress?: string;
  timestamp: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: "info" | "success" | "warning" | "error";
  read: boolean;
  link?: string;
  timestamp: string;
}

export interface ProjectStatus {
  lastUpdated: string;
  modules: {
    authentication: { status: "COMPLETE" | "IN_PROGRESS"; progress: number };
    leadManagement: { status: "COMPLETE" | "IN_PROGRESS"; progress: number };
    aiPersonalization: { status: "COMPLETE" | "IN_PROGRESS"; progress: number };
    outreachWorkflow: { status: "COMPLETE" | "IN_PROGRESS" | "NOT_STARTED"; progress: number };
  };
}
