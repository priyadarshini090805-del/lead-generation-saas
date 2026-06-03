import fs from "fs";
import path from "path";
import { Pool } from "pg";
import { 
  User, Role, Lead, LeadStatus, ActivityHistory, 
  AIHistory, AIPrompt, Workflow, MessageApproval, 
  QueueTask, AuditLog, Notification 
} from "../src/types";

// Load configuration
import dotenv from "dotenv";
dotenv.config();

// Password hashing
import bcrypt from "bcryptjs";

// Database storage file path
const DB_FILE = path.join(process.cwd(), "db.json");

interface DBState {
  users: User[];
  leads: Lead[];
  activityHistory: ActivityHistory[];
  aiHistory: AIHistory[];
  prompts: AIPrompt[];
  workflows: Workflow[];
  approvals: MessageApproval[];
  queueTasks: QueueTask[];
  auditLogs: AuditLog[];
  notifications: Notification[];
  contents?: any[];
  contentVersions?: any[];
  contentTemplates?: any[];
  contentAnalytics?: any[];
  tokenBlacklist?: any[];
  scheduledContents?: any[];
  contentApprovals?: any[];
  publishingJobs?: any[];
  publishingHistory?: any[];
  calendarEvents?: any[];
  timezoneProfiles?: any[];
  schedulingAnalytics?: any[];
  conversations?: any[];
  conversationParticipants?: any[];
  conversationMessages?: any[];
  conversationDrafts?: any[];
  conversationInsights?: any[];
  aiReplyHistory?: any[];
  integrationAccounts?: any[];
  integrationTokens?: any[];
  integrationWebhooks?: any[];
  integrationEvents?: any[];
  syncJobs?: any[];
  syncHistories?: any[];
  platformProfiles?: any[];
  platformAnalytics?: any[];
  webhookFailures?: any[];
}

const DEFAULT_PROMPTS: AIPrompt[] = [
  {
    id: "prompt-1",
    title: "LinkedIn Connection Invitation",
    description: "Brief, high-impact introductory note tailored to their profile and corporate milestones.",
    template: "Hey {firstName},\n\nI admired your work in the {industry} sector at {company}. Your role as {title} seems highly aligned with some new technical intelligence transformations we've implemented recently. Would love to connect and trade notes.\n\nBest,\n{senderName}",
    type: "connection",
    systemInstructions: "You are an elite, humble outbound outreach specialist. Generate standard connection messages. Strictly keep it under 300 characters. Never sound pitchy or sales-y, maintain genuine peer-to-peer curiosity."
  },
  {
    id: "prompt-2",
    title: "Cold Email Pitch: Value Hypothesis",
    description: "A professional cold pitch focusing on solving a specific industry problem with an ROI hypothesis.",
    template: "Subject: Value hypotheses for {company}\n\nHi {firstName},\n\nI have been tracking {company} and noticed your focus on scaling operations in {industry}. Usually, {title}s face constraints optimizing customer pipelines, leading to critical leaks.\n\nWe helped peer companies speed up conversions by 31% using automated intelligence. Here is what we hypothesized for {company} specifically: [Custom AI Value Idea].\n\nAre you open to a brief 7-minute exchange next Tuesday at 10 AM EST?\n\nCheers,\n{senderName}",
    type: "pitch",
    systemInstructions: "Be hyper-specific, direct, and authoritative yet respectful. Do not use generic corporate jargon like 'cutting-edge' or 'revolutionize'. Focus on real metrics."
  },
  {
    id: "prompt-3",
    title: "Follow-Up: Content Resource Share",
    description: "Gentle follow-up value-add sharing a relevant whitepaper or study to build credibility.",
    template: "Hi {firstName},\n\nQuickly following up because I saw {company} recently expanded its operations. Thought this recent industry research brief about resource scheduling scaling limits in the {industry} industry would prove helpful for your team.\n\nNo pitch today – just wanted to provide some real insight.\n\nLink: hanexis.com/resources/scaling-efficiency-2026\n\nBest,\n{senderName}",
    type: "followup",
    systemInstructions: "Zero-pressure follow-up. Focus on relationship building and providing genuine value without begging for a meeting."
  }
];

const DEFAULT_USERS: User[] = [
  {
    id: "user-admin",
    email: "priyadarshini090805@gmail.com",
    name: "Priyadarshini",
    role: Role.ADMIN,
    avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80",
    permissions: ["all"]
  },
  {
    id: "user-manager",
    email: "manager@hanexis.com",
    name: "Alex Reed",
    role: Role.OUTREACH_MANAGER,
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80",
    permissions: ["leads:read", "leads:write", "outreach:approve", "workflows:write"]
  },
  {
    id: "user-sales",
    email: "sales@hanexis.com",
    name: "Sarah Jenkins",
    role: Role.SALES_REP,
    avatarUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80",
    permissions: ["leads:read", "leads:write", "outreach:view"]
  }
];

const DEFAULT_LEADS: Lead[] = [
  {
    id: "lead-1",
    firstName: "Marcus",
    lastName: "Sterling",
    email: "m.sterling@novacore.io",
    phone: "+1-555-0192",
    company: "Novacore Technologies",
    title: "VP of Business Development",
    industry: "Enterprise software",
    tags: ["High-Value", "Tech-SaaS"],
    status: LeadStatus.NEW,
    notes: ["Met Marcus during the TechVanguard Summit online. Interested in scaling lead funnels."],
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "lead-2",
    firstName: "Emilie",
    lastName: "Laurent",
    email: "emilie.l@vanguard-retail.fr",
    phone: "+33-6-5555-2311",
    company: "Vanguard Retail Group",
    title: "Director of Digital Strategy",
    industry: "E-Commerce & Retail",
    tags: ["European-Market", "Digital-Transformation"],
    status: LeadStatus.ASSIGNED,
    assignedTo: "user-sales",
    notes: ["Lead imported via sales navigator list.", "Assigned to Sarah for localized outreach."],
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "lead-3",
    firstName: "Hassan",
    lastName: "Al-Farsi",
    email: "h.farsi@apexenergy.co",
    company: "Apex Sustainable Energy",
    title: "Chief Information Officer",
    industry: "Renewable Energy",
    tags: ["Enterprise", "GreenTech"],
    status: LeadStatus.CONTACTED,
    assignedTo: "user-manager",
    notes: ["Initial LinkedIn connection invitation approved & sent.", "Awaiting connection validation."],
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "lead-4",
    firstName: "Claire",
    lastName: "Zhang",
    email: "czhang@synthetix.com",
    phone: "+1-312-555-9018",
    company: "Synthetix Automations",
    title: "Founder & CEO",
    industry: "Artificial Intelligence",
    tags: ["High-Response", "AI-Startup"],
    status: LeadStatus.QUALIFIED,
    assignedTo: "user-sales",
    notes: ["Very responsive founder. Responded nicely to the pitch draft about efficiency optimization.", "Moving to scheduled proposal call."],
    createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "lead-5",
    firstName: "Devon",
    lastName: "Kemp",
    email: "devon@kemp-logistics.com",
    company: "Kemp Global Logistics",
    title: "Head of Procurement",
    industry: "Supply Chain & Logistics",
    tags: ["Cold-Lead"],
    status: LeadStatus.NEW,
    notes: ["Discovered during cold scanning. Enterprise size: 500+ employees."],
    createdAt: new Date().toISOString()
  }
];

const DEFAULT_WORKFLOWS: Workflow[] = [
  {
    id: "wf-1",
    name: "SaaS Enterprise Outbound Sequencer",
    description: "Multichannel outreach flow targeting Enterprise buyers with highly personalized ROI assessments.",
    isActive: true,
    steps: [
      {
        id: "step-1-1",
        type: "send_connection",
        delayDays: 0,
        templateId: "prompt-1"
      },
      {
        id: "step-1-2",
        type: "wait_delay",
        delayDays: 2
      },
      {
        id: "step-1-3",
        type: "send_email",
        delayDays: 0,
        subject: "Optimizing outreach efficiency at {company}",
        templateId: "prompt-2"
      },
      {
        id: "step-1-4",
        type: "wait_delay",
        delayDays: 5
      },
      {
        id: "step-1-5",
        type: "send_email",
        delayDays: 0,
        subject: "Helpful insights for {title}s at {company}",
        templateId: "prompt-3"
      }
    ],
    createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    convertedCount: 3,
    activeLeadsCount: 2
  }
];

const DEFAULT_NOTIFICATIONS: Notification[] = [
  {
    id: "notif-1",
    title: "New Positive Lead Response",
    message: "Claire Zhang (Synthetix Automations) replied: 'Let's chat. Is next Thursday open?'",
    type: "success",
    read: false,
    timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString()
  },
  {
    id: "notif-2",
    title: "Message Draft Pending Approval",
    message: "A personalized pitch for Emilie Laurent is ready for review.",
    type: "info",
    read: false,
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "notif-3",
    title: "Email Delivery Failure (DLQ Alert)",
    message: "Outbound dispatch failed for Devon Kemp due to invalid email format.",
    type: "error",
    read: false,
    timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  }
];

const DEFAULT_AUDITS: AuditLog[] = [
  {
    id: "audit-1",
    userId: "user-admin",
    userName: "Priyadarshini",
    action: "SYSTEM_INITIALIZED",
    details: "Hanexis platform database layers bootstrapped successfully with RBAC settings.",
    timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
  }
];

const DEFAULT_CONVERSATIONS = [
  {
    id: "conv-1",
    leadId: "lead-1",
    platform: "linkedin",
    status: "Open",
    priority: "high",
    subject: "John Doe - LinkedIn Chat",
    unreadCount: 1,
    starred: true,
    pinned: true,
    assignedTo: "user-admin",
    tags: ["Hot Lead", "Inbound"],
    notes: ["John wants a customized solution for legal document auto-parsing", "Prefers LinkedIn or phone calls"],
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 10 * 60 * 1000).toISOString()
  },
  {
    id: "conv-2",
    leadId: "lead-2",
    platform: "email",
    status: "Waiting Reply",
    priority: "medium",
    subject: "Vanguard Retail Digital Transformation Demo",
    unreadCount: 0,
    starred: false,
    pinned: false,
    assignedTo: "user-manager",
    tags: ["Enterprise", "Demo Scheduled"],
    notes: ["Follow-up scheduled for next week to demonstrate the outreach automation timeline"],
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "conv-3",
    leadId: "lead-3",
    platform: "chat",
    status: "Replied",
    priority: "low",
    subject: "Website support chat - integration pricing",
    unreadCount: 0,
    starred: false,
    pinned: false,
    assignedTo: "user-sales",
    tags: ["Pricing Question"],
    notes: ["Offered standard discount tier structure"],
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  }
];

const DEFAULT_CONVERSATION_PARTICIPANTS = [
  { id: "part-1", conversationId: "conv-1", userId: null, name: "John Doe", email: "john.doe@techcorp.com", role: "lead" },
  { id: "part-2", conversationId: "conv-1", userId: "user-admin", name: "Priyadarshini", email: "priyadarshini090805@gmail.com", role: "agent" },
  { id: "part-3", conversationId: "conv-2", userId: null, name: "Emilie Laurent", email: "emilie.l@vanguard-retail.fr", role: "lead" },
  { id: "part-4", conversationId: "conv-2", userId: "user-manager", name: "Alex Reed", email: "manager@hanexis.com", role: "agent" },
  { id: "part-5", conversationId: "conv-3", userId: null, name: "Carlos Santana", email: "carlos.s@santana-labs.com", role: "lead" },
  { id: "part-6", conversationId: "conv-3", userId: "user-sales", name: "Sarah Jenkins", email: "sales@hanexis.com", role: "agent" }
];

const DEFAULT_CONVERSATION_MESSAGES = [
  {
    id: "msg-1-1",
    conversationId: "conv-1",
    senderId: "lead-1",
    senderName: "John Doe",
    senderRole: "lead",
    body: "Hi! I ran into the Hanexis Platform page on LinkedIn. Does this platform support batch extraction of corporate leads from specific CSV layouts?",
    attachments: [],
    isAi: false,
    aiSuggestionUsed: false,
    status: "read",
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "msg-1-2",
    conversationId: "conv-1",
    senderId: "user-admin",
    senderName: "Priyadarshini",
    senderRole: "agent",
    body: "Hi John, thanks for reaching out! Yes, Hanexis fully supports robust CSV/batch lead parsing and CRM synchronization dynamically. We support mapping tags, statuses, and custom variables directly into personalized campaigns.",
    attachments: [],
    isAi: false,
    aiSuggestionUsed: false,
    status: "read",
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "msg-1-3",
    conversationId: "conv-1",
    senderId: "lead-1",
    senderName: "John Doe",
    senderRole: "lead",
    body: "Superb. Can you send over a demo link or set up a brief onboarding call with an engineer?",
    attachments: [],
    isAi: false,
    aiSuggestionUsed: false,
    status: "unread",
    createdAt: new Date(Date.now() - 10 * 60 * 1500).toISOString()
  },
  {
    id: "msg-2-1",
    conversationId: "conv-2",
    senderId: "user-manager",
    senderName: "Alex Reed",
    senderRole: "agent",
    body: "Hello Emilie, it was great speaking with you yesterday. Here is the enterprise outbound workflow proposal. Let me know if the pricing tier aligns with your expansion plans.",
    attachments: [{ fileName: "Enterprise_Outbound_Proposal_V1.pdf", url: "#", size: "2.4 MB" }],
    isAi: false,
    aiSuggestionUsed: false,
    status: "read",
    createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "msg-2-2",
    conversationId: "conv-2",
    senderId: "lead-2",
    senderName: "Emilie Laurent",
    senderRole: "lead",
    body: "Thank you Alex, I am reviewing this draft with our technical lead this Friday and will follow up on Monday. It looks promising.",
    attachments: [],
    isAi: false,
    aiSuggestionUsed: false,
    status: "read",
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString()
  }
];

const DEFAULT_CONVERSATION_DRAFTS = [
  {
    id: "dr-1",
    conversationId: "conv-1",
    body: "Hi John! I would be delighted to host an express onboarding call for you. How does tomorrow at 11:30 AM EST sound?",
    lastSaved: new Date().toISOString()
  }
];

const DEFAULT_CONVERSATION_INSIGHTS = [
  {
    conversationId: "conv-1",
    summary: "Lead interested in batch extraction from CSV. Requested demo scheduling / onboarding call.",
    sentiment: "positive",
    responseProbability: 95.0,
    recommendedAction: "Send calendar invite link for express onboarding session",
    leadIntent: "Book Demo Call",
    healthScore: 92,
    riskAlerts: [],
    opportunityAlerts: ["Enterprise opportunity: client interested in batch onboarding"]
  },
  {
    conversationId: "conv-2",
    summary: "Reviewing outreach draft proposal with technical lead this week. Expected follow-up next Monday.",
    sentiment: "neutral",
    responseProbability: 75.0,
    recommendedAction: "Check system activity logs on Monday afternoon if no email is received",
    leadIntent: "Evaluate Commercial Proposal",
    healthScore: 84,
    riskAlerts: [],
    opportunityAlerts: ["Critical follow-up required by manager on Monday"]
  }
];

const DEFAULT_CONTENT_TEMPLATES = [
  {
    id: "ct-1",
    title: "LinkedIn Brand Positioning Post",
    templateText: "Are you still trying to solve {problem} with manual steps?\n\nAt {company}, we realized that {industry} leaders are losing up to {lossValue} annually on inefficient operations.\n\nHere is how we solved it:\n1. {stepOne}\n2. {stepTwo}\n\nThe result? A {gainPercent}% boost in efficiency.\n\nWhat is your team doing to tackle {problem} this quarter?\n\n#BusinessStrategy #Innovation #{hashtag}",
    category: "Social Posts",
    tone: "Professional",
    language: "English",
    variables: ["problem", "company", "industry", "lossValue", "stepOne", "stepTwo", "gainPercent", "hashtag"]
  },
  {
    id: "ct-2",
    title: "Twitter/X Product Launch",
    templateText: "🚀 Big news! Today we are officially launching {productName} by {company}!\n\nDesigned specifically for {industry} professionals to help with:\n✨ {benefitOne}\n✨ {benefitTwo}\n\nSupercharge your workflow today. Get started here: {ctaLink}\n\n#ProductLaunch #SaaS #Tech",
    category: "Product Launches",
    tone: "Excited",
    language: "English",
    variables: ["productName", "company", "industry", "benefitOne", "benefitTwo", "ctaLink"]
  },
  {
    id: "ct-3",
    title: "Marketing Poster Headline & CTA Suggestion",
    templateText: "HEADLINE: Stop Wasting Hours on {manualTask}.\n\nSUBHEADLINE: {company} Automates Your {industry} Workflow in Real-Time.\n\nVISUAL CUE: Clean dashboard showing a giant progress arc pointing to 100% completion.\n\nCAPTIONS:\n- Boost speed by {speedFactor}x.\n- Gain {accuracy}% precision.\n\nCTA: Scan code to scale now.",
    category: "Posters",
    tone: "Impactful",
    language: "English",
    variables: ["manualTask", "company", "industry", "speedFactor", "accuracy"]
  },
  {
    id: "ct-4",
    title: "YouTube Shorts / Reel hook & Script",
    templateText: "[HOOK (0-3s)]:\nStop scrolling if you work in {industry}!\n\n[INTR0 (3-15s)]:\nMost {roleName}s don't know that {surprisingFact}.\n\n[BODY (15-50s)]:\nHere are three quick ways to fix it:\nFirst, {tipOne}.\nSecond, {tipTwo}.\nAnd third, use {company} to automate the entire loop.\n\n[CTA (50-60s)]:\nClick the link in bio to try it for free!\n\nHASHTAGS: #{industry} #WorkflowTips #{roleName}",
    category: "Video Scripts",
    tone: "Engaging",
    language: "English",
    variables: ["industry", "roleName", "surprisingFact", "tipOne", "tipTwo", "company"]
  },
  {
    id: "ct-5",
    title: "Corporate Recruiting Campaign Post",
    templateText: "We're Hiring at {company}! 🌟\n\nAre you a talented {roleTitle} passionate about changing the {industry} landscape?\n\nWe are looking for someone who loves:\n💻 {responsibilityOne}\n💻 {responsibilityTwo}\n\nWhy join us?\n✅ {benefitOne}\n✅ {benefitTwo}\n\nApply before {deadline} at: {applicationLink}\n\n#Hiring #Careers #JoinTheTeam",
    category: "Recruitment",
    tone: "Welcoming",
    language: "English",
    variables: ["company", "roleTitle", "industry", "responsibilityOne", "responsibilityTwo", "benefitOne", "benefitTwo", "deadline", "applicationLink"]
  },
  {
    id: "ct-6",
    title: "Product Launch Announcement",
    templateText: "ANNOUNCEMENT: {productName} is live!\n\nWe built {productName} to solve a key issue in {industry}: {coreIssue}.\n\nWith {productName}, you get:\n- {metricImprovement} better outcome.\n- Seamless integration with {company}'s engine.\n\nJoin the waitlist now: {waitlistUrl}",
    category: "Campaign Content",
    tone: "Innovative",
    language: "English",
    variables: ["productName", "industry", "coreIssue", "metricImprovement", "company", "waitlistUrl"]
  }
];

