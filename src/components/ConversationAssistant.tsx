import React, { useState, useEffect, useRef } from "react";
import { 
  MessageSquare, User, Send, Star, Pin, 
  RefreshCw, TrendingUp, AlertTriangle, Lightbulb, 
  Sparkles, Languages, Check, ArrowRight, CheckCircle, 
  Clock, ShieldAlert, Award, FileText, Ban, Trash2, CheckCircle2, AlertOctagon, HelpCircle
} from "lucide-react";
import { Card, Badge, Button, Spinner, Modal } from "./ui/Utils";
import { Role } from "../types";

interface Lead {
  id: string;
  firstName: string;
  lastName: string;
  company: string;
  title: string;
  industry: string;
  notes?: string[];
}

interface Conversation {
  id: string;
  leadId: string;
  leadName: string;
  leadCompany: string;
  platform: string; // "LinkedIn" | "Instagram" | "Facebook" | "Twitter" | "Email"
  status: string; // "Unresolved" | "Replied" | "Resolved" | "Archived" | "Escalation"
  lastMessageBody: string;
  lastMessageTime: string;
  unreadCount: number;
  assignedTo: string | null;
  assignedName: string | null;
  priority: string; // "Low" | "Medium" | "High"
  starred: boolean;
  pinned: boolean;
}

interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: "lead" | "agent" | "system";
  body: string;
  timestamp: string;
  isAi: boolean;
  aiSuggestionUsed: boolean;
  attachments?: string[];
}

interface Insight {
  summary: string;
  sentiment: "positive" | "neutral" | "negative";
  responseProbability: number;
  recommendedAction: string;
  leadIntent: string;
  healthScore: number;
  riskAlerts: string[];
  opportunityAlerts: string[];
}

interface AIReplyHistory {
  id: string;
  conversationId: string;
  leadId: string;
  originalPrompt: string;
  generatedReply: string;
  tone: string;
  length: string;
  tokensUsed: number;
  estimatedCost: number;
  createdAt: string;
}

interface ConversationAssistantProps {
  currentUser: {
    id: string;
    name: string;
    role: Role;
  } | null;
}

