import React, { useState } from "react";
import { 
  CheckCircle2, XCircle, RefreshCw, Edit2, 
  Sparkles, Check, ArrowRight, CornerDownRight, 
  Info, ShieldCheck, ChevronRight 
} from "lucide-react";
import { MessageApproval } from "../../types";
import { Card, Button, Badge, Modal, Spinner } from "../ui/Utils";

interface ApprovalQueueProps {
  approvals: MessageApproval[];
  onApprove: (id: string, editedText: string) => Promise<any>;
  onReject: (id: string) => Promise<any>;
  onRegenerate: (id: string, feedback: string) => Promise<any>;
}

export default function ApprovalQueue({
  approvals,
  onApprove,
  onReject,
  onRegenerate
}: ApprovalQueueProps) {
  const [activeApprovalId, setActiveApprovalId] = useState<string | null>(null);
  const [editorText, setEditorText] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [criticFeedback, setCriticFeedback] = useState("");
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({});

  const pendingApprovals = approvals.filter(a => a.status === "pending");

  const handleStartEdit = (approval: MessageApproval) => {
    setActiveApprovalId(approval.id);
    setEditorText(approval.draftText);
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    if (!activeApprovalId) return;
    setIsEditing(false);
  };

  const handleTriggerApprove = async (approval: MessageApproval) => {
    setLoadingMap(prev => ({ ...prev, [approval.id]: true }));
    const textToSend = (activeApprovalId === approval.id && isEditing) ? editorText : approval.draftText;
    await onApprove(approval.id, textToSend);
    setLoadingMap(prev => ({ ...prev, [approval.id]: false }));
    setActiveApprovalId(null);
    setIsEditing(false);
  };

  const handleTriggerReject = async (id: string) => {
    setLoadingMap(prev => ({ ...prev, [id]: true }));
    await onReject(id);
    setLoadingMap(prev => ({ ...prev, [id]: false }));
  };

  const handleTriggerRegenerate = async (id: string) => {
    if (!criticFeedback.trim()) return;
    
    setLoadingMap(prev => ({ ...prev, [id]: true }));
    await onRegenerate(id, criticFeedback);
    setLoadingMap(prev => ({ ...prev, [id]: false }));
    
    setCriticFeedback("");
    setActiveApprovalId(null);
    setIsEditing(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300 font-sans">
      {/* Header sections */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center">
            <ShieldCheck className="w-5 h-5 text-indigo-600 mr-2" /> Message Approval Control Room
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Authoritative human-in-the-loop validation console. Review, tweak, or regenerate AI sequences before dispatches.
          </p>
        </div>

        <Badge variant={pendingApprovals.length > 0 ? "warning" : "success"}>
          {pendingApprovals.length} Enqueued Drafts Check
        </Badge>
      </div>

      {pendingApprovals.length > 0 ? (
        <div className="space-y-5">
          {pendingApprovals.map((app) => {
            const isLoading = loadingMap[app.id] || false;
            const isTargetActive = activeApprovalId === app.id;

            return (
              <Card key={app.id} className="relative overflow-hidden border border-slate-150">
                {/* Visual indicator ribbon top */}
                <div className={`h-1.5 w-full ${app.type === "connection" ? "bg-indigo-600" : "bg-emerald-600"}`} />
                
                <div className="p-5 space-y-4">
                  {/* Lead metadata header */}
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                    <div>
                      <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                        <span className="font-extrabold text-sm text-slate-900 font-sans tracking-tight hover:underline cursor-pointer">
                          {app.leadName}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                        <span className="text-xs font-semibold text-slate-600">{app.leadCompany}</span>
                        <span className="text-[10px] text-slate-400 font-mono">({app.leadTitle})</span>
                      </div>
                      
                      <div className="text-[10px] text-slate-500 mt-1 flex items-center">
                        <CornerDownRight className="w-3 h-3 text-slate-400 mr-1 shrink-0" />
                        Sequence Campaign: <span className="font-bold text-indigo-700 ml-1">{app.workflowName}</span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <Badge variant={app.type === "connection" ? "primary" : "success"}>
                        {app.type.replace("_", " ")}
                      </Badge>
                      <span className="text-[10px] font-mono font-semibold text-slate-400">Step #{app.stepIndex + 1}</span>
                    </div>
                  </div>

                  {/* Draft text body section */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-450 uppercase tracking-widest pl-1">
                      <span>Personalized draft content</span>
                      <div className="flex items-center space-x-3.5 text-[10px]">
                        {isTargetActive && isEditing ? (
                          <button onClick={handleSaveEdit} className="text-emerald-605 flex items-center hover:underline cursor-pointer">
                            <Check className="w-3 h-3 mr-1" /> Lock Edit
                          </button>
                        ) : (
                          <button onClick={() => handleStartEdit(app)} className="text-indigo-600 flex items-center hover:underline cursor-pointer">
                            <Edit2 className="w-3 h-3 mr-1" /> Edit Inline Text
                          </button>
                        )}
                      </div>
                    </div>

                    {isTargetActive && isEditing ? (
                      <textarea
                        rows={7}
                        value={editorText}
                        onChange={(e) => setEditorText(e.target.value)}
                        className="w-full text-xs font-medium border border-slate-200 focus:outline-none p-3.5 bg-slate-50 rounded-lg text-slate-800 leading-relaxed font-sans"
                      />
                    ) : (
                      <div className="bg-slate-10 px-4 py-3.5 rounded-xl border border-slate-100 bg-slate-10/40 text-xs text-slate-700 leading-relaxed select-text font-sans whitespace-pre-wrap select-all">
                        {isTargetActive ? editorText : app.draftText}
                      </div>
                    )}
                  </div>

                  {/* Critic prompt loop input box */}
                  <div className="bg-indigo-50/50 border border-indigo-150/50 p-4 rounded-xl space-y-3">
                    <div className="flex items-center space-x-1.5 text-xs text-indigo-900 font-bold font-sans">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600 animate-pulse" />
                      <span>Request AI voice shift / Critic feedback</span>
                    </div>
                    
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="e.g., Use more casual, less sales-focused tone. Mention that we recently spoke on LinkedIn initially."
                        value={isTargetActive && !isEditing ? criticFeedback : ""}
                        onChange={(e) => {
                          setActiveApprovalId(app.id);
                          setIsEditing(false);
                          setCriticFeedback(e.target.value);
                        }}
                        className="flex-1 text-xs font-semibold px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none"
                      />
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleTriggerRegenerate(app.id)}
                        disabled={isLoading || !isTargetActive || isEditing || !criticFeedback.trim()}
                        className="font-bold shrink-0 bg-white border border-indigo-150 text-indigo-600 hover:bg-slate-50 flex items-center space-x-1"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
                        <span>Regenerate variant</span>
                      </Button>
                    </div>
                  </div>

                  {/* Interactive actions row */}
                  <div className="pt-2 border-t border-slate-100/60 flex flex-wrap gap-3 items-center justify-between">
                    <span className="text-[10px] text-slate-400 font-mono font-semibold flex items-center">
                      <Info className="w-3.5 h-3.5 text-slate-450 mr-1" />
                      Approval triggers immediate outbound API mock sequence execution.
                    </span>

                    <div className="flex items-center space-x-2 shrink-0">
                      <button
                        onClick={() => handleTriggerReject(app.id)}
                        disabled={isLoading}
                        className="px-4 py-2 text-xs font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-lg cursor-pointer hover:bg-rose-100 transition-all active:scale-[0.98]"
                      >
                        Block Reject
                      </button>
                      <button
                        onClick={() => handleTriggerApprove(app)}
                        disabled={isLoading}
                        className="px-4.5 py-2 text-xs font-bold bg-indigo-600 text-white rounded-lg cursor-pointer hover:bg-indigo-700 transition-all flex items-center space-x-1 shadow-sm active:scale-[0.98]"
                      >
                        {isLoading ? (
                          <RefreshCw className="w-3.5 h-3.5 text-white animate-spin mr-1" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-white mr-1" />
                        )}
                        <span>Confirm Approval & Send</span>
                      </button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="border border-dashed border-slate-250 py-16 text-center select-none rounded-xl text-slate-400 font-sans font-semibold bg-slate-50 flex flex-col items-center">
          <ShieldCheck className="w-12 h-12 text-slate-300 mb-2" />
          <p className="text-sm">Approvals lanes clear. Good job!</p>
          <p className="text-xs text-slate-400 mt-1 font-medium font-sans">
            AI background scheduler queue automatically populates drafts here based on active campaign workflows.
          </p>
        </div>
      )}
    </div>
  );
}
