import React from "react";
import { 
  Settings, Clock, RefreshCw, AlertCircle, 
  CheckCircle2, Play, CornerDownRight, ShieldAlert,
  Loader2, Trash2
} from "lucide-react";
import { QueueTask } from "../../types";
import { Card, Button, Badge } from "../ui/Utils";

interface QueueMonitorProps {
  queue: QueueTask[];
  onRetryTask: (taskId: string) => Promise<any>;
}

export default function QueueMonitor({
  queue,
  onRetryTask
}: QueueMonitorProps) {
  // Slices queues
  const scheduledTasks = queue.filter(t => t.status === "scheduled");
  const runningTasks = queue.filter(t => t.status === "processing");
  const completedTasks = queue.filter(t => t.status === "completed");
  const failedTasks = queue.filter(t => t.status === "failed"); // DEAD LETTER QUEUE (DLQ!)

  return (
    <div className="space-y-6 animate-in fade-in duration-300 font-sans">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center">
            <Settings className="w-5 h-5 text-indigo-600 mr-2" /> Outbound Scheduler Queue & DLQ Monitor
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Track active multi-stage dispatch cron streams, scheduling lags, and handle dead letter queues (DLQ).
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <Badge variant="primary">{queue.length} Active System Tasks</Badge>
          {failedTasks.length > 0 && <Badge variant="danger">{failedTasks.length} DLQ Alerts</Badge>}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Scheduled Operations panel (Left 2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="space-y-2">
            <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider pl-1 flex items-center">
              <Clock className="w-4 h-4 text-indigo-605 mr-1" />
              Scheduled Task Queue ({scheduledTasks.length})
            </h4>

            <div className="space-y-3 max-h-[80vh] overflow-y-auto">
              {scheduledTasks.length > 0 ? (
                scheduledTasks.map((task) => (
                  <Card key={task.id} className="p-4 bg-white border border-slate-150 relative">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-extrabold text-sm text-slate-900 font-sans tracking-tight">{task.leadName}</span>
                          <span className="text-[10px] text-slate-400 font-mono">({task.leadCompany})</span>
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center">
                          <CornerDownRight className="w-3.5 h-3.5 text-slate-405 mr-1 shrink-0" />
                          Step index: <span className="font-bold text-indigo-700 ml-1">Milestone #{task.stepIndex + 1}</span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end space-y-1 select-none">
                        <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold tracking-widest text-indigo-700 bg-indigo-50 border border-indigo-100 uppercase animate-pulse">
                          Scheduled
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          Executes: {new Date(task.scheduledTime).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  </Card>
                ))
              ) : (
                <div className="border border-dashed border-slate-200 py-12 text-center select-none rounded-xl text-slate-400 font-sans font-semibold bg-slate-50 text-xs">
                  No active tasks enqueued in standard scheduled queues. Enroll leads inside CRM panel initially.
                </div>
              )}
            </div>
          </div>

          {/* Running/Processing Queue details */}
          <div className="space-y-2">
            <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider pl-1 flex items-center">
              <RefreshCw className="w-3.5 h-3.5 text-slate-500 mr-1 animate-spin" />
              Active System Executions ({runningTasks.length})
            </h4>

            {runningTasks.length > 0 ? (
              <div className="space-y-3">
                {runningTasks.map((task) => (
                  <Card key={task.id} className="p-4 bg-slate-50/50 border border-slate-200">
                    <div className="flex items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <span className="font-bold text-sm text-slate-900">{task.leadName}</span>
                        <p className="text-[10px] text-slate-400 font-mono italic">Task ID: {task.id}</p>
                      </div>
                      <div className="flex items-center space-x-1 text-slate-500 text-xs font-semibold animate-pulse">
                        <Loader2 className="w-4 h-4 animate-spin text-indigo-650" />
                        <span>Generating personalization ...</span>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-450 italic font-medium font-sans pl-1">
                Background thread idle. Awaiting schedule completions.
              </p>
            )}
          </div>
        </div>

        {/* DEAD LETTER QUEUE (DLQ!) Panel (Right 1 col) */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-rose-50/50 border border-rose-150 p-4 rounded-xl space-y-2.5">
            <h4 className="text-sm font-black text-rose-850 uppercase tracking-wider flex items-center font-sans">
              <ShieldAlert className="w-5 h-5 text-rose-600 mr-1.5 shrink-0" />
              Dead Letter Queue (DLQ)
            </h4>
            <p className="text-[11px] text-rose-700 leading-normal font-medium">
              Outreach scheduler dispatches that crashed due to structural exceptions (SMTP disconnects, syntax violations, or account blocks).
            </p>
          </div>

          <div className="space-y-3.5">
            {failedTasks.length > 0 ? (
              failedTasks.map((task) => (
                <div 
                  key={task.id} 
                  className="bg-white border-2 border-rose-100 rounded-xl p-4.5 space-y-3 shadow-xs hover:border-rose-200 transition-all font-sans relative"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-950 font-sans">{task.leadName}</span>
                      <Badge variant="danger">Failed</Badge>
                    </div>
                    <p className="text-[10px] text-slate-400 font-mono">{task.leadCompany}</p>
                  </div>

                  {/* Failure report card */}
                  <div className="bg-rose-50 border border-rose-100 p-2.5 rounded-lg flex items-start space-x-1.5 font-mono text-[9.5px] leading-tight select-text text-rose-900">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                    <span className="break-words select-all">ERR_DLQ: {task.failureReason || "Connection limits reached."}</span>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px]">
                    <span className="text-slate-400 font-mono font-medium">Attempts: {task.attemptCount || 3}/3</span>
                    
                    {/* Manual Override action button */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onRetryTask(task.id)}
                      className="px-2 py-1 border-rose-200 text-rose-750 hover:bg-rose-50 font-bold flex items-center space-x-1"
                    >
                      <RefreshCw className="w-3 h-3 mr-1" />
                      <span>Retry Dispatch callback</span>
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="border border-dashed border-slate-200 py-16 text-center select-none rounded-xl text-slate-400 font-sans font-semibold bg-slate-50 text-xs">
                DLQ clear. Zero failure alerts.
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
