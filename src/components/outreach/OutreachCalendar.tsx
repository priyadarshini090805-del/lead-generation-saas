import React, { useState, useEffect } from "react";
import { 
  Calendar as CalendarIcon, Clock, ChevronLeft, ChevronRight, 
  User, Globe, CheckCircle2, AlertCircle, CalendarRange
} from "lucide-react";
import { QueueTask } from "../../types";
import { Card, Badge, Modal, Button, Spinner } from "../ui/Utils";

interface OutreachCalendarProps {
  queue: QueueTask[];
}

interface TimezoneProfile {
  id?: string;
  userId?: string;
  timezone: string;
  region: string;
  country: string;
  dstHandling: string;
}

export default function OutreachCalendar({ queue }: OutreachCalendarProps) {
  // Views
  const [calendarView, setCalendarView] = useState<"day" | "week" | "month" | "agenda" | "timeline">("week");
  const [currentWeekOffset, setCurrentWeekOffset] = useState(0);
  const [selectedTask, setSelectedTask] = useState<QueueTask | null>(null);

  // Timezone manager state variables
  const [tzProfile, setTzProfile] = useState<TimezoneProfile>({
    timezone: "UTC",
    region: "Global",
    country: "US",
    dstHandling: "Automatic"
  });
  const [tzLoading, setTzLoading] = useState(false);
  const [showTzConfig, setShowTzConfig] = useState(false);

  // Common timezones to choose from
  const availableTimezones = [
    "UTC", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles",
    "Europe/London", "Europe/Paris", "Asia/Tokyo", "Asia/Kolkata", "Australia/Sydney"
  ];

  // Fetch corporate timezone profile on load
  useEffect(() => {
    fetchTimezoneProfile();
  }, []);

  const getHeaders = () => {
    const token = localStorage.getItem("hanexis_token");
    return {
      "Content-Type": "application/json",
      "Authorization": token ? `Bearer ${token}` : ""
    };
  };

  const fetchTimezoneProfile = async () => {
    setTzLoading(true);
    try {
      const res = await fetch("/api/schedule/timezones/current", { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (data && data.profile) {
          setTzProfile(data.profile);
        }
      }
    } catch (err) {
      console.warn("Could not retrieve custom timezone profile; falling back to default.", err);
    } finally {
      setTzLoading(false);
    }
  };

  const handleSaveTimezone = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/schedule/timezones", {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(tzProfile)
      });
      if (res.ok) {
        const data = await res.json();
        if (data.profile) {
          setTzProfile(data.profile);
        }
        setShowTzConfig(false);
      }
    } catch (err) {
      console.error("Failed saving timezone config:", err);
    }
  };

  // Convert time to active timezone profile
  const formatLocalTime = (utcString: string) => {
    try {
      const date = new Date(utcString);
      return date.toLocaleTimeString(undefined, {
        timeZone: tzProfile.timezone !== "System" ? tzProfile.timezone : undefined,
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
      });
    } catch (err) {
      // safe fallback
      return new Date(utcString).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }
  };

  const formatLocalDate = (utcString: string) => {
    try {
      const date = new Date(utcString);
      return date.toLocaleString(undefined, {
        timeZone: tzProfile.timezone !== "System" ? tzProfile.timezone : undefined,
        dateStyle: "medium",
        timeStyle: "short"
      });
    } catch (err) {
      return new Date(utcString).toLocaleString();
    }
  };

  // Days Calculation Helpers
  const today = new Date();
  
  // Align Days for Day View
  const activeDay = new Date(today);
  activeDay.setDate(today.getDate() + currentWeekOffset);

  // Align Days for Week View
  const startOfWeek = new Date(today);
  const dayOfWeek = today.getDay(); // 0 is Sun, 1 is Mon...
  const diff = startOfWeek.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1) + (currentWeekOffset * 7);
  startOfWeek.setDate(diff);

  const weekDays = Array.from({ length: 7 }).map((_, idx) => {
    const day = new Date(startOfWeek);
    day.setDate(startOfWeek.getDate() + idx);
    return day;
  });

  // Month View helper lists
  const startOfMonth = new Date(today.getFullYear(), today.getMonth() + currentWeekOffset, 1);
  const endOfMonth = new Date(today.getFullYear(), startOfMonth.getMonth() + 1, 0);
  const monthDays = Array.from({ length: endOfMonth.getDate() }).map((_, idx) => {
    const day = new Date(startOfMonth);
    day.setDate(idx + 1);
    return day;
  });

  // Filter Tasks by given date mapping
  const getTasksForDay = (date: Date) => {
    return queue.filter(task => {
      const taskDate = new Date(task.scheduledTime);
      return (
        taskDate.getDate() === date.getDate() &&
        taskDate.getMonth() === date.getMonth() &&
        taskDate.getFullYear() === date.getFullYear()
      );
    });
  };

  // Render Day Grid View
  const renderDayView = () => {
    const dayTasks = getTasksForDay(activeDay);
    const hourlySlots = Array.from({ length: 12 }).map((_, i) => i + 8); // 8 AM to 7 PM slots

    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="p-4 md:col-span-1 space-y-3">
          <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">Date selected</span>
          <h3 className="text-lg font-bold text-slate-800">
            {activeDay.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
          </h3>
          <Badge variant={activeDay.getDay() === 0 || activeDay.getDay() === 6 ? "warning" : "success"}>
            {activeDay.getDay() === 0 || activeDay.getDay() === 6 ? "Weekend Slot" : "Business Slot"}
          </Badge>
          <div className="pt-2 border-t border-slate-100 text-xs">
            <p className="font-extrabold text-slate-500">Tasks Queue total: {dayTasks.length}</p>
          </div>
        </Card>

        <Card className="p-5 md:col-span-3 space-y-4">
          <h4 className="text-sm font-extrabold text-slate-800 border-b border-slate-100 pb-2 flex items-center">
            <Clock className="w-4 h-4 text-indigo-600 mr-2" />
            <span>Outbound Transmission Agenda</span>
          </h4>
          <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
            {dayTasks.length > 0 ? (
              dayTasks.map(task => (
                <div
                  key={task.id}
                  onClick={() => setSelectedTask(task)}
                  className="p-3 bg-slate-50 border border-slate-150 rounded-xl flex items-center justify-between hover:border-indigo-200 transition-all cursor-pointer"
                >
                  <div className="flex items-center space-x-3 text-xs">
                    <Clock className="w-4 h-4 text-indigo-500" />
                    <div>
                      <p className="font-black text-slate-800">{task.leadName}</p>
                      <p className="text-[10px] text-slate-405 font-bold">{task.leadCompany}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 text-xs">
                    <span className="font-mono text-slate-500 font-bold">{formatLocalTime(task.scheduledTime)}</span>
                    <Badge variant={task.status === "failed" ? "danger" : task.status === "processing" ? "warning" : "info"}>
                      {task.status}
                    </Badge>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-350 italic py-16 text-center font-bold">No outreach campaigns scheduled for today.</p>
            )}
          </div>
        </Card>
      </div>
    );
  };

  // Render Week View
  const renderWeekView = () => {
    return (
      <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
        {weekDays.map((day, idx) => {
          const isToday = 
            day.getDate() === today.getDate() && 
            day.getMonth() === today.getMonth() && 
            day.getFullYear() === today.getFullYear();
            
          const dayTasks = getTasksForDay(day);

          return (
            <Card 
              key={idx} 
              className={`p-4 h-64 flex flex-col justify-between border transition-all ${
                isToday 
                  ? "bg-indigo-50/20 border-indigo-200 ring-1 ring-indigo-100" 
                  : "bg-white border-slate-100"
              }`}
            >
              <div className="flex items-start justify-between">
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">
                  {day.toLocaleDateString(undefined, { weekday: "short" })}
                </span>
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold ${
                  isToday ? "bg-indigo-600 text-white shadow-sm" : "text-slate-800"
                }`}>
                  {day.getDate()}
                </span>
              </div>

              <div className="flex-1 mt-3 overflow-y-auto space-y-2 pr-1 min-h-0">
                {dayTasks.length > 0 ? (
                  dayTasks.map((task) => (
                    <div
                      key={task.id}
                      onClick={() => setSelectedTask(task)}
                      className={`p-2 rounded-lg border text-[10px] font-semibold text-slate-700 hover:scale-[1.02] cursor-pointer transition-all select-none truncate ${
                        task.status === "failed" 
                          ? "bg-rose-50 border-rose-100 text-rose-800" 
                          : task.status === "processing" 
                          ? "bg-amber-50 border-amber-100 text-amber-800 animate-pulse"
                          : "bg-indigo-50 border-indigo-100 text-indigo-800"
                      }`}
                      title={task.leadName}
                    >
                      <div className="flex items-center space-x-1">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{formatLocalTime(task.scheduledTime)}</span>
                      </div>
                      <div className="truncate font-bold mt-0.5">{task.leadName}</div>
                    </div>
                  ))
                ) : (
                  <p className="text-[10px] text-slate-300 italic text-center pt-10 font-bold select-none">Idle</p>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    );
  };

  // Render Month View
  const renderMonthView = () => {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
        {monthDays.map((day, idx) => {
          const isToday = 
            day.getDate() === today.getDate() && 
            day.getMonth() === today.getMonth() && 
            day.getFullYear() === today.getFullYear();
            
          const dayTasks = getTasksForDay(day);

          return (
            <div
              key={idx}
              onClick={() => {
                if (dayTasks.length > 0) setSelectedTask(dayTasks[0]);
              }}
              className={`p-2.5 min-h-[96px] max-h-[110px] rounded-xl border flex flex-col justify-between transition-all relative cursor-pointer ${
                isToday 
                  ? "bg-indigo-50/20 border-indigo-200 ring-1 ring-indigo-100 shadow" 
                  : "bg-white border-slate-105 hover:bg-slate-50"
              }`}
            >
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold ${
                isToday ? "bg-indigo-600 text-white shadow" : "text-slate-800"
              }`}>
                {day.getDate()}
              </span>

              <div className="flex-1 mt-1 flex flex-col justify-end">
                {dayTasks.length > 0 ? (
                  <div className="flex items-center space-x-1 text-[9.5px] text-indigo-700 bg-indigo-50 rounded px-1.5 py-0.5 font-extrabold justify-center truncate">
                    <CalendarRange className="w-3 h-3" />
                    <span>{dayTasks.length} Planned</span>
                  </div>
                ) : (
                  <span className="text-[9px] text-slate-300 font-bold text-center">Idle</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // Render Agenda View
  const renderAgendaView = () => {
    const futureTasks = queue
      .filter(t => new Date(t.scheduledTime) >= today)
      .sort((a,b) => new Date(a.scheduledTime).getTime() - new Date(b.scheduledTime).getTime());

    return (
      <Card className="p-5">
        <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-4 border-b border-slate-100 pb-2">Campaign Outreach Agenda</h3>
        <div className="divide-y divide-slate-100 max-h-[480px] overflow-y-auto pr-1">
          {futureTasks.length > 0 ? (
            futureTasks.map(task => (
              <div
                key={task.id}
                onClick={() => setSelectedTask(task)}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/65 px-2.5 rounded-lg cursor-pointer transition-all text-xs"
              >
                <div className="flex items-start space-x-3">
                  <div className="p-1 px-2.5 bg-slate-100 border border-slate-200 rounded text-center text-[10px] font-bold text-slate-500 min-w-[55px]">
                    <div className="leading-none text-slate-700 uppercase text-[9px]">{new Date(task.scheduledTime).toLocaleDateString(undefined, {month: 'short'})}</div>
                    <div className="text-base font-black leading-none mt-1">{new Date(task.scheduledTime).getDate()}</div>
                  </div>
                  <div>
                    <h4 className="font-extrabold text-slate-800">{task.leadName}</h4>
                    <p className="text-[10px] text-slate-400 font-medium">{task.leadCompany}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3 font-semibold self-end sm:self-auto text-slate-600">
                  <div className="flex items-center space-x-1 font-mono">
                    <Clock className="w-3.5 h-3.5 text-indigo-500" />
                    <span>{formatLocalTime(task.scheduledTime)}</span>
                  </div>
                  <Badge variant={task.status === "failed" ? "danger" : task.status === "processing" ? "warning" : "info"}>
                    {task.status}
                  </Badge>
                </div>
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-350 italic text-center py-20 font-bold">No upcoming sequential campaign outreach events scheduled.</p>
          )}
        </div>
      </Card>
    );
  };

  // Render Timeline View
  const renderTimelineView = () => {
    // Renders simplified bento activity timeline matrix across scheduled statuses
    const sortedTimeline = [...queue].sort((a,b) => new Date(a.scheduledTime).getTime() - new Date(b.scheduledTime).getTime());
    
    return (
      <Card className="p-5">
        <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-6 font-sans">Campaign Dispatch Pipeline Grid</h3>
        <div className="relative border-l border-indigo-100 ml-4 pl-6 space-y-6">
          {sortedTimeline.length > 0 ? (
            sortedTimeline.map((task, idx) => {
              const dateVal = new Date(task.scheduledTime);
              return (
                <div key={task.id} className="relative animate-in fade-in duration-250 font-sans text-xs">
                  {/* Timeline bullet nodes */}
                  <span className="absolute -left-[30px] top-1.5 w-3 h-3 rounded-full bg-indigo-600 ring-4 ring-indigo-50 border border-white"></span>
                  
                  <div className="bg-slate-50/50 border border-slate-150 p-4 rounded-xl max-w-2xl space-y-2 hover:shadow-xs transition-all cursor-pointer" onClick={() => setSelectedTask(task)}>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-slate-400 font-mono">{formatLocalDate(task.scheduledTime)}</span>
                      <Badge variant={task.status === "failed" ? "danger" : task.status === "processing" ? "warning" : "info"}>
                        {task.status}
                      </Badge>
                    </div>

                    <h4 className="text-sm font-black text-slate-800 leading-snug">{task.leadName}</h4>
                    <p className="text-[10px] text-slate-500 font-bold leading-none">{task.leadCompany}</p>
                    
                    {task.failureReason && (
                      <p className="text-[10.5px] italic text-rose-600 bg-rose-50 p-2 rounded border border-rose-100 font-semibold">{task.failureReason}</p>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-xs text-indigo-400 italic">Idle queue pipelines.</p>
          )}
        </div>
      </Card>
    );
  };

  const currentViewMarkup = () => {
    switch (calendarView) {
      case "day": return renderDayView();
      case "month": return renderMonthView();
      case "agenda": return renderAgendaView();
      case "timeline": return renderTimelineView();
      default: return renderWeekView();
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-350 font-sans">
      
      {/* Header section with view selectors */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center">
            <CalendarIcon className="w-5 h-5 text-indigo-600 mr-2" /> Outreach Schedule Calendar View
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Chrono alignment grid showing planned outbound connection invites, campaign posts, and timezone profiles.
          </p>
        </div>

        {/* View controllers */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="bg-slate-100 p-1 rounded-lg flex space-x-1 text-xs font-semibold text-slate-600">
            {(["day", "week", "month", "agenda", "timeline"] as const).map(v => (
              <button
                key={v}
                onClick={() => { setCalendarView(v); setCurrentWeekOffset(0); }}
                className={`px-2.5 py-1 rounded-md uppercase text-[10px] tracking-wider cursor-pointer font-extrabold transition-all ${
                  calendarView === v ? "bg-white text-indigo-600 shadow-sm" : "hover:text-slate-800"
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowTzConfig(true)}
            className="bg-white hover:bg-slate-50 border border-slate-250 p-2 rounded-lg text-xs font-bold text-slate-650 cursor-pointer flex items-center space-x-1"
          >
            <Globe className="w-4 h-4 text-slate-400 shrink-0" />
            <span>Timezone Profile ({tzProfile.timezone})</span>
          </button>
        </div>
      </div>

      {/* Carousel control week row */}
      <div className="flex items-center space-x-2 bg-white border border-slate-200/85 rounded-xl p-2 self-start w-fit">
        <button
          onClick={() => setCurrentWeekOffset(prev => prev - 1)}
          className="p-1 rounded-lg hover:bg-slate-50 cursor-pointer text-slate-500 hover:text-slate-800"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-xs font-black tracking-tight text-slate-700 px-3 min-w-[170px] text-center">
          {calendarView === "day" && activeDay.toLocaleDateString(undefined, {month: 'long', day: 'numeric', year: 'numeric'})}
          {calendarView === "week" && `Week of ${weekDays[0].toLocaleDateString(undefined, { month: "short", day: "numeric" })}`}
          {calendarView === "month" && startOfMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
          {calendarView === "agenda" && "Upcoming Agenda"}
          {calendarView === "timeline" && "Campaign Pipes"}
        </span>
        <button
          onClick={() => setCurrentWeekOffset(prev => prev + 1)}
          className="p-1 rounded-lg hover:bg-slate-50 cursor-pointer text-slate-500 hover:text-slate-800"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Dynamic View container */}
      <div className="min-h-[460px]">
        {currentViewMarkup()}
      </div>

      {/* TIMEZONE PROFILE CONFIGURATION MODAL */}
      <Modal isOpen={showTzConfig} onClose={() => setShowTzConfig(false)} title="Update Scheduling Timezone Profile">
        <form onSubmit={handleSaveTimezone} className="space-y-4 text-xs font-sans">
          <p className="text-slate-500 leading-normal font-medium">Configure timezone mappings, DST adjustments, and regional profiles to align your outbound scheduling queue automatically with local times.</p>
          
          <div className="space-y-3">
            <div>
              <label className="block text-[9.5px] uppercase font-mono font-bold tracking-widest text-slate-400 mb-1">Timezone Name</label>
              <select
                value={tzProfile.timezone}
                onChange={(e) => setTzProfile(prev => ({ ...prev, timezone: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-indigo-500 text-slate-705 font-bold outline-none"
              >
                <option value="System">System Local</option>
                {availableTimezones.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-sans">
              <div>
                <label className="block text-[9.5px] uppercase font-mono font-bold tracking-widest text-slate-400 mb-1">Region profile</label>
                <input
                  type="text"
                  value={tzProfile.region}
                  onChange={(e) => setTzProfile(prev => ({ ...prev, region: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 font-bold outline-none text-slate-700"
                />
              </div>

              <div>
                <label className="block text-[9.5px] uppercase font-mono font-bold tracking-widest text-slate-400 mb-1">ISO Country</label>
                <input
                  type="text"
                  value={tzProfile.country}
                  onChange={(e) => setTzProfile(prev => ({ ...prev, country: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 font-bold outline-none text-slate-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-[9.5px] uppercase font-mono font-bold tracking-widest text-slate-400 mb-1">Daylight Savings Adjust (DST)</label>
              <select
                value={tzProfile.dstHandling}
                onChange={(e) => setTzProfile(prev => ({ ...prev, dstHandling: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-700 font-bold focus:ring-1 focus:ring-indigo-500 outline-none"
              >
                <option value="Automatic">Automatic DST Transition</option>
                <option value="StandardOnly">Standard Time Only</option>
                <option value="Manual">Manual Fallback</option>
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end space-x-2">
            <Button variant="secondary" onClick={() => setShowTzConfig(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Save Settings</Button>
          </div>
        </form>
      </Modal>

      {/* TASK DETAIL VISUAL DIALOG */}
      <Modal isOpen={!!selectedTask} onClose={() => setSelectedTask(null)} title="Scheduled Campaign Job Detail">
        {selectedTask && (
          <div className="space-y-4 text-xs font-sans">
            <div className="p-4 bg-slate-50 border border-slate-150 rounded-xl space-y-1">
              <span className="text-[10px] uppercase font-mono font-bold tracking-widest text-indigo-600">Scheduler target</span>
              <h4 className="text-base font-extrabold text-slate-900 leading-tight">{selectedTask.leadName}</h4>
              <p className="text-slate-500 font-medium">Domain: {selectedTask.leadCompany}</p>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-150 rounded-lg space-y-0.5">
                <p className="text-[9.5px] uppercase font-bold text-slate-400 tracking-wider">Scheduled Target Time</p>
                <p className="font-semibold text-slate-700 font-mono">
                  {formatLocalDate(selectedTask.scheduledTime)}
                </p>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-150 rounded-lg space-y-0.5">
                <p className="text-[9.5px] uppercase font-bold text-slate-400 tracking-wider">Status Node</p>
                <div className="pt-0.5">
                  <Badge variant={selectedTask.status === "failed" ? "danger" : selectedTask.status === "processing" ? "warning" : "info"}>
                    {selectedTask.status}
                  </Badge>
                </div>
              </div>
            </div>

            {selectedTask.failureReason && (
              <div className="p-3 bg-rose-50 border border-rose-100 text-rose-800 rounded-lg font-semibold whitespace-pre-wrap">
                {selectedTask.failureReason}
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <Button variant="secondary" onClick={() => setSelectedTask(null)}>Close View</Button>
            </div>
          </div>
        )}
      </Modal>

    </div>
  );
}