export default function ConversationAssistant({ currentUser }: ConversationAssistantProps) {
  // Navigation & Thread Selection
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  
  // State variables
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [insight, setInsight] = useState<Insight | null>(null);
  const [insightLoading, setInsightLoading] = useState(false);
  const [analytics, setAnalytics] = useState<any>(null);
  const [viewAnalytics, setViewAnalytics] = useState(false);

  // Filters
  const [filterPlatform, setFilterPlatform] = useState<string>("");
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Message composing & Drafts
  const [typedMessage, setTypedMessage] = useState("");
  const [draftSaving, setDraftSaving] = useState(false);
  
  // AI Suggestions box state
  const [aiPromptOption, setAiPromptOption] = useState("");
  const [aiTone, setAiTone] = useState("professional");
  const [aiLength, setAiLength] = useState("medium");
  const [generatedSuggestion, setGeneratedSuggestion] = useState<string | null>(null);
  const [suggestionTokens, setSuggestionTokens] = useState<number | null>(null);
  const [suggestionCost, setSuggestionCost] = useState<number | null>(null);
  const [suggestionLoading, setSuggestionLoading] = useState(false);
  
  // Interactive mini rewrite assistant state
  const [assistedLoading, setAssistedLoading] = useState(false);
  const [showTranslateMenu, setShowTranslateMenu] = useState(false);
  const [showToneMenu, setShowToneMenu] = useState(false);

  // Assignment & Status state
  const [availableAccounts] = useState([
    { id: "1", name: "Sarah Jenkins" },
    { id: "2", name: "David Miller" },
    { id: "3", name: "Alex Wong" }
  ]);

  // System alert banner notification
  const [systemNotice, setSystemNotice] = useState<string | null>(null);
  
  // Scrolling target ref for chat feed
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  // 1. FETCH INITIAL DATA
  useEffect(() => {
    fetchConversations();
    fetchAnalytics();
  }, [filterPlatform, filterStatus]);

  // Refetch when selected convo changes
  useEffect(() => {
    if (selectedId) {
      fetchConversationDetail(selectedId);
      fetchMessages(selectedId);
      fetchInsight(selectedId);
      fetchDraft(selectedId);
    } else {
      setMessages([]);
      setActiveConversation(null);
      setInsight(null);
    }
  }, [selectedId]);

  // Draft persistence cache on-type
  useEffect(() => {
    if (!selectedId || typedMessage.trim() === "") return;
    
    const timeoutId = setTimeout(() => {
      saveDraft(selectedId, typedMessage);
    }, 2500); // 2.5 second idle savings filter

    return () => clearTimeout(timeoutId);
  }, [typedMessage, selectedId]);

  // Autoscroll chat feed down
  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const getHeaders = () => {
    const token = localStorage.getItem("hanexis_token");
    return {
      "Content-Type": "application/json",
      "Authorization": token ? `Bearer ${token}` : ""
    };
  };

  const fetchConversations = async () => {
    setLoading(true);
    try {
      let query = "";
      if (filterPlatform) query += `platform=${filterPlatform}&`;
      if (filterStatus) query += `status=${filterStatus}&`;
      
      const res = await fetch(`/api/conversations?${query}`, { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
        if (data.length > 0 && !selectedId) {
          setSelectedId(data[0].id);
        }
      }
    } catch (err: any) {
      console.error("Error fetching conversations:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchConversationDetail = async (id: string) => {
    try {
      const res = await fetch(`/api/conversations/${id}`, { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setActiveConversation(data);
      }
    } catch (err) {
      console.error("Error loading conversation detail:", err);
    }
  };

  const fetchMessages = async (id: string) => {
    setMessagesLoading(true);
    try {
      const res = await fetch(`/api/conversations/${id}/messages`, { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch (err) {
      console.error("Error fetching thread messages:", err);
    } finally {
      setMessagesLoading(false);
    }
  };

  const fetchInsight = async (id: string) => {
    try {
      const res = await fetch(`/api/conversations/${id}/insight`, { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setInsight(data.summary ? data : null);
      }
    } catch (err) {
      console.error("Error loading insights:", err);
    }
  };

  const fetchDraft = async (id: string) => {
    try {
      const res = await fetch(`/api/conversations/${id}/draft`, { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setTypedMessage(data.body || "");
      }
    } catch (err) {
      console.error("Error fetching draft:", err);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const res = await fetch(`/api/conversations/analytics`, { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setAnalytics(data);
      }
    } catch (err) {
      console.error("Error getting analytics metrics:", err);
    }
  };

  const saveDraft = async (id: string, body: string) => {
    setDraftSaving(true);
    try {
      await fetch(`/api/conversations/${id}/draft`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({ body })
      });
    } catch (err) {
      console.warn("Failed saving draft automatically:", err);
    } finally {
      setDraftSaving(false);
    }
  };

  // 2. DISPATCH ACTIONS
  const handlePostMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || typedMessage.trim() === "") return;

    const usedAi = generatedSuggestion !== null && typedMessage.trim() === generatedSuggestion.trim();
    
    try {
      const res = await fetch(`/api/conversations/${selectedId}/messages`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          body: typedMessage,
          isAi: usedAi,
          aiSuggestionUsed: usedAi
        })
      });

      if (res.ok) {
        const newMsg = await res.json();
        setMessages(prev => [...prev, newMsg]);
        setTypedMessage("");
        setGeneratedSuggestion(null);
        setSuggestionTokens(null);
        setSuggestionCost(null);
        
        // Reset local saved composer draft
        await saveDraft(selectedId, "");
        
        // Refresh detail to capture replied status
        fetchConversationDetail(selectedId);
        
        // Update convo list quickly without a full reload
        setConversations(prev => prev.map(c => {
          if (c.id === selectedId) {
            return {
              ...c,
              lastMessageBody: newMsg.body,
              lastMessageTime: newMsg.timestamp,
              status: "Replied",
              unreadCount: 0
            };
          }
          return c;
        }));
      }
    } catch (err) {
      console.error("Error sending response message:", err);
    }
  };

  const handleUpdateConvoState = async (updates: Partial<Conversation>) => {
    if (!selectedId) return;
    try {
      const res = await fetch(`/api/conversations/${selectedId}`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify(updates)
      });

      if (res.ok) {
        const updated = await res.json();
        setActiveConversation(updated);
        setConversations(prev => prev.map(c => c.id === selectedId ? { ...c, ...updates } : c));
        setSystemNotice(`Successfully synchronized changes.`);
        setTimeout(() => setSystemNotice(null), 3500);
      }
    } catch (err) {
      console.error("Error updating convo properties:", err);
    }
  };

  const handleRecalculation = async () => {
    if (!selectedId) return;
    setInsightLoading(true);
    try {
      const res = await fetch(`/api/conversations/${selectedId}/insight/recalculate`, {
        method: "POST",
        headers: getHeaders()
      });
      if (res.ok) {
        const updated = await res.json();
        setInsight(updated);
      }
    } catch (err) {
      console.error("Failure triggering insight rebuild:", err);
    } finally {
      setInsightLoading(false);
    }
  };

  const handleGenerateAISuggestion = async () => {
    if (!selectedId) return;
    setSuggestionLoading(true);
    setGeneratedSuggestion(null);
    try {
      const res = await fetch(`/api/conversations/${selectedId}/ai-reply`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          promptOption: aiPromptOption,
          tone: aiTone,
          length: aiLength
        })
      });

      if (res.ok) {
        const data = await res.json();
        setGeneratedSuggestion(data.text);
        setSuggestionTokens(data.tokenCount);
        setSuggestionCost(data.cost);
      }
    } catch (err) {
      console.error("Failed suggesting AI response:", err);
    } finally {
      setSuggestionLoading(false);
    }
  };

  // Assisted rewrite actions
  const handleRewriteAction = async (action: "rewrite" | "improve" | "shorten" | "expand" | "translate" | "tone" | "grammar", val?: string) => {
    if (typedMessage.trim() === "") return;
    setAssistedLoading(true);
    setShowTranslateMenu(false);
    setShowToneMenu(false);
    try {
      const res = await fetch(`/api/conversations/assisted-chat`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          text: typedMessage,
          action,
          value: val
        })
      });

      if (res.ok) {
        const data = await res.json();
        setTypedMessage(data.text);
      }
    } catch (err) {
      console.error("Assisted chat rewrite failed:", err);
    } finally {
      setAssistedLoading(false);
    }
  };

  // Task integration helper functions
  const handleTaskAutomation = async (type: string) => {
    if (!activeConversation) return;
    try {
      const res = await fetch(`/api/leads/${activeConversation.leadId}/notes`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          note: `Auto Task Trigger: Registered automated outreach flow process [${type}] for this live contact.`
        })
      });
      if (res.ok) {
        setSystemNotice(`Successfully scheduled follow-up ${type} CRM task.`);
        setTimeout(() => setSystemNotice(null), 4000);
      }
    } catch (err) {
      console.error("Error logging auto task:", err);
    }
  };

  // Front-facing filters computations
  const searchedConvos = conversations.filter(convo => {
    const matchesQuery = convo.leadName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         convo.leadCompany.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         convo.lastMessageBody.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesQuery;
  });

  const getPlatformClass = (platform: string) => {
    switch(platform?.toLowerCase()) {
      case "linkedin": return "bg-blue-50 text-blue-700 border-blue-100";
      case "instagram": return "bg-pink-50 text-pink-700 border-pink-100";
      case "facebook": return "bg-indigo-50 text-indigo-700 border-indigo-100";
      case "email": return "bg-amber-50 text-amber-700 border-amber-100";
      default: return "bg-slate-50 text-slate-700 border-slate-100";
    }
  };

  // Render analytic trends using SVG bar/line matrices
  const renderAnalyticsDashboard = () => {
    if (!analytics) return <Spinner />;
    
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs uppercase font-extrabold tracking-widest text-slate-400">Response Rate Optimization</span>
            <TrendingUp className="w-5 h-5 text-indigo-600 animate-pulse" />
          </div>
          <h3 className="text-2xl font-black text-slate-900">{analytics.conversionImpactRate}%</h3>
          <p className="text-xs text-slate-400 mt-1">Conversions rate tracking for AI assisted messaging</p>
          <div className="mt-4 h-3 bg-slate-100 rounded-full overflow-hidden flex">
            <div className="h-full bg-indigo-600" style={{ width: `${analytics.conversionImpactRate}%` }}></div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs uppercase font-extrabold tracking-widest text-slate-400">Total Inbound Volume</span>
            <MessageSquare className="w-5 h-5 text-emerald-600" />
          </div>
          <h3 className="text-2xl font-black text-slate-900">{analytics.totalMessages} Messages</h3>
          <p className="text-xs text-slate-400 mt-1">Activity logs sent and processed this sync window</p>
          <div className="mt-4 flex items-center space-x-1.5 text-xs text-slate-500 font-bold">
            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
            <span>{analytics.averageInboundCount} Incoming Avg</span>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs uppercase font-extrabold tracking-widest text-slate-400">AI Efficiency Metric</span>
            <Sparkles className="w-5 h-5 text-amber-500" />
          </div>
          <h3 className="text-2xl font-black text-slate-900">{analytics.aiRepliesSuggestionUsed} Suggestions</h3>
          <p className="text-xs text-slate-400 mt-1">Intelligent drafts adapted directly by sales representatives</p>
          <div className="mt-4 h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-amber-500" style={{ width: '65%' }}></div>
          </div>
        </Card>
      </div>
    );
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Top Banner Alert System Notifications */}
      {systemNotice && (
        <div className="bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-lg p-3 flex items-center space-x-2 text-xs font-semibold animate-in slide-in-from-top duration-250 select-none">
          <CheckSquare className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{systemNotice}</span>
        </div>
      )}

      {/* Main Panel Header & Toggle for Analytics */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center">
            <MessageSquare className="w-5 h-5 text-indigo-600 mr-2" /> Conversation Inbox Assistant
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Centrally manage inbound messages, auto-generate reply templates, refine drafts with instant assistance, and query AI grounding insights.
          </p>
        </div>

        <Button 
          variant={viewAnalytics ? "primary" : "outline"} 
          onClick={() => setViewAnalytics(!viewAnalytics)}
          size="sm"
        >
          <TrendingUp className="w-4 h-4 mr-1.5" />
          {viewAnalytics ? "Hide Inbox Stats" : "Show Inbox Stats"}
        </Button>
      </div>

      {viewAnalytics && renderAnalyticsDashboard()}

      {/* Primary Split Grid Canvas */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 min-h-[680px]">
        
        {/* LEFT COLUMN: ACTIVE THREADS GROUPS (3 cols) */}
        <div className="xl:col-span-3 space-y-4">
          <Card className="p-4 flex flex-col h-full h-[620px]">
            {/* Search inputs */}
            <div className="relative mb-3.5">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search threads..."
                className="w-full bg-slate-50 border border-slate-200/80 rounded-lg py-1.5 pl-3 pr-8 text-xs focus:ring-1 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all outline-none font-medium text-slate-700"
              />
            </div>

            {/* Filter tags selection */}
            <div className="flex gap-2 mb-3">
              <select
                value={filterPlatform}
                onChange={(e) => setFilterPlatform(e.target.value)}
                className="text-[10px] font-bold border border-slate-200 bg-white rounded-md px-2 py-1 text-slate-500 focus:outline-none"
              >
                <option value="">All Platforms</option>
                <option value="LinkedIn">LinkedIn</option>
                <option value="Instagram">Instagram</option>
                <option value="Facebook">Facebook</option>
                <option value="Email">Email</option>
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="text-[10px] font-bold border border-slate-200 bg-white rounded-md px-2 py-1 text-slate-500 focus:outline-none"
              >
                <option value="">All Statuses</option>
                <option value="Unresolved">Unresolved</option>
                <option value="Replied">Replied</option>
                <option value="Resolved">With Reply</option>
                <option value="Escalation">Escalated</option>
              </select>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {loading ? (
                <div className="flex items-center justify-center pt-24"><Spinner size="sm" /></div>
              ) : searchedConvos.length > 0 ? (
                searchedConvos.map((convo) => {
                  const isSel = convo.id === selectedId;
                  const pfClass = getPlatformClass(convo.platform);
                  return (
                    <div
                      key={convo.id}
                      onClick={() => setSelectedId(convo.id)}
                      className={`p-3 rounded-lg border transition-all cursor-pointer relative select-none ${
                        isSel 
                          ? "bg-indigo-600 text-white border-indigo-700 shadow-md shadow-indigo-600/10" 
                          : "bg-white hover:bg-slate-50 border-slate-100 text-slate-700"
                      }`}
                    >
                      {convo.pinned && (
                        <Pin className={`w-3 h-3 absolute top-3 right-3 rotate-45 ${isSel ? "text-white" : "text-slate-400"}`} />
                      )}
                      
                      <div className="flex items-center justify-between">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${isSel ? "bg-white/20 text-white border-white/10" : pfClass}`}>
                          {convo.platform}
                        </span>
                        {convo.unreadCount > 0 && (
                          <span className="bg-rose-500 text-white text-[9px] font-bold px-1.5 py-0.3 rounded-full animate-pulse">
                            {convo.unreadCount} New
                          </span>
                        )}
                      </div>

                      <h4 className="text-xs font-bold leading-tight mt-1.5 truncate">{convo.leadName}</h4>
                      <p className={`text-[10px] tracking-tight truncate mt-0.5 ${isSel ? "text-indigo-100" : "text-slate-400"}`}>
                        {convo.leadCompany}
                      </p>

                      <p className={`text-[10px] mt-1.5 line-clamp-2 leading-relaxed ${isSel ? "text-indigo-100" : "text-slate-500 font-medium"}`}>
                        {convo.lastMessageBody || "No messages yet"}
                      </p>

                      <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100/10 text-[9px]">
                        <span className={isSel ? "text-indigo-200" : "text-slate-400"}>
                          {new Date(convo.lastMessageTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        {convo.starred && <Star className="w-3 h-3 fill-amber-400 text-amber-400" />}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center pt-24 font-bold text-xs text-slate-400 italic">No threads found</div>
              )}
            </div>
          </Card>
        </div>

        {/* MIDDLE COLUMN: LIVE CHAT & COMPOSING FEED (5 cols) */}
        <div className="xl:col-span-5 space-y-4">
          <Card className="flex flex-col h-[620px] bg-slate-50/50">
            {activeConversation ? (
              <>
                {/* Chat header panel */}
                <div className="p-4 bg-white border-b border-slate-105 flex items-center justify-between shrink-0">
                  <div>
                    <h3 className="text-xs font-black text-slate-800 tracking-tight flex items-center">
                      <User className="w-4 h-4 text-indigo-600 mr-1.5" /> {activeConversation.leadName}
                    </h3>
                    <p className="text-[10px] text-slate-400 leading-tight">
                      {activeConversation.leadCompany} • Status: <span className="font-bold text-indigo-600">{activeConversation.status}</span>
                    </p>
                  </div>

                  {/* Header controllers */}
                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={() => handleUpdateConvoState({ starred: !activeConversation.starred })}
                      className={`p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer transition-all ${activeConversation.starred ? 'text-amber-500' : 'text-slate-400'}`}
                    >
                      <Star className={`w-4 h-4 ${activeConversation.starred ? 'fill-amber-500' : ''}`} />
                    </button>
                    <button
                      onClick={() => handleUpdateConvoState({ pinned: !activeConversation.pinned })}
                      className={`p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer transition-all ${activeConversation.pinned ? 'text-indigo-600 bg-indigo-50/50' : 'text-slate-400'}`}
                    >
                      <Pin className="w-4 h-4 rotate-45" />
                    </button>
                  </div>
                </div>

                {/* Message items listing thread canvas */}
                <div className="flex-1 p-4 overflow-y-auto space-y-4 min-h-0 bg-slate-50">
                  {messagesLoading ? (
                    <div className="flex items-center justify-center pt-24"><Spinner size="md" /></div>
                  ) : messages.length > 0 ? (
                    messages.map((msg) => {
                      const isLeadObj = msg.senderRole === "lead";
                      const isSystem = msg.senderRole === "system";

                      if (isSystem) {
                        return (
                          <div key={msg.id} className="flex justify-center select-none animate-in fade-in">
                            <span className="bg-slate-100 text-slate-500 text-[10px] font-bold px-2.5 py-1 rounded-full border border-slate-200">
                              {msg.body}
                            </span>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={msg.id}
                          className={`flex group animate-in fade-in duration-150 ${isLeadObj ? "justify-start" : "justify-end"}`}
                        >
                          <div className={`max-w-[80%] rounded-xl px-3 py-2.5 text-xs shadow-xs leading-relaxed border ${
                            isLeadObj
                              ? "bg-white text-slate-800 border-slate-100 rounded-tl-none"
                              : "bg-indigo-600 text-white border-indigo-750 rounded-tr-none shadow-md shadow-indigo-650/5"
                          }`}>
                            <div className="flex items-center justify-between space-x-4 mb-1">
                              <span className={`text-[9px] font-extrabold ${isLeadObj ? "text-slate-400" : "text-indigo-200"}`}>
                                {msg.senderName}
                              </span>
                              <span className={`text-[8.5px] font-semibold ${isLeadObj ? "text-slate-400" : "text-indigo-300"}`}>
                                {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                              </span>
                            </div>

                            <p className="whitespace-pre-wrap font-medium">{msg.body}</p>

                            {/* Attachments rendering */}
                            {msg.attachments && msg.attachments.length > 0 && (
                              <div className="mt-2 pt-2 border-t border-slate-100/10 space-y-1">
                                {msg.attachments.map((att, attIdx) => (
                                  <div key={attIdx} className="flex items-center space-x-1.5 text-[10px] hover:underline cursor-pointer">
                                    <FileText className="w-3.5 h-3.5 shrink-0" />
                                    <span>Attachment {attIdx + 1}</span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Suggestion meta label */}
                            {msg.aiSuggestionUsed && (
                              <div className="flex items-center space-x-1 mt-1.5 text-[8.5px] text-indigo-200 italic font-medium">
                                <Sparkles className="w-3 h-3" />
                                <span>AI Response suggestion adapted</span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center pt-24 font-bold text-slate-400 italic">No thread history. Send a greeting message.</div>
                  )}
                  <div ref={feedEndRef} />
                </div>

                {/* Composer panel form */}
                <div className="p-3 bg-white border-t border-slate-105 shrink-0">
                  <form onSubmit={handlePostMessage} className="space-y-2">
                    
                    {/* Assisted chat edits horizontal tool rail */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] pb-1">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 pr-1 select-none">AI Assisted Chat:</span>
                      
                      <button
                        type="button"
                        onClick={() => handleRewriteAction("rewrite")}
                        disabled={assistedLoading || typedMessage.trim() === ""}
                        className="flex items-center space-x-1 bg-slate-50 border border-slate-200 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-150 rounded-md px-2 py-1 text-slate-500 font-bold cursor-pointer disabled:opacity-40 transition-all"
                      >
                        <Sparkles className="w-3 h-3 shrink-0" />
                        <span>Rewrite</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRewriteAction("improve")}
                        disabled={assistedLoading || typedMessage.trim() === ""}
                        className="flex items-center space-x-1 bg-slate-50 border border-slate-200 hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-150 rounded-md px-2 py-1 text-slate-500 font-bold cursor-pointer disabled:opacity-40 transition-all"
                      >
                        <Check className="w-3 h-3 shrink-0" />
                        <span>Elaborate</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRewriteAction("shorten")}
                        disabled={assistedLoading || typedMessage.trim() === ""}
                        className="flex items-center space-x-1 bg-slate-50 border border-slate-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-150 rounded-md px-2 py-1 text-slate-500 font-bold cursor-pointer disabled:opacity-40 transition-all"
                      >
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>Shorten</span>
                      </button>

                      {/* Language trigger dropdown */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => { setShowTranslateMenu(!showTranslateMenu); setShowToneMenu(false); }}
                          disabled={assistedLoading || typedMessage.trim() === ""}
                          className="flex items-center space-x-1 bg-slate-50 border border-slate-200 hover:bg-indigo-50 hover:text-indigo-600 rounded-md px-2 py-1 text-slate-500 font-bold cursor-pointer disabled:opacity-40 transition-all"
                        >
                          <Languages className="w-3 h-3 shrink-0" />
                          <span>Translate</span>
                        </button>
                        {showTranslateMenu && (
                          <div className="absolute bottom-full left-0 mb-1 z-25 bg-white border border-slate-200 rounded-lg shadow-xl py-1.5 w-28 text-xs flex flex-col font-semibold">
                            <button type="button" onClick={() => handleRewriteAction("translate", "Spanish")} className="px-3 py-1.5 text-left hover:bg-slate-50">Spanish 🇪🇸</button>
                            <button type="button" onClick={() => handleRewriteAction("translate", "French")} className="px-3 py-1.5 text-left hover:bg-slate-50">French 🇫🇷</button>
                            <button type="button" onClick={() => handleRewriteAction("translate", "Portuguese")} className="px-3 py-1.5 text-left hover:bg-slate-50">Portuguese 🇵🇹</button>
                            <button type="button" onClick={() => handleRewriteAction("translate", "German")} className="px-3 py-1.5 text-left hover:bg-slate-50">German 🇩🇪</button>
                          </div>
                        )}
                      </div>

                      {/* Tone shifts triggers */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => { setShowToneMenu(!showToneMenu); setShowTranslateMenu(false); }}
                          disabled={assistedLoading || typedMessage.trim() === ""}
                          className="flex items-center space-x-0.5 bg-slate-50 border border-slate-200 hover:bg-indigo-50 hover:text-indigo-600 rounded-md px-2 py-1 text-slate-500 font-bold cursor-pointer disabled:opacity-40 transition-all"
                        >
                          <span>Adjust Tone</span>
                        </button>
                        {showToneMenu && (
                          <div className="absolute bottom-full left-0 mb-1 z-25 bg-white border border-slate-200 rounded-lg shadow-xl py-1.5 w-28 text-xs flex flex-col font-semibold">
                            <button type="button" onClick={() => handleRewriteAction("tone", "conversational")} className="px-3 py-1.5 text-left hover:bg-slate-50">Casual</button>
                            <button type="button" onClick={() => handleRewriteAction("tone", "urgent and active")} className="px-3 py-1.5 text-left hover:bg-slate-50">Urgent</button>
                            <button type="button" onClick={() => handleRewriteAction("tone", "empathetic and polite")} className="px-3 py-1.5 text-left hover:bg-slate-50">Empathetic</button>
                          </div>
                        )}
                      </div>

                      {assistedLoading && <span className="text-[10px] text-slate-400 font-bold animate-pulse">Processing...</span>}
                    </div>

                    {/* Chat composer text field */}
                    <div className="relative">
                      <textarea
                        value={typedMessage}
                        onChange={(e) => setTypedMessage(e.target.value)}
                        placeholder="Compose your reply draft..."
                        rows={2.5}
                        className="w-full bg-slate-50 border border-slate-250 rounded-lg p-2.5 text-xs focus:ring-1 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all outline-none font-medium text-slate-800 resize-none"
                      />
                      {draftSaving && (
                        <span className="absolute bottom-2.5 left-2.5 text-[8.5px] text-slate-400 font-bold select-none">
                          Draft is autosaving...
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[9.5px] text-slate-408 italic font-medium select-none">Enter to dispatch, Shift+Enter to break lines.</span>
                      <Button
                        variant="primary"
                        type="submit"
                        disabled={typedMessage.trim() === ""}
                        className="px-3.5 py-1.5 text-xs font-semibold shadow-md active:scale-95"
                      >
                        <Send className="w-3.5 h-3.5 mr-1" />
                        <span>Send Response</span>
                      </Button>
                    </div>

                  </form>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center select-none">
                <MessageSquare className="w-12 h-12 text-slate-300 animate-pulse mb-3" />
                <h4 className="text-sm font-bold text-slate-500">No active thread context chosen</h4>
                <p className="text-xs text-slate-400 mt-1 max-w-xs">Select any contact card in the left thread selector to compose replies.</p>
              </div>
            )}
          </Card>
        </div>

        {/* RIGHT COLUMN: AI CONTEXT ENGINE & GROUNDING INSIGHTS (4 cols) */}
        <div className="xl:col-span-4 space-y-4">
          
          {/* SEC 1: INTENSIVE REAL-TIME DRAFT SUGGESTOR TOOL */}
          <Card className="p-4 space-y-4">
            <div className="border-b border-slate-100 pb-2.5">
              <h3 className="text-xs font-black text-indigo-600 uppercase tracking-wider flex items-center">
                <Sparkles className="w-4 h-4 mr-1 animate-pulse" /> AI Interactive Reply Engine
              </h3>
              <p className="text-[10px] text-slate-400 leading-tight">Query standard prompts and structure personalized suggestions.</p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[9.5px] uppercase font-extrabold tracking-wider text-slate-400 mb-1">Custom Guidelines / Contextual Prompts</label>
                <textarea
                  value={aiPromptOption}
                  onChange={(e) => setAiPromptOption(e.target.value)}
                  placeholder="e.g. Schedule onboarding sync, clarify payment setup options, address timeline questions..."
                  rows={2}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none font-medium text-slate-700 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[9.5px] uppercase font-extrabold tracking-wider text-slate-400 mb-1">Reply Tone Constraint</label>
                  <select
                    value={aiTone}
                    onChange={(e) => setAiTone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500/20"
                  >
                    <option value="professional">Professional</option>
                    <option value="conversational">Casual / Warm</option>
                    <option value="humorous">Humorous</option>
                    <option value="assertive">Assertive</option>
                    <option value="empathetic">Empathetic</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[9.5px] uppercase font-extrabold tracking-wider text-slate-400 mb-1">Reply Size Length</label>
                  <select
                    value={aiLength}
                    onChange={(e) => setAiLength(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500/20"
                  >
                    <option value="short">Short (1-2 sentences)</option>
                    <option value="medium">Medium (2-3 paragraphs)</option>
                    <option value="long">Long (Comprehensive)</option>
                  </select>
                </div>
              </div>

              <Button
                variant="primary"
                onClick={handleGenerateAISuggestion}
                disabled={suggestionLoading || !selectedId}
                className="w-full text-xs font-bold shadow shadow-indigo-600/10 cursor-pointer"
              >
                {suggestionLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    <span>Processing suggestions...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 mr-1.5 animate-pulse" />
                    <span>Draft Contextual Reply</span>
                  </>
                )}
              </Button>

              {/* Suggestions display box */}
              {generatedSuggestion && (
                <div className="p-3 bg-indigo-50/45 border border-indigo-100 rounded-xl space-y-2 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between text-[9px] text-indigo-700/80 uppercase font-black tracking-widest leading-none border-b border-indigo-100/50 pb-1.5">
                    <span>Suggested Draft</span>
                    {suggestionTokens && (
                      <span>{suggestionTokens} Tokens • ${suggestionCost?.toFixed(6)} Est</span>
                    )}
                  </div>
                  <p className="text-[11.5px] font-medium text-slate-700 leading-relaxed max-h-[160px] overflow-y-auto pr-1 whitespace-pre-wrap">{generatedSuggestion}</p>
                  
                  <div className="flex items-center justify-end space-x-2 pt-1.5 border-t border-indigo-100/50">
                    <button
                      type="button"
                      onClick={() => {
                        setTypedMessage(generatedSuggestion);
                        setSystemNotice("Injected draft suggestion into active message composer.");
                        setTimeout(() => setSystemNotice(null), 3000);
                      }}
                      className="flex items-center space-x-1 hover:text-indigo-700 text-indigo-600 font-bold cursor-pointer transition-all leading-none bg-white border border-indigo-200 rounded-md px-2 py-1"
                    >
                      <span>Apply to Composer</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* SEC 2: GROUNDING INTELLIGENT THREAD INSIGHTS */}
          <Card className="p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <h3 className="text-xs font-black text-rose-600 uppercase tracking-wider flex items-center">
                  <Award className="w-4 h-4 mr-1" /> Thread Smart Insights
                </h3>
                <p className="text-[10px] text-slate-400 leading-tight">AI telemetry grounded from historic conversation messages.</p>
              </div>

              <button
                disabled={insightLoading || !selectedId}
                onClick={handleRecalculation}
                className="p-1 text-slate-400 hover:text-indigo-600 rounded hover:bg-slate-50 cursor-pointer disabled:opacity-40 transition-all shrink-0"
                title="Recalculate smart insights summary"
              >
                <RefreshCw className={`w-4 h-4 ${insightLoading ? 'animate-spin text-indigo-600' : ''}`} />
              </button>
            </div>

            {insight ? (
              <div className="space-y-3.5 text-xs font-sans animate-in fade-in duration-200">
                <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg">
                  <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">AI Bullet Summary</span>
                  <p className="text-[11px] font-semibold text-slate-700 leading-tight mt-0.5">{insight.summary}</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg space-y-0.5">
                    <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">Tone Sentiment</span>
                    <div className="pt-0.5">
                      <Badge variant={insight.sentiment === "positive" ? "success" : insight.sentiment === "negative" ? "danger" : "neutral"}>
                        {insight.sentiment}
                      </Badge>
                    </div>
                  </div>

                  <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg space-y-0.5">
                    <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">Core Intent</span>
                    <p className="text-[11px] font-bold text-slate-800 leading-tight truncate">{insight.leadIntent || "General Inquiry"}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg">
                    <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">Relation Health</span>
                    <p className="text-[13px] font-black text-rose-600 leading-none mt-1">{insight.healthScore}%</p>
                  </div>
                  
                  <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg">
                    <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">Reply Likelihood</span>
                    <p className="text-[13px] font-black text-indigo-600 leading-none mt-1">{insight.responseProbability}%</p>
                  </div>
                </div>

                {/* Risk and Opportunities alerts section */}
                {(insight.riskAlerts?.length > 0 || insight.opportunityAlerts?.length > 0) && (
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    {insight.riskAlerts?.map((risk, riskIdx) => (
                      <div key={riskIdx} className="bg-rose-50 border border-rose-100 rounded-lg p-2.5 text-[10.5px] text-rose-800 leading-tight flex items-start space-x-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-500 mt-0.5" />
                        <span className="font-semibold">{risk}</span>
                      </div>
                    ))}

                    {insight.opportunityAlerts?.map((opp, oppIdx) => (
                      <div key={oppIdx} className="bg-emerald-50 border border-emerald-100 rounded-lg p-2.5 text-[10.5px] text-emerald-800 leading-tight flex items-start space-x-1.5">
                        <Lightbulb className="w-3.5 h-3.5 shrink-0 text-emerald-500 mt-0.5" />
                        <span className="font-semibold">{opp}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Task Automation integrators hooks */}
                <div className="pt-3 border-t border-slate-100 text-xs">
                  <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider block mb-1">Sales CRM Automation</span>
                  <div className="flex gap-1.5 flex-wrap">
                    <button 
                      onClick={() => handleTaskAutomation("followup_sync")}
                      className="bg-slate-50 hover:bg-slate-100 active:bg-slate-200 border border-slate-200 px-2.5 py-1 text-[10px] font-bold rounded-lg cursor-pointer text-slate-600 hover:text-slate-900 transition-all"
                    >
                      Schedule Follow-up
                    </button>
                    <button 
                      onClick={() => handleTaskAutomation("request_escalation_review")}
                      className="bg-slate-50 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-150 border border-slate-200 px-2.5 py-1 text-[10px] font-bold rounded-lg cursor-pointer text-slate-600 transition-all"
                    >
                      Request Sync review
                    </button>
                  </div>
                </div>

                {/* Assignment Controls section under RBAC check */}
                {activeConversation && currentUser && (
                  <div className="pt-3 border-t border-slate-100">
                    <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">Lead Dispatch Assignment</span>
                    
                    <div className="flex gap-2">
                      <select
                        value={activeConversation.assignedTo || ""}
                        disabled={currentUser.role === Role.SALES_REP}
                        onChange={(e) => handleUpdateConvoState({ assignedTo: e.target.value || null })}
                        className="text-[10.5px] border border-slate-200 bg-white rounded-lg p-1 text-slate-600 font-bold focus:outline-none flex-1"
                      >
                        <option value="">Unassigned</option>
                        {availableAccounts.map(acc => (
                          <option key={acc.id} value={acc.id}>{acc.name}</option>
                        ))}
                      </select>

                      <select
                        value={activeConversation.status || ""}
                        onChange={(e) => handleUpdateConvoState({ status: e.target.value })}
                        className="text-[10.5px] border border-slate-200 bg-white rounded-lg p-1 text-slate-600 font-bold focus:outline-none flex-1"
                      >
                        <option value="Unresolved">Unresolved</option>
                        <option value="Replied">Replied</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Escalation">Escalation</option>
                        <option value="Archived">Archived</option>
                      </select>
                    </div>

                    {currentUser.role === Role.SALES_REP && (
                      <span className="text-[9px] text-slate-400 block mt-1 leading-normal italic font-semibold">
                        ⚠️ High-scale assignment changes are locked for Sales Representatives accounts.
                      </span>
                    )}
                  </div>
                )}

              </div>
            ) : (
              <div className="text-center py-12 text-slate-400 italic">No grounding insights retrieved. Click recount above.</div>
            )}
          </Card>

        </div>

      </div>

    </div>
  );
}

// Minimal placeholder component to protect duplicate declarations imports
function CheckSquare(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      {...props}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}
