import React, { useState, useEffect } from "react";
import { 
  Sparkles, FileText, Layout, Play, Briefcase, 
  Settings, History, Save, Globe, Eye, Code, 
  Trash2, Plus, Edit3, ChevronRight, Check, CheckSquare, 
  Share2, BarChart2, Coins, Cpu, Clock, Search, Filter, 
  Download, ArrowLeft, RefreshCw, FileEdit
} from "lucide-react";
import { User, Role } from "../types";

interface ContentStudioProps {
  currentUser: User | null;
}

interface ContentItem {
  id: string;
  title: string;
  body: string;
  type: string;
  platform: string;
  status: "draft" | "published" | "template";
  variables: any;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

interface ContentTemplate {
  id: string;
  title: string;
  templateText: string;
  category: string;
  tone: string;
  language: string;
  variables: string[];
}

interface ContentVersion {
  id: string;
  contentId: string;
  body: string;
  createdBy: string;
  createdAt: string;
}

interface AnalyticsLog {
  id: string;
  contentId: string | null;
  action: string;
  contentType: string;
  tokensUsed: number;
  estimatedCost: number;
  createdAt: string;
}

export default function ContentStudio({ currentUser }: ContentStudioProps) {
  // Navigation: "library" | "creator" | "editor" | "analytics"
  const [activeSubTab, setActiveSubTab] = useState<"library" | "creator" | "editor" | "analytics">("library");
  
  // Database State
  const [contents, setContents] = useState<ContentItem[]>([]);
  const [templates, setTemplates] = useState<ContentTemplate[]>([]);
  const [versions, setVersions] = useState<ContentVersion[]>([]);
  const [analyticsLogs, setAnalyticsLogs] = useState<AnalyticsLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  
  // Filtering & Pagination
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 8;

  // Creator state
  const [selectedCategory, setSelectedCategory] = useState<string>("Social Posts");
  const [selectedTemplate, setSelectedTemplate] = useState<ContentTemplate | null>(null);
  const [customVariables, setCustomVariables] = useState<Record<string, string>>({});
  const [generationTone, setGenerationTone] = useState<string>("Professional");
  const [generationLanguage, setGenerationLanguage] = useState<string>("English");
  const [selectedModel, setSelectedModel] = useState<string>("gemini-3.5-flash");
  const [customPromptText, setCustomPromptText] = useState<string>("");
  const [generatedDraft, setGeneratedDraft] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [creationTitle, setCreationTitle] = useState<string>("");
  const [generationMetadata, setGenerationMetadata] = useState<{ tokens: number; cost: number } | null>(null);

  // Editor core state
  const [editingContent, setEditingContent] = useState<ContentItem | null>(null);
  const [editorTitle, setEditorTitle] = useState<string>("");
  const [editorBody, setEditorBody] = useState<string>("");
  const [editorStatus, setEditorStatus] = useState<"draft" | "published">("draft");
  const [editorViewMode, setEditorViewMode] = useState<"split" | "edit" | "preview">("split");
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Load state on mount
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [contentsRes, templatesRes, analyticsRes] = await Promise.all([
        fetch("/api/content").then(r => r.json()),
        fetch("/api/content/templates").then(r => r.json()),
        fetch("/api/content-analytics").then(r => r.json())
      ]);

      if (contentsRes.contents) setContents(contentsRes.contents);
      if (templatesRes.templates) {
        setTemplates(templatesRes.templates);
        // Default to first template of selected category
        const filtered = templatesRes.templates.filter((t: any) => t.category === "Social Posts");
        if (filtered.length > 0) {
          handleSelectTemplate(filtered[0]);
        }
      }
      if (analyticsRes.analytics) setAnalyticsLogs(analyticsRes.analytics);
    } catch (err) {
      console.error("Error fetching content studio data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTemplate = (temp: ContentTemplate) => {
    setSelectedTemplate(temp);
    setCustomPromptText(temp.templateText);
    const initialVars: Record<string, string> = {};
    temp.variables.forEach(v => {
      initialVars[v] = "";
    });
    setCustomVariables(initialVars);
    setCreationTitle(`${temp.title} Draft`);
  };

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    const catTemplates = templates.filter(t => t.category === cat);
    if (catTemplates.length > 0) {
      handleSelectTemplate(catTemplates[0]);
    } else {
      setSelectedTemplate(null);
      setCustomPromptText("");
      setCustomVariables({});
      setCreationTitle(`New ${cat} Draft`);
    }
  };

