import React, { useState } from "react";
import { ShieldAlert, Terminal, Search, ArrowRight, CornerDownRight } from "lucide-react";
import { AuditLog } from "../../types";
import { Card, Badge } from "../ui/Utils";

interface AuditLogComponentProps {
  audits: AuditLog[];
}

export default function AuditLogComponent({ audits }: AuditLogComponentProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredAudits = audits.filter(a => {
    const term = searchTerm.toLowerCase();
    return (
      a.action.toLowerCase().includes(term) ||
      a.details.toLowerCase().includes(term) ||
      a.userName.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300 font-sans">
      {/* Header section */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center">
            <ShieldAlert className="w-5 h-5 text-rose-500 mr-2" /> Security Auditing & RBAC Compliance Logs
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Authoritative, system-immutable trail tracking critical lead operations, security token states, and role changes.
          </p>
        </div>

        <Badge variant="primary">{audits.length} Records Registered</Badge>
      </div>

      {/* Query filter box */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
        <input
          type="text"
          placeholder="Filter audit logs by action, details, actor ..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 pr-4 py-2.5 w-full text-xs font-semibold rounded-lg bg-white border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans"
        />
      </div>

      {/* Audits table logs list */}
      <Card>
        <div className="bg-slate-950 p-4.5 rounded-t-xl border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2 text-indigo-400 font-mono text-xs select-none">
            <Terminal className="w-4 h-4 text-indigo-500" />
            <span>Immutable Ledger: hanexis.main.audit_trail</span>
          </div>
          <span className="text-[10px] text-slate-500 font-mono">UTC Trail Logs</span>
        </div>

        <div className="divide-y divide-slate-100 font-sans text-xs">
          {filteredAudits.length > 0 ? (
            filteredAudits.map((a) => (
              <div key={a.id} className="p-4 flex flex-col md:flex-row md:items-start justify-between gap-3 bg-slate-50 select-text">
                <div className="space-y-1.5 flex-1 select-text">
                  <div className="flex items-center space-x-2.5 flex-wrap gap-y-1 select-all">
                    <span className="font-extrabold text-[10.5px] uppercase font-mono tracking-wide px-2 py-0.5 roundedbg-slate-200 text-slate-700 bg-slate-150 border border-slate-200 select-all">
                      {a.action}
                    </span>
                    <span className="font-bold text-slate-800 shrink-0">Actor: {a.userName}</span>
                    <span className="text-[10px] text-slate-400 font-mono shrink-0">({a.userId})</span>
                  </div>

                  <p className="text-[11.5px] text-slate-600 select-all leading-relaxed pl-1.5 border-l-2 border-indigo-500/20">
                    {a.details}
                  </p>
                </div>

                <div className="text-right shrink-0 select-all">
                  <span className="text-[10.5px] font-mono font-semibold text-slate-400">
                    {new Date(a.timestamp).toLocaleString()}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <p className="p-12 text-slate-400 font-semibold text-center select-none">
              No audit elements found matching your query filters.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}
