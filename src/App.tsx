import React, { useState, useEffect } from "react";
import { 
  Bell, CheckSquare, Search, RefreshCw, 
  Settings, AlertCircle, Menu, Calendar,
  ShieldCheck, XSquare 
} from "lucide-react";
import { User, Lead, AIPrompt, Workflow, MessageApproval, QueueTask, AuditLog, Notification } from "./types";
import Sidebar from "./components/layout/Sidebar";
import OverviewDashboard from "./components/dashboard/OverviewDashboard";
import LeadCRM from "./components/leads/LeadCRM";
import WorkflowBuilder from "./components/outreach/WorkflowBuilder";
import ApprovalQueue from "./components/outreach/ApprovalQueue";
import QueueMonitor from "./components/outreach/QueueMonitor";
import AIPersonalization from "./components/ai/AIPersonalization";
import AuditLogComponent from "./components/dashboard/AuditLog";
import ContentStudio from "./components/ContentStudio";
import OutreachCalendar from "./components/outreach/OutreachCalendar";
import ConversationAssistant from "./components/ConversationAssistant";
import IntegrationHub from "./components/integrations/IntegrationHub";
import { Card, Badge, Spinner } from "./components/ui/Utils";
import LoginModal from "./components/ui/LoginModal";

export default function App() {
  // Navigation
  const [activeTab, setActiveTab] = useState("dashboard");
  
  // Data streams state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [prompts, setPrompts] = useState<AIPrompt[]>([]);
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [approvals, setApprovals] = useState<MessageApproval[]>([]);
  const [queue, setQueue] = useState<QueueTask[]>([]);
  const [audits, setAudits] = useState<AuditLog[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);

  // Layout states
  const [loading, setLoading] = useState(true);
  const [showNotificationOverlay, setShowNotificationOverlay] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  // Poll state variables
  const fetchSessionData = async () => {
    try {
      const res = await fetch("/api/auth/session");
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data.user);
      }
    } catch (e) {
      console.error("Auth session fetch crash:", e);
    }
  };

  const fetchLeads = async () => {
    try {
      const res = await fetch("/api/leads");
      if (res.ok) {
        const data = await res.json();
        setLeads(data.leads);
      }
    } catch (e) {
      console.error("Leads list fetch crash:", e);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch("/api/auth/users");
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users);
      }
    } catch (e) {
      console.error("Users list fetch crash:", e);
    }
  };

  const fetchPrompts = async () => {
    try {
      const res = await fetch("/api/ai/prompts");
      if (res.ok) {
        const data = await res.json();
        setPrompts(data.prompts);
      }
    } catch (e) {
      console.error("Prompts template fetch crash:", e);
    }
  };

  const fetchWorkflows = async () => {
    try {
      const res = await fetch("/api/workflows");
      if (res.ok) {
        const data = await res.json();
        setWorkflows(data.workflows);
      }
    } catch (e) {
      console.error("Workflows list fetch crash:", e);
    }
  };

  const fetchApprovals = async () => {
    try {
      const res = await fetch("/api/outreach/approvals");
      if (res.ok) {
        const data = await res.json();
        setApprovals(data.approvals);
      }
    } catch (e) {
      console.error("Approvals queue fetch crash:", e);
    }
  };

  const fetchQueue = async () => {
    try {
      const res = await fetch("/api/outreach/queue");
      if (res.ok) {
        const data = await res.json();
        setQueue(data.queue);
      }
    } catch (e) {
      console.error("Scheduler tasks fetch crash:", e);
    }
  };

  const fetchAudits = async () => {
    try {
      const res = await fetch("/api/audits");
      if (res.ok) {
        const data = await res.json();
        setAudits(data.audits);
      }
    } catch (e) {
      console.error("Compliance logs fetch crash:", e);
    }
  };

  const fetchActivities = async () => {
    try {
      const res = await fetch("/api/activities");
      if (res.ok) {
        const data = await res.json();
        setActivities(data.activities);
      }
    } catch (e) {
      console.error("Activities logs fetch crash:", e);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications);
      }
    } catch (e) {
      console.error("Notifications fetch crash:", e);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const res = await fetch("/api/analytics");
      if (res.ok) {
        const data = await res.json();
        setAnalytics(data);
      }
    } catch (e) {
      console.error("Analytics metrics fetch crash:", e);
    }
  };

  const bootstrap = async () => {
    setLoading(true);
    await Promise.all([
      fetchSessionData(),
      fetchUsers(),
      fetchLeads(),
      fetchPrompts(),
      fetchWorkflows(),
      fetchApprovals(),
      fetchQueue(),
      fetchAudits(),
      fetchActivities(),
      fetchNotifications(),
      fetchAnalytics()
    ]);
    setLoading(false);
  };

  // Perform fully synchronized bootstrap load
  useEffect(() => {
    bootstrap();
  }, []);

  // Poll for background events updates to keep preview extremely live & animated!
  useEffect(() => {
    const triggerPoll = () => {
      fetchLeads();
      fetchApprovals();
      fetchQueue();
      fetchActivities();
      fetchNotifications();
      fetchAnalytics();
      fetchAudits();
    };

    const intervalId = setInterval(triggerPoll, 4000);
    return () => clearInterval(intervalId);
  }, []);

  // API callback handlers
  const handleSwitchUserRole = async (userId: string) => {
    try {
      const response = await fetch("/api/auth/switch-role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId })
      });
      if (response.ok) {
        const data = await response.json();
        setCurrentUser(data.user);
        // Clean tab context if roles changed permissions limits
        setActiveTab("dashboard");
      }
    } catch (err) {
      console.error("Switch identity err:", err);
    }
  };

  const handleAddLead = async (lead: any) => {
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(lead)
      });
      if (response.ok) {
        const newLead = await response.json();
        setLeads(prev => [newLead, ...prev]);
        fetchAnalytics();
        return newLead;
      }
    } catch (err) {
      console.error("Add CRM profile error:", err);
    }
  };

  const handleUpdateLead = async (id: string, updates: any) => {
    try {
      const response = await fetch(`/api/leads/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates)
      });
      if (response.ok) {
        const updatedLead = await response.json();
        setLeads(prev => prev.map(l => l.id === id ? updatedLead : l));
        fetchAnalytics();
        return updatedLead;
      }
    } catch (err) {
      console.error("Update CRM profile error:", err);
    }
  };

  const handleDeleteLead = async (id: string) => {
    try {
      const response = await fetch(`/api/leads/${id}`, {
        method: "DELETE"
      });
      if (response.ok) {
        setLeads(prev => prev.filter(l => l.id !== id));
        fetchAnalytics();
      }
    } catch (err) {
      console.error("Delete CRM profile error:", err);
    }
  };

  const handleBulkImportLeads = async (importedLeads: any[]) => {
    try {
      const response = await fetch("/api/leads/bulk-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leads: importedLeads })
      });
      if (response.ok) {
        await Promise.all([fetchLeads(), fetchAnalytics(), fetchNotifications()]);
      }
    } catch (err) {
      console.error("Bulk CSV import error:", err);
    }
  };

  const handleAddWorkflow = async (wf: any) => {
    try {
      const response = await fetch("/api/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(wf)
      });
      if (response.ok) {
        const newWf = await response.json();
        setWorkflows(prev => [...prev, newWf]);
        return newWf;
      }
    } catch (err) {
      console.error("Add workflow campaign error:", err);
    }
  };

  const handleUpdateWorkflow = async (id: string, updates: any) => {
    try {
      const response = await fetch(`/api/workflows/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates)
      });
      if (response.ok) {
        const updatedWf = await response.json();
        setWorkflows(prev => prev.map(w => w.id === id ? updatedWf : w));
        return updatedWf;
      }
    } catch (err) {
      console.error("Update workflow campaign error:", err);
    }
  };

  const handleApproveMessage = async (id: string, editedText: string) => {
    try {
      const response = await fetch(`/api/outreach/approvals/${id}/approve`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editedText })
      });
      if (response.ok) {
        await Promise.all([
          fetchApprovals(),
          fetchLeads(),
          fetchQueue(),
          fetchActivities(),
          fetchAnalytics()
        ]);
      }
    } catch (err) {
      console.error("Approve messaging draft error:", err);
    }
  };

  const handleRejectMessage = async (id: string) => {
    try {
      const response = await fetch(`/api/outreach/approvals/${id}/reject`, {
        method: "PUT"
      });
      if (response.ok) {
        await Promise.all([
          fetchApprovals(),
          fetchActivities(),
          fetchAnalytics()
        ]);
      }
    } catch (err) {
      console.error("Reject messaging draft error:", err);
    }
  };

  const handleRegenerateMessage = async (id: string, feedback: string) => {
    try {
      const response = await fetch(`/api/outreach/approvals/${id}/regenerate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedback })
      });
      if (response.ok) {
        await Promise.all([
          fetchApprovals(),
          fetchActivities(),
          fetchAnalytics()
        ]);
      }
    } catch (err) {
      console.error("Refined message generation error:", err);
    }
  };

  const handleEnrollLeadsToWorkflow = async (leadIds: string[], workflowId: string) => {
    try {
      const response = await fetch("/api/outreach/queue/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadIds, workflowId })
      });
      if (response.ok) {
        await Promise.all([
          fetchQueue(),
          fetchLeads(),
          fetchActivities(),
          fetchAnalytics()
        ]);
      }
    } catch (err) {
      console.error("Campaign lead enrollment task error:", err);
    }
  };

  const handleRetryFailedTask = async (taskId: string) => {
    try {
      const response = await fetch(`/api/outreach/queue/${taskId}/retry`, {
        method: "POST"
      });
      if (response.ok) {
        await Promise.all([
          fetchQueue(),
          fetchAnalytics()
        ]);
      }
    } catch (err) {
      console.error("Execute task retry callback error:", err);
    }
  };

  const handleAddPrompt = async (prompt: any) => {
    try {
      const response = await fetch("/api/ai/prompts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prompt)
      });
      if (response.ok) {
        const newP = await response.json();
        setPrompts(prev => [...prev, newP]);
        return newP;
      }
    } catch (err) {
      console.error("Add prompt template error:", err);
    }
  };

  const handleUpdatePrompt = async (id: string, updates: any) => {
    try {
      const response = await fetch(`/api/ai/prompts/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates)
      });
      if (response.ok) {
        const updatedP = await response.json();
        setPrompts(prev => prev.map(p => p.id === id ? updatedP : p));
        return updatedP;
      }
    } catch (err) {
      console.error("Update prompt template error:", err);
    }
  };

  const handleMarkNotificationsRead = async () => {
    try {
      await fetch("/api/notifications/read-all", { method: "POST" });
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (err) {
      console.error("Read notifications error:", err);
    }
  };

  // Switch rendered tabs based on navigation states
  const renderTabContent = () => {
    switch (activeTab) {
      case "dashboard":
        return analytics ? (
          <OverviewDashboard 
            stats={analytics} 
            activities={activities} 
            queueTasks={queue}
            setTab={setActiveTab}
          />
        ) : <Spinner size="lg" />;
      case "leads":
        return (
          <LeadCRM 
            leads={leads} 
            users={users} 
            currentUser={currentUser}
            onAddLead={handleAddLead}
            onUpdateLead={handleUpdateLead}
            onDeleteLead={handleDeleteLead}
            onBulkImport={handleBulkImportLeads}
            onEnrollWorkflow={handleEnrollLeadsToWorkflow}
            workflows={workflows}
          />
        );
      case "workflows":
        return (
          <WorkflowBuilder 
            workflows={workflows} 
            prompts={prompts} 
            onAddWorkflow={handleAddWorkflow}
            onUpdateWorkflow={handleUpdateWorkflow}
          />
        );
      case "approvals":
        return (
          <ApprovalQueue 
            approvals={approvals} 
            onApprove={handleApproveMessage} 
            onReject={handleRejectMessage}
            onRegenerate={handleRegenerateMessage}
          />
        );
      case "queue":
        return <QueueMonitor queue={queue} onRetryTask={handleRetryFailedTask} />;
      case "prompts":
        return (
          <AIPersonalization 
            prompts={prompts} 
            aiHistory={activities.filter(a => a.action === "AI Draft Generated")} 
            onAddPrompt={handleAddPrompt}
            onUpdatePrompt={handleUpdatePrompt}
          />
        );
      case "audits":
        return <AuditLogComponent audits={audits} />;
      case "content":
        return <ContentStudio currentUser={currentUser} />;
      case "conversations":
        return <ConversationAssistant currentUser={currentUser} />;
      case "calendar":
        return <OutreachCalendar queue={queue} />;
      case "integrations":
        return <IntegrationHub currentUser={currentUser} />;
      default:
        return <div>Resource not mapped initially.</div>;
    }
  };

  const unreadNotifications = notifications.filter(n => !n.read);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center font-sans">
        <Spinner size="lg" />
        <p className="text-sm font-semibold text-slate-500 mt-4 animate-pulse">
          Bootstrapping Hanexis Intelligence System ...
        </p>
      </div>
    );
  }

  return (
    <div className="flex bg-slate-50 min-h-screen font-sans relative overflow-x-hidden">
      
      {/* Sidebar Navigation */}
      <Sidebar 
        currentTab={activeTab} 
        setTab={setActiveTab} 
        currentUser={currentUser} 
        users={users} 
        onSwitchUser={handleSwitchUserRole}
        unreadCount={unreadNotifications.length}
        onOpenNotifications={() => {
          setShowNotificationOverlay(true);
          handleMarkNotificationsRead();
        }}
        onOpenLogin={() => setShowLoginModal(true)}
      />

      {/* Main Panel Content Frame */}
      <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto overflow-y-auto">
        {renderTabContent()}
      </main>

      {/* Notification Slideout Drawer */}
      {showNotificationOverlay && (
        <div className="fixed inset-y-0 right-0 z-50 w-80 bg-white border-l border-slate-200 shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h5 className="font-extrabold text-sm text-slate-900 font-sans flex items-center">
              <Bell className="w-4 h-4 text-indigo-600 mr-1.5" /> Notification Center
            </h5>
            <button 
              onClick={() => setShowNotificationOverlay(false)}
              className="text-slate-450 hover:text-slate-600 cursor-pointer p-1 rounded-lg hover:bg-slate-50 transition-all"
            >
              <XSquare className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {notifications.length > 0 ? (
              notifications.map((notif) => {
                let textBadge = "info";
                if (notif.type === "success") textBadge = "success";
                if (notif.type === "warning") textBadge = "warning";
                if (notif.type === "error") textBadge = "danger";

                return (
                  <div key={notif.id} className="p-3 rounded-lg border border-slate-100 bg-slate-50/50 space-y-1">
                    <div className="flex items-center justify-between flex-wrap gap-1">
                      <span className={`text-[9px] font-bold uppercase ${
                        notif.type === "success" ? "text-emerald-700" : notif.type === "error" ? "text-rose-700" : "text-indigo-700"
                      }`}>
                        {notif.type}
                      </span>
                      <span className="text-[9px] text-slate-400 font-mono">
                        {new Date(notif.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>

                    <h6 className="font-bold text-slate-900 text-xs">{notif.title}</h6>
                    <p className="text-[11px] text-slate-500 leading-normal">{notif.message}</p>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-400 italic text-center py-12">No notifications on file.</p>
            )}
          </div>
        </div>
      )}

      {/* Database Session Login Modal */}
      {showLoginModal && (
        <LoginModal 
          onSuccess={(u: User) => {
            setCurrentUser(u);
            setShowLoginModal(false);
            bootstrap();
          }}
          onClose={() => setShowLoginModal(false)}
        />
      )}
    </div>
  );
}