class UniversalDB {
  private fileState: DBState = {
    users: DEFAULT_USERS,
    leads: DEFAULT_LEADS,
    activityHistory: [],
    aiHistory: [],
    prompts: DEFAULT_PROMPTS,
    workflows: DEFAULT_WORKFLOWS,
    approvals: [],
    queueTasks: [],
    auditLogs: DEFAULT_AUDITS,
    notifications: DEFAULT_NOTIFICATIONS,
    contents: [],
    contentVersions: [],
    contentTemplates: DEFAULT_CONTENT_TEMPLATES,
    contentAnalytics: [],
    tokenBlacklist: [],
    scheduledContents: [],
    contentApprovals: [],
    publishingJobs: [],
    publishingHistory: [],
    calendarEvents: [],
    timezoneProfiles: [],
    schedulingAnalytics: [],
    conversations: DEFAULT_CONVERSATIONS,
    conversationParticipants: DEFAULT_CONVERSATION_PARTICIPANTS,
    conversationMessages: DEFAULT_CONVERSATION_MESSAGES,
    conversationDrafts: DEFAULT_CONVERSATION_DRAFTS,
    conversationInsights: DEFAULT_CONVERSATION_INSIGHTS,
    aiReplyHistory: [],
    integrationAccounts: [],
    integrationTokens: [],
    integrationWebhooks: [],
    integrationEvents: [],
    syncJobs: [],
    syncHistories: [],
    platformProfiles: [],
    platformAnalytics: [],
    webhookFailures: []
  };

  private pgPool: Pool | null = null;
  private isPostgresConnected: boolean = false;
  private memoryPasswordHistory = new Map<string, string[]>();

  constructor() {
    this.boot();
  }

  private async boot() {
    // 1. Always load file state first as fallback
    this.loadFile();

    // 2. Initialize Postgres if configured
    const connectionString = process.env.DATABASE_URL;
    if (connectionString && connectionString !== "" && !connectionString.includes("localhost")) {
      try {
        console.log("[UniversalDB] Attempting database pool handshakes with Neon PostgreSQL...");
        this.pgPool = new Pool({
          connectionString,
          ssl: { rejectUnauthorized: false }
        });

        // Test credentials connection
        const client = await this.pgPool.connect();
        console.log("[UniversalDB] Handshake verified! Migrating PostgreSQL databases...");
        
        await this.createPostgresTables(client);
        client.release();
        
        this.isPostgresConnected = true;
        console.log("[UniversalDB] PostgreSQL layers active and online.");
      } catch (err: any) {
        console.error("[UniversalDB] PostgreSQL initialization failed, using file fallback:", err.message);
        this.isPostgresConnected = false;
      }
    } else {
      console.log("[UniversalDB] Using high-concurrency client-file buffer database simulator.");
    }
  }

