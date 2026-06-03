import React from "react";
import { 
  Users, CheckSquare, TrendingUp, DollarSign, 
  ChevronRight, Calendar, Settings, Play, ArrowUpRight 
} from "lucide-react";
import { Card, Badge } from "../ui/Utils";

interface OverviewDashboardProps {
  stats: {
    totalLeads: number;
    contactedCount: number;
    convertedCount: number;
    lostCount: number;
    pendingApprovals: number;
    failedTasks: number;
    totalCostUSD: number;
    totalTokens: number;
    byStatus: Record<string, number>;
    industryDistribution: Record<string, number>;
  };
  activities: any[];
  queueTasks: any[];
  setTab: (tab: string) => void;
}

export default function OverviewDashboard({ 
  stats, 
  activities, 
  queueTasks, 
  setTab 
}: OverviewDashboardProps) {
  const conversionRate = stats.totalLeads > 0 
    ? ((stats.convertedCount / stats.totalLeads) * 100).toFixed(1) 
    : "0.0";

  const nextTask = queueTasks.find(t => t.status === "scheduled");

  return (
    <div className="space-y-6 animate-in fade-in duration-300 font-sans">
      {/* Platform Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight font-sans">
            Campaign Hub & Sales Intelligence
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Real-time status of multi-channel outreach automation sequences and cognitive AI personalization.
          </p>
        </div>
        
        {/* Dynamic Scheduler state indicator widget */}
        <div className="flex items-center space-x-3 bg-indigo-50 border border-indigo-100 px-4 py-2 rounded-xl text-indigo-800">
          <div className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-650"></span>
          </div>
          <div className="text-xs font-semibold">
            <span className="text-indigo-650">Outreach Queue Active</span>
            <span className="mx-2 text-slate-300">|</span>
            <span className="text-indigo-700 text-[11px] font-mono">Sim ticks every 7s</span>
          </div>
        </div>
      </div>

      {/* Grid of Standard Telemetry metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card className="p-5 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Active Leads</p>
            <h3 className="text-2xl font-black text-slate-900 font-sans tabular-nums">{stats.totalLeads}</h3>
            <span className="text-[10px] text-emerald-600 font-semibold flex items-center">
              <ArrowUpRight className="w-3 h-3 mr-0.5" /> +16% this week
            </span>
          </div>
          <div className="bg-indigo-50 p-3 rounded-xl text-indigo-600">
            <Users className="w-6 h-6" />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Need Approval</p>
            <h3 className="text-2xl font-black text-slate-900 font-sans tabular-nums">{stats.pendingApprovals}</h3>
            {stats.pendingApprovals > 0 ? (
              <button 
                onClick={() => setTab("approvals")}
                className="text-[10px] text-amber-600 font-semibold hover:underline flex items-center cursor-pointer"
              >
                Review required drafts
              </button>
            ) : (
              <span className="text-[10px] text-slate-400">Queue is clear!</span>
            )}
          </div>
          <div className={`p-3 rounded-xl ${stats.pendingApprovals > 0 ? "bg-amber-50 text-amber-650" : "bg-slate-50 text-slate-500"}`}>
            <CheckSquare className="w-6 h-6" />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Conversion Ratio</p>
            <h3 className="text-2xl font-black text-slate-900 font-sans tabular-nums">{conversionRate}%</h3>
            <span className="text-[10px] text-indigo-600 font-semibold">Industry standard: 12%</span>
          </div>
          <div className="bg-indigo-50 p-3 rounded-xl text-indigo-600">
            <TrendingUp className="w-6 h-6" />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">AI Resource Expense</p>
            <h3 className="text-2xl font-black text-slate-900 font-sans tabular-nums">${stats.totalCostUSD.toFixed(3)}</h3>
            <span className="text-[10px] text-indigo-600 font-semibold font-mono">{stats.totalTokens.toLocaleString()} tokens used</span>
          </div>
          <div className="bg-emerald-50 p-3 rounded-xl text-emerald-600">
            <DollarSign className="w-6 h-6" />
          </div>
        </Card>
      </div>

      {/* Grid containing curved SVGs and queues */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Core Analytics Curves Panel (Left 2 cols) */}
        <Card className="lg:col-span-2 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-base font-bold text-slate-950 font-sans">Sequence Conversions Velocity</h4>
              <Badge variant="primary">Weekly Report</Badge>
            </div>
            <p className="text-xs text-slate-500 mb-6 font-sans">
              Correlation metrics mapping outbound cognitive message dispatches to positive replies over time.
            </p>
          </div>

          {/* Premium custom responsive SVG line graph with grids and shadow gradients */}
          {stats.totalLeads > 0 ? (
            <div className="relative h-64 w-full">
              <svg viewBox="0 0 500 240" className="w-full h-full overflow-visible">
                <defs>
                  <linearGradient id="indigo-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                
                {/* Gridlines */}
                <line x1="40" y1="30" x2="480" y2="30" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
                <line x1="40" y1="80" x2="480" y2="80" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
                <line x1="40" y1="130" x2="480" y2="130" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
                <line x1="40" y1="180" x2="480" y2="180" stroke="#e2e8f0" strokeWidth="1.5" />

                {/* Data points (Mon -> Sun) */}
                {/* Messages Dispatched line path (smooth bezier curve) */}
                <path
                  d="M 40 160 C 100 130, 160 80, 220 50 C 280 80, 340 100, 400 90 C 440 60, 460 40, 480 35"
                  fill="none"
                  stroke="#4f46e5"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                
                {/* Shading fill underneath line */}
                <path
                  d="M 40 160 C 100 130, 160 80, 220 50 C 280 80, 340 100, 400 90 C 440 60, 460 40, 480 35 L 480 180 L 40 180 Z"
                  fill="url(#indigo-grad)"
                />

                {/* Converted leads secondary trend curve */}
                <path
                  d="M 40 175 C 100 168, 160 140, 220 120 C 280 135, 340 110, 400 130 C 440 100, 460 85, 480 80"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="2.5"
                  strokeDasharray="1"
                />

                {/* Data point glowing intersections */}
                <circle cx="220" cy="50" r="5" fill="#4f46e5" stroke="#ffffff" strokeWidth="2" />
                <circle cx="400" cy="90" r="5" fill="#4f46e5" stroke="#ffffff" strokeWidth="2" />
                <circle cx="220" cy="120" r="4.5" fill="#10b981" stroke="#ffffff" strokeWidth="2" />

                {/* X Axis Labels */}
                <text x="40" y="200" fill="#94a3b8" fontSize="9" textAnchor="middle" fontWeight="bold">Mon</text>
                <text x="113" y="200" fill="#94a3b8" fontSize="9" textAnchor="middle" fontWeight="bold">Tue</text>
                <text x="186" y="200" fill="#94a3b8" fontSize="9" textAnchor="middle" fontWeight="bold">Wed</text>
                <text x="259" y="200" fill="#94a3b8" fontSize="9" textAnchor="middle" fontWeight="bold">Thu</text>
                <text x="332" y="200" fill="#94a3b8" fontSize="9" textAnchor="middle" fontWeight="bold">Fri</text>
                <text x="405" y="200" fill="#94a3b8" fontSize="9" textAnchor="middle" fontWeight="bold">Sat</text>
                <text x="480" y="200" fill="#94a3b8" fontSize="9" textAnchor="middle" fontWeight="bold">Sun</text>

                {/* Graph Legends */}
                <g transform="translate(40, 220)">
                  <circle cx="0" cy="0" r="3.5" fill="#4f46e5" />
                  <text x="8" y="3.5" fill="#475569" fontSize="9" fontWeight="semibold">Cognitive Scored Interactions</text>
                  
                  <circle cx="170" cy="0" r="3.5" fill="#10b981" />
                  <text x="178" y="3.5" fill="#475569" fontSize="9" fontWeight="semibold">Positive CRM Converts</text>
                </g>
              </svg>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center h-64 bg-slate-50 border border-dashed border-slate-250 rounded-xl p-6">
              <TrendingUp className="w-8 h-8 text-indigo-500 mb-2" />
              <p className="text-sm font-bold text-slate-700">No data available yet.</p>
              <p className="text-xs text-slate-500 mt-1">Connect an integration or import leads to start seeing analytics.</p>
            </div>
          )}
        </Card>

        {/* Lead CRM Pipeline Distribution progress gauge (Right 1 col) */}
        <Card className="p-6 flex flex-col justify-between">
          <div>
            <h4 className="text-base font-bold text-slate-950 font-sans mb-1">CRM Status Funnel Analytics</h4>
            <p className="text-xs text-slate-500 mb-6 font-sans">Active directory breakdown of lead statuses.</p>
          </div>

          <div className="space-y-3.5 flex-1 flex flex-col justify-center">
            {Object.keys(stats.byStatus).slice(0, 5).map((status) => {
              const count = stats.byStatus[status] || 0;
              const maxLeads = stats.totalLeads || 1;
              const barPercentage = Math.min(((count / maxLeads) * 100), 100);

              const colors = {
                "New": "from-indigo-400 to-indigo-600",
                "Assigned": "from-sky-400 to-sky-600",
                "Contacted": "from-amber-400 to-amber-500",
                "Qualified": "from-emerald-400 to-emerald-600",
                "Proposal Sent": "from-pink-400 to-pink-600"
              } as any;

              const statusColor = colors[status] || "from-slate-400 to-slate-500";

              return (
                <div key={status} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-600 font-sans">{status}</span>
                    <span className="text-slate-900 font-mono text-[11px] font-bold">{count} ({barPercentage.toFixed(0)}%)</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full bg-gradient-to-r ${statusColor} rounded-full transition-all duration-500`}
                      style={{ width: `${barPercentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <button
            onClick={() => setTab("leads")}
            className="mt-6 flex items-center justify-center font-semibold text-xs text-indigo-600 hover:text-indigo-800 transition-all font-sans cursor-pointer group"
          >
            <span>Open Kanban Leads space</span>
            <ChevronRight className="w-4 h-4 ml-1 transform group-hover:translate-x-0.5 transition-transform" />
          </button>
        </Card>
      </div>

      {/* Grid for Scheduler monitor status & Audit actions ticket */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Scheduler status summary */}
        <Card className="p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <h4 className="text-base font-bold text-slate-900 font-sans flex items-center">
              <Calendar className="w-5 h-5 text-indigo-600 mr-2" />
              Next Scheduled Action
            </h4>
            <button
              onClick={() => setTab("queue")}
              className="text-xs text-indigo-600 hover:underline hover:text-indigo-800 font-semibold cursor-pointer"
            >
              Configure Queue
            </button>
          </div>

          {nextTask ? (
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 flex flex-col justify-between h-40">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-mono font-bold tracking-widest text-indigo-600">Pending Execution</span>
                  <Badge variant="info">Step #{nextTask.stepIndex + 1}</Badge>
                </div>
                <h5 className="font-bold text-sm text-slate-800">{nextTask.leadName}</h5>
                <p className="text-xs text-slate-500 truncate">Prospect Company: {nextTask.leadCompany}</p>
              </div>

              <div className="pt-3 border-t border-slate-200/50 flex items-center justify-between">
                <div className="text-xs text-slate-400">
                  Scheduled runtime: <span className="font-mono text-slate-700 font-medium">{new Date(nextTask.scheduledTime).toLocaleTimeString()}</span>
                </div>
                <div className="text-xs text-indigo-650 flex items-center font-bold">
                  <Settings className="w-3.5 h-3.5 mr-1 animate-spin" /> Auto-running ...
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 border border-dashed border-slate-200/80 rounded-xl p-8 flex flex-col items-center justify-center text-center h-40">
              <p className="text-xs text-slate-500 font-sans">No tasks currently scheduled in work lanes.</p>
              <button 
                onClick={() => setTab("leads")} 
                className="mt-3 text-xs bg-indigo-50 text-indigo-600 px-3.5 py-1.5 rounded-lg hover:bg-indigo-100 transition-all font-semibold cursor-pointer"
              >
                Enroll CRM Leads to Workflow
              </button>
            </div>
          )}
        </Card>

        {/* Live CRM activities ticker */}
        <Card className="p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <h4 className="text-base font-bold text-slate-900 font-sans flex items-center">
              <Play className="w-4 h-4 text-indigo-600 mr-2" />
              Live Activity Timeline Feed
            </h4>
            <span className="text-[10px] text-slate-400 font-mono">UTC Streams</span>
          </div>

          <div className="space-y-4 max-h-[160px] overflow-y-auto pr-1">
            {activities.length > 0 ? (
              activities.slice(0, 4).map((act) => (
                <div key={act.id} className="flex space-x-3 text-xs">
                  <div className="flex flex-col items-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 shrink-0 border border-white outline outline-2 outline-indigo-200" />
                    <div className="w-0.5 h-8 bg-slate-150" />
                  </div>
                  <div className="space-y-0.5 flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800">{act.action}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{new Date(act.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-slate-500 truncate text-[11px]">{act.details}</p>
                    <div className="text-[9px] text-slate-400 flex items-center">
                      <span>Triggered by: {act.userName}</span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500 py-6 text-center">No structural logs recorded yet.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
