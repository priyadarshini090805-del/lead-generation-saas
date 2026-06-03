import React, { useState } from "react";
import { 
  BarChart3, Users, GitFork, CheckCircle2, 
  Settings, Key, AlertCircle, ShieldAlert, 
  Bell, HelpCircle, ArrowLeftRight, UserCheck,
  PenSquare, MessageSquare, Calendar, Network
} from "lucide-react";
import { User, Role } from "../../types";

interface SidebarProps {
  currentTab: string;
  setTab: (tab: string) => void;
  currentUser: User | null;
  users: User[];
  onSwitchUser: (userId: string) => void;
  unreadCount: number;
  onOpenNotifications: () => void;
  onOpenLogin: () => void;
}

export default function Sidebar({ 
  currentTab, 
  setTab, 
  currentUser, 
  users, 
  onSwitchUser, 
  unreadCount,
  onOpenNotifications,
  onOpenLogin
}: SidebarProps) {
  const [showRoleSwitcher, setShowRoleSwitcher] = useState(false);

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: BarChart3, roles: [Role.ADMIN, Role.OUTREACH_MANAGER, Role.SALES_REP] },
    { id: "leads", label: "Leads CRM", icon: Users, roles: [Role.ADMIN, Role.OUTREACH_MANAGER, Role.SALES_REP] },
    { id: "conversations", label: "Conversations Inbox", icon: MessageSquare, roles: [Role.ADMIN, Role.OUTREACH_MANAGER, Role.SALES_REP] },
    { id: "calendar", label: "Campaign Calendar", icon: Calendar, roles: [Role.ADMIN, Role.OUTREACH_MANAGER, Role.SALES_REP] },
    { id: "content", label: "AI Content Studio", icon: PenSquare, roles: [Role.ADMIN, Role.OUTREACH_MANAGER, Role.SALES_REP] },
    { id: "workflows", label: "Workflows Builder", icon: GitFork, roles: [Role.ADMIN, Role.OUTREACH_MANAGER] },
    { id: "approvals", label: "Approval Center", icon: CheckCircle2, roles: [Role.ADMIN, Role.OUTREACH_MANAGER] },
    { id: "queue", label: "Scheduler Queue", icon: Settings, roles: [Role.ADMIN, Role.OUTREACH_MANAGER] },
    { id: "prompts", label: "AI Prompt Lab", icon: Key, roles: [Role.ADMIN, Role.OUTREACH_MANAGER] },
    { id: "integrations", label: "Integrations Hub", icon: Network, roles: [Role.ADMIN, Role.OUTREACH_MANAGER] },
    { id: "audits", label: "Audit Reports", icon: ShieldAlert, roles: [Role.ADMIN] },
  ];

  const filteredMenuItems = menuItems.filter(item => 
    currentUser ? item.roles.includes(currentUser.role) : true
  );

  return (
    <aside className="w-64 bg-slate-900 text-white min-h-screen flex flex-col border-r border-slate-800 font-sans">
      {/* Platform Branding */}
      <div className="p-6 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="bg-indigo-600 p-2 rounded-lg text-white font-black tracking-widest text-lg shadow-md shadow-indigo-500/20">
            H
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight bg-gradient-to-r from-white via-slate-100 to-indigo-200 bg-clip-text text-transparent">
              HANEXIS
            </h1>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">
              Cognitive Sales
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Nodes */}
      <nav className="flex-1 px-4 py-6 space-y-1">
        {filteredMenuItems.map((item) => {
          const IconComponent = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer ${
                isActive 
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10" 
                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <IconComponent className={`w-5 h-5 ${isActive ? "text-white" : "text-slate-400"}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Real-time Alert Notification Button */}
      <div className="px-4 py-2 border-t border-slate-800/60">
        <button
          onClick={onOpenNotifications}
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-slate-400 hover:bg-slate-800 hover:text-white transition-all cursor-pointer relative"
        >
          <div className="flex items-center space-x-2">
            <Bell className="w-4 h-4 text-slate-400" />
            <span className="font-medium">System Notifications</span>
          </div>
          {unreadCount > 0 && (
            <span className="bg-rose-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse">
              {unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* RBAC Active Identity Selector */}
      <div className="p-4 border-t border-slate-800 relative">
        <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/60">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <img 
                src={currentUser?.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80"} 
                alt="Account Avatar" 
                className="w-9 h-9 rounded-full object-cover border-2 border-indigo-500/20"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate text-slate-100">{currentUser?.name}</p>
                <span className="text-[10px] font-bold tracking-wider text-indigo-400 uppercase">
                  {currentUser?.role?.replace("_", " ")}
                </span>
              </div>
            </div>
            
            <div className="flex items-center space-x-0.5">
              <button
                onClick={() => setShowRoleSwitcher(!showRoleSwitcher)}
                className="text-slate-400 hover:text-indigo-400 p-1 rounded-lg hover:bg-slate-800 transition-all cursor-pointer"
                title="Switch user security context (Simulation)"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>
              <button
                onClick={onOpenLogin}
                className="text-amber-400 hover:text-amber-300 p-1 rounded-lg hover:bg-slate-800 transition-all cursor-pointer"
                title="Secure database authentication (JWT/OAuth)"
              >
                <Key className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Active security dropdown */}
          {showRoleSwitcher && (
            <div className="absolute bottom-16 left-4 right-4 bg-slate-860 border border-slate-700 bg-slate-900 rounded-lg shadow-xl p-2 z-30 animate-in fade-in slide-in-from-bottom-2 duration-150">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1 flex items-center space-x-1">
                <UserCheck className="w-3. h-3 text-indigo-400 mr-1" />
                <span>Simulate RBAC User</span>
              </p>
              <div className="mt-1 space-y-1">
                {users.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => {
                      onSwitchUser(u.id);
                      setShowRoleSwitcher(false);
                    }}
                    className={`w-full flex items-center justify-between text-left text-xs px-2 py-1.5 rounded-md cursor-pointer transition-all ${
                      currentUser?.id === u.id 
                        ? "bg-indigo-600/10 text-indigo-400 font-semibold" 
                        : "text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    <span>{u.name} ({u.role.split("_")[0]})</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
