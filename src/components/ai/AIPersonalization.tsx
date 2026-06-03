import React, { useState } from "react";
import { 
  Key, Sparkles, Plus, Cpu, Save, 
  HelpCircle, AlignLeft, BarChart3, Database,
  ArrowRight, ShieldCheck 
} from "lucide-react";
import { AIPrompt, AIHistory } from "../../types";
import { Card, Button, Badge, Modal } from "../ui/Utils";

interface AIPersonalizationProps {
  prompts: AIPrompt[];
  aiHistory: AIHistory[];
  onAddPrompt: (prompt: any) => Promise<any>;
  onUpdatePrompt: (id: string, updates: any) => Promise<any>;
}

export default function AIPersonalization({
  prompts,
  aiHistory,
  onAddPrompt,
  onUpdatePrompt
}: AIPersonalizationProps) {
  const [selectedPrompt, setSelectedPrompt] = useState<AIPrompt | null>(prompts[0] || null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(false);

  // Forms states
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    template: "",
    systemInstructions: ""
  });

  const [newForm, setNewForm] = useState({
    title: "",
    description: "",
    template: "",
    systemInstructions: "",
    type: "pitch" as "connection" | "followup" | "pitch"
  });

  React.useEffect(() => {
    if (selectedPrompt) {
      setEditForm({
        title: selectedPrompt.title,
        description: selectedPrompt.description,
        template: selectedPrompt.template,
        systemInstructions: selectedPrompt.systemInstructions
      });
    }
  }, [selectedPrompt]);

  const handleUpdatePrompt = async () => {
    if (!selectedPrompt) return;
    setLoading(true);
    const updated = await onUpdatePrompt(selectedPrompt.id, editForm);
    setSelectedPrompt(updated);
    setLoading(false);
    alert("System AI prompt library item successfully customized.");
  };

  const handleCreatePrompt = async () => {
    if (!newForm.title.trim()) return;
    const newP = await onAddPrompt(newForm);
    setSelectedPrompt(newP);
    setNewForm({
      title: "",
      description: "",
      template: "",
      systemInstructions: "",
      type: "pitch"
    });
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300 font-sans">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center">
            <Key className="w-5 h-5 text-indigo-600 mr-2" /> AI Personalization & Prompt Library.
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Program System instructions and prompt templates used server-side by our cognitive engine context mapping.
          </p>
        </div>

        <Button 
          variant="primary" 
          size="sm" 
          onClick={() => setShowAddModal(true)}
          className="flex items-center space-x-1"
        >
          <Plus className="w-4 h-4" /> <span>Add Prompt Template</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Prompts list (1 col) */}
        <div className="space-y-3">
          <h5 className="font-bold text-xs uppercase text-slate-400 tracking-wider px-1">Prompt Library</h5>
          <div className="space-y-2">
            {prompts.map((p) => {
              const isSelected = selectedPrompt?.id === p.id;
              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedPrompt(p)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col space-y-1 ${
                    isSelected 
                      ? "bg-indigo-600 border-indigo-650 text-white shadow" 
                      : "bg-white border-slate-150 hover:border-slate-200 text-slate-850"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs truncate max-w-[150px]">{p.title}</span>
                    <Badge variant={p.type === "connection" ? "primary" : p.type === "pitch" ? "success" : "info"}>
                      <span className={isSelected ? "text-indigo-200 font-bold text-[9px]" : "font-bold text-[9px]"}>
                        {p.type}
                      </span>
                    </Badge>
                  </div>
                  <p className={`text-[10px] line-clamp-2 leading-relaxed ${isSelected ? "text-indigo-200" : "text-slate-450 font-semibold"}`}>
                    {p.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Edit Prompt Layout panel (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {selectedPrompt ? (
            <Card className="p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-1">
                <div>
                  <h4 className="text-base font-bold text-slate-900 font-sans">{editForm.title}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">{selectedPrompt.description}</p>
                </div>
                <Badge variant="primary">Active Prompt Node</Badge>
              </div>

              <div className="space-y-4 text-xs font-sans">
                {/* System instructions block */}
                <div className="space-y-1.5">
                  <div className="flex items-center space-x-1.5 text-xs text-slate-805 font-bold">
                    <Cpu className="w-4 h-4 text-indigo-500" />
                    <span>System instructions / Role play instructions *</span>
                  </div>
                  <textarea
                    rows={4}
                    value={editForm.systemInstructions}
                    onChange={(e) => setEditForm({ ...editForm, systemInstructions: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg p-3 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans text-xs leading-relaxed font-semibold text-slate-700"
                    placeholder="System instruction role-play strings ..."
                  />
                  <p className="text-[10px] text-slate-400 font-medium">
                    This provides the permanent persona context boundaries.
                  </p>
                </div>

                {/* Body layout markdown template */}
                <div className="space-y-1.5">
                  <div className="flex items-center space-x-1.5 text-xs text-slate-805 font-bold">
                    <AlignLeft className="w-4 h-4 text-indigo-500" />
                    <span>Template layout structures *</span>
                  </div>
                  <textarea
                    rows={8}
                    value={editForm.template}
                    onChange={(e) => setEditForm({ ...editForm, template: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg p-3 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono text-xs text-slate-700 leading-normal"
                    placeholder="Message layout structure variables ..."
                  />
                  <p className="text-[10px] text-slate-405 font-bold flex items-center space-x-2">
                    <HelpCircle className="w-3.5 h-3.5 text-indigo-505" />
                    <span>Merge variables: `&#123;firstName&#125;`, `&#123;company&#125;`, `&#123;title&#125;`, `&#123;industry&#125;`, `&#123;senderName&#125;`</span>
                  </p>
                </div>

                {/* Card footer */}
                <div className="pt-2 flex justify-end">
                  <Button variant="primary" onClick={handleUpdatePrompt} disabled={loading} className="flex items-center space-x-1 font-bold">
                    <Save className="w-4 h-4 mr-1" />
                    <span>{loading ? "Saving updates ..." : "Save Template Updates"}</span>
                  </Button>
                </div>
              </div>
            </Card>
          ) : (
            <p className="p-16 border border-dashed border-slate-200 text-center rounded-xl bg-slate-50 text-slate-400 text-sm font-semibold">
              Select or create a prompt library item to visualize options.
            </p>
          )}

          {/* AI History Token expense metrics chart */}
          <Card className="p-5 space-y-4">
            <h4 className="text-sm font-bold text-slate-900 font-sans flex items-center">
              <BarChart3 className="w-4 h-4 text-indigo-650 mr-1.5" />
              Cognitive Ingest Expense Graph
            </h4>

            {aiHistory.length > 0 ? (
              <div className="space-y-4">
                {/* SVG Cost tokens bar columns */}
                <div className="h-28 w-full relative flex items-end">
                  {/* Gridlines */}
                  <div className="absolute inset-x-0 bottom-0 h-px bg-slate-200" />
                  <div className="absolute inset-x-0 bottom-12 border-b border-slate-100 border-dashed" />
                  <div className="absolute inset-x-0 bottom-24 border-b border-slate-100 border-dashed" />

                  <div className="flex w-full items-end justify-between px-3 relative z-10 h-24">
                    {aiHistory.slice(0, 10).reverse().map((ih, idx) => {
                      const maxToken = 400;
                      const barPercentage = Math.min(((ih.tokenCount / maxToken) * 100), 100);

                      return (
                        <div key={ih.id} className="flex flex-col items-center flex-1 group" title={`Value: ${ih.tokenCount} tokens; Cost: $${ih.cost}`}>
                          <div 
                            className="bg-indigo-600 w-4 rounded-t-sm hover:bg-indigo-700 transition-all cursor-pointer relative"
                            style={{ height: `${barPercentage}%` }}
                          >
                            {/* Hover info */}
                            <div className="absolute bottom-full mb-1 left-1/2 transform -translate-x-1/2 hidden group-hover:block bg-slate-900 text-white text-[9px] font-mono px-1.5 py-0.5 rounded-md whitespace-nowrap z-20">
                              {ih.tokenCount} tokens / ${ih.cost.toFixed(5)}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                  <span>Oldest dispatches</span>
                  <span>Latest Personalizations</span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic text-center py-6 font-semibold">
                No active metrics logs recorded yet. Enroll leads to workflows to activate AI.
              </p>
            )}
          </Card>
        </div>

      </div>

      {/* MODAL: CREATE PROMPT */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Initialize New AI Personalization Layout">
        <form className="space-y-4 text-xs font-sans" onSubmit={(e) => { e.preventDefault(); handleCreatePrompt(); }}>
          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Template Title *</label>
            <input
              type="text"
              required
              placeholder="Enterprise Pitch Followup"
              value={newForm.title}
              onChange={(e) => setNewForm({ ...newForm, title: e.target.value })}
              className="w-full border border-slate-200 rounded-lg p-2.5 bg-slate-50 focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Type Category</label>
            <select
              value={newForm.type}
              onChange={(e) => setNewForm({ ...newForm, type: e.target.value as any })}
              className="w-full border border-slate-200 rounded-lg p-2.5 bg-slate-50 focus:outline-none cursor-pointer"
            >
              <option value="connection">LinkedIn Connection</option>
              <option value="pitch">Cold Email Pitch</option>
              <option value="followup">Outreach Followup Sequence</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Instructions Description</label>
            <input
              type="text"
              required
              placeholder="A third touch template sharing technical briefs with CEOs."
              value={newForm.description}
              onChange={(e) => setNewForm({ ...newForm, description: e.target.value })}
              className="w-full border border-slate-200 rounded-lg p-2.5 bg-slate-50 focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">System Role Persona *</label>
            <textarea
              rows={3}
              required
              placeholder="You are an elite outreach consultant. Write copy of immense specificity ..."
              value={newForm.systemInstructions}
              onChange={(e) => setNewForm({ ...newForm, systemInstructions: e.target.value })}
              className="w-full border border-slate-200 rounded-lg p-2.5 bg-slate-50 focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Base structure template strings *</label>
            <textarea
              rows={4}
              required
              placeholder="Hi {firstName}, Quick touch because I tracked {company} recently ..."
              value={newForm.template}
              onChange={(e) => setNewForm({ ...newForm, template: e.target.value })}
              className="w-full border border-slate-200 rounded-lg p-2.5 bg-slate-50 focus:outline-none font-mono text-[11px]"
            />
          </div>

          <div className="pt-4 flex justify-end space-x-2">
            <Button variant="secondary" onClick={() => setShowAddModal(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleCreatePrompt} disabled={!newForm.title.trim()}>
              Add Prompt Template
            </Button>
          </div>
        </form>
      </Modal>

    </div>
  );
}
