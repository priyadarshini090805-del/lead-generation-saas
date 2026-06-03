import React, { useState } from "react";
import { 
  GitFork, Plus, Trash2, ShieldAlert, 
  Settings, Clock, Mail, Linkedin, PlayCircle, 
  Cpu, ArrowRight, Layers 
} from "lucide-react";
import { Workflow, WorkflowAction, AIPrompt } from "../../types";
import { Card, Button, Badge, Modal } from "../ui/Utils";

interface WorkflowBuilderProps {
  workflows: Workflow[];
  prompts: AIPrompt[];
  onAddWorkflow: (wf: any) => Promise<any>;
  onUpdateWorkflow: (id: string, updates: any) => Promise<any>;
}

export default function WorkflowBuilder({
  workflows,
  prompts,
  onAddWorkflow,
  onUpdateWorkflow
}: WorkflowBuilderProps) {
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(workflows[0] || null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newWfName, setNewWfName] = useState("");
  const [newWfDesc, setNewWfDesc] = useState("");

  const handleCreateWorkflow = async () => {
    if (!newWfName.trim()) return;
    const newWf = await onAddWorkflow({
      name: newWfName,
      description: newWfDesc,
      isActive: true,
      steps: [
        {
          id: "step-" + Math.random().toString(36).substr(2, 9),
          type: "send_connection",
          delayDays: 0,
          templateId: prompts.find(p => p.type === "connection")?.id || ""
        }
      ]
    });
    setSelectedWorkflow(newWf);
    setNewWfName("");
    setNewWfDesc("");
    setShowAddModal(false);
  };

  const handleAddStep = async (type: "send_connection" | "send_email" | "wait_delay") => {
    if (!selectedWorkflow) return;
    
    let templateType: "connection" | "followup" | "pitch" = "pitch";
    if (type === "send_connection") templateType = "connection";
    if (type === "send_email") {
      const hasPitchAlready = selectedWorkflow.steps.some(s => s.type === "send_email");
      templateType = hasPitchAlready ? "followup" : "pitch";
    }

    const linkedTemplate = prompts.find(p => p.type === templateType) || prompts[0];

    const newStep: WorkflowAction = {
      id: "step-" + Math.random().toString(36).substr(2, 9),
      type,
      delayDays: type === "wait_delay" ? 3 : 0,
      subject: type === "send_connection" ? undefined : `Outreach sequence following: {company}`,
      templateId: type === "wait_delay" ? undefined : (linkedTemplate?.id || "")
    };

    const updatedSteps = [...selectedWorkflow.steps, newStep];
    const updated = await onUpdateWorkflow(selectedWorkflow.id, { steps: updatedSteps });
    setSelectedWorkflow(updated);
  };

  const handleRemoveStep = async (stepId: string) => {
    if (!selectedWorkflow || selectedWorkflow.steps.length <= 1) return;
    const updatedSteps = selectedWorkflow.steps.filter(s => s.id !== stepId);
    const updated = await onUpdateWorkflow(selectedWorkflow.id, { steps: updatedSteps });
    setSelectedWorkflow(updated);
  };

  const handleUpdateStepTemplate = async (stepId: string, templateId: string) => {
    if (!selectedWorkflow) return;
    const updatedSteps = selectedWorkflow.steps.map(s => {
      if (s.id === stepId) {
        return { ...s, templateId };
      }
      return s;
    });
    const updated = await onUpdateWorkflow(selectedWorkflow.id, { steps: updatedSteps });
    setSelectedWorkflow(updated);
  };

  const handleUpdateStepDelay = async (stepId: string, delayDays: number) => {
    if (!selectedWorkflow) return;
    const updatedSteps = selectedWorkflow.steps.map(s => {
      if (s.id === stepId) {
        return { ...s, delayDays };
      }
      return s;
    });
    const updated = await onUpdateWorkflow(selectedWorkflow.id, { steps: updatedSteps });
    setSelectedWorkflow(updated);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300 font-sans">
      {/* Header section */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center">
            <GitFork className="w-5 h-5 text-indigo-600 mr-2" /> Multi-Channel Outreach Sequences
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Program dynamic multichannel touchpoint paths combining social connection triggers and custom followups.
          </p>
        </div>

        <Button 
          variant="primary" 
          size="sm" 
          className="flex items-center space-x-1"
          onClick={() => setShowAddModal(true)}
        >
          <Plus className="w-4 h-4" /> <span>Create New Sequence</span>
        </Button>
      </div>

      {/* Primary columns */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Workflows roster (1 col) */}
        <div className="lg:col-span-1 space-y-3.5">
          <h5 className="font-bold text-xs uppercase text-slate-400 tracking-widest px-1">Campaign Roster</h5>
          
          <div className="space-y-2 max-h-[80vh] overflow-y-auto">
            {workflows.map((wf) => {
              const isSelected = selectedWorkflow?.id === wf.id;
              return (
                <div
                  key={wf.id}
                  onClick={() => setSelectedWorkflow(wf)}
                  className={`p-4 rounded-xl border cursor-pointer text-xs font-sans transition-all flex flex-col space-y-1.5 ${
                    isSelected 
                      ? "bg-indigo-600 border-indigo-600 text-white shadow" 
                      : "bg-white border-slate-100 hover:border-slate-200 text-slate-800"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold truncate max-w-[120px]">{wf.name}</span>
                    <Badge variant={wf.isActive ? "success" : "neutral"}>
                      <span className={isSelected ? "text-indigo-200 font-bold" : "font-bold text-[10px]"}>
                        {wf.isActive ? "Active" : "Draft"}
                      </span>
                    </Badge>
                  </div>
                  <p className={`text-[10px] line-clamp-2 ${isSelected ? "text-indigo-200" : "text-slate-400 font-semibold"}`}>
                    {wf.description}
                  </p>
                  
                  <div className={`mt-2 pt-2 border-t text-[10px] flex justify-between font-mono font-medium ${isSelected ? "border-indigo-500/50 text-indigo-150" : "border-slate-100 text-slate-500"}`}>
                    <span>{wf.steps.length} steps milestones</span>
                    <span>{wf.activeLeadsCount} active prospects</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Visual pipeline timeline (3 cols) */}
        <div className="lg:col-span-3 space-y-4">
          {selectedWorkflow ? (
            <Card className="p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
                <div>
                  <h4 className="text-base font-bold text-slate-900 font-sans">{selectedWorkflow.name}</h4>
                  <p className="text-xs text-slate-500 mt-0.5 font-sans leading-relaxed">{selectedWorkflow.description}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[11px] font-semibold text-slate-400">Campaign sequence actions:</span>
                  <Badge variant="primary">{selectedWorkflow.steps.length} Total Nodes</Badge>
                </div>
              </div>

              {/* Dynamic steps timelines nodes flow */}
              <div className="relative space-y-8 before:absolute before:left-6 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {selectedWorkflow.steps.map((step, index) => {
                  let badgeColor = "bg-indigo-50 text-indigo-700 border-indigo-100";
                  let Icon = Linkedin;
                  let titleStr = "LinkedIn Outreach Invite";
                  let detailsStr = "Cognitive personalized connect note.";

                  if (step.type === "wait_delay") {
                    badgeColor = "bg-slate-150 text-slate-700 border-slate-200";
                    Icon = Clock;
                    titleStr = "Wait Duration Interval Delay";
                    detailsStr = "Yield outreach sequence to prevent compliance alarms.";
                  } else if (step.type === "send_email") {
                    badgeColor = "bg-emerald-50 text-emerald-700 border-emerald-100";
                    Icon = Mail;
                    
                    const isPitch = prompts.find(p => p.id === step.templateId)?.type === "pitch";
                    titleStr = isPitch ? "Cold Email Pitch Sequence" : "Value resources sharing";
                    detailsStr = "Dispatches direct emails backed with standard models config.";
                  }

                  return (
                    <div key={step.id} className="relative flex items-start pl-14 group">
                      {/* Round node block indicator */}
                      <div className={`absolute left-2.5 top-0.5 w-7.5 h-7.5 rounded-full flex items-center justify-center border-2 border-white shadow-md z-10 transition-transform group-hover:scale-105 duration-150 ${
                        step.type === "send_connection" ? "bg-indigo-600 text-white" : step.type === "send_email" ? "bg-emerald-600 text-white" : "bg-slate-500 text-white"
                      }`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>

                      {/* Timeline action block metadata */}
                      <div className="bg-slate-50 border border-slate-200/65 hover:border-slate-300 rounded-xl p-4.5 flex-1 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all pr-5">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2.5">
                            <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-slate-400">Milestone #{index + 1}</span>
                            <span className="px-2 py-0.5 rounded-md text-[9px] font-bold tracking-wide uppercase bg-slate-200 text-slate-600">
                              {step.type.replace("_", " ")}
                            </span>
                          </div>
                          
                          <h6 className="font-extrabold text-sm text-slate-900 font-sans tracking-tight">{titleStr}</h6>
                          <p className="text-xs text-slate-500 leading-normal">{detailsStr}</p>
                          
                          {/* Subject reference if email */}
                          {step.type === "send_email" && step.subject && (
                            <div className="text-[10px] text-indigo-700 font-mono font-semibold pt-1">
                              Subject template: <span className="text-slate-600">{step.subject}</span>
                            </div>
                          )}
                        </div>

                        {/* Interactive config settings triggers */}
                        <div className="flex items-center space-x-3.5 shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-slate-200/50">
                          {step.type === "wait_delay" ? (
                            <div className="flex items-center space-x-2 text-xs font-semibold">
                              <span className="text-slate-400">Delay:</span>
                              <input
                                type="number"
                                min={1}
                                max={30}
                                value={step.delayDays}
                                onChange={(e) => handleUpdateStepDelay(step.id, parseInt(e.target.value) || 1)}
                                className="w-12 border border-slate-200 rounded-lg p-1 text-center font-bold text-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                              />
                              <span className="text-slate-500">Days</span>
                            </div>
                          ) : (
                            <div className="flex items-center space-x-2 text-xs font-semibold">
                              <Cpu className="w-3.5 h-3.5 text-indigo-500" />
                              <span className="text-slate-400 mr-1">AI Prompt Prompt:</span>
                              <select
                                value={step.templateId || ""}
                                onChange={(e) => handleUpdateStepTemplate(step.id, e.target.value)}
                                className="border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-700 focus:outline-none bg-white cursor-pointer max-w-[150px] truncate"
                              >
                                {prompts.filter(p => {
                                  if (step.type === "send_connection") return p.type === "connection";
                                  return p.type === "pitch" || p.type === "followup";
                                }).map(p => (
                                  <option key={p.id} value={p.id}>{p.title}</option>
                                ))}
                              </select>
                            </div>
                          )}

                          {/* Delete step button */}
                          {selectedWorkflow.steps.length > 1 && (
                            <button
                              onClick={() => handleRemoveStep(step.id)}
                              className="text-slate-400 hover:text-rose-600 p-1 rounded-md hover:bg-slate-100 transition-all cursor-pointer"
                              title="Delete step milestone"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Node appending milestones action dock */}
              <div className="mt-10 border-t border-slate-100 pt-5 flex flex-wrap items-center gap-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest mr-1.5">+ Append Milestone:</span>
                <Button variant="outline" size="sm" onClick={() => handleAddStep("send_connection")} className="flex items-center space-x-1 font-semibold text-xs py-1.5 px-3">
                  <Linkedin className="w-3.5 h-3.5 text-indigo-600 mr-0.5" /> LinkedIn Connect Note
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleAddStep("send_email")} className="flex items-center space-x-1 font-semibold text-xs py-1.5 px-3">
                  <Mail className="w-3.5 h-3.5 text-emerald-600 mr-0.5" /> Outbound Email Pitch
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleAddStep("wait_delay")} className="flex items-center space-x-1 font-semibold text-xs py-1.5 px-3">
                  <Clock className="w-3.5 h-3.5 text-slate-600 mr-0.5" /> Delay Hold Step
                </Button>
              </div>

            </Card>
          ) : (
            <div className="p-16 border border-dashed border-slate-200 text-center rounded-xl text-slate-400 text-sm py-24 font-sans font-semibold bg-slate-50">
              No active workflows designed yet. Click above to script your first campaign pipeline.
            </div>
          )}
        </div>

      </div>

      {/* MODAL: CREATE WORKFLOW */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Initialize New Sequencer Campaign">
        <form className="space-y-4 text-xs font-sans" onSubmit={(e) => { e.preventDefault(); handleCreateWorkflow(); }}>
          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Sequence Name *</label>
            <input
              type="text"
              required
              placeholder="SaaS Seed Funding Outreach"
              value={newWfName}
              onChange={(e) => setNewWfName(e.target.value)}
              className="w-full border border-slate-200 rounded-lg p-2.5 bg-slate-50 focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Campaign Description</label>
            <textarea
              rows={3}
              placeholder="Multi-stage sequences addressing enterprise buyers with metrics hypotheses."
              value={newWfDesc}
              onChange={(e) => setNewWfDesc(e.target.value)}
              className="w-full border border-slate-200 rounded-lg p-2.5 bg-slate-50 focus:outline-none"
            />
          </div>

          <div className="pt-4 flex justify-end space-x-2">
            <Button variant="secondary" onClick={() => setShowAddModal(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleCreateWorkflow} disabled={!newWfName.trim()}>
              Create Sequence
            </Button>
          </div>
        </form>
      </Modal>

    </div>
  );
}