  private loadFile() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, "utf-8");
        this.fileState = JSON.parse(fileContent);
      } else {
        this.saveFile();
        // Seed visual cues in history when clean start
        this.fileState.activityHistory = [
          {
            id: "act-1",
            leadId: "lead-4",
            userId: "user-sales",
            userName: "Sarah Jenkins",
            action: "Lead Created",
            details: "Lead created via standard manual entry",
            timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "act-2",
            leadId: "lead-4",
            userId: "user-sales",
            userName: "Sarah Jenkins",
            action: "AI Draft Generated",
            details: "Generated first touch LinkedIn pitch using standard model context",
            timestamp: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "act-3",
            leadId: "lead-4",
            userId: "user-manager",
            userName: "Alex Reed",
            action: "Message Dispatched",
            details: "Approved customized standard SaaS introductory connection invitation.",
            timestamp: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString()
          }
        ];
        this.fileState.approvals = [
          {
            id: "app-1",
            leadId: "lead-2",
            leadName: "Emilie Laurent",
            leadCompany: "Vanguard Retail Group",
            leadEmail: "emilie.l@vanguard-retail.fr",
            leadTitle: "Director of Digital Strategy",
            workflowId: "wf-1",
            workflowName: "SaaS Enterprise Outbound Sequencer",
            stepId: "step-1-1",
            stepIndex: 0,
            type: "connection",
            draftText: "Hi Emilie,\n\nI was impressed to see your background managing Digital Strategy at Vanguard Retail Group. I've been researching optimizations in E-Commerce & Retail workflows, especially in France. Would love to connect and keep in touch.\n\nBest,\nSarah Jenkins",
            orgDraftText: "Hi Emilie,\n\nI was impressed to see your background managing Digital Strategy at Vanguard Retail Group. I've been researching optimizations in E-Commerce & Retail workflows, especially in France. Would love to connect and keep in touch.\n\nBest,\nSarah Jenkins",
            status: "pending",
            createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
          }
        ];
        this.fileState.queueTasks = [
          {
            id: "task-1",
            leadId: "lead-2",
            leadName: "Emilie Laurent",
            leadCompany: "Vanguard Retail Group",
            workflowId: "wf-1",
            stepIndex: 1,
            scheduledTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
            status: "scheduled",
            attemptCount: 0
          },
          {
            id: "task-2",
            leadId: "lead-5",
            leadName: "Devon Kemp",
            leadCompany: "Kemp Global Logistics",
            workflowId: "wf-1",
            stepIndex: 2,
            scheduledTime: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
            status: "failed",
            failureReason: "SMTP TLS Handshake Connection Timeout: DNS Resolve Error.",
            attemptCount: 3
          }
        ];
        this.saveFile();
      }
    } catch (e) {
      console.error("Failed to load file DB state:", e);
    }
  }

  private saveFile() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.fileState, null, 2), "utf-8");
    } catch (e) {
      console.error("Failed to save file DB state:", e);
    }
  }

  private async createPostgresTables(client: any) {
    // Users Schema with OAuth and verification states
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(255) PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255),
        name VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL,
        avatar_url TEXT,
        permissions TEXT[],
        is_verified BOOLEAN DEFAULT FALSE,
        verification_token VARCHAR(255),
        reset_code VARCHAR(10),
        reset_expires TIMESTAMP WITH TIME ZONE
      );
    `);

    // Run dynamic migrations if columns do not exist
    await client.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT FALSE;");
    await client.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_token VARCHAR(255);");
    await client.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_code VARCHAR(10);");
    await client.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_expires TIMESTAMP WITH TIME ZONE;");
    await client.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS locale VARCHAR(50);");
    await client.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS timezone VARCHAR(100);");
    await client.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS headline VARCHAR(255);");
    await client.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS company_info TEXT;");
    await client.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS industry_info VARCHAR(255);");

    // Persistent User Sessions table for device sessions list & revocation
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_sessions (
        id VARCHAR(255) PRIMARY KEY,
        user_id VARCHAR(255) NOT NULL,
        ip_address VARCHAR(255),
        user_agent TEXT,
        device VARCHAR(255),
        last_active TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Leads Schema
    await client.query(`
      CREATE TABLE IF NOT EXISTS leads (
        id VARCHAR(255) PRIMARY KEY,
        first_name VARCHAR(255) NOT NULL,
        last_name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        phone VARCHAR(50),
        company VARCHAR(255) NOT NULL,
        title VARCHAR(255),
        industry VARCHAR(255),
        tags TEXT[],
        status VARCHAR(50) NOT NULL,
        notes TEXT[],
        assigned_to VARCHAR(255),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Index optimizations on leads
    await client.query("CREATE INDEX IF NOT EXISTS idx_leads_company ON leads(company);");
    await client.query("CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(email);");

    // Activity History Schema
    await client.query(`
      CREATE TABLE IF NOT EXISTS activity_history (
        id VARCHAR(255) PRIMARY KEY,
        lead_id VARCHAR(255),
        user_id VARCHAR(255),
        user_name VARCHAR(255),
        action VARCHAR(255),
        details TEXT,
        timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // AI History Schema
    await client.query(`
      CREATE TABLE IF NOT EXISTS ai_history (
        id VARCHAR(255) PRIMARY KEY,
        lead_id VARCHAR(255),
        prompt_id VARCHAR(255),
        prompt_title VARCHAR(255),
        generated_text TEXT,
        type VARCHAR(50),
        cost DOUBLE PRECISION,
        token_count INTEGER,
        timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Prompts Schema
    await client.query(`
      CREATE TABLE IF NOT EXISTS prompts (
        id VARCHAR(255) PRIMARY KEY,
        title VARCHAR(255),
        description TEXT,
        template TEXT,
        type VARCHAR(50),
        system_instructions TEXT
      );
    `);

    // Workflows Schema
    await client.query(`
      CREATE TABLE IF NOT EXISTS workflows (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255),
        description TEXT,
        is_active BOOLEAN,
        steps TEXT, -- JSON representation
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        converted_count INT DEFAULT 0,
        active_leads_count INT DEFAULT 0
      );
    `);

    // Message Approvals Schema
    await client.query(`
      CREATE TABLE IF NOT EXISTS approvals (
        id VARCHAR(255) PRIMARY KEY,
        lead_id VARCHAR(255),
        lead_name VARCHAR(255),
        lead_company VARCHAR(255),
        lead_email VARCHAR(255),
        lead_title VARCHAR(255),
        workflow_id VARCHAR(255),
        workflow_name VARCHAR(255),
        step_id VARCHAR(255),
        step_index INT,
        type VARCHAR(50),
        draft_text TEXT,
        org_draft_text TEXT,
        status VARCHAR(50),
        critic_feedback TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Queue Tasks Schema
    await client.query(`
      CREATE TABLE IF NOT EXISTS queue_tasks (
        id VARCHAR(255) PRIMARY KEY,
        lead_id VARCHAR(255),
        lead_name VARCHAR(255),
        lead_company VARCHAR(255),
        workflow_id VARCHAR(255),
        step_index INT,
        scheduled_time TIMESTAMP WITH TIME ZONE,
        status VARCHAR(50),
        failure_reason TEXT,
        attempt_count INT DEFAULT 0
      );
    `);

    // Audit Logs Schema
    await client.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id VARCHAR(255) PRIMARY KEY,
        user_id VARCHAR(255),
        user_name VARCHAR(255),
        action VARCHAR(255),
        details TEXT,
        ip_address VARCHAR(255),
        timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Notifications Schema
    await client.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id VARCHAR(255) PRIMARY KEY,
        title VARCHAR(255),
        message TEXT,
        type VARCHAR(50),
        read BOOLEAN DEFAULT FALSE,
        link TEXT,
        timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Password History Schema for preventing reuse of recent passwords
    await client.query(`
      CREATE TABLE IF NOT EXISTS password_history (
        id VARCHAR(255) PRIMARY KEY,
        user_id VARCHAR(255) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Module 5 content tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS contents (
        id VARCHAR(255) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        body TEXT NOT NULL,
        type VARCHAR(100) NOT NULL,
        platform VARCHAR(100),
        status VARCHAR(50) DEFAULT 'draft',
        variables JSONB,
        created_by VARCHAR(255),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS content_versions (
        id VARCHAR(255) PRIMARY KEY,
        content_id VARCHAR(255) NOT NULL,
        body TEXT NOT NULL,
        created_by VARCHAR(255),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS content_templates (
        id VARCHAR(255) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        template_text TEXT NOT NULL,
        category VARCHAR(100) NOT NULL,
        tone VARCHAR(100),
        language VARCHAR(100) DEFAULT 'English',
        variables TEXT[],
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS content_analytics (
        id VARCHAR(255) PRIMARY KEY,
        content_id VARCHAR(255),
        action VARCHAR(100),
        content_type VARCHAR(100),
        tokens_used INT DEFAULT 0,
        estimated_cost DOUBLE PRECISION DEFAULT 0.0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // --- Module 6 content scheduling schema ---
    await client.query(`
      CREATE TABLE IF NOT EXISTS token_blacklist (
        token TEXT PRIMARY KEY,
        revoked_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        expires_at TIMESTAMP WITH TIME ZONE
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS scheduled_contents (
        id VARCHAR(255) PRIMARY KEY,
        content_id VARCHAR(255) NOT NULL,
        title VARCHAR(255) NOT NULL,
        body TEXT NOT NULL,
        platform VARCHAR(100) NOT NULL,
        status VARCHAR(50) NOT NULL,
        scheduled_time TIMESTAMP WITH TIME ZONE NOT NULL,
        timezone VARCHAR(100) DEFAULT 'UTC',
        recurrence VARCHAR(50) DEFAULT 'none',
        created_by VARCHAR(255) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        campaign VARCHAR(255)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS content_approvals (
        id VARCHAR(255) PRIMARY KEY,
        content_id VARCHAR(255) NOT NULL,
        scheduled_content_id VARCHAR(255),
        status VARCHAR(50) NOT NULL,
        reviewer_id VARCHAR(255),
        reviewer_name VARCHAR(255),
        comments TEXT,
        approval_notes TEXT,
        revision_requests TEXT,
        approval_history TEXT DEFAULT '[]',
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS publishing_jobs (
        id VARCHAR(255) PRIMARY KEY,
        scheduled_content_id VARCHAR(255) NOT NULL,
        status VARCHAR(50) NOT NULL,
        retry_count INT DEFAULT 0,
        max_retries INT DEFAULT 3,
        error_message TEXT,
        delayed_until TIMESTAMP WITH TIME ZONE,
        cron_expression VARCHAR(100),
        last_run TIMESTAMP WITH TIME ZONE,
        next_run TIMESTAMP WITH TIME ZONE
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS publishing_history (
        id VARCHAR(255) PRIMARY KEY,
        scheduled_content_id VARCHAR(255) NOT NULL,
        platform VARCHAR(100) NOT NULL,
        status VARCHAR(50) NOT NULL,
        execution_time INT,
        response_payload TEXT,
        error_log TEXT,
        published_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS calendar_events (
        id VARCHAR(255) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        content_id VARCHAR(255),
        scheduled_content_id VARCHAR(255),
        start_time TIMESTAMP WITH TIME ZONE NOT NULL,
        end_time TIMESTAMP WITH TIME ZONE NOT NULL,
        status VARCHAR(50) NOT NULL,
        platform VARCHAR(100) NOT NULL,
        color VARCHAR(50)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS timezone_profiles (
        user_id VARCHAR(255) PRIMARY KEY,
        timezone VARCHAR(100) NOT NULL,
        region VARCHAR(100),
        country VARCHAR(100),
        dst_handling BOOLEAN DEFAULT TRUE
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS scheduling_analytics (
        id VARCHAR(255) PRIMARY KEY,
        total_scheduled INT DEFAULT 0,
        total_published INT DEFAULT 0,
        total_failed INT DEFAULT 0,
        avg_approval_time_seconds INT DEFAULT 0,
        platform_distribution TEXT DEFAULT '{}',
        timezone_distribution TEXT DEFAULT '{}',
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // --- Module 7 Conversation Assistant tables ---
    await client.query(`
      CREATE TABLE IF NOT EXISTS conversations (
        id VARCHAR(255) PRIMARY KEY,
        lead_id VARCHAR(255) REFERENCES leads(id) ON DELETE SET NULL,
        platform VARCHAR(50) NOT NULL,
        status VARCHAR(50) NOT NULL,
        priority VARCHAR(50) DEFAULT 'medium',
        subject VARCHAR(255),
        unread_count INT DEFAULT 0,
        starred BOOLEAN DEFAULT FALSE,
        pinned BOOLEAN DEFAULT FALSE,
        assigned_to VARCHAR(255),
        tags TEXT[] DEFAULT '{}',
        notes TEXT[] DEFAULT '{}',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS conversation_participants (
        id VARCHAR(255) PRIMARY KEY,
        conversation_id VARCHAR(255) REFERENCES conversations(id) ON DELETE CASCADE,
        user_id VARCHAR(255),
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255),
        role VARCHAR(50) NOT NULL
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS conversation_messages (
        id VARCHAR(255) PRIMARY KEY,
        conversation_id VARCHAR(255) REFERENCES conversations(id) ON DELETE CASCADE,
        sender_id VARCHAR(255) NOT NULL,
        sender_name VARCHAR(255) NOT NULL,
        sender_role VARCHAR(50) NOT NULL,
        body TEXT NOT NULL,
        attachments JSONB DEFAULT '[]',
        is_ai BOOLEAN DEFAULT FALSE,
        ai_suggestion_used BOOLEAN DEFAULT FALSE,
        status VARCHAR(50) DEFAULT 'sent',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS conversation_drafts (
        id VARCHAR(255) PRIMARY KEY,
        conversation_id VARCHAR(255) REFERENCES conversations(id) ON DELETE CASCADE,
        body TEXT NOT NULL,
        last_saved TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS conversation_insights (
        conversation_id VARCHAR(255) PRIMARY KEY REFERENCES conversations(id) ON DELETE CASCADE,
        summary TEXT,
        sentiment VARCHAR(100),
        response_probability DOUBLE PRECISION DEFAULT 0.0,
        recommended_action TEXT,
        lead_intent VARCHAR(255),
        health_score INT DEFAULT 50,
        risk_alerts TEXT[] DEFAULT '{}',
        opportunity_alerts TEXT[] DEFAULT '{}',
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS ai_reply_history (
        id VARCHAR(255) PRIMARY KEY,
        conversation_id VARCHAR(255),
        lead_id VARCHAR(255),
        original_prompt TEXT,
        generated_reply TEXT,
        tone VARCHAR(50),
        length VARCHAR(50),
        tokens_used INT DEFAULT 0,
        estimated_cost DOUBLE PRECISION DEFAULT 0.0,
        feedback TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // --- MODULE 8: INTEGRATION LAYER SCHEMAS ---
    await client.query(`
      CREATE TABLE IF NOT EXISTS integration_accounts (
        id VARCHAR(255) PRIMARY KEY,
        user_id VARCHAR(255) REFERENCES users(id) ON DELETE CASCADE,
        platform VARCHAR(50) NOT NULL,
        account_name VARCHAR(255) NOT NULL,
        avatar_url TEXT,
        status VARCHAR(50) DEFAULT 'connected',
        last_sync_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS integration_tokens (
        account_id VARCHAR(255) PRIMARY KEY REFERENCES integration_accounts(id) ON DELETE CASCADE,
        access_token TEXT NOT NULL,
        refresh_token TEXT,
        scopes TEXT[] DEFAULT '{}',
        expires_at TIMESTAMP WITH TIME ZONE,
        encrypted BOOLEAN DEFAULT TRUE,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS integration_webhooks (
        id VARCHAR(255) PRIMARY KEY,
        platform VARCHAR(50) NOT NULL,
        webhook_url TEXT NOT NULL,
        secret VARCHAR(255),
        active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS integration_events (
        id VARCHAR(255) PRIMARY KEY,
        platform VARCHAR(50) NOT NULL,
        event_type VARCHAR(100) NOT NULL,
        payload JSONB DEFAULT '{}',
        status VARCHAR(50) DEFAULT 'pending',
        retry_count INT DEFAULT 0,
        error_log TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS sync_jobs (
        id VARCHAR(255) PRIMARY KEY,
        account_id VARCHAR(255) REFERENCES integration_accounts(id) ON DELETE CASCADE,
        sync_type VARCHAR(50) DEFAULT 'incremental',
        status VARCHAR(50) DEFAULT 'queued',
        progress INT DEFAULT 0,
        error_message TEXT,
        started_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        completed_at TIMESTAMP WITH TIME ZONE
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS sync_histories (
        id VARCHAR(255) PRIMARY KEY,
        account_id VARCHAR(255) REFERENCES integration_accounts(id) ON DELETE CASCADE,
        sync_type VARCHAR(50) NOT NULL,
        status VARCHAR(50) NOT NULL,
        items_synced INT DEFAULT 0,
        error_message TEXT,
        completed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS platform_profiles (
        id VARCHAR(255) PRIMARY KEY,
        account_id VARCHAR(255) REFERENCES integration_accounts(id) ON DELETE CASCADE,
        username VARCHAR(255) NOT NULL,
        followers_count INT DEFAULT 0,
        connections_count INT DEFAULT 0,
        posts_count INT DEFAULT 0,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS platform_analytics (
        id VARCHAR(255) PRIMARY KEY,
        account_id VARCHAR(255) REFERENCES integration_accounts(id) ON DELETE CASCADE,
        metric_date DATE DEFAULT CURRENT_DATE,
        engagement_rate DOUBLE PRECISION DEFAULT 0.0,
        impressions INT DEFAULT 0,
        reactions INT DEFAULT 0,
        comments INT DEFAULT 0,
        shares INT DEFAULT 0,
        reach INT DEFAULT 0,
        saves INT DEFAULT 0
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS webhook_failures (
        id VARCHAR(255) PRIMARY KEY,
        platform VARCHAR(50) NOT NULL,
        payload JSONB DEFAULT '{}',
        error_message TEXT,
        failed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Auto seed templates if empty
    const templateCheck = await client.query("SELECT COUNT(*) FROM content_templates");
    if (parseInt(templateCheck.rows[0].count, 10) === 0) {
      for (const t of DEFAULT_CONTENT_TEMPLATES) {
        await client.query(
          "INSERT INTO content_templates (id, title, template_text, category, tone, language, variables) VALUES ($1, $2, $3, $4, $5, $6, $7)",
          [t.id, t.title, t.templateText, t.category, t.tone, t.language, t.variables]
        );
      }
    }

    // --- Seed PostgreSQL Tables if Empty ---
    const userCheck = await client.query("SELECT COUNT(*) FROM users");
    const userCount = parseInt(userCheck.rows[0].count, 10);
    if (userCount === 0) {
      console.log("[UniversalDB] Database is clean, running initial bootstrap hooks...");
      // Seed Users with bcrypt keys
      for (const u of DEFAULT_USERS) {
        // Simple distinct default password scheme
        const rawPass = u.id === "user-admin" ? "admin123" : u.id === "user-manager" ? "manager123" : "sales123";
        const passwordHash = await bcrypt.hash(rawPass, 10);
        await client.query(
          "INSERT INTO users (id, email, password_hash, name, role, avatar_url, permissions) VALUES ($1, $2, $3, $4, $5, $6, $7)",
          [u.id, u.email, passwordHash, u.name, u.role, u.avatarUrl, u.permissions]
        );
      }

      // Seed Leads
      for (const l of DEFAULT_LEADS) {
        await client.query(
          "INSERT INTO leads (id, first_name, last_name, email, phone, company, title, industry, tags, status, notes, assigned_to, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)",
          [l.id, l.firstName, l.lastName, l.email, l.phone || "", l.company, l.title, l.industry, l.tags, l.status, l.notes, l.assignedTo || null, l.createdAt]
        );
      }

      // Seed Prompts
      for (const p of DEFAULT_PROMPTS) {
        await client.query(
          "INSERT INTO prompts (id, title, description, template, type, system_instructions) VALUES ($1, $2, $3, $4, $5, $6)",
          [p.id, p.title, p.description, p.template, p.type, p.systemInstructions]
        );
      }

      // Seed Workflows
      for (const w of DEFAULT_WORKFLOWS) {
        await client.query(
          "INSERT INTO workflows (id, name, description, is_active, steps, created_at, converted_count, active_leads_count) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
          [w.id, w.name, w.description, w.isActive, JSON.stringify(w.steps), w.createdAt, w.convertedCount, w.activeLeadsCount]
        );
      }

      // Seed Audits
      for (const a of DEFAULT_AUDITS) {
        await client.query(
          "INSERT INTO audit_logs (id, user_id, user_name, action, details, timestamp) VALUES ($1, $2, $3, $4, $5, $6)",
          [a.id, a.userId, a.userName, a.action, a.details, a.timestamp]
        );
      }

      // Seed Notifications
      for (const n of DEFAULT_NOTIFICATIONS) {
        await client.query(
          "INSERT INTO notifications (id, title, message, type, read, timestamp) VALUES ($1, $2, $3, $4, $5, $6)",
          [n.id, n.title, n.message, n.type, n.read, n.timestamp]
        );
      }

      // Seed Conversations
      for (const c of DEFAULT_CONVERSATIONS) {
        await client.query(
          "INSERT INTO conversations (id, lead_id, platform, status, priority, subject, unread_count, starred, pinned, assigned_to, tags, notes, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)",
          [c.id, c.leadId, c.platform, c.status, c.priority, c.subject, c.unreadCount, c.starred, c.pinned, c.assignedTo, c.tags, c.notes, c.createdAt, c.updatedAt]
        );
      }

      // Seed Conversation Participants
      for (const cp of DEFAULT_CONVERSATION_PARTICIPANTS) {
        await client.query(
          "INSERT INTO conversation_participants (id, conversation_id, user_id, name, email, role) VALUES ($1, $2, $3, $4, $5, $6)",
          [cp.id, cp.conversationId, cp.userId, cp.name, cp.email, cp.role]
        );
      }

      // Seed Conversation Messages
      for (const m of DEFAULT_CONVERSATION_MESSAGES) {
        await client.query(
          "INSERT INTO conversation_messages (id, conversation_id, sender_id, sender_name, sender_role, body, attachments, is_ai, ai_suggestion_used, status, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)",
          [m.id, m.conversationId, m.senderId, m.senderName, m.senderRole, m.body, JSON.stringify(m.attachments), m.isAi, m.aiSuggestionUsed, m.status, m.createdAt]
        );
      }

      // Seed Conversation Drafts
      for (const d of DEFAULT_CONVERSATION_DRAFTS) {
        await client.query(
          "INSERT INTO conversation_drafts (id, conversation_id, body, last_saved) VALUES ($1, $2, $3, $4)",
          [d.id, d.conversationId, d.body, d.lastSaved]
        );
      }

      // Seed Conversation Insights
      for (const ci of DEFAULT_CONVERSATION_INSIGHTS) {
        await client.query(
          "INSERT INTO conversation_insights (conversation_id, summary, sentiment, response_probability, recommended_action, lead_intent, health_score, risk_alerts, opportunity_alerts) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
          [ci.conversationId, ci.summary, ci.sentiment, ci.responseProbability, ci.recommendedAction, ci.leadIntent, ci.healthScore, ci.riskAlerts, ci.opportunityAlerts]
        );
      }

      console.log("[UniversalDB] Seeding completed successfully.");
    }
  }

  // Helper safe query processor
  private async safeQuery(queryString: string, params: any[] = []): Promise<any> {
    if (this.isPostgresConnected && this.pgPool) {
      try {
        return await this.pgPool.query(queryString, params);
      } catch (err: any) {
        console.error("Neon Postgres Query Failure:", err.message);
        // continue to file fallback
      }
    }
    return null;
  }

  // --- GETTERS (Asynchronous to handle Database connections seamlessly) ---
  async getUsers(): Promise<User[]> {
    const res = await this.safeQuery("SELECT * FROM users");
    if (res) {
      return res.rows.map((row: any) => ({
        id: row.id,
        email: row.email,
        name: row.name,
        role: row.role as Role,
        avatarUrl: row.avatar_url,
        permissions: row.permissions || [],
        locale: row.locale,
        timezone: row.timezone,
        headline: row.headline,
        companyInfo: row.company_info,
        industryInfo: row.industry_info
      }));
    }
    return this.fileState.users;
  }

  async getUserCredentialsByEmail(email: string): Promise<{ user: User; passwordHash: string } | null> {
    const res = await this.safeQuery("SELECT * FROM users WHERE email = $1", [email]);
    if (res && res.rows.length > 0) {
      const row = res.rows[0];
      return {
        user: {
          id: row.id,
          email: row.email,
          name: row.name,
          role: row.role as Role,
          avatarUrl: row.avatar_url,
          permissions: row.permissions || [],
          locale: row.locale,
          timezone: row.timezone,
          headline: row.headline,
          companyInfo: row.company_info,
          industryInfo: row.industry_info
        },
        passwordHash: row.password_hash || ""
      };
    }
    
    // File fallback lookup
    const fUser = this.fileState.users.find(u => u.email === email);
    if (fUser) {
      // Simulate simple local password hashes for users
      const rawSimPass = fUser.id === "user-admin" ? "admin123" : fUser.id === "user-manager" ? "manager123" : "sales123";
      const dummyHash = await bcrypt.hash(rawSimPass, 10);
      return { user: fUser, passwordHash: dummyHash };
    }
    return null;
  }

  async registerUser(u: User, rawPass: string): Promise<User> {
    const passwordHash = await bcrypt.hash(rawPass, 10);
    const res = await this.safeQuery(
      "INSERT INTO users (id, email, password_hash, name, role, avatar_url, permissions, locale, timezone, headline, company_info, industry_info) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *",
      [u.id, u.email, passwordHash, u.name, u.role, u.avatarUrl || "", u.permissions, u.locale || null, u.timezone || null, u.headline || null, u.companyInfo || null, u.industryInfo || null]
    );

    await this.addPasswordHistory(u.id, passwordHash);

    if (!res) {
      this.fileState.users.push(u);
      this.saveFile();
    }
    return u;
  }

  async changePassword(userId: string, newPass: string) {
    const passwordHash = await bcrypt.hash(newPass, 10);
    const res = await this.safeQuery("UPDATE users SET password_hash = $1 WHERE id = $2", [passwordHash, userId]);
    await this.addPasswordHistory(userId, passwordHash);
    if (!res) {
      // File-DB simple OK response, no-op for secure simulation
    }
  }

  async getPasswordHistory(userId: string): Promise<string[]> {
    const res = await this.safeQuery("SELECT password_hash FROM password_history WHERE user_id = $1 ORDER BY created_at DESC LIMIT 5", [userId]);
    if (res && res.rows.length > 0) {
      return res.rows.map((row: any) => row.password_hash);
    }
    return this.memoryPasswordHistory.get(userId) || [];
  }

  async addPasswordHistory(userId: string, hash: string) {
    let list = this.memoryPasswordHistory.get(userId) || [];
    list.unshift(hash);
    if (list.length > 5) {
      list = list.slice(0, 5);
    }
    this.memoryPasswordHistory.set(userId, list);

    const id = "pwh-" + Math.random().toString(36).substr(2, 9);
    await this.safeQuery("INSERT INTO password_history (id, user_id, password_hash) VALUES ($1, $2, $3)", [id, userId, hash]);
  }

  async getLeads(userId?: string): Promise<Lead[]> {
    let query = "SELECT * FROM leads";
    const params: any[] = [];
    if (userId) {
      query += " WHERE assigned_to = $1";
      params.push(userId);
    }
    query += " ORDER BY created_at DESC";
    
    const res = await this.safeQuery(query, params);
    if (res) {
      return res.rows.map((row: any) => ({
        id: row.id,
        firstName: row.first_name,
        lastName: row.last_name,
        email: row.email,
        phone: row.phone,
        company: row.company,
        title: row.title,
        industry: row.industry,
        tags: row.tags || [],
        status: row.status as LeadStatus,
        notes: row.notes || [],
        assignedTo: row.assigned_to,
        createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString()
      }));
    }
    let list = this.fileState.leads;
    if (userId) {
      list = list.filter(l => l.assignedTo === userId);
    }
    return list;
  }

  async getHistory(): Promise<ActivityHistory[]> {
    const res = await this.safeQuery("SELECT * FROM activity_history ORDER BY timestamp DESC");
    if (res) {
      return res.rows.map((row: any) => ({
        id: row.id,
        leadId: row.lead_id,
        userId: row.user_id,
        userName: row.user_name,
        action: row.action,
        details: row.details,
        timestamp: new Date(row.timestamp).toISOString()
      }));
    }
    return this.fileState.activityHistory;
  }

  async getAIHistory(): Promise<AIHistory[]> {
    const res = await this.safeQuery("SELECT * FROM ai_history ORDER BY timestamp DESC");
    if (res) {
      return res.rows.map((row: any) => ({
        id: row.id,
        leadId: row.lead_id,
        promptId: row.prompt_id,
        promptTitle: row.prompt_title,
        generatedText: row.generated_text,
        type: row.type as "connection" | "followup" | "pitch",
        cost: row.cost,
        tokenCount: row.token_count,
        timestamp: new Date(row.timestamp).toISOString()
      }));
    }
    return this.fileState.aiHistory;
  }

  async getPrompts(): Promise<AIPrompt[]> {
    const res = await this.safeQuery("SELECT * FROM prompts");
    if (res) {
      return res.rows.map((row: any) => ({
        id: row.id,
        title: row.title,
        description: row.description,
        template: row.template,
        type: row.type as "connection" | "followup" | "pitch",
        systemInstructions: row.system_instructions
      }));
    }
    return this.fileState.prompts;
  }

  async getWorkflows(): Promise<Workflow[]> {
    const res = await this.safeQuery("SELECT * FROM workflows");
    if (res) {
      return res.rows.map((row: any) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        isActive: row.is_active,
        steps: JSON.parse(row.steps || "[]"),
        createdAt: new Date(row.created_at).toISOString(),
        convertedCount: row.converted_count,
        activeLeadsCount: row.active_leads_count
      }));
    }
    return this.fileState.workflows;
  }

  async getApprovals(): Promise<MessageApproval[]> {
    const res = await this.safeQuery("SELECT * FROM approvals ORDER BY created_at DESC");
    if (res) {
      return res.rows.map((row: any) => ({
        id: row.id,
        leadId: row.lead_id,
        leadName: row.lead_name,
        leadCompany: row.lead_company,
        leadEmail: row.lead_email,
        leadTitle: row.lead_title,
        workflowId: row.workflow_id,
        workflowName: row.workflow_name,
        stepId: row.step_id,
        stepIndex: row.step_index,
        type: row.type as "connection" | "followup" | "pitch",
        draftText: row.draft_text,
        orgDraftText: row.org_draft_text,
        status: row.status as any,
        criticFeedback: row.critic_feedback,
        createdAt: new Date(row.created_at).toISOString()
      }));
    }
    return this.fileState.approvals;
  }

  async getQueueTasks(): Promise<QueueTask[]> {
    const res = await this.safeQuery("SELECT * FROM queue_tasks ORDER BY scheduled_time ASC");
    if (res) {
      return res.rows.map((row: any) => ({
        id: row.id,
        leadId: row.lead_id,
        leadName: row.lead_name,
        leadCompany: row.lead_company,
        workflowId: row.workflow_id,
        stepIndex: row.step_index,
        scheduledTime: new Date(row.scheduled_time).toISOString(),
        status: row.status as any,
        failureReason: row.failure_reason,
        attemptCount: row.attempt_count
      }));
    }
    return this.fileState.queueTasks;
  }

  async getAuditLogs(): Promise<AuditLog[]> {
    const res = await this.safeQuery("SELECT * FROM audit_logs ORDER BY timestamp DESC");
    if (res) {
      return res.rows.map((row: any) => ({
        id: row.id,
        userId: row.user_id,
        userName: row.user_name,
        action: row.action,
        details: row.details,
        ipAddress: row.ip_address,
        timestamp: new Date(row.timestamp).toISOString()
      }));
    }
    return this.fileState.auditLogs;
  }

  async getNotifications(): Promise<Notification[]> {
    const res = await this.safeQuery("SELECT * FROM notifications ORDER BY timestamp DESC");
    if (res) {
      return res.rows.map((row: any) => ({
        id: row.id,
        title: row.title,
        message: row.message,
        type: row.type as any,
        read: row.read,
        link: row.link,
        timestamp: new Date(row.timestamp).toISOString()
      }));
    }
    return this.fileState.notifications;
  }

  // --- Lead CRUD ---
  async addLead(lead: Omit<Lead, "id" | "createdAt">): Promise<Lead> {
    const newLead: Lead = {
      ...lead,
      id: "lead-" + Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString()
    };

    const res = await this.safeQuery(
      "INSERT INTO leads (id, first_name, last_name, email, phone, company, title, industry, tags, status, notes, assigned_to, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)",
      [
        newLead.id, newLead.firstName, newLead.lastName, newLead.email, newLead.phone || "",
        newLead.company, newLead.title, newLead.industry, newLead.tags, newLead.status,
        newLead.notes, newLead.assignedTo || null, newLead.createdAt
      ]
    );

    if (!res) {
      this.fileState.leads.unshift(newLead);
      this.saveFile();
    }
    return newLead;
  }

  async updateLead(id: string, updates: Partial<Lead>): Promise<Lead> {
    const leads = await this.getLeads();
    const leadIndex = leads.findIndex(l => l.id === id);
    if (leadIndex === -1) throw new Error("Lead not found");
    const updatedLead = { ...leads[leadIndex], ...updates };

    const res = await this.safeQuery(
      "UPDATE leads SET first_name = $1, last_name = $2, email = $3, phone = $4, company = $5, title = $6, industry = $7, tags = $8, status = $9, notes = $10, assigned_to = $11 WHERE id = $12",
      [
        updatedLead.firstName, updatedLead.lastName, updatedLead.email, updatedLead.phone || "",
        updatedLead.company, updatedLead.title, updatedLead.industry, updatedLead.tags,
        updatedLead.status, updatedLead.notes, updatedLead.assignedTo || null, id
      ]
    );

    if (!res) {
      this.fileState.leads[leadIndex] = updatedLead;
      this.saveFile();
    }
    return updatedLead;
  }

  async deleteLead(id: string) {
    const pLead = this.safeQuery("DELETE FROM leads WHERE id = $1", [id]);
    const pApp = this.safeQuery("DELETE FROM approvals WHERE lead_id = $1", [id]);
    const pTasks = this.safeQuery("DELETE FROM queue_tasks WHERE lead_id = $1", [id]);
    await Promise.all([pLead, pApp, pTasks]);

    this.fileState.leads = this.fileState.leads.filter(l => l.id !== id);
    this.fileState.approvals = this.fileState.approvals.filter(a => a.leadId !== id);
    this.fileState.queueTasks = this.fileState.queueTasks.filter(q => q.leadId !== id);
    this.saveFile();
  }

  // --- Lead Duplicate Verification ---
  async checkEmailDuplicate(email: string): Promise<boolean> {
    const res = await this.safeQuery("SELECT COUNT(*) FROM leads WHERE email = $1", [email]);
    if (res) {
      return parseInt(res.rows[0].count, 10) > 0;
    }
    return this.fileState.leads.some(l => l.email.toLowerCase() === email.toLowerCase());
  }

  // --- Activity Log ---
  async logActivity(leadId: string, userId: string, userName: string, action: string, details: string): Promise<ActivityHistory> {
    const newAct: ActivityHistory = {
      id: "act-" + Math.random().toString(36).substr(2, 9),
      leadId,
      userId,
      userName,
      action,
      details,
      timestamp: new Date().toISOString()
    };

    const res = await this.safeQuery(
      "INSERT INTO activity_history (id, lead_id, user_id, user_name, action, details, timestamp) VALUES ($1, $2, $3, $4, $5, $6, $7)",
      [newAct.id, newAct.leadId, newAct.userId, newAct.userName, newAct.action, newAct.details, newAct.timestamp]
    );

    if (!res) {
      this.fileState.activityHistory.unshift(newAct);
      this.saveFile();
    }
    return newAct;
  }

  // --- AI History Log ---
  async logAI(leadId: string, promptId: string, title: string, text: string, type: "connection"|"followup"|"pitch", cost: number, tokens: number): Promise<AIHistory> {
    const newAI: AIHistory = {
      id: "aih-" + Math.random().toString(36).substr(2, 9),
      leadId,
      promptId,
      promptTitle: title,
      generatedText: text,
      type,
      cost,
      tokenCount: tokens,
      timestamp: new Date().toISOString()
    };

    const res = await this.safeQuery(
      "INSERT INTO ai_history (id, lead_id, prompt_id, prompt_title, generated_text, type, cost, token_count, timestamp) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
      [newAI.id, newAI.leadId, newAI.promptId, newAI.promptTitle, newAI.generatedText, newAI.type, newAI.cost, newAI.tokenCount, newAI.timestamp]
    );

    if (!res) {
      this.fileState.aiHistory.unshift(newAI);
      this.saveFile();
    }
    return newAI;
  }

  // --- Audit Log ---
  async logAudit(userId: string, userName: string, action: string, details: string, ipAddress: string = "127.0.0.1") {
    const log: AuditLog = {
      id: "audit-" + Math.random().toString(36).substr(2, 9),
      userId,
      userName,
      action,
      details,
      ipAddress,
      timestamp: new Date().toISOString()
    };

    const res = await this.safeQuery(
      "INSERT INTO audit_logs (id, user_id, user_name, action, details, ip_address, timestamp) VALUES ($1, $2, $3, $4, $5, $6, $7)",
      [log.id, log.userId, log.userName, log.action, log.details, log.ipAddress || "", log.timestamp]
    );

    if (!res) {
      this.fileState.auditLogs.unshift(log);
      this.saveFile();
    }
  }

  // --- Prompts ---
  async addPrompt(prompt: Omit<AIPrompt, "id">): Promise<AIPrompt> {
    const newPrompt = { ...prompt, id: "prompt-" + Math.random().toString(36).substr(2, 9) };
    const res = await this.safeQuery(
      "INSERT INTO prompts (id, title, description, template, type, system_instructions) VALUES ($1, $2, $3, $4, $5, $6)",
      [newPrompt.id, newPrompt.title, newPrompt.description, newPrompt.template, newPrompt.type, newPrompt.systemInstructions]
    );

    if (!res) {
      this.fileState.prompts.push(newPrompt);
      this.saveFile();
    }
    return newPrompt;
  }

  async updatePrompt(id: string, updates: Partial<AIPrompt>): Promise<AIPrompt> {
    const prompts = await this.getPrompts();
    const index = prompts.findIndex(p => p.id === id);
    if (index === -1) throw new Error("Prompt template not found");
    const updated = { ...prompts[index], ...updates };

    const res = await this.safeQuery(
      "UPDATE prompts SET title = $1, description = $2, template = $3, type = $4, system_instructions = $5 WHERE id = $6",
      [updated.title, updated.description, updated.template, updated.type, updated.systemInstructions, id]
    );

    if (!res) {
      this.fileState.prompts[index] = updated;
      this.saveFile();
    }
    return updated;
  }

  // --- Workflows ---
  async addWorkflow(wf: Omit<Workflow, "id" | "createdAt" | "convertedCount" | "activeLeadsCount">): Promise<Workflow> {
    const newWf: Workflow = {
      ...wf,
      id: "wf-" + Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
      convertedCount: 0,
      activeLeadsCount: 0
    };

    const res = await this.safeQuery(
      "INSERT INTO workflows (id, name, description, is_active, steps, created_at, converted_count, active_leads_count) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
      [newWf.id, newWf.name, newWf.description, newWf.isActive, JSON.stringify(newWf.steps), newWf.createdAt, newWf.convertedCount, newWf.activeLeadsCount]
    );

    if (!res) {
      this.fileState.workflows.push(newWf);
      this.saveFile();
    }
    return newWf;
  }

  async updateWorkflow(id: string, updates: Partial<Workflow>): Promise<Workflow> {
    const workflows = await this.getWorkflows();
    const index = workflows.findIndex(w => w.id === id);
    if (index === -1) throw new Error("Workflow not found");
    const updated = { ...workflows[index], ...updates };

    const res = await this.safeQuery(
      "UPDATE workflows SET name = $1, description = $2, is_active = $3, steps = $4, converted_count = $5, active_leads_count = $6 WHERE id = $7",
      [updated.name, updated.description, updated.isActive, JSON.stringify(updated.steps), updated.convertedCount, updated.activeLeadsCount, id]
    );

    if (!res) {
      this.fileState.workflows[index] = updated;
      this.saveFile();
    }
    return updated;
  }

  // --- Approvals ---
  async addApproval(app: Omit<MessageApproval, "id" | "createdAt">): Promise<MessageApproval> {
    const newApp: MessageApproval = {
      ...app,
      id: "app-" + Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString()
    };

    const res = await this.safeQuery(
      "INSERT INTO approvals (id, lead_id, lead_name, lead_company, lead_email, lead_title, workflow_id, workflow_name, step_id, step_index, type, draft_text, org_draft_text, status, critic_feedback, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)",
      [
        newApp.id, newApp.leadId, newApp.leadName, newApp.leadCompany, newApp.leadEmail, newApp.leadTitle,
        newApp.workflowId, newApp.workflowName, newApp.stepId, newApp.stepIndex, newApp.type,
        newApp.draftText, newApp.orgDraftText, newApp.status, newApp.criticFeedback || "", newApp.createdAt
      ]
    );

    if (!res) {
      this.fileState.approvals.unshift(newApp);
      this.saveFile();
    }
    return newApp;
  }

  async updateApproval(id: string, updates: Partial<MessageApproval>): Promise<MessageApproval> {
    const approvals = await this.getApprovals();
    const index = approvals.findIndex(a => a.id === id);
    if (index === -1) throw new Error("Approval message not found");
    const updated = { ...approvals[index], ...updates };

    const res = await this.safeQuery(
      "UPDATE approvals SET status = $1, draft_text = $2, critic_feedback = $3 WHERE id = $4",
      [updated.status, updated.draftText, updated.criticFeedback || "", id]
    );

    if (!res) {
      this.fileState.approvals[index] = updated;
      this.saveFile();
    }
    return updated;
  }

  // --- Queue Tasks ---
  async addTask(task: Omit<QueueTask, "id" | "attemptCount">): Promise<QueueTask> {
    const newTask: QueueTask = {
      ...task,
      id: "task-" + Math.random().toString(36).substr(2, 9),
      attemptCount: 0
    };

    const res = await this.safeQuery(
      "INSERT INTO queue_tasks (id, lead_id, lead_name, lead_company, workflow_id, step_index, scheduled_time, status, attempt_count) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
      [newTask.id, newTask.leadId, newTask.leadName, newTask.leadCompany, newTask.workflowId, newTask.stepIndex, newTask.scheduledTime, newTask.status, newTask.attemptCount]
    );

    if (!res) {
      this.fileState.queueTasks.push(newTask);
      this.saveFile();
    }
    return newTask;
  }

  async updateTask(id: string, updates: Partial<QueueTask>): Promise<QueueTask> {
    const tasks = await this.getQueueTasks();
    const index = tasks.findIndex(t => t.id === id);
    if (index === -1) throw new Error("Task not found");
    const updated = { ...tasks[index], ...updates };

    const res = await this.safeQuery(
      "UPDATE queue_tasks SET status = $1, scheduled_time = $2, failure_reason = $3, attempt_count = $4 WHERE id = $5",
      [updated.status, updated.scheduledTime, updated.failureReason || null, updated.attemptCount, id]
    );

    if (!res) {
      this.fileState.queueTasks[index] = updated;
      this.saveFile();
    }
    return updated;
  }

  async deleteTask(id: string) {
    await this.safeQuery("DELETE FROM queue_tasks WHERE id = $1", [id]);
    this.fileState.queueTasks = this.fileState.queueTasks.filter(t => t.id !== id);
    this.saveFile();
  }

  // --- Notifications ---
  async addNotification(title: string, message: string, type: "info" | "success" | "warning" | "error"): Promise<Notification> {
    const newNotif: Notification = {
      id: "notif-" + Math.random().toString(36).substr(2, 9),
      title,
      message,
      type,
      read: false,
      timestamp: new Date().toISOString()
    };

    const res = await this.safeQuery(
      "INSERT INTO notifications (id, title, message, type, read, timestamp) VALUES ($1, $2, $3, $4, $5, $6)",
      [newNotif.id, newNotif.title, newNotif.message, newNotif.type, newNotif.read, newNotif.timestamp]
    );

    if (!res) {
      this.fileState.notifications.unshift(newNotif);
      if (this.fileState.notifications.length > 50) {
        this.fileState.notifications.pop();
      }
      this.saveFile();
    }
    return newNotif;
  }

  async markAllNotificationsRead() {
    await this.safeQuery("UPDATE notifications SET read = TRUE");
    this.fileState.notifications.forEach(n => n.read = true);
    this.saveFile();
  }

  // --- Active Session & Device Tracking ---
  async addSession(userId: string, ip: string, userAgent: string, device: string): Promise<string> {
    const sessionId = "sess-" + Math.random().toString(36).substr(2, 9);
    await this.safeQuery(
      "INSERT INTO user_sessions (id, user_id, ip_address, user_agent, device) VALUES ($1, $2, $3, $4, $5)",
      [sessionId, userId, ip, userAgent, device]
    );
    return sessionId;
  }

  async getSessions(userId: string): Promise<any[]> {
    const res = await this.safeQuery("SELECT * FROM user_sessions WHERE user_id = $1 ORDER BY last_active DESC", [userId]);
    if (res) {
      return res.rows.map(row => ({
        id: row.id,
        userId: row.user_id,
        ipAddress: row.ip_address,
        userAgent: row.user_agent,
        device: row.device,
        lastActive: row.last_active
      }));
    }
    return [
      {
        id: "sess-fallback-1",
        userId,
        ipAddress: "127.0.0.1",
        userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
        device: "Desktop",
        lastActive: new Date().toISOString()
      }
    ];
  }

  async revokeSession(sessionId: string) {
    await this.safeQuery("DELETE FROM user_sessions WHERE id = $1", [sessionId]);
  }

  // --- Password Reset & Email Verification Helpers ---
  async setPasswordResetCode(email: string, code: string, expires: Date) {
    await this.safeQuery(
      "UPDATE users SET reset_code = $1, reset_expires = $2 WHERE email = $3",
      [code, expires.toISOString(), email.toLowerCase()]
    );
  }

  async verifyResetCode(email: string, code: string): Promise<boolean> {
    const res = await this.safeQuery(
      "SELECT * FROM users WHERE email = $1 AND reset_code = $2 AND reset_expires > NOW()",
      [email.toLowerCase(), code]
    );
    if (res && res.rows.length > 0) {
      return true;
    }
    return false;
  }

  async setUserVerified(userId: string) {
    await this.safeQuery("UPDATE users SET is_verified = TRUE WHERE id = $1", [userId]);
  }

  async registerVerificationToken(userId: string, token: string) {
    await this.safeQuery("UPDATE users SET verification_token = $1 WHERE id = $2", [token, userId]);
  }

  async getUserByVerificationToken(token: string): Promise<User | null> {
    const res = await this.safeQuery("SELECT * FROM users WHERE verification_token = $1", [token]);
    if (res && res.rows.length > 0) {
      const row = res.rows[0];
      return {
        id: row.id,
        email: row.email,
        name: row.name,
        role: row.role,
        avatarUrl: row.avatar_url,
        permissions: row.permissions || []
      };
    }
    return null;
  }

  // --- MODULE 5: CONTENT CREATION & GENERATION STORE ---
  async getContents(): Promise<any[]> {
    const res = await this.safeQuery("SELECT * FROM contents ORDER BY updated_at DESC");
    if (res) {
      return res.rows.map((row: any) => ({
        id: row.id,
        title: row.title,
        body: row.body,
        type: row.type,
        platform: row.platform,
        status: row.status,
        variables: row.variables || null,
        createdBy: row.created_by,
        createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
        updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString()
      }));
    }
    if (!this.fileState.contents) this.fileState.contents = [];
    return this.fileState.contents;
  }

  async getContentById(id: string): Promise<any | null> {
    const res = await this.safeQuery("SELECT * FROM contents WHERE id = $1", [id]);
    if (res && res.rows.length > 0) {
      const row = res.rows[0];
      return {
        id: row.id,
        title: row.title,
        body: row.body,
        type: row.type,
        platform: row.platform,
        status: row.status,
        variables: row.variables || null,
        createdBy: row.created_by,
        createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
        updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString()
      };
    }
    if (!this.fileState.contents) this.fileState.contents = [];
    return this.fileState.contents.find(c => c.id === id) || null;
  }

  async createContent(content: any): Promise<any> {
    const id = content.id || "cnt-" + Math.random().toString(36).substr(2, 9);
    const newContent = {
      id,
      title: content.title,
      body: content.body,
      type: content.type,
      platform: content.platform || "",
      status: content.status || "draft",
      variables: content.variables || {},
      createdBy: content.createdBy || "user-admin",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const res = await this.safeQuery(
      "INSERT INTO contents (id, title, body, type, platform, status, variables, created_by, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)",
      [
        id, newContent.title, newContent.body, newContent.type, newContent.platform,
        newContent.status, JSON.stringify(newContent.variables), newContent.createdBy,
        newContent.createdAt, newContent.updatedAt
      ]
    );

    if (!this.fileState.contents) this.fileState.contents = [];
    this.fileState.contents.unshift(newContent);
    this.saveFile();

    await this.createContentVersion(id, newContent.body, newContent.createdBy);

    return newContent;
  }

  async updateContent(id: string, updates: any): Promise<any> {
    const current = await this.getContentById(id);
    if (!current) throw new Error("Content item not found");

    const updated = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    const res = await this.safeQuery(
      "UPDATE contents SET title = $1, body = $2, type = $3, platform = $4, status = $5, variables = $6, updated_at = $7 WHERE id = $8",
      [
        updated.title, updated.body, updated.type, updated.platform,
        updated.status, typeof updated.variables === "string" ? updated.variables : JSON.stringify(updated.variables), updated.updatedAt, id
      ]
    );

    if (!this.fileState.contents) this.fileState.contents = [];
    const idx = this.fileState.contents.findIndex(c => c.id === id);
    if (idx !== -1) {
      this.fileState.contents[idx] = updated;
    } else {
      this.fileState.contents.unshift(updated);
    }
    this.saveFile();

    return updated;
  }

  async deleteContent(id: string): Promise<boolean> {
    await this.safeQuery("DELETE FROM contents WHERE id = $1", [id]);
    await this.safeQuery("DELETE FROM content_versions WHERE content_id = $1", [id]);

    if (!this.fileState.contents) this.fileState.contents = [];
    this.fileState.contents = this.fileState.contents.filter(c => c.id !== id);
    
    if (this.fileState.contentVersions) {
      this.fileState.contentVersions = this.fileState.contentVersions.filter((v: any) => v.contentId !== id);
    }
    this.saveFile();
    return true;
  }

  async getContentVersions(contentId: string): Promise<any[]> {
    const res = await this.safeQuery("SELECT * FROM content_versions WHERE content_id = $1 ORDER BY created_at DESC", [contentId]);
    if (res) {
      return res.rows.map((row: any) => ({
        id: row.id,
        contentId: row.content_id,
        body: row.body,
        createdBy: row.created_by,
        createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString()
      }));
    }
    if (!this.fileState.contentVersions) this.fileState.contentVersions = [];
    return this.fileState.contentVersions.filter((v: any) => v.contentId === contentId);
  }

  async createContentVersion(contentId: string, body: string, userId: string): Promise<any> {
    const id = "ver-" + Math.random().toString(36).substr(2, 9);
    const newVer = {
      id,
      contentId,
      body,
      createdBy: userId,
      createdAt: new Date().toISOString()
    };

    const res = await this.safeQuery(
      "INSERT INTO content_versions (id, content_id, body, created_by, created_at) VALUES ($1, $2, $3, $4, $5)",
      [id, contentId, body, userId, newVer.createdAt]
    );

    if (!this.fileState.contentVersions) this.fileState.contentVersions = [];
    this.fileState.contentVersions.unshift(newVer);
    this.saveFile();

    return newVer;
  }

  async getContentTemplates(): Promise<any[]> {
    const res = await this.safeQuery("SELECT * FROM content_templates ORDER BY category ASC, title ASC");
    if (res) {
      return res.rows.map((row: any) => ({
        id: row.id,
        title: row.title,
        templateText: row.template_text,
        category: row.category,
        tone: row.tone,
        language: row.language,
        variables: row.variables || []
      }));
    }
    if (!this.fileState.contentTemplates) this.fileState.contentTemplates = DEFAULT_CONTENT_TEMPLATES;
    return this.fileState.contentTemplates;
  }

  async createContentTemplate(template: any): Promise<any> {
    const id = template.id || "ct-" + Math.random().toString(36).substr(2, 9);
    const newT = {
      id,
      title: template.title,
      templateText: template.templateText,
      category: template.category,
      tone: template.tone || "Professional",
      language: template.language || "English",
      variables: template.variables || []
    };

    const res = await this.safeQuery(
      "INSERT INTO content_templates (id, title, template_text, category, tone, language, variables) VALUES ($1, $2, $3, $4, $5, $6, $7)",
      [id, newT.title, newT.templateText, newT.category, newT.tone, newT.language, newT.variables]
    );

    if (!this.fileState.contentTemplates) this.fileState.contentTemplates = DEFAULT_CONTENT_TEMPLATES;
    this.fileState.contentTemplates.push(newT);
    this.saveFile();

    return newT;
  }

  async getContentAnalytics(): Promise<any[]> {
    const res = await this.safeQuery("SELECT * FROM content_analytics ORDER BY created_at DESC");
    if (res) {
      return res.rows.map((row: any) => ({
        id: row.id,
        contentId: row.content_id,
        action: row.action,
        contentType: row.content_type,
        tokensUsed: row.tokens_used,
        estimatedCost: row.estimated_cost,
        createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString()
      }));
    }
    if (!this.fileState.contentAnalytics) this.fileState.contentAnalytics = [];
    return this.fileState.contentAnalytics;
  }

  async logContentAnalytics(contentId: string | null, action: string, contentType: string, tokens: number, cost: number): Promise<any> {
    const id = "can-" + Math.random().toString(36).substr(2, 9);
    const logItem = {
      id,
      contentId,
      action,
      contentType,
      tokensUsed: tokens || 0,
      estimatedCost: cost || 0.0,
      createdAt: new Date().toISOString()
    };

    const res = await this.safeQuery(
      "INSERT INTO content_analytics (id, content_id, action, content_type, tokens_used, estimated_cost, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)",
      [id, contentId, action, contentType, tokens, cost, logItem.createdAt]
    );

    if (!this.fileState.contentAnalytics) this.fileState.contentAnalytics = [];
    this.fileState.contentAnalytics.unshift(logItem);
    this.saveFile();

    return logItem;
  }

  // --- Token Blacklist ---
  async isTokenBlacklisted(token: string): Promise<boolean> {
    const res = await this.safeQuery("SELECT 1 FROM token_blacklist WHERE token = $1", [token]);
    if (res && res.rows.length > 0) return true;
    if (!this.fileState.tokenBlacklist) this.fileState.tokenBlacklist = [];
    return this.fileState.tokenBlacklist.some((item: any) => item.token === token);
  }

  async blacklistToken(token: string, expiresAt?: Date): Promise<void> {
    const expiresStr = expiresAt ? expiresAt.toISOString() : null;
    await this.safeQuery("INSERT INTO token_blacklist (token, expires_at) VALUES ($1, $2) ON CONFLICT DO NOTHING", [token, expiresStr]);
    if (!this.fileState.tokenBlacklist) this.fileState.tokenBlacklist = [];
    this.fileState.tokenBlacklist.push({ token, revokedAt: new Date().toISOString(), expiresAt: expiresStr });
    this.saveFile();
  }

  // --- Scheduled Content CRUD ---
  async addScheduledContent(item: {
    contentId: string;
    title: string;
    body: string;
    platform: string;
    status: string;
    scheduledTime: string;
    timezone?: string;
    recurrence?: string;
    createdBy: string;
    campaign?: string;
  }): Promise<any> {
    const id = "sch-" + Math.random().toString(36).substr(2, 9);
    const dbItem = {
      id,
      contentId: item.contentId,
      title: item.title,
      body: item.body,
      platform: item.platform,
      status: item.status || "draft",
      scheduledTime: item.scheduledTime,
      timezone: item.timezone || "UTC",
      recurrence: item.recurrence || "none",
      createdBy: item.createdBy,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      campaign: item.campaign || ""
    };

    await this.safeQuery(
      "INSERT INTO scheduled_contents (id, content_id, title, body, platform, status, scheduled_time, timezone, recurrence, created_by, created_at, updated_at, campaign) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)",
      [id, dbItem.contentId, dbItem.title, dbItem.body, dbItem.platform, dbItem.status, dbItem.scheduledTime, dbItem.timezone, dbItem.recurrence, dbItem.createdBy, dbItem.createdAt, dbItem.updatedAt, dbItem.campaign]
    );

    if (!this.fileState.scheduledContents) this.fileState.scheduledContents = [];
    this.fileState.scheduledContents.unshift(dbItem);
    this.saveFile();

    // Create a calendar event automatically
    await this.addCalendarEvent({
      title: dbItem.title,
      contentId: dbItem.contentId,
      scheduledContentId: id,
      startTime: dbItem.scheduledTime,
      endTime: new Date(new Date(dbItem.scheduledTime).getTime() + 30 * 60 * 1000).toISOString(),
      status: dbItem.status,
      platform: dbItem.platform,
      color: dbItem.platform === "linkedin" ? "blue" : dbItem.platform === "instagram" ? "pink" : "gray"
    });

    return dbItem;
  }

  async getScheduledContents(filters: { platform?: string; contentType?: string; status?: string; author?: string; campaign?: string } = {}): Promise<any[]> {
    let queryStr = "SELECT * FROM scheduled_contents WHERE 1=1";
    const params: any[] = [];
    let pCount = 1;
    if (filters.platform) {
      queryStr += ` AND platform = $${pCount++}`;
      params.push(filters.platform);
    }
    if (filters.status) {
      queryStr += ` AND status = $${pCount++}`;
      params.push(filters.status);
    }
    if (filters.author) {
      queryStr += ` AND created_by = $${pCount++}`;
      params.push(filters.author);
    }
    if (filters.campaign) {
      queryStr += ` AND campaign = $${pCount++}`;
      params.push(filters.campaign);
    }
    queryStr += " ORDER BY scheduled_time ASC";
    
    const res = await this.safeQuery(queryStr, params);
    if (res) {
      return res.rows.map((row: any) => ({
        id: row.id,
        contentId: row.content_id,
        title: row.title,
        body: row.body,
        platform: row.platform,
        status: row.status,
        scheduledTime: row.scheduled_time,
        timezone: row.timezone,
        recurrence: row.recurrence,
        createdBy: row.created_by,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        campaign: row.campaign
      }));
    }

    if (!this.fileState.scheduledContents) this.fileState.scheduledContents = [];
    let list = [...this.fileState.scheduledContents];
    if (filters.platform) list = list.filter(item => item.platform === filters.platform);
    if (filters.status) list = list.filter(item => item.status === filters.status);
    if (filters.author) list = list.filter(item => item.createdBy === filters.author);
    if (filters.campaign) list = list.filter(item => item.campaign === filters.campaign);
    return list;
  }

  async getScheduledContent(id: string): Promise<any | null> {
    const res = await this.safeQuery("SELECT * FROM scheduled_contents WHERE id = $1", [id]);
    if (res && res.rows.length > 0) {
      const row = res.rows[0];
      return {
        id: row.id,
        contentId: row.content_id,
        title: row.title,
        body: row.body,
        platform: row.platform,
        status: row.status,
        scheduledTime: row.scheduled_time,
        timezone: row.timezone,
        recurrence: row.recurrence,
        createdBy: row.created_by,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        campaign: row.campaign
      };
    }
    if (!this.fileState.scheduledContents) this.fileState.scheduledContents = [];
    return this.fileState.scheduledContents.find((s: any) => s.id === id) || null;
  }

  async updateScheduledContent(id: string, updates: Partial<{
    title: string;
    body: string;
    platform: string;
    status: string;
    scheduledTime: string;
    timezone: string;
    recurrence: string;
    campaign: string;
  }>): Promise<any> {
    const current = await this.getScheduledContent(id);
    if (!current) throw new Error("Scheduled content not found.");

    const merged = { ...current, ...updates, updatedAt: new Date().toISOString() };
    
    let queryStr = "UPDATE scheduled_contents SET ";
    const params: any[] = [];
    let pCount = 1;
    const keys = Object.keys(updates);
    keys.forEach((key, index) => {
      const dbKey = key === "contentId" ? "content_id" : key === "scheduledTime" ? "scheduled_time" : key;
      queryStr += `${dbKey} = $${pCount++}${index === keys.length - 1 ? "" : ", "}`;
      params.push((updates as any)[key]);
    });
    queryStr += `, updated_at = $${pCount++} WHERE id = $${pCount++}`;
    params.push(merged.updatedAt, id);

    if (keys.length > 0) {
      await this.safeQuery(queryStr, params);
    }

    if (!this.fileState.scheduledContents) this.fileState.scheduledContents = [];
    const index = this.fileState.scheduledContents.findIndex((s: any) => s.id === id);
    if (index !== -1) {
      this.fileState.scheduledContents[index] = merged;
    }
    this.saveFile();

    // Update matching calendar events
    await this.updateCalendarEventByScheduledContent(id, {
      title: merged.title,
      startTime: merged.scheduledTime,
      endTime: new Date(new Date(merged.scheduledTime).getTime() + 30 * 60 * 1000).toISOString(),
      status: merged.status,
      platform: merged.platform
    });

    return merged;
  }

  async deleteScheduledContent(id: string): Promise<boolean> {
    await this.safeQuery("DELETE FROM scheduled_contents WHERE id = $1", [id]);
    await this.safeQuery("DELETE FROM calendar_events WHERE scheduled_content_id = $1", [id]);
    await this.safeQuery("DELETE FROM content_approvals WHERE scheduled_content_id = $1", [id]);
    await this.safeQuery("DELETE FROM publishing_jobs WHERE scheduled_content_id = $1", [id]);

    if (!this.fileState.scheduledContents) this.fileState.scheduledContents = [];
    this.fileState.scheduledContents = this.fileState.scheduledContents.filter((s: any) => s.id !== id);

    if (this.fileState.calendarEvents) {
      this.fileState.calendarEvents = this.fileState.calendarEvents.filter((c: any) => c.scheduledContentId !== id);
    }
    if (this.fileState.contentApprovals) {
      this.fileState.contentApprovals = this.fileState.contentApprovals.filter((a: any) => a.scheduledContentId !== id);
    }
    if (this.fileState.publishingJobs) {
      this.fileState.publishingJobs = this.fileState.publishingJobs.filter((j: any) => j.scheduledContentId !== id);
    }
    this.saveFile();
    return true;
  }

  // --- Content Approvals ---
  async addContentApproval(item: {
    contentId: string;
    scheduledContentId: string;
    status: string;
    reviewerId?: string;
    reviewerName?: string;
    comments?: string;
    approvalNotes?: string;
    revisionRequests?: string;
  }): Promise<any> {
    const id = "apr-" + Math.random().toString(36).substr(2, 9);
    const dbItem = {
      id,
      contentId: item.contentId,
      scheduledContentId: item.scheduledContentId,
      status: item.status || "Pending Approval",
      reviewerId: item.reviewerId || "",
      reviewerName: item.reviewerName || "",
      comments: item.comments || "",
      approvalNotes: item.approvalNotes || "",
      revisionRequests: item.revisionRequests || "",
      approvalHistory: [],
      updatedAt: new Date().toISOString()
    };

    await this.safeQuery(
      "INSERT INTO content_approvals (id, content_id, scheduled_content_id, status, reviewer_id, reviewer_name, comments, approval_notes, revision_requests, approval_history, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)",
      [id, dbItem.contentId, dbItem.scheduledContentId, dbItem.status, dbItem.reviewerId, dbItem.reviewerName, dbItem.comments, dbItem.approvalNotes, dbItem.revisionRequests, JSON.stringify(dbItem.approvalHistory), dbItem.updatedAt]
    );

    if (!this.fileState.contentApprovals) this.fileState.contentApprovals = [];
    this.fileState.contentApprovals.unshift(dbItem);
    this.saveFile();
    return dbItem;
  }

  async getContentApprovals(scheduledContentId?: string): Promise<any[]> {
    let queryStr = "SELECT * FROM content_approvals";
    const params: any[] = [];
    if (scheduledContentId) {
      queryStr += " WHERE scheduled_content_id = $1";
      params.push(scheduledContentId);
    }
    queryStr += " ORDER BY updated_at DESC";

    const res = await this.safeQuery(queryStr, params);
    if (res) {
      return res.rows.map((row: any) => ({
        id: row.id,
        contentId: row.content_id,
        scheduledContentId: row.scheduled_content_id,
        status: row.status,
        reviewerId: row.reviewer_id,
        reviewerName: row.reviewer_name,
        comments: row.comments,
        approvalNotes: row.approval_notes,
        revisionRequests: row.revision_requests,
        approvalHistory: typeof row.approval_history === "string" ? JSON.parse(row.approval_history) : row.approval_history,
        updatedAt: row.updated_at
      }));
    }

    if (!this.fileState.contentApprovals) this.fileState.contentApprovals = [];
    let list = [...this.fileState.contentApprovals];
    if (scheduledContentId) list = list.filter((a: any) => a.scheduledContentId === scheduledContentId);
    return list;
  }

  async updateContentApproval(id: string, updates: Partial<{
    status: string;
    reviewerId: string;
    reviewerName: string;
    comments: string;
    approvalNotes: string;
    revisionRequests: string;
    approvalHistory: any[];
  }>): Promise<any> {
    const list = await this.getContentApprovals();
    const current = list.find((a: any) => a.id === id);
    if (!current) throw new Error("Approval record not found.");

    const merged = { ...current, ...updates, updatedAt: new Date().toISOString() };
    
    let queryStr = "UPDATE content_approvals SET ";
    const params: any[] = [];
    let pCount = 1;
    const keys = Object.keys(updates);
    keys.forEach((key, index) => {
      const dbKey = key === "scheduledContentId" ? "scheduled_content_id" : key === "reviewerId" ? "reviewer_id" : key === "reviewerName" ? "reviewer_name" : key === "approvalNotes" ? "approval_notes" : key === "revisionRequests" ? "revision_requests" : key === "approvalHistory" ? "approval_history" : key;
      const value = key === "approvalHistory" ? JSON.stringify((updates as any)[key]) : (updates as any)[key];
      queryStr += `${dbKey} = $${pCount++}${index === keys.length - 1 ? "" : ", "}`;
      params.push(value);
    });
    queryStr += `, updated_at = $${pCount++} WHERE id = $${pCount++}`;
    params.push(merged.updatedAt, id);

    if (keys.length > 0) {
      await this.safeQuery(queryStr, params);
    }

    if (!this.fileState.contentApprovals) this.fileState.contentApprovals = [];
    const index = this.fileState.contentApprovals.findIndex((a: any) => a.id === id);
    if (index !== -1) {
      this.fileState.contentApprovals[index] = merged;
    }
    this.saveFile();
    return merged;
  }

  // --- Publishing Jobs ---
  async addPublishingJob(job: {
    scheduledContentId: string;
    status: string;
    retryCount?: number;
    maxRetries?: number;
    errorMessage?: string;
    delayedUntil?: string;
    cronExpression?: string;
  }): Promise<any> {
    const id = "job-" + Math.random().toString(36).substr(2, 9);
    const dbItem = {
      id,
      scheduledContentId: job.scheduledContentId,
      status: job.status,
      retryCount: job.retryCount || 0,
      maxRetries: job.maxRetries || 3,
      errorMessage: job.errorMessage || null,
      delayedUntil: job.delayedUntil || null,
      cronExpression: job.cronExpression || null,
      lastRun: null,
      nextRun: job.delayedUntil || new Date().toISOString()
    };

    await this.safeQuery(
      "INSERT INTO publishing_jobs (id, scheduled_content_id, status, retry_count, max_retries, error_message, delayed_until, cron_expression, last_run, next_run) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)",
      [id, dbItem.scheduledContentId, dbItem.status, dbItem.retryCount, dbItem.maxRetries, dbItem.errorMessage, dbItem.delayedUntil, dbItem.cronExpression, dbItem.lastRun, dbItem.nextRun]
    );

    if (!this.fileState.publishingJobs) this.fileState.publishingJobs = [];
    this.fileState.publishingJobs.push(dbItem);
    this.saveFile();
    return dbItem;
  }

  async getPublishingJobs(): Promise<any[]> {
    const res = await this.safeQuery("SELECT * FROM publishing_jobs ORDER BY next_run ASC");
    if (res) {
      return res.rows.map((row: any) => ({
        id: row.id,
        scheduledContentId: row.scheduled_content_id,
        status: row.status,
        retryCount: row.retry_count,
        maxRetries: row.max_retries,
        errorMessage: row.error_message,
        delayedUntil: row.delayed_until,
        cronExpression: row.cron_expression,
        lastRun: row.last_run,
        nextRun: row.next_run
      }));
    }
    if (!this.fileState.publishingJobs) this.fileState.publishingJobs = [];
    return this.fileState.publishingJobs;
  }

  async updatePublishingJob(id: string, updates: Partial<{
    status: string;
    retryCount: number;
    errorMessage: string;
    delayedUntil: string;
    lastRun: string;
    nextRun: string;
  }>): Promise<any> {
    const jobs = await this.getPublishingJobs();
    const current = jobs.find((j: any) => j.id === id);
    if (!current) throw new Error("Publishing job not found.");

    const merged = { ...current, ...updates };

    let queryStr = "UPDATE publishing_jobs SET ";
    const params: any[] = [];
    let pCount = 1;
    const keys = Object.keys(updates);
    keys.forEach((key, index) => {
      const dbKey = key === "scheduledContentId" ? "scheduled_content_id" : key === "retryCount" ? "retry_count" : key === "errorMessage" ? "error_message" : key === "delayedUntil" ? "delayed_until" : key === "lastRun" ? "last_run" : key === "nextRun" ? "next_run" : key;
      queryStr += `${dbKey} = $${pCount++}${index === keys.length - 1 ? "" : ", "}`;
      params.push((updates as any)[key]);
    });
    queryStr += ` WHERE id = $${pCount++}`;
    params.push(id);

    if (keys.length > 0) {
      await this.safeQuery(queryStr, params);
    }

    if (!this.fileState.publishingJobs) this.fileState.publishingJobs = [];
    const index = this.fileState.publishingJobs.findIndex((j: any) => j.id === id);
    if (index !== -1) {
      this.fileState.publishingJobs[index] = merged;
    }
    this.saveFile();
    return merged;
  }

  // --- Publishing History & Action Logs ---
  async addPublishingHistory(history: {
    scheduledContentId: string;
    platform: string;
    status: string;
    executionTime?: number;
    responsePayload?: string;
    errorLog?: string;
  }): Promise<any> {
    const id = "his-" + Math.random().toString(36).substr(2, 9);
    const dbItem = {
      id,
      scheduledContentId: history.scheduledContentId,
      platform: history.platform,
      status: history.status,
      executionTime: history.executionTime || 0,
      responsePayload: history.responsePayload || "",
      errorLog: history.errorLog || "",
      publishedAt: new Date().toISOString()
    };

    await this.safeQuery(
      "INSERT INTO publishing_history (id, scheduled_content_id, platform, status, execution_time, response_payload, error_log, published_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
      [id, dbItem.scheduledContentId, dbItem.platform, dbItem.status, dbItem.executionTime, dbItem.responsePayload, dbItem.errorLog, dbItem.publishedAt]
    );

    if (!this.fileState.publishingHistory) this.fileState.publishingHistory = [];
    this.fileState.publishingHistory.unshift(dbItem);
    this.saveFile();

    // Increment publishing analytics
    await this.incrementSchedulingAnalytics(dbItem.platform, dbItem.status === "published" ? "success" : "failed");

    return dbItem;
  }

  async getPublishingHistories(): Promise<any[]> {
    const res = await this.safeQuery("SELECT * FROM publishing_history ORDER BY published_at DESC");
    if (res) {
      return res.rows.map((row: any) => ({
        id: row.id,
        scheduledContentId: row.scheduled_content_id,
        platform: row.platform,
        status: row.status,
        executionTime: row.execution_time,
        responsePayload: row.response_payload,
        errorLog: row.error_log,
        publishedAt: row.published_at
      }));
    }
    if (!this.fileState.publishingHistory) this.fileState.publishingHistory = [];
    return this.fileState.publishingHistory;
  }

  // --- Calendar Events ---
  async addCalendarEvent(event: {
    title: string;
    contentId: string;
    scheduledContentId: string;
    startTime: string;
    endTime: string;
    status: string;
    platform: string;
    color?: string;
  }): Promise<any> {
    const id = "ev-" + Math.random().toString(36).substr(2, 9);
    const dbItem = {
      id,
      title: event.title,
      contentId: event.contentId,
      scheduledContentId: event.scheduledContentId,
      startTime: event.startTime,
      endTime: event.endTime,
      status: event.status,
      platform: event.platform,
      color: event.color || "blue"
    };

    await this.safeQuery(
      "INSERT INTO calendar_events (id, title, content_id, scheduled_content_id, start_time, end_time, status, platform, color) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
      [id, dbItem.title, dbItem.contentId, dbItem.scheduledContentId, dbItem.startTime, dbItem.endTime, dbItem.status, dbItem.platform, dbItem.color]
    );

    if (!this.fileState.calendarEvents) this.fileState.calendarEvents = [];
    this.fileState.calendarEvents.push(dbItem);
    this.saveFile();
    return dbItem;
  }

  async getCalendarEvents(): Promise<any[]> {
    const res = await this.safeQuery("SELECT * FROM calendar_events ORDER BY start_time ASC");
    if (res) {
      return res.rows.map((row: any) => ({
        id: row.id,
        title: row.title,
        contentId: row.content_id,
        scheduledContentId: row.scheduled_content_id,
        startTime: row.start_time,
        endTime: row.end_time,
        status: row.status,
        platform: row.platform,
        color: row.color
      }));
    }
    if (!this.fileState.calendarEvents) this.fileState.calendarEvents = [];
    return this.fileState.calendarEvents;
  }

  async updateCalendarEventByScheduledContent(scheduledContentId: string, updates: Partial<{
    title: string;
    startTime: string;
    endTime: string;
    status: string;
    platform: string;
    color: string;
  }>): Promise<void> {
    const events = await this.getCalendarEvents();
    const current = events.find((e: any) => e.scheduledContentId === scheduledContentId);
    if (!current) return;

    let queryStr = "UPDATE calendar_events SET ";
    const params: any[] = [];
    let pCount = 1;
    const keys = Object.keys(updates);
    keys.forEach((key, index) => {
      const dbKey = key === "startTime" ? "start_time" : key === "endTime" ? "end_time" : key;
      queryStr += `${dbKey} = $${pCount++}${index === keys.length - 1 ? "" : ", "}`;
      params.push((updates as any)[key]);
    });
    queryStr += " WHERE scheduled_content_id = $" + pCount;
    params.push(scheduledContentId);

    if (keys.length > 0) {
      await this.safeQuery(queryStr, params);
    }

    if (!this.fileState.calendarEvents) this.fileState.calendarEvents = [];
    const index = this.fileState.calendarEvents.findIndex((e: any) => e.scheduledContentId === scheduledContentId);
    if (index !== -1) {
      this.fileState.calendarEvents[index] = { ...this.fileState.calendarEvents[index], ...updates };
    }
    this.saveFile();
  }

  // --- Timezone Profiles ---
  async getTimezoneProfile(userId: string): Promise<any> {
    const res = await this.safeQuery("SELECT * FROM timezone_profiles WHERE user_id = $1", [userId]);
    if (res && res.rows.length > 0) {
      const row = res.rows[0];
      return {
        userId: row.user_id,
        timezone: row.timezone,
        region: row.region,
        country: row.country,
        dstHandling: row.dst_handling
      };
    }
    if (!this.fileState.timezoneProfiles) this.fileState.timezoneProfiles = [];
    const found = this.fileState.timezoneProfiles.find((p: any) => p.userId === userId);
    return found || { userId, timezone: "UTC", region: "UTC", country: "Global", dstHandling: true };
  }

  async setTimezoneProfile(profile: {
    userId: string;
    timezone: string;
    region?: string;
    country?: string;
    dstHandling?: boolean;
  }): Promise<any> {
    const dbItem = {
      userId: profile.userId,
      timezone: profile.timezone,
      region: profile.region || "UTC",
      country: profile.country || "Global",
      dstHandling: profile.dstHandling !== undefined ? profile.dstHandling : true
    };

    await this.safeQuery(
      "INSERT INTO timezone_profiles (user_id, timezone, region, country, dst_handling) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (user_id) DO UPDATE SET timezone = EXCLUDED.timezone, region = EXCLUDED.region, country = EXCLUDED.country, dst_handling = EXCLUDED.dst_handling",
      [dbItem.userId, dbItem.timezone, dbItem.region, dbItem.country, dbItem.dstHandling]
    );

    if (!this.fileState.timezoneProfiles) this.fileState.timezoneProfiles = [];
    const index = this.fileState.timezoneProfiles.findIndex((p: any) => p.userId === profile.userId);
    if (index !== -1) {
      this.fileState.timezoneProfiles[index] = dbItem;
    } else {
      this.fileState.timezoneProfiles.push(dbItem);
    }
    this.saveFile();
    return dbItem;
  }

  // --- Scheduling Analytics ---
  async getSchedulingAnalytics(): Promise<any> {
    const res = await this.safeQuery("SELECT * FROM scheduling_analytics LIMIT 1");
    if (res && res.rows.length > 0) {
      const row = res.rows[0];
      return {
        id: row.id,
        totalScheduled: row.total_scheduled,
        totalPublished: row.total_published,
        totalFailed: row.total_failed,
        avgApprovalTimeSeconds: row.avg_approval_time_seconds,
        platformDistribution: typeof row.platform_distribution === "string" ? JSON.parse(row.platform_distribution) : row.platform_distribution,
        timezoneDistribution: typeof row.timezone_distribution === "string" ? JSON.parse(row.timezone_distribution) : row.timezone_distribution
      };
    }
    
    if (!this.fileState.schedulingAnalytics) this.fileState.schedulingAnalytics = [];
    if (this.fileState.schedulingAnalytics.length === 0) {
      const defaultAnalytics = {
        id: "sa-default",
        totalScheduled: 0,
        totalPublished: 0,
        totalFailed: 0,
        avgApprovalTimeSeconds: 3600,
        platformDistribution: { linkedin: 0, twitter: 0, facebook: 0, instagram: 0, job: 0 },
        timezoneDistribution: { UTC: 0 }
      };
      this.fileState.schedulingAnalytics.push(defaultAnalytics);
      this.saveFile();
    }
    return this.fileState.schedulingAnalytics[0];
  }

  async incrementSchedulingAnalytics(platform: string, status: "scheduled" | "success" | "failed"): Promise<void> {
    const current = await this.getSchedulingAnalytics();
    
    if (status === "scheduled") current.totalScheduled++;
    else if (status === "success") current.totalPublished++;
    else if (status === "failed") current.totalFailed++;

    const plat = platform ? platform.toLowerCase() : "linkedin";
    current.platformDistribution[plat] = (current.platformDistribution[plat] || 0) + 1;

    await this.safeQuery(
      "INSERT INTO scheduling_analytics (id, total_scheduled, total_published, total_failed, avg_approval_time_seconds, platform_distribution, timezone_distribution) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO UPDATE SET total_scheduled = EXCLUDED.total_scheduled, total_published = EXCLUDED.total_published, total_failed = EXCLUDED.total_failed, platform_distribution = EXCLUDED.platform_distribution, timezone_distribution = EXCLUDED.timezone_distribution",
      [current.id, current.totalScheduled, current.totalPublished, current.totalFailed, current.avgApprovalTimeSeconds, JSON.stringify(current.platformDistribution), JSON.stringify(current.timezoneDistribution)]
    );

    if (this.fileState.schedulingAnalytics && this.fileState.schedulingAnalytics.length > 0) {
      this.fileState.schedulingAnalytics[0] = current;
    }
    this.saveFile();
  }

  // --- Module 7 Database Access Functions ---

  private mapRowToConversation(row: any) {
    if (!row) return null;
    return {
      id: row.id,
      leadId: row.lead_id,
      platform: row.platform,
      status: row.status,
      priority: row.priority || 'medium',
      subject: row.subject,
      unreadCount: row.unread_count || 0,
      starred: row.starred || false,
      pinned: row.pinned || false,
      assignedTo: row.assigned_to,
      tags: row.tags || [],
      notes: row.notes || [],
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  private mapRowToMessage(row: any) {
    if (!row) return null;
    return {
      id: row.id,
      conversationId: row.conversation_id,
      senderId: row.sender_id,
      senderName: row.sender_name,
      senderRole: row.sender_role,
      body: row.body,
      attachments: typeof row.attachments === 'string' ? JSON.parse(row.attachments) : (row.attachments || []),
      isAi: row.is_ai || false,
      aiSuggestionUsed: row.ai_suggestion_used || false,
      status: row.status || 'sent',
      createdAt: row.created_at
    };
  }

  private mapRowToParticipant(row: any) {
    if (!row) return null;
    return {
      id: row.id,
      conversationId: row.conversation_id,
      userId: row.user_id,
      name: row.name,
      email: row.email,
      role: row.role
    };
  }

  private mapRowToDraft(row: any) {
    if (!row) return null;
    return {
      id: row.id,
      conversationId: row.conversation_id,
      body: row.body,
      lastSaved: row.last_saved
    };
  }

  private mapRowToInsight(row: any) {
    if (!row) return null;
    return {
      conversationId: row.conversation_id,
      summary: row.summary,
      sentiment: row.sentiment,
      responseProbability: row.response_probability || 0.0,
      recommendedAction: row.recommended_action,
      leadIntent: row.lead_intent,
      healthScore: row.health_score || 50,
      riskAlerts: row.risk_alerts || [],
      opportunityAlerts: row.opportunity_alerts || []
    };
  }

  async getConversations(filters?: { platform?: string; status?: string; assignedTo?: string; starred?: boolean }): Promise<any[]> {
    const queryParts: string[] = ["SELECT * FROM conversations WHERE 1=1"];
    const params: any[] = [];
    let pCount = 1;

    if (filters) {
      if (filters.platform) {
        queryParts.push(` AND platform = $${pCount++}`);
        params.push(filters.platform);
      }
      if (filters.status) {
        queryParts.push(` AND status = $${pCount++}`);
        params.push(filters.status);
      }
      if (filters.assignedTo) {
        queryParts.push(` AND assigned_to = $${pCount++}`);
        params.push(filters.assignedTo);
      }
      if (filters.starred !== undefined) {
        queryParts.push(` AND starred = $${pCount++}`);
        params.push(filters.starred);
      }
    }
    queryParts.push(" ORDER BY pinned DESC, updated_at DESC");

    const res = await this.safeQuery(queryParts.join(""), params);
    if (res) {
      return res.rows.map((row: any) => this.mapRowToConversation(row));
    }

    // File State fallback
    let list = this.fileState.conversations || [];
    if (filters) {
      if (filters.platform) list = list.filter(c => c.platform === filters.platform);
      if (filters.status) list = list.filter(c => c.status === filters.status);
      if (filters.assignedTo) list = list.filter(c => c.assignedTo === filters.assignedTo);
      if (filters.starred !== undefined) list = list.filter(c => c.starred === filters.starred);
    }
    return [...list].sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }

  async getConversation(id: string): Promise<any | null> {
    const res = await this.safeQuery("SELECT * FROM conversations WHERE id = $1", [id]);
    if (res && res.rows.length > 0) {
      return this.mapRowToConversation(res.rows[0]);
    }
    const list = this.fileState.conversations || [];
    return list.find(c => c.id === id) || null;
  }

  async addConversation(conv: any): Promise<any> {
    const newConv = {
      id: conv.id || "conv-" + Math.random().toString(36).substr(2, 9),
      leadId: conv.leadId || null,
      platform: conv.platform || "linkedin",
      status: conv.status || "Open",
      priority: conv.priority || "medium",
      subject: conv.subject || "No Subject",
      unreadCount: conv.unreadCount || 0,
      starred: conv.starred || false,
      pinned: conv.pinned || false,
      assignedTo: conv.assignedTo || null,
      tags: conv.tags || [],
      notes: conv.notes || [],
      createdAt: conv.createdAt || new Date().toISOString(),
      updatedAt: conv.updatedAt || new Date().toISOString()
    };

    const res = await this.safeQuery(
      "INSERT INTO conversations (id, lead_id, platform, status, priority, subject, unread_count, starred, pinned, assigned_to, tags, notes, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)",
      [newConv.id, newConv.leadId, newConv.platform, newConv.status, newConv.priority, newConv.subject, newConv.unreadCount, newConv.starred, newConv.pinned, newConv.assignedTo, newConv.tags, newConv.notes, newConv.createdAt, newConv.updatedAt]
    );

    if (!res) {
      if (!this.fileState.conversations) this.fileState.conversations = [];
      this.fileState.conversations.push(newConv);
      this.saveFile();
    }
    return newConv;
  }

  async updateConversation(id: string, updates: any): Promise<any> {
    const conv = await this.getConversation(id);
    if (!conv) throw new Error("Conversation not found");
    const updated = { ...conv, ...updates, updatedAt: new Date().toISOString() };

    const res = await this.safeQuery(
      "UPDATE conversations SET lead_id = $1, platform = $2, status = $3, priority = $4, subject = $5, unread_count = $6, starred = $7, pinned = $8, assigned_to = $9, tags = $10, notes = $11, updated_at = $12 WHERE id = $13",
      [updated.leadId, updated.platform, updated.status, updated.priority, updated.subject, updated.unreadCount, updated.starred, updated.pinned, updated.assignedTo, updated.tags, updated.notes, updated.updatedAt, id]
    );

    if (!res) {
      const idx = this.fileState.conversations?.findIndex(c => c.id === id);
      if (idx !== undefined && idx !== -1 && this.fileState.conversations) {
        this.fileState.conversations[idx] = updated;
        this.saveFile();
      }
    }
    return updated;
  }

  async deleteConversation(id: string): Promise<boolean> {
    const res = await this.safeQuery("DELETE FROM conversations WHERE id = $1", [id]);
    if (res) return true;

    const idx = this.fileState.conversations?.findIndex(c => c.id === id);
    if (idx !== undefined && idx !== -1 && this.fileState.conversations) {
      this.fileState.conversations.splice(idx, 1);
      if (this.fileState.conversationMessages) {
        this.fileState.conversationMessages = this.fileState.conversationMessages.filter(m => m.conversationId !== id);
      }
      this.saveFile();
      return true;
    }
    return false;
  }

  async getConversationMessages(convId: string): Promise<any[]> {
    const res = await this.safeQuery("SELECT * FROM conversation_messages WHERE conversation_id = $1 ORDER BY created_at ASC", [convId]);
    if (res) {
      return res.rows.map((row: any) => this.mapRowToMessage(row));
    }
    return (this.fileState.conversationMessages || []).filter(m => m.conversationId === convId).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  async addConversationMessage(msg: any): Promise<any> {
    const newMsg = {
      id: msg.id || "msg-" + Math.random().toString(36).substr(2, 9),
      conversationId: msg.conversationId,
      senderId: msg.senderId,
      senderName: msg.senderName,
      senderRole: msg.senderRole,
      body: msg.body,
      attachments: msg.attachments || [],
      isAi: msg.isAi || false,
      aiSuggestionUsed: msg.aiSuggestionUsed || false,
      status: msg.status || 'sent',
      createdAt: msg.createdAt || new Date().toISOString()
    };

    const res = await this.safeQuery(
      "INSERT INTO conversation_messages (id, conversation_id, sender_id, sender_name, sender_role, body, attachments, is_ai, ai_suggestion_used, status, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)",
      [newMsg.id, newMsg.conversationId, newMsg.senderId, newMsg.senderName, newMsg.senderRole, newMsg.body, JSON.stringify(newMsg.attachments), newMsg.isAi, newMsg.aiSuggestionUsed, newMsg.status, newMsg.createdAt]
    );

    if (!res) {
      if (!this.fileState.conversationMessages) this.fileState.conversationMessages = [];
      this.fileState.conversationMessages.push(newMsg);
      this.saveFile();
    }

    await this.updateConversation(newMsg.conversationId, { updatedAt: newMsg.createdAt });
    return newMsg;
  }

  async getConversationParticipants(convId: string): Promise<any[]> {
    const res = await this.safeQuery("SELECT * FROM conversation_participants WHERE conversation_id = $1", [convId]);
    if (res) {
      return res.rows.map((row: any) => this.mapRowToParticipant(row));
    }
    return (this.fileState.conversationParticipants || []).filter(p => p.conversationId === convId);
  }

  async addConversationParticipant(part: any): Promise<any> {
    const newPart = {
      id: part.id || "part-" + Math.random().toString(36).substr(2, 9),
      conversationId: part.conversationId,
      userId: part.userId || null,
      name: part.name,
      email: part.email || "",
      role: part.role
    };

    const res = await this.safeQuery(
      "INSERT INTO conversation_participants (id, conversation_id, user_id, name, email, role) VALUES ($1, $2, $3, $4, $5, $6)",
      [newPart.id, newPart.conversationId, newPart.userId, newPart.name, newPart.email, newPart.role]
    );

    if (!res) {
      if (!this.fileState.conversationParticipants) this.fileState.conversationParticipants = [];
      this.fileState.conversationParticipants.push(newPart);
      this.saveFile();
    }
    return newPart;
  }

  async getConversationDraft(convId: string): Promise<any | null> {
    const res = await this.safeQuery("SELECT * FROM conversation_drafts WHERE conversation_id = $1", [convId]);
    if (res && res.rows.length > 0) {
      return this.mapRowToDraft(res.rows[0]);
    }
    return (this.fileState.conversationDrafts || []).find(d => d.conversationId === convId) || null;
  }

  async saveConversationDraft(convId: string, body: string): Promise<any> {
    const draft = await this.getConversationDraft(convId);
    if (draft) {
      const updated = { ...draft, body, lastSaved: new Date().toISOString() };
      const res = await this.safeQuery(
        "UPDATE conversation_drafts SET body = $1, last_saved = $2 WHERE conversation_id = $3",
        [body, updated.lastSaved, convId]
      );
      if (!res) {
        const idx = this.fileState.conversationDrafts?.findIndex(d => d.conversationId === convId);
        if (idx !== undefined && idx !== -1 && this.fileState.conversationDrafts) {
          this.fileState.conversationDrafts[idx] = updated;
          this.saveFile();
        }
      }
      return updated;
    } else {
      const newDraft = {
        id: "dr-" + Math.random().toString(36).substr(2, 9),
        conversationId: convId,
        body,
        lastSaved: new Date().toISOString()
      };
      const res = await this.safeQuery(
        "INSERT INTO conversation_drafts (id, conversation_id, body, last_saved) VALUES ($1, $2, $3, $4)",
        [newDraft.id, convId, body, newDraft.lastSaved]
      );
      if (!res) {
        if (!this.fileState.conversationDrafts) this.fileState.conversationDrafts = [];
        this.fileState.conversationDrafts.push(newDraft);
        this.saveFile();
      }
      return newDraft;
    }
  }

  async getConversationInsight(convId: string): Promise<any | null> {
    const res = await this.safeQuery("SELECT * FROM conversation_insights WHERE conversation_id = $1", [convId]);
    if (res && res.rows.length > 0) {
      return this.mapRowToInsight(res.rows[0]);
    }
    return (this.fileState.conversationInsights || []).find(ci => ci.conversationId === convId) || null;
  }

  async saveConversationInsight(convId: string, updates: any): Promise<any> {
    const insight = await this.getConversationInsight(convId);
    if (insight) {
      const updated = { ...insight, ...updates, updatedAt: new Date().toISOString() };
      const res = await this.safeQuery(
        "UPDATE conversation_insights SET summary = $1, sentiment = $2, response_probability = $3, recommended_action = $4, lead_intent = $5, health_score = $6, risk_alerts = $7, opportunity_alerts = $8, updated_at = $9 WHERE conversation_id = $10",
        [updated.summary, updated.sentiment, updated.responseProbability, updated.recommendedAction, updated.leadIntent, updated.healthScore, updated.riskAlerts, updated.opportunityAlerts, updated.updatedAt, convId]
      );
      if (!res) {
        const idx = this.fileState.conversationInsights?.findIndex(ci => ci.conversationId === convId);
        if (idx !== undefined && idx !== -1 && this.fileState.conversationInsights) {
          this.fileState.conversationInsights[idx] = updated;
          this.saveFile();
        }
      }
      return updated;
    } else {
      const newInsight = {
        conversationId: convId,
        summary: updates.summary || "",
        sentiment: updates.sentiment || "neutral",
        responseProbability: updates.responseProbability || 50.0,
        recommendedAction: updates.recommendedAction || "",
        leadIntent: updates.leadIntent || "",
        healthScore: updates.healthScore || 50,
        riskAlerts: updates.riskAlerts || [],
        opportunityAlerts: updates.opportunityAlerts || [],
        updatedAt: new Date().toISOString()
      };
      const res = await this.safeQuery(
        "INSERT INTO conversation_insights (conversation_id, summary, sentiment, response_probability, recommended_action, lead_intent, health_score, risk_alerts, opportunity_alerts, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)",
        [convId, newInsight.summary, newInsight.sentiment, newInsight.responseProbability, newInsight.recommendedAction, newInsight.leadIntent, newInsight.healthScore, newInsight.riskAlerts, newInsight.opportunityAlerts, newInsight.updatedAt]
      );
      if (!res) {
        if (!this.fileState.conversationInsights) this.fileState.conversationInsights = [];
        this.fileState.conversationInsights.push(newInsight);
        this.saveFile();
      }
      return newInsight;
    }
  }

  async addAIReplyHistory(reply: any): Promise<any> {
    const newReply = {
      id: "arh-" + Math.random().toString(36).substr(2, 9),
      conversationId: reply.conversationId,
      leadId: reply.leadId,
      originalPrompt: reply.originalPrompt,
      generatedReply: reply.generatedReply,
      tone: reply.tone || "professional",
      length: reply.length || "medium",
      tokensUsed: reply.tokensUsed || 0,
      estimatedCost: reply.estimatedCost || 0.0,
      feedback: reply.feedback || "",
      createdAt: new Date().toISOString()
    };

    const res = await this.safeQuery(
      "INSERT INTO ai_reply_history (id, conversation_id, lead_id, original_prompt, generated_reply, tone, length, tokens_used, estimated_cost, feedback, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)",
      [newReply.id, newReply.conversationId, newReply.leadId, newReply.originalPrompt, newReply.generatedReply, newReply.tone, newReply.length, newReply.tokensUsed, newReply.estimatedCost, newReply.feedback, newReply.createdAt]
    );

    if (!res) {
      if (!this.fileState.aiReplyHistory) this.fileState.aiReplyHistory = [];
      this.fileState.aiReplyHistory.push(newReply);
      this.saveFile();
    }
    return newReply;
  }

  async getAIReplyHistory(convId: string): Promise<any[]> {
    const res = await this.safeQuery("SELECT * FROM ai_reply_history WHERE conversation_id = $1 ORDER BY created_at DESC", [convId]);
    if (res) {
      return res.rows;
    }
    return (this.fileState.aiReplyHistory || []).filter(h => h.conversationId === convId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getConversationsAnalytics(): Promise<any> {
    const convs = await this.getConversations();
    const msgs = this.fileState.conversationMessages || [];
    
    const messagesSent = msgs.filter(m => m.senderRole === "agent").length;
    const messagesReceived = msgs.filter(m => m.senderRole === "lead").length;

    const totalCount = convs.length;
    const respondedTo = convs.filter(c => c.status === "Replied" || c.status === "Closed").length;
    const responseRate = totalCount > 0 ? (respondedTo / totalCount) * 100 : 80;

    const usedSuggestions = msgs.filter(m => m.aiSuggestionUsed).length;

    return {
      messagesSent,
      messagesReceived,
      responseRate: Math.round(responseRate),
      averageResponseTimeMinutes: 14,
      aiUsageRate: totalCount > 0 ? Math.round((usedSuggestions / Math.max(1, messagesSent)) * 100) : 60,
      suggestedRepliesUsed: usedSuggestions,
      outcomes: {
        converted: convs.filter(c => c.status === "Closed").length,
        open: convs.filter(c => c.status === "Open" || c.status === "Waiting Reply").length,
      }
    };
  }

  // --- MODULE 8: INTEGRATION PERSISTENCE LAYERS ---
  async getIntegrationAccounts(userId?: string): Promise<any[]> {
    const queryStr = userId 
      ? "SELECT * FROM integration_accounts WHERE user_id = $1 ORDER BY created_at DESC"
      : "SELECT * FROM integration_accounts ORDER BY created_at DESC";
    const params = userId ? [userId] : [];
    const res = await this.safeQuery(queryStr, params);
    if (res) {
      return res.rows.map(r => ({
        id: r.id,
        userId: r.user_id,
        platform: r.platform,
        accountName: r.account_name,
        avatarUrl: r.avatar_url,
        status: r.status,
        lastSyncAt: r.last_sync_at
      }));
    }
    const list = this.fileState.integrationAccounts || [];
    return userId ? list.filter(a => a.userId === userId) : list;
  }

  async getIntegrationAccount(id: string): Promise<any | null> {
    const res = await this.safeQuery("SELECT * FROM integration_accounts WHERE id = $1", [id]);
    if (res && res.rows.length > 0) {
      const r = res.rows[0];
      return {
        id: r.id,
        userId: r.user_id,
        platform: r.platform,
        accountName: r.account_name,
        avatarUrl: r.avatar_url,
        status: r.status,
        lastSyncAt: r.last_sync_at
      };
    }
    return (this.fileState.integrationAccounts || []).find(a => a.id === id) || null;
  }

  async saveIntegrationAccount(account: any): Promise<any> {
    const exists = await this.getIntegrationAccount(account.id);
    const lastSyncAt = account.lastSyncAt ? new Date(account.lastSyncAt).toISOString() : null;
    if (exists) {
      const res = await this.safeQuery(
        "UPDATE integration_accounts SET account_name = $1, avatar_url = $2, status = $3, last_sync_at = $4 WHERE id = $5",
        [account.accountName, account.avatarUrl, account.status, lastSyncAt, account.id]
      );
      if (!res) {
        const idx = this.fileState.integrationAccounts?.findIndex(a => a.id === account.id);
        if (idx !== undefined && idx !== -1 && this.fileState.integrationAccounts) {
          this.fileState.integrationAccounts[idx] = { ...this.fileState.integrationAccounts[idx], ...account };
        }
      }
      return { ...exists, ...account };
    } else {
      const res = await this.safeQuery(
        "INSERT INTO integration_accounts (id, user_id, platform, account_name, avatar_url, status, last_sync_at) VALUES ($1, $2, $3, $4, $5, $6, $7)",
        [account.id, account.userId, account.platform, account.accountName, account.avatarUrl, account.status || "connected", lastSyncAt]
      );
      if (!res) {
        if (!this.fileState.integrationAccounts) this.fileState.integrationAccounts = [];
        this.fileState.integrationAccounts.push(account);
      }
      return account;
    }
  }

  async deleteIntegrationAccount(id: string): Promise<boolean> {
    const res = await this.safeQuery("DELETE FROM integration_accounts WHERE id = $1", [id]);
    if (res) return true;
    const idx = this.fileState.integrationAccounts?.findIndex(a => a.id === id);
    if (idx !== undefined && idx !== -1 && this.fileState.integrationAccounts) {
      this.fileState.integrationAccounts.splice(idx, 1);
      if (this.fileState.integrationTokens) {
        const tIdx = this.fileState.integrationTokens.findIndex(t => t.accountId === id);
        if (tIdx !== -1) this.fileState.integrationTokens.splice(tIdx, 1);
      }
      this.saveFile();
      return true;
    }
    return false;
  }

  async getIntegrationToken(accountId: string): Promise<any | null> {
    const res = await this.safeQuery("SELECT * FROM integration_tokens WHERE account_id = $1", [accountId]);
    if (res && res.rows.length > 0) {
      const r = res.rows[0];
      return {
        accountId: r.account_id,
        accessToken: r.access_token,
        refreshToken: r.refresh_token,
        scopes: r.scopes,
        expiresAt: r.expires_at,
        encrypted: r.encrypted
      };
    }
    return (this.fileState.integrationTokens || []).find(t => t.accountId === accountId) || null;
  }

  async saveIntegrationToken(token: any): Promise<any> {
    const exists = await this.getIntegrationToken(token.accountId);
    const expiresAt = token.expiresAt ? new Date(token.expiresAt).toISOString() : null;
    if (exists) {
      const res = await this.safeQuery(
        "UPDATE integration_tokens SET access_token = $1, refresh_token = $2, scopes = $3, expires_at = $4, encrypted = $5, updated_at = NOW() WHERE account_id = $6",
        [token.accessToken, token.refreshToken, token.scopes || [], expiresAt, token.encrypted !== false, token.accountId]
      );
      if (!res) {
        const idx = this.fileState.integrationTokens?.findIndex(t => t.accountId === token.accountId);
        if (idx !== undefined && idx !== -1 && this.fileState.integrationTokens) {
          this.fileState.integrationTokens[idx] = { ...this.fileState.integrationTokens[idx], ...token };
        }
      }
      return { ...exists, ...token };
    } else {
      const res = await this.safeQuery(
        "INSERT INTO integration_tokens (account_id, access_token, refresh_token, scopes, expires_at, encrypted) VALUES ($1, $2, $3, $4, $5, $6)",
        [token.accountId, token.accessToken, token.refreshToken, token.scopes || [], expiresAt, token.encrypted !== false]
      );
      if (!res) {
        if (!this.fileState.integrationTokens) this.fileState.integrationTokens = [];
        this.fileState.integrationTokens.push(token);
      }
      return token;
    }
  }

  async getIntegrationWebhooks(): Promise<any[]> {
    const res = await this.safeQuery("SELECT * FROM integration_webhooks ORDER BY created_at DESC");
    if (res) {
      return res.rows.map(r => ({
        id: r.id,
        platform: r.platform,
        webhookUrl: r.webhook_url,
        secret: r.secret,
        active: r.active
      }));
    }
    return this.fileState.integrationWebhooks || [];
  }

  async saveIntegrationWebhook(webhook: any): Promise<any> {
    const res = await this.safeQuery(
      "INSERT INTO integration_webhooks (id, platform, webhook_url, secret, active) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (id) DO UPDATE SET active = EXCLUDED.active, webhook_url = EXCLUDED.webhook_url, secret = EXCLUDED.secret",
      [webhook.id, webhook.platform, webhook.webhookUrl, webhook.secret, webhook.active !== false]
    );
    if (!res) {
      if (!this.fileState.integrationWebhooks) this.fileState.integrationWebhooks = [];
      const idx = this.fileState.integrationWebhooks.findIndex(w => w.id === webhook.id);
      if (idx !== -1) {
        this.fileState.integrationWebhooks[idx] = webhook;
      } else {
        this.fileState.integrationWebhooks.push(webhook);
      }
      this.saveFile();
    }
    return webhook;
  }

  async addIntegrationEvent(event: any): Promise<any> {
    const newEvent = {
      id: event.id || "evt-" + Math.random().toString(36).substr(2, 9),
      platform: event.platform,
      eventType: event.eventType,
      payload: event.payload || {},
      status: event.status || "pending",
      retryCount: event.retryCount || 0,
      errorLog: event.errorLog || "",
      createdAt: new Date().toISOString()
    };
    const res = await this.safeQuery(
      "INSERT INTO integration_events (id, platform, event_type, payload, status, retry_count, error_log) VALUES ($1, $2, $3, $4, $5, $6, $7)",
      [newEvent.id, newEvent.platform, newEvent.eventType, JSON.stringify(newEvent.payload), newEvent.status, newEvent.retryCount, newEvent.errorLog]
    );
    if (!res) {
      if (!this.fileState.integrationEvents) this.fileState.integrationEvents = [];
      this.fileState.integrationEvents.push(newEvent);
      this.saveFile();
    }
    return newEvent;
  }

  async getIntegrationEvents(platform?: string): Promise<any[]> {
    const queryStr = platform 
      ? "SELECT * FROM integration_events WHERE platform = $1 ORDER BY created_at DESC"
      : "SELECT * FROM integration_events ORDER BY created_at DESC";
    const params = platform ? [platform] : [];
    const res = await this.safeQuery(queryStr, params);
    if (res) {
      return res.rows.map(r => ({
        id: r.id,
        platform: r.platform,
        eventType: r.event_type,
        payload: r.payload,
        status: r.status,
        retryCount: r.retry_count,
        errorLog: r.error_log,
        createdAt: r.created_at
      }));
    }
    const list = this.fileState.integrationEvents || [];
    return platform ? list.filter(e => e.platform === platform) : list;
  }

  async updateIntegrationEventStatus(id: string, status: string, errorLog?: string): Promise<boolean> {
    const res = await this.safeQuery(
      "UPDATE integration_events SET status = $1, error_log = $2, retry_count = retry_count + 1 WHERE id = $3",
      [status, errorLog || "", id]
    );
    if (res) return true;
    const item = (this.fileState.integrationEvents || []).find(e => e.id === id);
    if (item) {
      item.status = status;
      item.errorLog = errorLog || "";
      item.retryCount = (item.retryCount || 0) + 1;
      this.saveFile();
      return true;
    }
    return false;
  }

  async getSyncJobs(accountId?: string): Promise<any[]> {
    const queryStr = accountId 
      ? "SELECT * FROM sync_jobs WHERE account_id = $1 ORDER BY started_at DESC"
      : "SELECT * FROM sync_jobs ORDER BY started_at DESC";
    const params = accountId ? [accountId] : [];
    const res = await this.safeQuery(queryStr, params);
    if (res) {
      return res.rows.map(r => ({
        id: r.id,
        accountId: r.account_id,
        syncType: r.sync_type,
        status: r.status,
        progress: r.progress,
        errorMessage: r.error_message,
        startedAt: r.started_at,
        completedAt: r.completed_at
      }));
    }
    const list = this.fileState.syncJobs || [];
    return accountId ? list.filter(j => j.accountId === accountId) : list;
  }

  async saveSyncJob(job: any): Promise<any> {
    const startedAt = job.startedAt ? new Date(job.startedAt).toISOString() : new Date().toISOString();
    const completedAt = job.completedAt ? new Date(job.completedAt).toISOString() : null;
    const res = await this.safeQuery(
      "INSERT INTO sync_jobs (id, account_id, sync_type, status, progress, error_message, started_at, completed_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, progress = EXCLUDED.progress, error_message = EXCLUDED.error_message, completed_at = EXCLUDED.completed_at",
      [job.id, job.accountId, job.syncType, job.status, job.progress || 0, job.errorMessage || null, startedAt, completedAt]
    );
    if (!res) {
      if (!this.fileState.syncJobs) this.fileState.syncJobs = [];
      const idx = this.fileState.syncJobs.findIndex(j => j.id === job.id);
      if (idx !== -1) {
        this.fileState.syncJobs[idx] = { ...this.fileState.syncJobs[idx], ...job };
      } else {
        this.fileState.syncJobs.push(job);
      }
      this.saveFile();
    }
    return job;
  }

  async getSyncHistories(accountId?: string): Promise<any[]> {
    const queryStr = accountId 
      ? "SELECT * FROM sync_histories WHERE account_id = $1 ORDER BY completed_at DESC"
      : "SELECT * FROM sync_histories ORDER BY completed_at DESC";
    const params = accountId ? [accountId] : [];
    const res = await this.safeQuery(queryStr, params);
    if (res) {
      return res.rows.map(r => ({
        id: r.id,
        accountId: r.account_id,
        syncType: r.sync_type,
        status: r.status,
        itemsSynced: r.items_synced,
        errorMessage: r.error_message,
        completedAt: r.completed_at
      }));
    }
    const list = this.fileState.syncHistories || [];
    return accountId ? list.filter(s => s.accountId === accountId) : list;
  }

  async addSyncHistory(history: any): Promise<any> {
    const newH = {
      id: history.id || "sh-" + Math.random().toString(36).substr(2, 9),
      accountId: history.accountId,
      syncType: history.syncType,
      status: history.status,
      itemsSynced: history.itemsSynced || 0,
      errorMessage: history.errorMessage || "",
      completedAt: new Date().toISOString()
    };
    const res = await this.safeQuery(
      "INSERT INTO sync_histories (id, account_id, sync_type, status, items_synced, error_message, completed_at) VALUES ($1, $2, $3, $4, $5, $6, $7)",
      [newH.id, newH.accountId, newH.syncType, newH.status, newH.itemsSynced, newH.errorMessage, newH.completedAt]
    );
    if (!res) {
      if (!this.fileState.syncHistories) this.fileState.syncHistories = [];
      this.fileState.syncHistories.push(newH);
      this.saveFile();
    }
    return newH;
  }

  async getPlatformProfiles(accountId?: string): Promise<any[]> {
    const queryStr = accountId 
      ? "SELECT * FROM platform_profiles WHERE account_id = $1"
      : "SELECT * FROM platform_profiles";
    const params = accountId ? [accountId] : [];
    const res = await this.safeQuery(queryStr, params);
    if (res) {
      return res.rows.map(r => ({
        id: r.id,
        accountId: r.account_id,
        username: r.username,
        followersCount: r.followers_count,
        connectionsCount: r.connections_count,
        postsCount: r.posts_count,
        updatedAt: r.updated_at
      }));
    }
    const list = this.fileState.platformProfiles || [];
    return accountId ? list.filter(p => p.accountId === accountId) : list;
  }

  async savePlatformProfile(profile: any): Promise<any> {
    const res = await this.safeQuery(
      "INSERT INTO platform_profiles (id, account_id, username, followers_count, connections_count, posts_count) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (id) DO UPDATE SET followers_count = EXCLUDED.followers_count, connections_count = EXCLUDED.connections_count, posts_count = EXCLUDED.posts_count, updated_at = NOW()",
      [profile.id, profile.accountId, profile.username, profile.followersCount || 0, profile.connectionsCount || 0, profile.postsCount || 0]
    );
    if (!res) {
      if (!this.fileState.platformProfiles) this.fileState.platformProfiles = [];
      const idx = this.fileState.platformProfiles.findIndex(p => p.id === profile.id);
      if (idx !== -1) {
        this.fileState.platformProfiles[idx] = { ...this.fileState.platformProfiles[idx], ...profile };
      } else {
        this.fileState.platformProfiles.push(profile);
      }
      this.saveFile();
    }
    return profile;
  }

  async getPlatformAnalytics(accountId?: string): Promise<any[]> {
    const queryStr = accountId 
      ? "SELECT * FROM platform_analytics WHERE account_id = $1 ORDER BY metric_date DESC"
      : "SELECT * FROM platform_analytics ORDER BY metric_date DESC";
    const params = accountId ? [accountId] : [];
    const res = await this.safeQuery(queryStr, params);
    if (res) {
      return res.rows.map(r => ({
        id: r.id,
        accountId: r.account_id,
        metricDate: r.metric_date,
        engagementRate: r.engagement_rate,
        impressions: r.impressions,
        reactions: r.reactions,
        comments: r.comments,
        shares: r.shares,
        reach: r.reach,
        saves: r.saves
      }));
    }
    const list = this.fileState.platformAnalytics || [];
    return accountId ? list.filter(p => p.accountId === accountId) : list;
  }

  async savePlatformAnalytics(analytic: any): Promise<any> {
    const res = await this.safeQuery(
      "INSERT INTO platform_analytics (id, account_id, metric_date, engagement_rate, impressions, reactions, comments, shares, reach, saves) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) ON CONFLICT (id) DO UPDATE SET engagement_rate = EXCLUDED.engagement_rate, impressions = EXCLUDED.impressions, reactions = EXCLUDED.reactions, comments = EXCLUDED.comments, shares = EXCLUDED.shares, reach = EXCLUDED.reach, saves = EXCLUDED.saves",
      [analytic.id, analytic.accountId, analytic.metricDate, analytic.engagementRate || 0.0, analytic.impressions || 0, analytic.reactions || 0, analytic.comments || 0, analytic.shares || 0, analytic.reach || 0, analytic.saves || 0]
    );
    if (!res) {
      if (!this.fileState.platformAnalytics) this.fileState.platformAnalytics = [];
      const idx = this.fileState.platformAnalytics.findIndex(p => p.id === analytic.id);
      if (idx !== -1) {
        this.fileState.platformAnalytics[idx] = { ...this.fileState.platformAnalytics[idx], ...analytic };
      } else {
        this.fileState.platformAnalytics.push(analytic);
      }
      this.saveFile();
    }
    return analytic;
  }

  async addWebhookFailure(failure: any): Promise<any> {
    const newF = {
      id: failure.id || "fail-" + Math.random().toString(36).substr(2, 9),
      platform: failure.platform,
      payload: failure.payload || {},
      errorMessage: failure.errorMessage || "",
      failedAt: new Date().toISOString()
    };
    const res = await this.safeQuery(
      "INSERT INTO webhook_failures (id, platform, payload, error_message) VALUES ($1, $2, $3, $4)",
      [newF.id, newF.platform, JSON.stringify(newF.payload), newF.errorMessage]
    );
    if (!res) {
      if (!this.fileState.webhookFailures) this.fileState.webhookFailures = [];
      this.fileState.webhookFailures.push(newF);
      this.saveFile();
    }
    return newF;
  }

  async getWebhookFailures(): Promise<any[]> {
    const res = await this.safeQuery("SELECT * FROM webhook_failures ORDER BY failed_at DESC");
    if (res) {
      return res.rows.map(r => ({
        id: r.id,
        platform: r.platform,
        payload: r.payload,
        errorMessage: r.error_message,
        failedAt: r.failed_at
      }));
    }
    return this.fileState.webhookFailures || [];
  }

  // Force clean up of database connections when node is terminated
  async shutdown() {
    if (this.pgPool) {
      await this.pgPool.end();
      console.log("[UniversalDB] PostgreSQL connection pool gracefully closed.");
    }
  }
}

export const dbSim = new UniversalDB();
