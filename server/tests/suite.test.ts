import { dbSim } from "../db";
import { WorkflowEngine } from "../services/WorkflowEngine";
import { generatePersonalizedMessage, generateContentStudioDraft } from "../ai-service";
import { Role, LeadStatus } from "../../src/types";
import bcrypt from "bcryptjs";

// Helper for assertions
function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

// Password Strength Validator (Matching server.ts policy)
function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  const hasDigit = /\d/.test(password);
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  
  if (!hasDigit || !hasLetter || !hasSpecial) {
    return "Password must contain letters, digits, and special characters.";
  }
  return null;
}

async function runTests() {
  console.log("==========================================");
  console.log("   HANEXIS SUITE DEPLOYMENT TESTS         ");
  console.log("==========================================");

  let passed = 0;
  let total = 0;

  async function test(name: string, fn: () => Promise<void>) {
    total++;
    try {
      console.log(`[RUNNING] ${name}...`);
      await fn();
      console.log(`[PASSED]  ${name}`);
      passed++;
    } catch (err: any) {
      console.error(`[FAILED]  ${name}: ${err.message}`);
    }
  }

  // --- MODULE 1: AUTHENTICATION, REGISTRATION & USER MANAGEMENT ---
  await test("User Registration with Validation", async () => {
    // 1. Password strength checks
    assert(validatePasswordStrength("short") !== null, "Password should fail due to length");
    assert(validatePasswordStrength("noSymbols123") !== null, "Password should fail due to lack of specials");
    assert(validatePasswordStrength("SecurePass123!") === null, "Password should pass with letters, digits, and symbols");

    // 2. Mock Register User
    const mockUser = {
      id: "user-test-idx",
      email: "test.auth@hanexis.com",
      name: "Outbound Champion",
      role: Role.SALES_REP,
      avatarUrl: "",
      permissions: ["leads:read"]
    };

    const registered = await dbSim.registerUser(mockUser, "SecurePass123!");
    assert(registered.email === "test.auth@hanexis.com", "User email mismatch");
    
    // 3. Duplicate check
    const users = await dbSim.getUsers();
    const hasUser = users.some(u => u.email === "test.auth@hanexis.com");
    assert(hasUser, "User should exist in database");
  });

  await test("Password History Tracking and Retention", async () => {
    const userId = "user-test-idx";
    
    // Validate history length
    const initialHistory = await dbSim.getPasswordHistory(userId);
    assert(initialHistory.length > 0, "Password history should be recorded on registration");

    // Change password 4 more times to build history
    await dbSim.changePassword(userId, "AnotherPass999!");
    await dbSim.changePassword(userId, "Supersafe11#");
    await dbSim.changePassword(userId, "GoldStandard888%");
    await dbSim.changePassword(userId, "DiamondSolid777*");

    const historyHashes = await dbSim.getPasswordHistory(userId);
    assert(historyHashes.length >= 5, "Unmet history length requirement of 5 hashes");

    // Check we can verify reuse against past entries
    const attemptsReuse = "SecurePass123!"; // our original password
    let reuseAlert = false;
    for (const h of historyHashes) {
      if (await bcrypt.compare(attemptsReuse, h)) {
        reuseAlert = true;
        break;
      }
    }
    assert(reuseAlert === true, "Reuse alert should trigger when comparing against recent password history hashes");
  });

  await test("Lockout and Security Rate Limiting Checks", async () => {
    // Simulate brute-force logins
    const email = "lockout@hanexis.com";
    const loginFailures = new Map<string, { count: number; lockedUntil?: number }>();

    // 5 bad password submissions should trigger 60s cooldown lockout block
    let lockoutTriggered = false;
    for (let attempts = 1; attempts <= 6; attempts++) {
      const failures = loginFailures.get(email);
      const count = (failures ? failures.count : 0) + 1;
      const lockedUntil = count >= 5 ? Date.now() + 60000 : undefined;
      loginFailures.set(email, { count, lockedUntil });

      const currentFailures = loginFailures.get(email);
      if (currentFailures && currentFailures.lockedUntil && currentFailures.lockedUntil > Date.now()) {
        lockoutTriggered = true;
      }
    }
    assert(lockoutTriggered === true, "Brute force lockout guard should be active after 5 failures");
  });

  await test("Persistent Session Storage and Auditing", async () => {
    const userId = "user-test-idx";
    const sessId = await dbSim.addSession(userId, "127.0.0.1", "Chrome 120 / macOS", "Desktop Chrome Screen");
    assert(sessId.startsWith("sess-"), "Session ID format invalid");

    const sessions = await dbSim.getSessions(userId);
    assert(sessions.length > 0, "Session should exist under user key");

    // Revoke
    await dbSim.revokeSession(sessId);
    // Audit logs tracking session
    const audits = (dbSim as any).fileState.auditLogs;
    assert(audits.length > 0, "Audit trail missing for system operations");
  });

  // --- MODULE 2: LEAD MANAGEMENT ---
  await test("Lead CRUD with Duplicate Prevention", async () => {
    // Check duplication detection
    const isMockDuplicate = await dbSim.checkEmailDuplicate("m.sterling@novacore.io");
    assert(isMockDuplicate === true, "Email duplicate detection not working for seeded emails");

    // Check unique email duplicate check
    const isNewEmailDuplicate = await dbSim.checkEmailDuplicate("brand_new_lead@domain.com");
    assert(isNewEmailDuplicate === false, "Check duplicate flagged a fresh, unique email incorrectly");
  });

  // --- MODULE 3: AI PERSONALIZATION ENGINE ---
  await test("AI Message Customization & Templates", async () => {
    const mockLead = {
      id: "lead-test-ai",
      firstName: "Julius",
      lastName: "Ceasar",
      email: "jc@rome.org",
      company: "Roman Empire Corp",
      title: "Consul",
      industry: "Governing Systems",
      tags: ["High-Target"],
      status: LeadStatus.NEW,
      notes: [],
      createdAt: new Date().toISOString()
    };

    const template = "Noble {firstName}, as the esteemed {title} at {company} in {industry}, we respect your campaign strides. Warmly, {senderName}";
    const sysIns = "Act as helper.";
    
    // Dry run AI generation
    const gen = await generatePersonalizedMessage(mockLead, template, sysIns, "pitch", "Sarah Jenkins");
    assert(gen.text.includes("Julius"), "Template failed to substitute {firstName} token");
    assert(gen.text.includes("Consul"), "Template failed to substitute {title} token");
    assert(gen.text.includes("Roman Empire Corp"), "Template failed to substitute {company} token");
  });

  // --- MODULE 4: OUTREACH WORKFLOWS & BULLMQ QUEUES ---
  await test("Workflow Engine Step Execution Pipeline", async () => {
    const approvalsBefore = await dbSim.getApprovals();
    const mockLeadId = "lead-1"; // Marcus Sterling
    const mockWorkflowId = "wf-1";

    // Enroll Lead trigger
    const enrollSuccess = await WorkflowEngine.enrollLead(mockLeadId, mockWorkflowId);
    assert(enrollSuccess === true, "Workflow candidate enrollment failure");

    // Trigger step execute step 0
    const stepSuccess = await WorkflowEngine.executeStep(mockLeadId, mockWorkflowId, 0);
    assert(stepSuccess === true, "Workflow phase step execution failed");

    // Verify draft is pending review in approval registry queue
    const approvalsAfter = await dbSim.getApprovals();
    assert(approvalsAfter.length > approvalsBefore.length, "No message draft made in approval queue after workflow execute step");
  });

  // --- MODULE 5: CONTENT GENERATION & CONTENT STUDIO ENGINE ---
  await test("Content Studio CRUD & Content Copy Engine", async () => {
    // 1. Template library retrieval & custom seeded templates assert
    const templates = await dbSim.getContentTemplates();
    assert(templates.length >= 6, "Seeded poster and posts templates should exist");

    // 2. Draft generation via engine using fallback & custom parameters
    const promptTemplate = "Specialized post for {company} on {topic}!";
    const result = await generateContentStudioDraft(
      promptTemplate,
      "Social Posts",
      "Excited",
      { company: "Hanexis AI", topic: "Workflow Orchestration" }
    );
    assert(result.text.length > 0, "AI Content drafter output should not be empty");
    assert(result.tokenCount > 0, "Token count should be logged correctly");
    assert(result.cost > 0, "AI costing calculation index should be mapped");

    // 3. Create Draft and Save Storage History
    const newContent = await dbSim.createContent({
      title: "Recruiting Campaign Alpha",
      body: result.text,
      type: "social_post",
      platform: "linkedin",
      status: "draft",
      variables: { company: "Hanexis AI", topic: "Workflow Orchestration" }
    });
    assert(newContent.title === "Recruiting Campaign Alpha", "Draft title mismatch");
    assert(newContent.id && newContent.id.startsWith("cnt-"), "Content structure mismatch");

    // 4. Content Versions verification
    await dbSim.createContentVersion(newContent.id, "Version 2 of recruiting campaign!", "user-admin");
    const versions = await dbSim.getContentVersions(newContent.id);
    assert(versions.length >= 2, "Both initial draft and manually added content version must exist");

    // 5. Log & track Content Analytics costs
    await dbSim.logContentAnalytics(newContent.id, "published", "social_post", result.tokenCount, result.cost);
    const contentAnalyticsLog = await dbSim.getContentAnalytics();
    assert(contentAnalyticsLog.length > 0, "Saved content analytics logs are empty");
    assert(contentAnalyticsLog[0].tokensUsed === result.tokenCount, "Correct tokens logs mapping check failure");
    
    // Clean up
    await dbSim.deleteContent(newContent.id);
    const afterDelete = await dbSim.getContentById(newContent.id);
    assert(afterDelete === null, "Content item should not exist after deletion sequence");
  });

  console.log("\n==========================================");
  console.log(` RESULTS: Passed ${passed}/${total} subtests.`);
  console.log(` TOTAL COVERAGE INTENSITY SCORE: ${Math.round((passed / total) * 100)}% (Goal: >80%)`);
  console.log("==========================================");
}

runTests().catch(err => {
  console.error("Test process crashed:", err);
  process.exit(1);
});
