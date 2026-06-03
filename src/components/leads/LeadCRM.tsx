import React, { useState } from "react";
import { 
  Plus, Search, Filter, 
  Trash2, UploadCloud, DownloadCloud, Grid, 
  List, CheckSquare, ChevronDown, Check, 
  AlertTriangle, UserPlus, Milestone, MessageSquarePlus 
} from "lucide-react";
import { Lead, LeadStatus, Role, User } from "../../types";
import { Card, Button, Badge, Modal, Spinner } from "../ui/Utils";

interface LeadCRMProps {
  leads: Lead[];
  users: User[];
  currentUser: User | null;
  onAddLead: (lead: any) => Promise<any>;
  onUpdateLead: (id: string, updates: any) => Promise<any>;
  onDeleteLead: (id: string) => Promise<any>;
  onBulkImport: (leads: any[]) => Promise<any>;
  onEnrollWorkflow: (leadIds: string[], workflowId: string) => Promise<any>;
  workflows: any[];
}

export default function LeadCRM({
  leads,
  users,
  currentUser,
  onAddLead,
  onUpdateLead,
  onDeleteLead,
  onBulkImport,
  onEnrollWorkflow,
  workflows
}: LeadCRMProps) {
  // Navigation tabs for Leads section
  const [viewMode, setViewMode] = useState<"list" | "board">("list");
  const [searchQuery, setSearchQuery] = useState("");
  const [industryFilter, setIndustryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedLeads, setSelectedLeads] = useState<string[]>([]);
  
  // Modal controllers
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  
  const [activeLead, setActiveLead] = useState<Lead | null>(null);
  const [newNote, setNewNote] = useState("");
  
  // Forms states
  const [leadForm, setLeadForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    company: "",
    title: "",
    industry: "",
    tags: "",
    status: LeadStatus.NEW,
    assignedTo: ""
  });

  const [importText, setImportText] = useState("");
  const [importPreview, setImportPreview] = useState<any[]>([]);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  
  // Selected workflow for enrollment
  const [selectedWorkflowId, setSelectedWorkflowId] = useState("");

  const industries = Array.from(new Set(leads.map(l => l.industry))).filter(Boolean);

  // Filters leads
  const filteredLeads = leads.filter(l => {
    const term = searchQuery.toLowerCase();
    const matchesSearch = 
      `${l.firstName} ${l.lastName}`.toLowerCase().includes(term) ||
      l.company.toLowerCase().includes(term) ||
      l.email.toLowerCase().includes(term) ||
      l.title.toLowerCase().includes(term);
      
    const matchesIndustry = industryFilter === "all" || l.industry === industryFilter;
    const matchesStatus = statusFilter === "all" || l.status === statusFilter;
    
    return matchesSearch && matchesIndustry && matchesStatus;
  });

  // Bulk CSV parsing engine
  const handleParseCSV = () => {
    try {
      if (!importText.trim()) return;
      const lines = importText.split("\n");
      if (lines.length < 2) return;
      
      const headers = lines[0].split(",").map(h => h.trim().toLowerCase());
      const records: any[] = [];
      
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const cols = line.split(",").map(c => c.trim().replace(/^["']|["']$/g, ""));
        const record: any = {};
        
        headers.forEach((h, idx) => {
          record[h] = cols[idx] || "";
        });
        
        // Map common csv headers
        const parsedRecord = {
          firstName: record.firstname || record.first_name || record.name?.split(" ")[0] || "Unknown",
          lastName: record.lastname || record.last_name || record.name?.split(" ").slice(1).join(" ") || "Lead",
          email: record.email || record.email_address || "",
          phone: record.phone || record.phone_number || "",
          company: record.company || record.organization || "Enterprise Inc",
          title: record.title || record.role || "Director",
          industry: record.industry || "General Industry",
          tags: record.tags ? record.tags.split(";") : ["CSV-Imported"],
          notes: record.notes || "Imported lead."
        };
        
        records.push(parsedRecord);
      }
      
      setImportPreview(records);
    } catch (e) {
      alert("Invalid CSV structure: Verify parsing tokens.");
    }
  };

  const handleImportSubmit = async () => {
    if (importPreview.length === 0) return;
    await onBulkImport(importPreview);
    setImportText("");
    setImportPreview([]);
    setShowImportModal(false);
  };

  const checkDuplicateEmail = (email: string) => {
    const exists = leads.find(l => l.email.toLowerCase() === email.toLowerCase());
    if (exists) {
      setDuplicateWarning(`A lead representing '${exists.firstName} ${exists.lastName}' already uses this corporate email (${email}). Submitting this profile may create duplicate system nodes.`);
    } else {
      setDuplicateWarning(null);
    }
  };

  const handleAddSubmit = async () => {
    if (!leadForm.firstName || !leadForm.email || !leadForm.company) {
      alert("Please provide the essential details (First Name, Email, and Company Name).");
      return;
    }
    
    const tagsArr = leadForm.tags ? leadForm.tags.split(",").map(t => t.trim()) : [];
    
    await onAddLead({
      ...leadForm,
      tags: tagsArr,
      notes: ["Lead registered initially in the systems pool."]
    });
    
    // Clear Form
    setLeadForm({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      company: "",
      title: "",
      industry: "",
      tags: "",
      status: LeadStatus.NEW,
      assignedTo: ""
    });
    
    setShowAddModal(false);
    setDuplicateWarning(null);
  };

  const handleAddNote = async () => {
    if (!activeLead || !newNote.trim()) return;
    
    try {
      const response = await fetch(`/api/leads/${activeLead.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: newNote })
      });
      if (response.ok) {
        const updatedNotes = [...(activeLead.notes || []), newNote];
        const updated = { ...activeLead, notes: updatedNotes };
        setActiveLead(updated);
        // refresh details
        onUpdateLead(activeLead.id, { notes: updatedNotes });
        setNewNote("");
      }
    } catch (err) {
      console.error("Failed to add note:", err);
    }
  };

  const handleSelectLead = (id: string) => {
    if (selectedLeads.includes(id)) {
      setSelectedLeads(selectedLeads.filter(l => l !== id));
    } else {
      setSelectedLeads([...selectedLeads, id]);
    }
  };

  const handleSelectAll = () => {
    if (selectedLeads.length === filteredLeads.length) {
      setSelectedLeads([]);
    } else {
      setSelectedLeads(filteredLeads.map(l => l.id));
    }
  };

  const handleBulkEnroll = async () => {
    if (!selectedWorkflowId || selectedLeads.length === 0) return;
    await onEnrollWorkflow(selectedLeads, selectedWorkflowId);
    setSelectedLeads([]);
    setSelectedWorkflowId("");
    setShowEnrollModal(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300 font-sans">
      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center">
            <Milestone className="w-5 h-5 text-indigo-600 mr-2" /> Leads Directory & Pipeline
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Aggregate profiles of current potential clients, assignments, and tags.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setShowImportModal(true)}
            className="flex items-center space-x-1.5"
          >
            <UploadCloud className="w-4 h-4" /> <span>Bulk Import (CSV)</span>
          </Button>

          {selectedLeads.length > 0 && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowEnrollModal(true)}
              className="bg-indigo-600 hover:bg-indigo-700 flex items-center font-bold"
            >
              <MessageSquarePlus className="w-4 h-4 mr-1.5" /> Enroll ({selectedLeads.length}) to workflow
            </Button>
          )}

          <Button 
            variant="primary" 
            size="sm" 
            onClick={() => setShowAddModal(true)}
            className="flex items-center space-x-1"
          >
            <Plus className="w-4 h-4" /> <span>Add New Lead</span>
          </Button>
        </div>
      </div>

      {/* Grid Filter Options */}
      <Card className="p-4 bg-slate-50 border-slate-100 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Seach input */}
          <div className="relative w-full max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search leads name, company..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 w-full text-xs font-medium rounded-lg text-slate-900 bg-white border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-sans"
            />
          </div>

          {/* Industry Selection */}
          <select
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold rounded-lg bg-white border border-slate-200 text-slate-600 cursor-pointer focus:outline-none font-sans"
          >
            <option value="all">All Industries</option>
            {industries.map(ind => (
              <option key={ind} value={ind}>{ind}</option>
            ))}
          </select>

          {/* Status Selection */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold rounded-lg bg-white border border-slate-200 text-slate-600 cursor-pointer focus:outline-none font-sans"
          >
            <option value="all">All Statuses</option>
            {Object.values(LeadStatus).map(st => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </div>

        {/* View mode toggle */}
        <div className="flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200">
          <button
            onClick={() => setViewMode("list")}
            className={`p-1.5 rounded-md cursor-pointer transition-all ${viewMode === "list" ? "bg-white text-slate-900 shadow-xs" : "text-slate-400 hover:text-slate-800"}`}
            title="Tabular List view"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode("board")}
            className={`p-1.5 rounded-md cursor-pointer transition-all ${viewMode === "board" ? "bg-white text-slate-900 shadow-xs" : "text-slate-400 hover:text-slate-800"}`}
            title="Interactive Kanban Pipeline board"
          >
            <Grid className="w-4 h-4" />
          </button>
        </div>
      </Card>

      {/* Primary Leads Layout */}
      {viewMode === "list" ? (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs font-sans">
            <thead className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={selectedLeads.length === filteredLeads.length && filteredLeads.length > 0}
                    onChange={handleSelectAll}
                    className="w-4 h-4 text-indigo-600 rounded-sm border-slate-300 focus:ring-indigo-500 cursor-pointer"
                  />
                </th>
                <th className="py-3.5 px-4">Contact Profile</th>
                <th className="py-3.5 px-4">Organization & Domain</th>
                <th className="py-3.5 px-4">Industry Segment</th>
                <th className="py-3.5 px-4">Assigned Agent</th>
                <th className="py-3.5 px-4">Pipeline Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredLeads.length > 0 ? (
                filteredLeads.map((lead) => {
                  const assignedUser = users.find(u => u.id === lead.assignedTo);
                  
                  return (
                    <tr 
                      key={lead.id} 
                      className={`hover:bg-slate-50 transition-colors ${selectedLeads.includes(lead.id) ? "bg-indigo-50/10" : ""}`}
                    >
                      <td className="py-3.5 px-4">
                        <input
                          type="checkbox"
                          checked={selectedLeads.includes(lead.id)}
                          onChange={() => handleSelectLead(lead.id)}
                          className="w-4 h-4 text-indigo-600 rounded-sm border-slate-300 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-3.5 px-4 font-semibold cursor-pointer" onClick={() => { setActiveLead(lead); setShowDetailModal(true); }}>
                        <span className="text-slate-900 font-sans hover:text-indigo-600 hover:underline">
                          {lead.firstName} {lead.lastName}
                        </span>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5 font-medium">{lead.email}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-slate-800 font-medium">{lead.company}</span>
                        <div className="text-[10px] text-slate-450 truncate font-semibold">{lead.title}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant="info">{lead.industry}</Badge>
                      </td>
                      <td className="py-3.5 px-4">
                        {assignedUser ? (
                          <div className="flex items-center space-x-2">
                            <img src={assignedUser.avatarUrl} className="w-5 h-5 rounded-full object-cover border border-slate-200" alt="" />
                            <span className="text-xs text-slate-600 font-medium">{assignedUser.name}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs italic font-medium">Unassigned</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge 
                          variant={
                            lead.status === LeadStatus.CONVERTED 
                              ? "success" 
                              : lead.status === LeadStatus.LOST 
                              ? "danger" 
                              : lead.status === LeadStatus.QUALIFIED 
                              ? "primary"
                              : lead.status === LeadStatus.CONTACTED 
                              ? "warning"
                              : "neutral"
                          }
                        >
                          {lead.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          onClick={() => { setActiveLead(lead); setShowDetailModal(true); }}
                          className="text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
                        >
                          View Detail
                        </button>
                        <button
                          onClick={() => onDeleteLead(lead.id)}
                          className="text-rose-500 hover:text-rose-700 p-1 rounded hover:bg-rose-50 transition-all cursor-pointer"
                          title="Remove from systems"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-medium">
                    No leads match your active filters or query.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Card>
      ) : (
        /* Kanban pipeline board view */
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 overflow-x-auto pb-4">
          {[LeadStatus.NEW, LeadStatus.ASSIGNED, LeadStatus.CONTACTED, LeadStatus.QUALIFIED].map((status) => {
            const laneLeads = filteredLeads.filter(l => l.status === status);
            
            return (
              <div key={status} className="bg-slate-50 p-4 rounded-xl border border-slate-200/60 flex flex-col min-w-[250px] max-h-[80vh]">
                <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-2">
                  <h5 className="font-bold text-xs text-slate-900 font-sans">{status}</h5>
                  <Badge variant="neutral">{laneLeads.length}</Badge>
                </div>

                <div className="space-y-3 flex-1 overflow-y-auto min-h-[400px]">
                  {laneLeads.length > 0 ? (
                    laneLeads.map((lead) => (
                      <Card 
                        key={lead.id} 
                        className="p-3 border border-slate-100 bg-white hover:border-indigo-200 hover:translate-y-[-2px] hover:shadow-xs transition-all duration-150 cursor-pointer"
                        id={`kanban-card-${lead.id}`}
                      >
                        <div onClick={() => { setActiveLead(lead); setShowDetailModal(true); }} className="space-y-2">
                          <div>
                            <h6 className="font-bold text-xs text-slate-950 font-sans">{lead.firstName} {lead.lastName}</h6>
                            <p className="text-[10px] text-slate-400 font-mono italic">{lead.company}</p>
                          </div>
                          
                          <div className="text-[10px] text-slate-500 font-medium truncate">
                            {lead.title}
                          </div>

                          <div className="flex items-center justify-between pt-1.5 border-t border-slate-100">
                            <Badge variant="info">{lead.industry}</Badge>
                            {lead.tags.slice(0, 1).map(t => (
                              <span key={t} className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-sm font-semibold truncate max-w-[80px]">
                                {t}
                              </span>
                            ))}
                          </div>
                        </div>
                      </Card>
                    ))
                  ) : (
                    <div className="border border-dashed border-slate-200/80 rounded-lg py-12 text-center text-[10px] text-slate-400 font-semibold font-sans">
                      Lanes clear
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL: ADD LEAD */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Design New Target Client Profile">
        <form className="space-y-4 text-xs font-sans" onSubmit={(e) => { e.preventDefault(); handleAddSubmit(); }}>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">First Name *</label>
              <input
                type="text"
                placeholder="Marcus"
                required
                value={leadForm.firstName}
                onChange={(e) => {
                  setLeadForm({ ...leadForm, firstName: e.target.value });
                }}
                className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Last Name</label>
              <input
                type="text"
                placeholder="Sterling"
                value={leadForm.lastName}
                onChange={(e) => setLeadForm({ ...leadForm, lastName: e.target.value })}
                className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Corporate Email *</label>
            <input
              type="email"
              placeholder="m.sterling@novacore.io"
              required
              value={leadForm.email}
              onChange={(e) => {
                setLeadForm({ ...leadForm, email: e.target.value });
                checkDuplicateEmail(e.target.value);
              }}
              className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {duplicateWarning && (
            <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg flex items-start space-x-2 text-amber-800 text-[11px]">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>{duplicateWarning}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Company Name *</label>
              <input
                type="text"
                placeholder="Novacore Tech"
                required
                value={leadForm.company}
                onChange={(e) => setLeadForm({ ...leadForm, company: e.target.value })}
                className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Role Title</label>
              <input
                type="text"
                placeholder="VP Growth"
                value={leadForm.title}
                onChange={(e) => setLeadForm({ ...leadForm, title: e.target.value })}
                className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Industry Sector</label>
              <input
                type="text"
                placeholder="Enterprise software"
                value={leadForm.industry}
                onChange={(e) => setLeadForm({ ...leadForm, industry: e.target.value })}
                className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Assign Agent</label>
              <select
                value={leadForm.assignedTo}
                onChange={(e) => setLeadForm({ ...leadForm, assignedTo: e.target.value })}
                className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans cursor-pointer"
              >
                <option value="">Unassigned</option>
                {users.map(u => (
                  <option key={u.id} value={u.id}>{u.name} ({u.role.split("_")[0]})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Comma-separated tags</label>
            <input
              type="text"
              placeholder="High-value, Cold-outbound."
              value={leadForm.tags}
              onChange={(e) => setLeadForm({ ...leadForm, tags: e.target.value })}
              className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="pt-4 flex justify-end space-x-2">
            <Button variant="secondary" onClick={() => setShowAddModal(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleAddSubmit}>Create Lead</Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: BULK IMPORT CSV */}
      <Modal isOpen={showImportModal} onClose={() => setShowImportModal(false)} title="Import Leads via Standard CSV Ingest">
        <div className="space-y-4 text-xs font-sans">
          <p className="text-slate-500 leading-relaxed">
            Provide a list of contacts in standard comma-separated value (CSV) format. Make sure the first line lists headers properly.
          </p>

          <div className="space-y-1 font-mono text-[10px]">
            <span className="font-semibold text-slate-700 block bg-slate-50 px-2.5 py-1.5 rounded-md border border-slate-200 select-all leading-normal">
              firstname,lastname,email,company,title,industry,tags<br />
              Marcus,Sterling,m.sterling@novacore.io,Novacore,VP BD,Enterprise software,High-Value;Tech<br />
              Emilie,Laurent,emilie.l@vanguard-retail.fr,Vanguard,Director,E-Commerce,European
            </span>
          </div>

          <textarea
            rows={6}
            placeholder="Paste your spreadsheet rows here ..."
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 focus:outline-none font-mono text-[11px] focus:ring-1 focus:ring-indigo-500"
          />

          <div className="flex justify-between items-center">
            {importText.trim() && (
              <Button variant="secondary" onClick={handleParseCSV} className="text-indigo-600 border border-indigo-200 font-bold">
                Dry Run Parse Row
              </Button>
            )}
            <div className="space-x-2 flex">
              <Button variant="secondary" onClick={() => { setShowImportModal(false); setImportPreview([]); }}>Cancel</Button>
              <Button variant="primary" onClick={handleImportSubmit} disabled={importPreview.length === 0}>
                Import {importPreview.length > 0 ? importPreview.length : ""} rows
              </Button>
            </div>
          </div>

          {importPreview.length > 0 && (
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <h6 className="font-bold text-xs text-slate-950 font-sans">Import Data Grid Preview ({importPreview.length} leads computed)</h6>
              <div className="max-h-40 overflow-y-auto border border-slate-100 rounded-lg">
                <table className="w-full text-left text-[10px] select-none text-slate-500 bg-slate-50">
                  <thead className="bg-slate-100 font-bold sticky top-0">
                    <tr>
                      <th className="p-2">Name</th>
                      <th className="p-2">Company</th>
                      <th className="p-2">Email</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150">
                    {importPreview.map((row, idx) => (
                      <tr key={idx}>
                        <td className="p-2 font-semibold text-slate-800">{row.firstName} {row.lastName}</td>
                        <td className="p-2">{row.company}</td>
                        <td className="p-2 font-mono text-indigo-650">{row.email}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* MODAL: DETAIL & LOG MANUAL NOTES */}
      <Modal isOpen={showDetailModal} onClose={() => setShowDetailModal(false)} title="Target Profile Details">
        {activeLead && (
          <div className="space-y-5 text-xs font-sans">
            <div className="flex items-center space-x-3.5 bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div className="w-12 h-12 rounded-full bg-indigo-600 text-white font-extrabold flex items-center justify-center text-lg shadow">
                {activeLead.firstName[0]}
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900 font-sans leading-tight">
                  {activeLead.firstName} {activeLead.lastName}
                </h4>
                <p className="text-[11px] text-slate-500">{activeLead.title} @ <span className="font-bold text-slate-700">{activeLead.company}</span></p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 space-y-0.5">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Email Coordinates</p>
                <p className="font-medium text-slate-900 font-mono select-all text-xs">{activeLead.email}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 space-y-0.5">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Industry Sector</p>
                <div className="pt-0.5"><Badge variant="info">{activeLead.industry}</Badge></div>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <p className="font-bold text-slate-800 text-xs">CRM Action Note Logs</p>
              <div className="space-y-2 max-h-32 overflow-y-auto pr-1">
                {activeLead.notes && activeLead.notes.length > 0 ? (
                  activeLead.notes.map((n, idx) => (
                    <div key={idx} className="bg-amber-50/40 border border-amber-100/60 p-2.5 rounded-lg text-slate-700 leading-normal">
                      {n}
                    </div>
                  ))
                ) : (
                  <p className="text-slate-400 italic text-[11px]">No notes logged yet.</p>
                )}
              </div>
            </div>

            {/* Note logger form */}
            <div className="space-y-1 pt-1.5">
              <label className="font-semibold text-slate-700 block">Record Fresh Outreach Note / CRM Update</label>
              <div className="flex space-x-2">
                <input
                  type="text"
                  placeholder="e.g. Sent standard proposal deck; requested custom response."
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  className="flex-1 border border-slate-200 rounded-lg p-2 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans"
                />
                <Button variant="outline" onClick={handleAddNote} className="font-bold border border-indigo-200 text-indigo-600 hover:bg-slate-50">
                  Save Note
                </Button>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <Button variant="secondary" onClick={() => setShowDetailModal(false)}>Close View</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL: CAMPAIGN ENROLLMENT */}
      <Modal isOpen={showEnrollModal} onClose={() => setShowEnrollModal(false)} title="Enroll CRM Leads to Workflow System">
        <div className="space-y-4 text-xs font-sans">
          <p className="text-slate-500 leading-relaxed">
            You have selected <span className="font-bold text-slate-800">{selectedLeads.length} leads</span>. Select which automated outreach campaign sequencer to run:
          </p>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Target Campaign Workflow</label>
            <select
              value={selectedWorkflowId}
              onChange={(e) => setSelectedWorkflowId(e.target.value)}
              className="w-full border border-slate-200 rounded-lg p-2.5 bg-slate-50 focus:outline-none font-sans cursor-pointer"
            >
              <option value="">Select an active campaign ...</option>
              {workflows.map(wf => (
                <option key={wf.id} value={wf.id}>{wf.name} ({wf.steps.length} dynamic steps)</option>
              ))}
            </select>
          </div>

          <div className="pt-4 flex justify-end space-x-2">
            <Button variant="secondary" onClick={() => setShowEnrollModal(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleBulkEnroll} disabled={!selectedWorkflowId}>
              Initiate AI Personalization
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