  // Generate copy triggered from UI creator panel
  const handleGenerateContent = async () => {
    try {
      setIsGenerating(true);
      setGeneratedDraft("");
      setGenerationMetadata(null);

      const payload = {
        templateText: customPromptText,
        category: selectedCategory,
        tone: generationTone,
        variables: customVariables,
        systemInstructions: `You are an elite cognitive copywriter and content strategist specialized in creating high-conversion ${selectedCategory}. Tone style: ${generationTone || 'Professional'}. Create highly compelling, detailed copy. Format elegantly.`
      };

      const res = await fetch("/api/content/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (data.success) {
        setGeneratedDraft(data.text);
        setGenerationMetadata({ tokens: data.tokenCount, cost: data.cost });
      } else {
        alert("Generation failed: " + (data.error || "unknown error"));
      }
    } catch (err: any) {
      alert("Error generating content copy: " + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  // Save generated content copy permanently to Drafts
  const handleSaveGeneratedDraft = async () => {
    if (!generatedDraft.trim()) return;
    try {
      setIsSaving(true);
      const res = await fetch("/api/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: creationTitle || "AI Content Draft",
          body: generatedDraft,
          type: selectedCategory,
          platform: selectedTemplate?.title || selectedCategory,
          status: "draft",
          variables: customVariables
        })
      });

      const data = await res.json();
      if (data.success) {
        // Reload Library contents
        const listRes = await fetch("/api/content").then(r => r.json());
        if (listRes.contents) setContents(listRes.contents);
        
        // Reload Analytics logs
        const statsRes = await fetch("/api/content-analytics").then(r => r.json());
        if (statsRes.analytics) setAnalyticsLogs(statsRes.analytics);

        // Redirect to Editor workstation or Library
        handleOpenEditor(data.content);
      } else {
        alert("Saving content item failed: " + (data.error || "unknown error"));
      }
    } catch (err: any) {
      alert("Error saving copy: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  // Delete Content Item
  const handleDeleteContent = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!confirm("Are you sure you want to permanently delete this content item and its version history?")) return;
    try {
      const res = await fetch(`/api/content/${id}`, { method: "DELETE" });
      if (res.ok) {
        setContents(prev => prev.filter(c => c.id !== id));
      } else {
        alert("Failed to delete content item.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Open single item in markdown editor workstation
  const handleOpenEditor = async (item: ContentItem) => {
    setEditingContent(item);
    setEditorTitle(item.title);
    setEditorBody(item.body);
    setEditorStatus(item.status === "published" ? "published" : "draft");
    setActiveSubTab("editor");
    
    // Fetch version history records
    try {
      const res = await fetch(`/api/content/${item.id}/versions`);
      const data = await res.json();
      if (data.versions) setVersions(data.versions);
    } catch (err) {
      console.error("Error fetching content version indices:", err);
    }
  };

  // Save content edits
  const handleSaveEditorEdits = async (overrideStatus?: "draft" | "published") => {
    if (!editingContent) return;
    try {
      setIsSaving(true);
      const finalStatus = overrideStatus || editorStatus;
      
      const res = await fetch(`/api/content/${editingContent.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editorTitle,
          body: editorBody,
          status: finalStatus,
          type: editingContent.type,
          platform: editingContent.platform,
          variables: editingContent.variables
        })
      });

      const data = await res.json();
      if (data.success) {
        // Keep editor up-to-date
        setEditingContent(data.content);
        setEditorStatus(finalStatus);
        
        // Refresh version lists
        const verRes = await fetch(`/api/content/${editingContent.id}/versions`).then(r => r.json());
        if (verRes.versions) setVersions(verRes.versions);

        // Refresh libraries
        const listRes = await fetch("/api/content").then(r => r.json());
        if (listRes.contents) setContents(listRes.contents);

        // Refresh analytics
        const statsRes = await fetch("/api/content-analytics").then(r => r.json());
        if (statsRes.analytics) setAnalyticsLogs(statsRes.analytics);
      } else {
        alert("Save failed: " + data.error);
      }
    } catch (err: any) {
      alert("Error saving edits: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  // Revert layout text to specific backup version index
  const handleRestoreVersion = (ver: ContentVersion) => {
    if (confirm("Restore writer draft text to this specific historical state? Be sure to save changes afterwards.")) {
      setEditorBody(ver.body);
    }
  };

  // Get filtered elements for lists
  const filteredContents = contents.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.body.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === "all" || item.type === filterType;
    const matchesStatus = filterStatus === "all" || item.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  const totalPages = Math.ceil(filteredContents.length / itemsPerPage);
  const currentItems = filteredContents.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Compute stats metrics for Module 5 dynamic widgets
  const analyticsTotals = (() => {
    const generatedLog = analyticsLogs.filter(l => l.action === "generated");
    const publishedLog = analyticsLogs.filter(l => l.action === "published");
    const savedLog = analyticsLogs.filter(l => l.action === "saved");

    const totalCost = analyticsLogs.reduce((acc, current) => acc + (current.estimatedCost || 0), 0);
    const totalTokens = analyticsLogs.reduce((acc, current) => acc + (current.tokensUsed || 0), 0);

    // Categories mapping count
    const typeCounts: Record<string, number> = {};
    contents.forEach(c => {
      typeCounts[c.type] = (typeCounts[c.type] || 0) + 1;
    });

    return {
      generatedCount: generatedLog.length,
      publishedCount: publishedLog.length,
      savedCount: savedLog.length,
      totalCost: Number(totalCost.toFixed(5)),
      totalTokens,
      typeCounts
    };
  })();

  return (
    <div className="flex-1 bg-slate-50 min-h-screen p-8 text-slate-800 flex flex-col font-sans">
      
      {/* Header Studio Hero Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-slate-200 pb-6 mb-8 gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <Sparkles className="w-6 h-6 text-indigo-600" />
            <span>AI Content Studio</span>
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Generate and manage premium posters, posts, hiring templates and social media copies in seconds with cognitive LLMs.
          </p>
        </div>

        {/* Outer Tab Controls */}
        <div className="flex items-center space-x-2 bg-slate-200/60 p-1 rounded-xl border border-slate-200/80">
          <button
            onClick={() => setActiveSubTab("library")}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center space-x-1 cursor-pointer ${
              activeSubTab === "library"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:bg-white/40"
            }`}
          >
            <Layout className="w-3.5 h-3.5" />
            <span>Content Library</span>
          </button>
          
          <button
            onClick={() => {
              setActiveSubTab("creator");
              // default templates check
              if (templates.length > 0 && !selectedTemplate) {
                handleSelectTemplate(templates[0]);
              }
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center space-x-1 cursor-pointer ${
              activeSubTab === "creator"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:bg-white/40"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>AI Copy Generator</span>
          </button>

          <button
            onClick={() => setActiveSubTab("analytics")}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center space-x-1 cursor-pointer ${
              activeSubTab === "analytics"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:bg-white/40"
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" />
            <span>Cost & ROI Analytics</span>
          </button>
        </div>
      </div>

      {loading && (
        <div className="flex-1 flex flex-col items-center justify-center p-12">
          <RefreshCw className="w-10 h-10 text-indigo-600 animate-spin" />
          <p className="text-slate-500 text-sm mt-4 font-medium">Assembling content workspace pipelines...</p>
        </div>
      )}

      {!loading && (
        <div className="flex-1 flex flex-col">
          
          {/* ==================== SUBTAB: LIBRARY ==================== */}
          {activeSubTab === "library" && (
            <div className="flex-1 flex flex-col gap-6">
              
              {/* Filter Strip */}
              <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="relative w-full md:w-96">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="Search titles, descriptions and drafts copy..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-4 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="flex items-center space-x-3 w-full md:w-auto justify-end">
                  <div className="flex items-center space-x-1.5">
                    <Filter className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-xs text-slate-500 font-medium">Type:</span>
                  </div>
                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="all">All Categories</option>
                    <option value="Social Posts">Social Posts</option>
                    <option value="Posters">Posters</option>
                    <option value="Video Scripts">Video Scripts</option>
                    <option value="Recruitment">Recruitment / Job Ads</option>
                  </select>

                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="all">Any Status</option>
                    <option value="draft">Drafts</option>
                    <option value="published">Published</option>
                  </select>

                  <button
                    onClick={() => {
                      setSelectedCategory("Social Posts");
                      if (templates.length > 0) handleSelectTemplate(templates[0]);
                      setActiveSubTab("creator");
                    }}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1 shadow-sm shadow-indigo-600/15 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Generate AI Craft</span>
                  </button>
                </div>
              </div>

              {/* Items Table/Grid list */}
              {currentItems.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-16 text-center flex flex-col items-center justify-center">
                  <div className="bg-indigo-50 p-4 rounded-full text-indigo-600 mb-4">
                    <FileText className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-800">No content items found</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm">
                    No results match your current query. Try adjusting filters or create a high-impact draft with the generator.
                  </p>
                  <button
                    onClick={() => {
                      setSelectedCategory("Social Posts");
                      if (templates.length > 0) handleSelectTemplate(templates[0]);
                      setActiveSubTab("creator");
                    }}
                    className="mt-4 bg-indigo-600 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-indigo-700 shadow-md shadow-indigo-600/10 cursor-pointer"
                  >
                    Write New Copy
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {currentItems.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => handleOpenEditor(item)}
                        className="bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-slate-300 transition-all p-5 flex flex-col cursor-pointer group"
                      >
                        <div className="flex items-start justify-between mb-3 gap-2">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            item.type === "Social Posts" || item.type === "social_post"
                              ? "bg-indigo-50 text-indigo-600 border border-indigo-100"
                              : item.type === "Posters"
                              ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                              : item.type === "Video Scripts"
                              ? "bg-amber-50 text-amber-600 border border-amber-100"
                              : "bg-purple-50 text-purple-600 border border-purple-100"
                          }`}>
                            {item.type}
                          </span>

                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-wide ${
                            item.status === "published"
                              ? "bg-slate-900 text-white"
                              : "bg-slate-100 text-slate-600 border border-slate-200"
                          }`}>
                            {item.status}
                          </span>
                        </div>

                        <h4 className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1 mb-1.5">
                          {item.title}
                        </h4>
                        
                        <p className="text-xs text-slate-500 line-clamp-4 flex-1 mb-4 leading-relaxed font-normal">
                          {item.body}
                        </p>

                        <div className="border-t border-slate-100 pt-3 flex items-center justify-between mt-auto">
                          <span className="text-[10px] font-semibold text-slate-400 flex items-center space-x-1">
                            <Clock className="w-3 h-3" />
                            <span>{new Date(item.updatedAt || item.createdAt).toLocaleDateString()}</span>
                          </span>

                          <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenEditor(item);
                              }}
                              className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600 hover:text-slate-900 cursor-pointer"
                              title="Open Editor workstation"
                            >
                              <FileEdit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={(e) => handleDeleteContent(item.id, e)}
                              className="p-1.5 rounded-md hover:bg-rose-50 text-rose-600 cursor-pointer"
                              title="Delete permanently"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Pagination Footer */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                      <span className="text-xs text-slate-500">
                        Showing page {currentPage} of {totalPages}
                      </span>
                      <div className="flex items-center space-x-1.5">
                        <button
                          disabled={currentPage === 1}
                          onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-600 disabled:opacity-40 hover:bg-white transition-all cursor-pointer"
                        >
                          Prev
                        </button>
                        <button
                          disabled={currentPage === totalPages}
                          onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-600 disabled:opacity-40 hover:bg-white transition-all cursor-pointer"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ==================== SUBTAB: CREATOR ==================== */}
          {activeSubTab === "creator" && (
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              {/* Left Controls Workspace panel */}
              <div className="lg:col-span-5 flex flex-col gap-6 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
                
                {/* Visual selector buttons for Category */}
                <div>
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2.5">
                    1. Choose Content Type
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { name: "Social Posts", label: "Social", icon: Sparkles },
                      { name: "Posters", label: "Posters", icon: Layout },
                      { name: "Video Scripts", label: "Videos", icon: Play },
                      { name: "Recruitment", label: "Recruitment", icon: Briefcase }
                    ].map(c => {
                      const Icon = c.icon;
                      const isSelected = selectedCategory === c.name;
                      return (
                        <button
                          key={c.name}
                          onClick={() => handleCategoryChange(c.name)}
                          className={`flex items-center space-x-2 p-3 rounded-xl border text-xs font-semibold text-left transition-all cursor-pointer ${
                            isSelected
                              ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/10"
                              : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-white hover:border-slate-300"
                          }`}
                        >
                          <Icon className={`w-4 h-4 ${isSelected ? "text-white" : "text-slate-500"}`} />
                          <span>{c.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Seeding presets selector dropdown */}
                <div>
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between mb-2">
                    <span>2. Choose Prompt Preset Blueprint</span>
                    <span className="text-[10px] bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded font-bold uppercase">
                      Library Loaded
                    </span>
                  </label>
                  <select
                    onChange={(e) => {
                      const found = templates.find(t => t.id === e.target.value);
                      if (found) handleSelectTemplate(found);
                    }}
                    value={selectedTemplate?.id || ""}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none font-medium"
                  >
                    <option disabled value="">Select a blueprint templates preset...</option>
                    {templates
                      .filter(t => t.category === selectedCategory)
                      .map(t => (
                        <option key={t.id} value={t.id}>{t.title}</option>
                      ))}
                  </select>
                </div>

                {/* Master prompt templates preview string */}
                <div>
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1.5">
                    3. Structure Blueprint Draft Text
                  </label>
                  <textarea
                    value={customPromptText}
                    onChange={(e) => setCustomPromptText(e.target.value)}
                    rows={4}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs font-mono focus:ring-1 focus:ring-indigo-500 focus:outline-none focus:bg-white resize-none leading-relaxed"
                    placeholder="Enter raw blueprint prompt mapping templates with keyword parameter binders..."
                  />
                </div>

                {/* Dynamic Variable Parameter input blocks */}
                {selectedTemplate && selectedTemplate.variables.length > 0 && (
                  <div>
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
                      4. Custom Parameter Binding ({selectedTemplate.variables.length})
                    </label>
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3.5 max-h-52 overflow-y-auto">
                      {selectedTemplate.variables.map((variable) => (
                        <div key={variable} className="flex flex-col gap-1.5">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                            Value for <span className="text-indigo-600 font-black">{"{" + variable + "}"}</span>
                          </label>
                          <input
                            type="text"
                            placeholder={`e.g. Enter dynamic value...`}
                            value={customVariables[variable] || ""}
                            onChange={(e) => {
                              setCustomVariables(prev => ({
                                ...prev,
                                [variable]: e.target.value
                              }));
                            }}
                            className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Generation settings */}
                <div className="grid grid-cols-2 gap-3.5 pt-2 border-t border-slate-100">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Adoption Tone
                    </label>
                    <select
                      value={generationTone}
                      onChange={(e) => setGenerationTone(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none"
                    >
                      <option value="Professional">Professional</option>
                      <option value="Excited">Excited / High Launch</option>
                      <option value="Casual">Casual Conversational</option>
                      <option value="Engaging">Highly Engaging</option>
                      <option value="Welcoming">Welcoming</option>
                      <option value="Innovative">Innovative Tech</option>
                      <option value="Impactful">Beto-style Impactful</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Cognitive Model fallback
                    </label>
                    <select
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none font-semibold text-slate-700"
                    >
                      <option value="gemini-3.5-flash">Gemini 3.5 Flash (Primary)</option>
                      <option value="openai/gpt-4o-mini">GPT-4o-Mini (Gateway)</option>
                    </select>
                  </div>
                </div>

                {/* Creation title for the draft */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Draft Title
                  </label>
                  <input
                    type="text"
                    value={creationTitle}
                    onChange={(e) => setCreationTitle(e.target.value)}
                    placeholder="Enter title..."
                    className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  disabled={isGenerating || !customPromptText.trim()}
                  onClick={handleGenerateContent}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-bold text-xs p-3 rounded-xl transition-all flex items-center justify-center space-x-1.5 shadow-md shadow-indigo-600/15 uppercase tracking-wide cursor-pointer decoration-none border-none mt-2"
                >
                  {isGenerating ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin mr-1" />
                      <span>Synthesizing copy...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-white mr-1" />
                      <span>Process AI Generation</span>
                    </>
                  )}
                </button>
              </div>

              {/* Right Output Draft workspace panel */}
              <div className="lg:col-span-7 flex flex-col bg-slate-900 border border-slate-800 text-white p-6 rounded-2xl shadow-xl min-h-[500px]">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
                  <div className="flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-indigo-400" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Draft Output Console
                    </span>
                  </div>
                  {generationMetadata && (
                    <div className="flex items-center space-x-3 text-[11px] font-mono font-medium text-indigo-400">
                      <span className="bg-indigo-950/80 border border-indigo-900 px-2 py-0.5 rounded flex items-center gap-1">
                        <Cpu className="w-3.5 h-3.5" />
                        <span>{generationMetadata.tokens} tokens</span>
                      </span>
                      <span className="bg-emerald-950/80 border border-emerald-900 text-emerald-400 px-2 py-0.5 rounded flex items-center gap-1">
                        <Coins className="w-3.5 h-3.5" />
                        <span>${generationMetadata.cost} USD</span>
                      </span>
                    </div>
                  )}
                </div>

                {/* Display Output body */}
                {isGenerating ? (
                  <div className="flex-1 flex flex-col items-center justify-center py-20 text-center">
                    <RefreshCw className="w-10 h-10 text-indigo-400 animate-spin mb-4" />
                    <p className="text-sm font-semibold text-slate-300">Instructing Cognitive Models...</p>
                    <p className="text-xs text-slate-500 mt-1 max-w-xs">
                      Formatting parameters, mapping layout structures, checking grammar index parameters.
                    </p>
                  </div>
                ) : generatedDraft ? (
                  <div className="flex-1 flex flex-col justify-between">
                    <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-5 overflow-auto max-h-[380px] font-sans text-stone-200 text-sm whitespace-pre-wrap leading-relaxed shadow-inner">
                      {generatedDraft}
                    </div>

                    <div className="border-t border-slate-800 pt-5 mt-5 flex items-center justify-between">
                      <span className="text-[10px] text-slate-500 font-medium">
                        Satisfied? Save the generated output to editable drafts library.
                      </span>

                      <button
                        onClick={handleSaveGeneratedDraft}
                        disabled={isSaving}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-lg transition-all flex items-center gap-1 shadow-md shadow-emerald-600/10 cursor-pointer border-none"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{isSaving ? "Saving..." : "Save to Drafts"}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center py-20 text-center text-slate-600 font-medium">
                    <FileText className="w-12 h-12 text-slate-800 mb-3" />
                    <p className="text-sm text-slate-400">Generate copies to trigger live outputs</p>
                    <p className="text-xs text-slate-500 mt-1 max-w-xs">
                      Fill custom parameters inside templates preset, choose tone parameters, and click generate content.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== SUBTAB: EDITOR WORKSTATION ==================== */}
          {activeSubTab === "editor" && editingContent && (
            <div className="flex-1 flex flex-col bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden min-h-[580px]">
              
              {/* Editor Bar */}
              <div className="bg-slate-900 text-white p-4 flex flex-col md:flex-row items-center justify-between border-b border-slate-800 gap-4">
                <div className="flex items-center space-x-3.5">
                  <button
                    onClick={() => setActiveSubTab("library")}
                    className="p-1 px-2.5 bg-slate-800 rounded-md hover:bg-slate-700 text-white transition-all text-xs font-semibold flex items-center space-x-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                  <div className="h-5 w-[1px] bg-slate-800" />
                  <div>
                    <input
                      type="text"
                      value={editorTitle}
                      onChange={(e) => setEditorTitle(e.target.value)}
                      className="bg-transparent border-b border-transparent hover:border-slate-700 focus:border-indigo-500 focus:outline-none font-bold text-sm text-white px-1 py-0.5 max-w-[240px] md:max-w-xs shrink-0"
                    />
                    <div className="flex items-center space-x-1.5 text-[10px] text-slate-400 mt-0.5">
                      <span className="font-bold">{editingContent.type}</span>
                      <span>•</span>
                      <span>Status: {editorStatus}</span>
                    </div>
                  </div>
                </div>

                {/* View togglers */}
                <div className="flex items-center space-x-3 shrink-0">
                  <div className="flex items-center space-x-1 bg-slate-800 p-1 rounded-lg border border-slate-700 text-xs text-slate-300">
                    <button
                      onClick={() => setEditorViewMode("edit")}
                      className={`px-2.5 py-1 rounded-md transition-all font-semibold cursor-pointer ${
                        editorViewMode === "edit" ? "bg-indigo-600 text-white" : ""
                      }`}
                    >
                      Code Edit
                    </button>
                    <button
                      onClick={() => setEditorViewMode("split")}
                      className={`px-2.5 py-1 rounded-md transition-all font-semibold cursor-pointer ${
                        editorViewMode === "split" ? "bg-indigo-600 text-white" : ""
                      }`}
                    >
                      Split Studio
                    </button>
                    <button
                      onClick={() => setEditorViewMode("preview")}
                      className={`px-2.5 py-1 rounded-md transition-all font-semibold cursor-pointer ${
                        editorViewMode === "preview" ? "bg-indigo-600 text-white" : ""
                      }`}
                    >
                      Aesthetic Preview
                    </button>
                  </div>

                  <div className="h-4 w-[1px] bg-slate-800" />

                  {/* Actions buttons */}
                  <button
                    onClick={() => handleSaveEditorEdits("draft")}
                    disabled={isSaving}
                    className="bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs px-3.5 py-2 rounded-lg flex items-center justify-center space-x-1 cursor-pointer border-none shadow-sm shadow-black/10"
                  >
                    <Save className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Save Draft</span>
                  </button>

                  <button
                    onClick={() => handleSaveEditorEdits("published")}
                    disabled={isSaving}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-3.5 py-2 rounded-lg flex items-center justify-center space-x-1.5 cursor-pointer border-none shadow-sm shadow-indigo-600/10"
                  >
                    <Globe className="w-3.5 h-3.5 text-white" />
                    <span>Publish Draft</span>
                  </button>
                </div>
              </div>

              {/* Editor Workspace Split View layout */}
              <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
                
                {/* Visual Editor split box */}
                <div className={`overflow-auto border-r border-slate-200/80 p-5 flex flex-col gap-3.5 h-[500px] ${
                  editorViewMode === "edit"
                    ? "lg:col-span-12"
                    : editorViewMode === "preview"
                    ? "hidden"
                    : "lg:col-span-5"
                }`}>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center justify-between">
                    <span>Markdown Workspace Source Editor</span>
                    <span className="text-[9px] bg-slate-100 text-slate-500 px-1 py-0.5 rounded font-mono">
                      Real-time sync
                    </span>
                  </label>
                  <textarea
                    value={editorBody}
                    onChange={(e) => setEditorBody(e.target.value)}
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs font-mono focus:ring-1 focus:ring-indigo-500 focus:outline-none focus:bg-white resize-none leading-relaxed shadow-inner"
                    placeholder="Enter copy content body text..."
                  />
                </div>

                {/* Aesthetic Preview split box */}
                <div className={`overflow-auto p-6 bg-slate-50/50 flex flex-col gap-3.5 h-[500px] ${
                  editorViewMode === "preview"
                    ? "lg:col-span-9"
                    : editorViewMode === "edit"
                    ? "hidden"
                    : "lg:col-span-4"
                }`}>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 shadow-sm">
                    Aesthetic Typography Rendering
                  </label>
                  <div className="flex-1 bg-white border border-slate-200 rounded-xl p-6 overflow-auto shadow-sm prose prose-sm max-w-none">
                    <div className="whitespace-pre-wrap text-slate-800 text-sm leading-relaxed font-sans">
                      {editorBody || (
                        <p className="text-slate-400 italic text-center py-20">Draft is empty...</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Content Version History & Info sidebar */}
                <div className={`bg-slate-50 overflow-auto border-l border-slate-200 p-5 flex flex-col gap-5 h-[500px] ${
                  editorViewMode === "preview" ? "lg:col-span-3" : "lg:col-span-3"
                }`}>
                  
                  {/* Version history widget */}
                  <div>
                    <h5 className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center mb-2">
                      <History className="w-3.5 h-3.5 text-slate-400 mr-1.5" />
                      <span>Version History ({versions.length})</span>
                    </h5>
                    
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {versions.map((ver, idx) => (
                        <button
                          key={ver.id}
                          onClick={() => handleRestoreVersion(ver)}
                          className="w-full text-left bg-white border border-slate-200 hover:border-slate-300 rounded-lg p-2.5 transition-all text-xs flex flex-col cursor-pointer shadow-sm hover:shadow-md"
                        >
                          <div className="flex items-center justify-between font-bold text-slate-700">
                            <span>Revision v{versions.length - idx}</span>
                            <span className="text-[10px] text-indigo-500">Restore</span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-1 line-clamp-1">
                            {ver.body}
                          </p>
                          <span className="text-[9px] text-slate-400 font-semibold mt-1 font-mono">
                            {new Date(ver.createdAt).toLocaleTimeString()}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Variables checks checklist helper */}
                  <div>
                    <h5 className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center mb-2.5">
                      <CheckSquare className="w-3.5 h-3.5 text-slate-400 mr-1.5" />
                      <span>Variables Index Checks</span>
                    </h5>
                    <div className="bg-white rounded-lg border border-slate-200 p-3 space-y-1.5">
                      {editingContent.variables && typeof editingContent.variables === "object" ? (
                        Object.entries(editingContent.variables).map(([k, v]) => {
                          const bodyContains = editorBody.includes(String(v));
                          return (
                            <div key={k} className="flex items-center justify-between text-xs text-slate-600 font-medium">
                              <span className="truncate max-w-[120px]">{k}: <span className="font-bold text-indigo-600">{String(v)}</span></span>
                              {bodyContains ? (
                                <span className="bg-emerald-50 text-emerald-600 px-1 py-0.5 rounded text-[9px] font-bold">Placed</span>
                              ) : (
                                <span className="bg-rose-50 text-rose-600 px-1 py-0.5 rounded text-[9px] font-bold">Missing</span>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-[10px] text-slate-400 italic">No variables bindings recorded.</p>
                      )}
                    </div>
                  </div>

                  {/* Meta items card */}
                  <div className="bg-slate-900 text-slate-300 rounded-xl p-4 mt-auto border border-slate-800 flex flex-col gap-2.5">
                    <h6 className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">
                      Studio Registry stats
                    </h6>
                    <div className="flex items-center justify-between text-[11px] font-mono leading-none">
                      <span className="text-slate-500">Content ID:</span>
                      <span className="font-bold truncate text-indigo-400">{editingContent.id}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono leading-none">
                      <span className="text-slate-500">Author user:</span>
                      <span>{editingContent.createdBy}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== SUBTAB: ANALYTICS ==================== */}
          {activeSubTab === "analytics" && (
            <div className="flex-1 flex flex-col gap-8 animate-in fade-in duration-300">
              
              {/* Stat widgets strip */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                
                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex items-center justify-between">
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                      AI Runs Triggered
                    </span>
                    <span className="text-2xl font-black text-slate-900 tracking-tight">
                      {analyticsTotals.generatedCount}
                    </span>
                  </div>
                  <div className="bg-indigo-50 text-indigo-600 p-2.5 rounded-xl shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex items-center justify-between">
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                      Drafts Created
                    </span>
                    <span className="text-2xl font-black text-emerald-600 tracking-tight">
                      {contents.length}
                    </span>
                  </div>
                  <div className="bg-emerald-50 text-emerald-600 p-2.5 rounded-xl shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex items-center justify-between">
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                      Published Items
                    </span>
                    <span className="text-2xl font-black text-indigo-600 tracking-tight">
                      {contents.filter(c => c.status === "published").length}
                    </span>
                  </div>
                  <div className="bg-indigo-50 text-indigo-600 p-2.5 rounded-xl shrink-0">
                    <Globe className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm flex items-center justify-between">
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                      Tokens Consumed
                    </span>
                    <span className="text-2xl font-black text-slate-900 tracking-tight text-slate-800">
                      {analyticsTotals.totalTokens.toLocaleString()}
                    </span>
                  </div>
                  <div className="bg-slate-100 text-slate-600 p-2.5 rounded-xl shrink-0">
                    <Cpu className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white border border-indigo-200/75 rounded-2xl p-5 shadow-sm flex items-center justify-between border-l-4 border-l-indigo-600">
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-wider">
                      Total AI Costs USD
                    </span>
                    <span className="text-2xl font-black text-indigo-600 tracking-tight">
                      ${analyticsTotals.totalCost}
                    </span>
                  </div>
                  <div className="bg-indigo-50 text-indigo-600 p-2.5 rounded-xl shrink-0">
                    <Coins className="w-5 h-5 text-indigo-600" />
                  </div>
                </div>
              </div>

              {/* Data visualizations split dashboard panel */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* Visualizer card 1: AI Costs category breakdowns bar */}
                <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
                  <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider mb-4 flex items-center space-x-1.5">
                    <Coins className="w-4 h-4 text-indigo-600" />
                    <span>Cost breaks per category (Simulated cost index)</span>
                  </h4>

                  <div className="space-y-4 pt-1">
                    {[
                      { type: "Social Posts", label: "Social", color: "bg-indigo-600" },
                      { type: "Posters", label: "Posters", color: "bg-emerald-600" },
                      { type: "Video Scripts", label: "Video Scripts", color: "bg-amber-600" },
                      { type: "Recruitment", label: "Job Recruitments", color: "bg-purple-600" }
                    ].map(item => {
                      const filterLogs = analyticsLogs.filter(l => l.contentType === item.type);
                      const cost = filterLogs.reduce((s, c) => s + (c.estimatedCost || 0), 0);
                      const costValue = Number(cost.toFixed(5));
                      const maxCost = Math.max(...["Social Posts", "Posters", "Video Scripts", "Recruitment"].map(t => 
                        analyticsLogs.filter(l => l.contentType === t).reduce((s, c) => s + (c.estimatedCost || 0), 0)
                      )) || 0.001;

                      const pct = Math.min((costValue / maxCost) * 100, 100);

                      return (
                        <div key={item.type} className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-700">{item.label}</span>
                            <span className="font-mono text-slate-500 font-semibold">${costValue} USD</span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                            <div className={`${item.color} h-full rounded-full transition-all`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Visualizer card 2: Active Library distribution */}
                <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
                  <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider mb-4 flex items-center space-x-1.5">
                    <Layout className="w-4 h-4 text-indigo-600" />
                    <span>Saved Copy Distributions</span>
                  </h4>

                  <div className="space-y-4 pt-1">
                    {[
                      { type: "Social Posts", label: "Social Graphics & Copy", count: contents.filter(c => c.type.toLowerCase().includes("social") || c.type.toLowerCase().includes("post")).length, color: "border-indigo-600 text-indigo-600" },
                      { type: "Posters", label: "Headlines & Posters", count: contents.filter(c => c.type.toLowerCase().includes("poster")).length, color: "border-emerald-600 text-emerald-600" },
                      { type: "Video Scripts", label: "Video Explainer Scripts", count: contents.filter(c => c.type.toLowerCase().includes("script") || c.type.toLowerCase().includes("video")).length, color: "border-amber-600 text-amber-600" },
                      { type: "Recruitment", label: "Recruitment campaigns", count: contents.filter(c => c.type.toLowerCase().includes("recruit") || c.type.toLowerCase().includes("job")).length, color: "border-purple-600 text-purple-600" }
                    ].map(item => (
                      <div key={item.label} className="flex items-center justify-between bg-slate-50/50 p-3 rounded-xl border border-slate-200/50">
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-800">{item.label}</span>
                          <span className="text-[10px] text-slate-400 mt-0.5">Asset copy count</span>
                        </div>
                        <span className={`px-3 py-1 font-mono font-black text-sm rounded-lg border bg-white ${item.color}`}>
                          {item.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Comprehensive logs strip details */}
              <div className="bg-slate-900 text-slate-300 rounded-2xl p-6 border border-slate-800">
                <h4 className="text-sm font-bold uppercase tracking-wider mb-4 text-slate-200">
                  Comprehensive Billing & Audit Telemetry
                </h4>
                <div className="overflow-x-auto max-h-56">
                  <table className="w-full text-left text-xs text-slate-400 border-collapse">
                    <thead>
                      <tr className="border-b border-slate-850 bg-slate-950 text-slate-450 text-[10px] font-black uppercase tracking-wider">
                        <th className="p-3">Log UID</th>
                        <th className="p-3">Action</th>
                        <th className="p-3">Content Type</th>
                        <th className="p-3">Tokens Used</th>
                        <th className="p-3">Billing Estimate</th>
                        <th className="p-3">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/40">
                      {analyticsLogs.slice(0, 15).map(log => (
                        <tr key={log.id} className="hover:bg-slate-800/40 font-mono">
                          <td className="p-3 text-indigo-400 font-bold">{log.id}</td>
                          <td className="p-3 uppercase font-semibold text-slate-300">{log.action}</td>
                          <td className="p-3">{log.contentType}</td>
                          <td className="p-3">{log.tokensUsed} tokens</td>
                          <td className="p-3 text-emerald-400">${log.estimatedCost} USD</td>
                          <td className="p-3 text-[10px]">{new Date(log.createdAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
