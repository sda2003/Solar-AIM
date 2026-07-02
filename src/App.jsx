import React, { useState, useEffect, useMemo } from "react";
import {
  Zap,
  AlertTriangle,
  TrendingUp,
  Settings,
  Activity,
  SlidersHorizontal,
  Layers,
  Search,
  Plus,
  Trash2,
  CheckCircle,
  Clock,
  FileDown,
  X,
  FileText,
  ArrowLeftRight,
  User,
  Mail,
  RefreshCw,
  Wifi,
  Bell,
  Check,
  ChevronRight,
  Info
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";

import {
  PLANT_INFO,
  BLOCKS,
  INVERTERS,
  SLOTS,
  isSlotActive,
  generateInverterSlots,
  INITIAL_ACTIVE_ALERTS,
  RESOLVED_ALERTS_HISTORY,
  STRING_TREND_DATA,
  DAILY_POWER_CURVE,
  MOCK_BASELINES,
  MOCK_AUDIT_LOGS,
  getInverterStatus
} from "./mockData";

export default function App() {
  // Navigation State
  const [activeView, setActiveView] = useState("dashboard");

  // Selection States
  const [selectedBlock, setSelectedBlock] = useState("T1");
  const [selectedInverter, setSelectedInverter] = useState("I03");
  const [selectedStringAddress, setSelectedStringAddress] = useState(null); // format: T1-I03-S07

  // Live Clock
  const [timeStr, setTimeStr] = useState(new Date().toLocaleString());
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeStr(new Date().toLocaleString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Toast System
  const [toasts, setToasts] = useState([]);
  const addToast = (message, type = "success") => {
    const id = Date.now() + Math.random().toString(36).substr(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  // State-based lists (to enable mock interactivity)
  const [activeAlerts, setActiveAlerts] = useState(INITIAL_ACTIVE_ALERTS);
  const [resolvedHistory, setResolvedHistory] = useState(RESOLVED_ALERTS_HISTORY);
  
  // Track slot configuration state for all 36 inverters
  // Key format: 'T1-I01' -> array of 28 slots
  const [slotConfigs, setSlotConfigs] = useState(() => {
    const configs = {};
    BLOCKS.forEach(b => {
      INVERTERS.forEach(i => {
        configs[`${b}-${i}`] = generateInverterSlots(b, i);
      });
    });
    return configs;
  });

  // Track email recipients in Settings
  const [emails, setEmails] = useState([
    "maintenance.dolahena@vallibel.lk",
    "operations.eng@vallibel.lk"
  ]);
  const [newEmail, setNewEmail] = useState("");
  const [emailNotificationsEnabled, setEmailNotificationsEnabled] = useState(true);

  // Settings thresholds
  const [deviationThreshold, setDeviationThreshold] = useState(30);
  const [warmupPeriod, setWarmupPeriod] = useState(14);

  // Slot management local selections
  const [mgmtBlock, setMgmtBlock] = useState("T1");
  const [mgmtInverter, setMgmtInverter] = useState("I03");
  const [swapSource, setSwapSource] = useState("S01");
  const [swapDest, setSwapDest] = useState("S02");

  // Audit Logs State
  const [auditLogs, setAuditLogs] = useState(MOCK_AUDIT_LOGS);

  // Modals & Panels State
  const [activeNoteModalAlert, setActiveNoteModalAlert] = useState(null); // Alert object
  const [noteText, setNoteText] = useState("");
  const [deactivateSlotTarget, setDeactivateSlotTarget] = useState(null); // Slot object
  const [deactivateReason, setDeactivateReason] = useState("Temporarily Offline");
  const [swapConfirmData, setSwapConfirmData] = useState(null); // { src, dest }
  const [auditLogModalOpen, setAuditLogModalOpen] = useState(false);
  const [viewHistoryNotesAlert, setViewHistoryNotesAlert] = useState(null); // Alert object

  // Filters for Alerts View
  const [alertFilterBlock, setAlertFilterBlock] = useState("All");
  const [alertFilterInv, setAlertFilterInv] = useState("All");
  const [alertFilterMinDev, setAlertFilterMinDev] = useState("");

  // Filters for Baselines View
  const [baselineSearchId, setBaselineSearchId] = useState("");
  const [baselineFilterMonth, setBaselineFilterMonth] = useState("All");
  const [baselineFilterHour, setBaselineFilterHour] = useState("All");
  const [baselineFilterIrradiance, setBaselineFilterIrradiance] = useState("All");

  // Calculations
  const totalActiveStrings = useMemo(() => {
    let count = 0;
    Object.values(slotConfigs).forEach(slots => {
      slots.forEach(slot => {
        if (slot.active && slot.status === "Active") {
          count++;
        }
      });
    });
    return count;
  }, [slotConfigs]);

  const activeAlertsCount = activeAlerts.filter(a => a.status === "FIRING").length;

  // Handlers
  const handleAcknowledgeAlert = (id, address) => {
    setActiveAlerts(prev =>
      prev.map(alert =>
        alert.id === id ? { ...alert, status: "ACKNOWLEDGED" } : alert
      )
    );
    addToast(`Alert acknowledged for ${address}`, "info");
  };

  const handleOpenNoteModal = (alert) => {
    setActiveNoteModalAlert(alert);
    setNoteText("");
  };

  const handleSubmitNote = (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;

    if (activeNoteModalAlert) {
      // Add note to active alert
      setActiveAlerts(prev =>
        prev.map(alert => {
          if (alert.id === activeNoteModalAlert.id) {
            const updatedNotes = [
              ...(alert.notes || []),
              {
                id: Date.now().toString(),
                author: "M. Fernando (Duty Engineer)",
                text: noteText,
                timestamp: "Just now",
              }
            ];
            return { ...alert, notes: updatedNotes };
          }
          return alert;
        })
      );
      addToast(`Note added to ${activeNoteModalAlert.stringAddress}`, "success");
    }
    setActiveNoteModalAlert(null);
    setNoteText("");
  };

  const handleToggleSlotStatus = (slot) => {
    setDeactivateSlotTarget(slot);
    setDeactivateReason(slot.status === "Active" ? "Temporarily Offline" : "");
  };

  const handleConfirmSlotToggle = () => {
    if (!deactivateSlotTarget) return;

    const key = `${mgmtBlock}-${mgmtInverter}`;
    const newStatus = deactivateSlotTarget.status === "Active" ? "Inactive" : "Active";
    const isNowActive = newStatus === "Active";

    setSlotConfigs(prev => {
      const currentSlots = prev[key] || [];
      const updatedSlots = currentSlots.map(s => {
        if (s.id === deactivateSlotTarget.id) {
          return {
            ...s,
            status: newStatus,
            active: isNowActive,
            reason: isNowActive ? "" : deactivateReason,
            lastChanged: new Date().toISOString().slice(0, 16).replace("T", " "),
            changedBy: "Duty Operator",
          };
        }
        return s;
      });
      return { ...prev, [key]: updatedSlots };
    });

    // Append to audit logs
    const newAuditLog = {
      slotId: deactivateSlotTarget.address,
      action: isNowActive ? "ACTIVATED" : "DEACTIVATED",
      performedBy: "Duty Operator",
      timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
      reason: isNowActive ? "Returned to Service" : `${deactivateReason} (User Triggered)`,
    };
    setAuditLogs(prev => [newAuditLog, ...prev]);

    addToast(
      `Slot ${deactivateSlotTarget.address} marked as ${newStatus}`,
      isNowActive ? "success" : "warning"
    );
    setDeactivateSlotTarget(null);
  };

  const handleRecordSwap = () => {
    if (swapSource === swapDest) {
      addToast("Source and Destination slots must be different", "error");
      return;
    }
    setSwapConfirmData({
      src: `${mgmtBlock}-${mgmtInverter}-${swapSource}`,
      dest: `${mgmtBlock}-${mgmtInverter}-${swapDest}`,
    });
  };

  const handleConfirmSwap = () => {
    if (!swapConfirmData) return;

    const key = `${mgmtBlock}-${mgmtInverter}`;
    setSlotConfigs(prev => {
      const currentSlots = prev[key] || [];
      // Find source & dest slot objects
      let srcObj = currentSlots.find(s => s.id === swapSource);
      let destObj = currentSlots.find(s => s.id === swapDest);

      if (!srcObj || !destObj) return prev;

      const updatedSlots = currentSlots.map(s => {
        if (s.id === swapSource) {
          return {
            ...s,
            status: destObj.status,
            active: destObj.active,
            reason: destObj.reason,
            lastChanged: new Date().toISOString().slice(0, 16).replace("T", " "),
            changedBy: "Duty Operator",
          };
        }
        if (s.id === swapDest) {
          return {
            ...s,
            status: srcObj.status,
            active: srcObj.active,
            reason: srcObj.reason,
            lastChanged: new Date().toISOString().slice(0, 16).replace("T", " "),
            changedBy: "Duty Operator",
          };
        }
        return s;
      });
      return { ...prev, [key]: updatedSlots };
    });

    const newAuditLog = {
      slotId: `${key}-${swapSource}`,
      action: "SWAPPED",
      performedBy: "Duty Operator",
      timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
      reason: `Swapped parameters with ${key}-${swapDest}`,
    };
    setAuditLogs(prev => [newAuditLog, ...prev]);

    addToast(`Successfully swapped string slots ${swapSource} and ${swapDest}`, "success");
    setSwapConfirmData(null);
  };

  const handleAddEmail = (e) => {
    e.preventDefault();
    if (!newEmail.trim()) return;
    if (!newEmail.includes("@")) {
      addToast("Please enter a valid email address", "error");
      return;
    }
    if (emails.includes(newEmail.trim())) {
      addToast("Email is already in the notification list", "info");
      return;
    }
    setEmails(prev => [...prev, newEmail.trim()]);
    setNewEmail("");
    addToast("Email recipient added", "success");
  };

  const handleRemoveEmail = (email) => {
    setEmails(prev => prev.filter(e => e !== email));
    addToast("Email recipient removed", "info");
  };

  const handleSaveThresholds = () => {
    addToast("Alert thresholds successfully updated", "success");
  };

  const handleSaveNotificationConfig = () => {
    addToast("Email notification configuration saved", "success");
  };

  const handleExportCSV = () => {
    addToast("Export started. solar_aim_alerts_export.csv download initiated.", "success");
  };

  // Find info about selected string for modal details
  const selectedStringInfo = useMemo(() => {
    if (!selectedStringAddress) return null;
    const parts = selectedStringAddress.split("-");
    const block = parts[0];
    const inverter = parts[1];
    const slot = parts[2];
    const key = `${block}-${inverter}`;
    const slotObj = (slotConfigs[key] || []).find(s => s.id === slot);

    // Look for active alert info
    const activeAlert = activeAlerts.find(a => a.stringAddress === selectedStringAddress);
    
    // Look for past history
    const historyAlerts = resolvedHistory.filter(h => h.stringAddress === selectedStringAddress);

    return {
      address: selectedStringAddress,
      block,
      inverter,
      slot,
      active: slotObj ? slotObj.active : false,
      status: slotObj ? slotObj.status : "Inactive",
      reason: slotObj ? slotObj.reason : "",
      alert: activeAlert,
      history: historyAlerts,
    };
  }, [selectedStringAddress, slotConfigs, activeAlerts, resolvedHistory]);

  return (
    <div className="min-h-screen flex bg-brand-bg text-brand-text font-sans selection:bg-brand-accent selection:text-white">
      
      {/* Toast Notification Container */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto p-4 rounded-lg shadow-xl border flex items-start gap-3 transform transition-all duration-300 animate-slide-in ${
              toast.type === "success"
                ? "bg-brand-card border-brand-green/30 text-brand-text"
                : toast.type === "warning"
                ? "bg-brand-card border-brand-amber/30 text-brand-text"
                : toast.type === "error"
                ? "bg-brand-card border-brand-red/30 text-brand-text"
                : "bg-brand-card border-brand-accent/30 text-brand-text"
            }`}
          >
            {toast.type === "success" && <CheckCircle className="w-5 h-5 text-brand-green shrink-0 mt-0.5" />}
            {toast.type === "warning" && <AlertTriangle className="w-5 h-5 text-brand-amber shrink-0 mt-0.5" />}
            {toast.type === "error" && <AlertTriangle className="w-5 h-5 text-brand-red shrink-0 mt-0.5" />}
            {toast.type === "info" && <Info className="w-5 h-5 text-brand-accent shrink-0 mt-0.5" />}
            
            <div className="flex-1">
              <p className="text-sm font-medium">{toast.message}</p>
            </div>
            
            <button
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              className="text-brand-text-muted hover:text-brand-text transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* LEFT SIDEBAR */}
      <aside className="w-64 bg-brand-card border-r border-brand-border flex flex-col justify-between shrink-0">
        <div>
          {/* Logo */}
          <div className="p-6 border-b border-brand-border flex items-center gap-3">
            <div className="p-2 bg-brand-accent/10 rounded-lg text-brand-accent border border-brand-accent/20">
              <Zap className="w-6 h-6 fill-current animate-pulse-slow" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-wider text-brand-text m-0 flex items-center">
                Solar<span className="text-brand-accent">AIM</span>
              </h1>
              <span className="text-[10px] text-brand-text-muted uppercase tracking-widest font-semibold block leading-none mt-1">
                String-Level AI Monitor
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 flex flex-col gap-1.5">
            <button
              onClick={() => { setActiveView("dashboard"); setSelectedStringAddress(null); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 ${
                activeView === "dashboard"
                  ? "bg-brand-accent/10 text-brand-text border border-brand-accent/20"
                  : "text-brand-text-muted hover:text-brand-text hover:bg-brand-card-hover border border-transparent"
              }`}
            >
              <Activity className="w-4 h-4" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => { setActiveView("alerts"); setSelectedStringAddress(null); }}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 ${
                activeView === "alerts"
                  ? "bg-brand-accent/10 text-brand-text border border-brand-accent/20"
                  : "text-brand-text-muted hover:text-brand-text hover:bg-brand-card-hover border border-transparent"
              }`}
            >
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-4 h-4" />
                <span>Alerts</span>
              </div>
              {activeAlertsCount > 0 && (
                <span className="bg-brand-red/15 text-brand-red text-xs px-2 py-0.5 rounded-full font-bold border border-brand-red/30">
                  {activeAlertsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => { setActiveView("inverter-detail"); setSelectedStringAddress(null); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 ${
                activeView === "inverter-detail"
                  ? "bg-brand-accent/10 text-brand-text border border-brand-accent/20"
                  : "text-brand-text-muted hover:text-brand-text hover:bg-brand-card-hover border border-transparent"
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Inverter Detail</span>
            </button>

            <button
              onClick={() => { setActiveView("slot-management"); setSelectedStringAddress(null); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 ${
                activeView === "slot-management"
                  ? "bg-brand-accent/10 text-brand-text border border-brand-accent/20"
                  : "text-brand-text-muted hover:text-brand-text hover:bg-brand-card-hover border border-transparent"
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Slot Management</span>
            </button>

            <button
              onClick={() => { setActiveView("baselines"); setSelectedStringAddress(null); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 ${
                activeView === "baselines"
                  ? "bg-brand-accent/10 text-brand-text border border-brand-accent/20"
                  : "text-brand-text-muted hover:text-brand-text hover:bg-brand-card-hover border border-transparent"
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>Baselines</span>
            </button>

            <button
              onClick={() => { setActiveView("settings"); setSelectedStringAddress(null); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 ${
                activeView === "settings"
                  ? "bg-brand-accent/10 text-brand-text border border-brand-accent/20"
                  : "text-brand-text-muted hover:text-brand-text hover:bg-brand-card-hover border border-transparent"
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>Settings</span>
            </button>
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-brand-border bg-brand-card-hover/30">
          <div className="flex items-center gap-2 text-xs font-medium">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-green opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-green"></span>
            </span>
            <span className="text-brand-text-muted font-mono uppercase tracking-wider">Smart Logger Connected</span>
          </div>
          <p className="text-[10px] text-brand-text-muted mt-2 font-mono leading-none">
            IP: 192.168.10.45
          </p>
        </div>
      </aside>

      {/* MAIN CONTAINER */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        
        {/* TOP BAR */}
        <header className="h-16 bg-brand-card border-b border-brand-border px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-xs uppercase font-bold tracking-widest text-brand-accent bg-brand-accent/10 px-2.5 py-1 rounded border border-brand-accent/20">
              VALIBEL SOLAR
            </span>
            <span className="text-brand-text font-semibold text-sm hidden md:inline">
              {PLANT_INFO.name}
            </span>
          </div>

          <div className="flex items-center gap-6">
            {/* Sri Lanka Clock */}
            <div className="flex items-center gap-2 text-xs text-brand-text-muted font-mono bg-brand-bg border border-brand-border px-3 py-1.5 rounded-lg">
              <Clock className="w-3.5 h-3.5 text-brand-accent" />
              <span>{timeStr}</span>
            </div>

            {/* Notification Bell */}
            <button
              onClick={() => { setActiveView("alerts"); setSelectedStringAddress(null); }}
              className="relative p-2 bg-brand-card-hover hover:bg-brand-border rounded-lg border border-brand-border text-brand-text-muted hover:text-brand-text transition-all duration-150"
            >
              <Bell className="w-4 h-4" />
              {activeAlertsCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-brand-red text-white text-[9px] font-extrabold flex items-center justify-center rounded-full animate-bounce">
                  {activeAlertsCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="p-6 flex-1 bg-brand-bg relative">
          
          {/* VIEW 1: DASHBOARD */}
          {activeView === "dashboard" && (
            <div className="space-y-6">
              
              {/* Stat Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Stat 1: Generation */}
                <div className="bg-brand-card p-5 rounded-xl border border-brand-border flex items-center justify-between relative overflow-hidden group hover:border-brand-accent/30 transition-all duration-300">
                  <div className="space-y-2">
                    <span className="text-xs text-brand-text-muted uppercase tracking-widest font-semibold">Daily Generation</span>
                    <h3 className="text-3xl font-extrabold text-brand-text tracking-tight">63.2 <span className="text-sm text-brand-text-muted font-normal">MWh</span></h3>
                    <p className="text-[11px] text-brand-green flex items-center gap-1 font-semibold leading-none pt-1">
                      <span>↑ +4.2%</span> <span className="text-brand-text-muted font-normal">vs typical baseline</span>
                    </p>
                  </div>
                  <div className="p-3 bg-brand-green/10 rounded-xl text-brand-green border border-brand-green/15">
                    <TrendingUp className="w-6 h-6" />
                  </div>
                </div>

                {/* Stat 2: Active Strings */}
                <div className="bg-brand-card p-5 rounded-xl border border-brand-border flex items-center justify-between relative overflow-hidden group hover:border-brand-accent/30 transition-all duration-300">
                  <div className="space-y-2">
                    <span className="text-xs text-brand-text-muted uppercase tracking-widest font-semibold">Active Strings</span>
                    <h3 className="text-3xl font-extrabold text-brand-text tracking-tight">
                      {totalActiveStrings} <span className="text-sm text-brand-text-muted font-normal">/ 1008</span>
                    </h3>
                    <p className="text-[11px] text-brand-text-muted flex items-center gap-1 leading-none pt-1">
                      <span>{1008 - totalActiveStrings} inactive slots</span>
                    </p>
                  </div>
                  <div className="p-3 bg-brand-accent/10 rounded-xl text-brand-accent border border-brand-accent/15">
                    <Layers className="w-6 h-6" />
                  </div>
                </div>

                {/* Stat 3: Open Alerts */}
                <div className="bg-brand-card p-5 rounded-xl border border-brand-border flex items-center justify-between relative overflow-hidden group hover:border-brand-accent/30 transition-all duration-300">
                  <div className="space-y-2">
                    <span className="text-xs text-brand-text-muted uppercase tracking-widest font-semibold">Open Alerts</span>
                    <h3 className="text-3xl font-extrabold text-brand-text tracking-tight">
                      {activeAlertsCount} <span className="text-sm text-brand-text-muted font-normal">Active</span>
                    </h3>
                    <p className="text-[11px] text-brand-amber flex items-center gap-1 font-semibold leading-none pt-1">
                      <span>● {activeAlerts.filter(a => a.status === "ACKNOWLEDGED").length} Acknowledged</span>
                    </p>
                  </div>
                  <div className="p-3 bg-brand-red/10 rounded-xl text-brand-red border border-brand-red/15">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                </div>

              </div>

              {/* Power Output Gauge & Trend Chart */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Active Power Gauge */}
                <div className="bg-brand-card p-6 rounded-xl border border-brand-border flex flex-col items-center justify-between">
                  <div className="w-full flex justify-between items-center mb-4">
                    <h3 className="text-sm font-semibold tracking-wider uppercase text-brand-text-muted">Live Power Output</h3>
                    <span className="text-[10px] bg-brand-green/10 text-brand-green border border-brand-green/20 px-2 py-0.5 rounded font-mono font-semibold">ONLINE</span>
                  </div>
                  
                  {/* Circular Gauge */}
                  <div className="relative flex items-center justify-center w-48 h-48 my-2">
                    <svg className="w-full h-full transform -rotate-90">
                      {/* Background circle */}
                      <circle
                        cx="96"
                        cy="96"
                        r="72"
                        className="stroke-brand-border"
                        strokeWidth="10"
                        fill="transparent"
                      />
                      {/* Gradient outline circle */}
                      <circle
                        cx="96"
                        cy="96"
                        r="72"
                        className="stroke-brand-accent"
                        strokeWidth="10"
                        fill="transparent"
                        strokeDasharray={452}
                        strokeDashoffset={452 - (452 * 7.29) / 10} // 7.29 MW out of 10.0 max capacity
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute text-center">
                      <span className="text-4xl font-extrabold text-brand-text tracking-tight block">7.29</span>
                      <span className="text-sm text-brand-accent font-bold uppercase tracking-wider block">MW</span>
                      <span className="text-[10px] text-brand-text-muted block mt-1">Capacity: 10.0 MW</span>
                    </div>
                  </div>

                  <div className="w-full border-t border-brand-border/60 pt-4 mt-2 text-center text-xs text-brand-text-muted">
                    Peak daily target: <span className="text-brand-text font-semibold">8.12 MW</span>
                  </div>
                </div>

                {/* Real-time Generation Chart */}
                <div className="bg-brand-card p-6 rounded-xl border border-brand-border lg:col-span-2">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h3 className="text-sm font-semibold tracking-wider uppercase text-brand-text-muted">Real-Time Power Curve</h3>
                      <p className="text-xs text-brand-text-muted mt-0.5">Power output profile for today (July 1st, 2026)</p>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-mono">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-brand-accent inline-block"></span>
                        <span className="text-brand-text-muted">Active Output (MW)</span>
                      </div>
                    </div>
                  </div>

                  {/* Recharts Area Chart */}
                  <div className="w-full">
                    <ResponsiveContainer width="100%" height={200}>
                      <AreaChart data={DAILY_POWER_CURVE} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorPower" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#2e75b6" stopOpacity={0.4} />
                            <stop offset="95%" stopColor="#2e75b6" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,130,180,0.08)" />
                        <XAxis dataKey="time" stroke="#8fa0bc" tickLine={false} fontSize={11} />
                        <YAxis stroke="#8fa0bc" tickLine={false} fontSize={11} />
                        <Tooltip
                          contentStyle={{ backgroundColor: "#0f1218", borderColor: "rgba(99,130,180,0.2)", color: "#e8edf5" }}
                          labelStyle={{ color: "#8fa0bc" }}
                        />
                        <Area type="monotone" dataKey="power" stroke="#2e75b6" strokeWidth={2} fillOpacity={1} fill="url(#colorPower)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

              </div>

              {/* Plant Heatmap Section */}
              <div className="bg-brand-card p-6 rounded-xl border border-brand-border space-y-6">
                <div>
                  <h3 className="text-sm font-semibold tracking-wider uppercase text-brand-text-muted">Plant String-Level Heatmap</h3>
                  <p className="text-xs text-brand-text-muted mt-0.5">
                    Live operational status across all 4 Transformer Blocks (36 Inverters). Click any inverter tile to inspect individual strings.
                  </p>
                </div>

                {/* Heatmap Layout */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {BLOCKS.map(block => {
                    return (
                      <div key={block} className="bg-brand-card-hover/40 p-4 rounded-lg border border-brand-border space-y-3">
                        <div className="flex justify-between items-center border-b border-brand-border/60 pb-2">
                          <span className="text-xs font-bold text-brand-text tracking-wide uppercase">
                            Block {block}
                          </span>
                          <span className="text-[10px] text-brand-text-muted font-semibold">
                            9 Inverters
                          </span>
                        </div>

                        {/* Inverter Grid (3x3 representation per block) */}
                        <div className="grid grid-cols-3 gap-2">
                          {INVERTERS.map(inv => {
                            const status = getInverterStatus(block, inv);
                            
                            let borderClass = "border-brand-border hover:border-brand-accent/50";
                            let bgClass = "bg-brand-card hover:bg-brand-card-hover";
                            let textBadgeClass = "text-brand-text-muted";
                            let statusText = "Normal";

                            if (status === "red") {
                              borderClass = "border-brand-red/45 hover:border-brand-red";
                              bgClass = "bg-brand-red/10 hover:bg-brand-red/15";
                              textBadgeClass = "text-brand-red";
                              statusText = "Firing Alert";
                            } else if (status === "amber") {
                              borderClass = "border-brand-amber/45 hover:border-brand-amber";
                              bgClass = "bg-brand-amber/10 hover:bg-brand-amber/15";
                              textBadgeClass = "text-brand-amber";
                              statusText = "Approaching Threshold";
                            }

                            return (
                              <button
                                key={inv}
                                onClick={() => {
                                  setSelectedBlock(block);
                                  setSelectedInverter(inv);
                                  setActiveView("inverter-detail");
                                  addToast(`Loading Inverter Detail for ${block}-${inv}`, "info");
                                }}
                                className={`p-2.5 rounded-lg border text-center transition-all duration-200 cursor-pointer ${bgClass} ${borderClass} group relative`}
                                title={`${block}-${inv}: ${statusText}`}
                              >
                                <span className={`text-[10px] font-bold block mb-1 ${textBadgeClass}`}>
                                  {inv}
                                </span>
                                
                                {/* Status dot */}
                                <div className="flex justify-center items-center gap-1 mt-1">
                                  <span className={`h-1.5 w-1.5 rounded-full inline-block ${
                                    status === "red" ? "bg-brand-red animate-pulse" :
                                    status === "amber" ? "bg-brand-amber animate-pulse-slow" : "bg-brand-green"
                                  }`}></span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Heatmap Legend */}
                <div className="flex flex-wrap items-center justify-between border-t border-brand-border/60 pt-4 text-xs">
                  <div className="flex gap-4">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-brand-green"></span>
                      <span className="text-brand-text-muted">All Strings Normal (30 tiles)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-brand-amber"></span>
                      <span className="text-brand-text-muted">Approaching Threshold / Acknowledged (4 tiles)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-brand-red animate-pulse"></span>
                      <span className="text-brand-text-muted">Confirmed Alert Firing (2 tiles)</span>
                    </div>
                  </div>
                  <div className="text-[10px] text-brand-text-muted font-semibold mt-2 sm:mt-0 uppercase tracking-widest">
                    SYSTEM TIME UPDATED SECONDS AGO
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* VIEW 2: ALERTS */}
          {activeView === "alerts" && (
            <div className="space-y-6">
              
              {/* Filter and Action Header */}
              <div className="bg-brand-card p-5 rounded-xl border border-brand-border space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-semibold tracking-wider uppercase text-brand-text-muted">Alert Intelligence Hub</h3>
                    <p className="text-xs text-brand-text-muted mt-0.5">Filter, acknowledge, and audit plant string discrepancies.</p>
                  </div>
                  <button
                    onClick={handleExportCSV}
                    className="flex items-center justify-center gap-2 px-4 py-2 bg-brand-card hover:bg-brand-card-hover border border-brand-border hover:border-brand-accent/50 text-xs font-semibold text-brand-text rounded-lg transition-all duration-150"
                  >
                    <FileDown className="w-4 h-4 text-brand-accent" />
                    <span>Export to CSV</span>
                  </button>
                </div>

                {/* Filter controls */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-brand-text-muted block">Transformer</label>
                    <select
                      value={alertFilterBlock}
                      onChange={(e) => setAlertFilterBlock(e.target.value)}
                      className="w-full bg-brand-card-hover border border-brand-border rounded-lg px-3 py-1.5 text-xs text-brand-text focus:outline-none focus:border-brand-accent"
                    >
                      <option value="All">All Transformers</option>
                      {BLOCKS.map(b => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-brand-text-muted block">Inverter</label>
                    <select
                      value={alertFilterInv}
                      onChange={(e) => setAlertFilterInv(e.target.value)}
                      className="w-full bg-brand-card-hover border border-brand-border rounded-lg px-3 py-1.5 text-xs text-brand-text focus:outline-none focus:border-brand-accent"
                    >
                      <option value="All">All Inverters</option>
                      {INVERTERS.map(i => <option key={i} value={i}>{i}</option>)}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-brand-text-muted block">Date Range</label>
                    <input
                      type="date"
                      defaultValue="2026-07-01"
                      className="w-full bg-brand-card-hover border border-brand-border rounded-lg px-3 py-1.5 text-xs text-brand-text focus:outline-none focus:border-brand-accent"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-brand-text-muted block">Min Deviation %</label>
                    <input
                      type="number"
                      placeholder="e.g. 20"
                      value={alertFilterMinDev}
                      onChange={(e) => setAlertFilterMinDev(e.target.value)}
                      className="w-full bg-brand-card-hover border border-brand-border rounded-lg px-3 py-1.5 text-xs text-brand-text focus:outline-none focus:border-brand-accent"
                    />
                  </div>
                </div>
              </div>

              {/* Tabs Container */}
              <div className="bg-brand-card rounded-xl border border-brand-border overflow-hidden">
                
                {/* Tab selector */}
                <div className="flex border-b border-brand-border bg-brand-card-hover/40">
                  <button
                    onClick={() => { setActiveView("alerts"); }} // Toggle tab locally or we can use another state if needed. But let's build the tabs inside Alerts view.
                    className="px-6 py-4 text-xs uppercase font-bold border-r border-brand-border border-b-2 border-b-brand-accent text-brand-text flex items-center gap-2 bg-brand-card"
                  >
                    <AlertTriangle className="w-4 h-4 text-brand-red animate-pulse" />
                    <span>Active Alerts ({activeAlerts.length})</span>
                  </button>
                </div>

                {/* Active Alerts Table */}
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="bg-brand-card-hover/20 text-brand-text-muted uppercase font-bold border-b border-brand-border">
                        <th className="p-4">String Address</th>
                        <th className="p-4">Actual Current</th>
                        <th className="p-4">Expected Current</th>
                        <th className="p-4">Deviation %</th>
                        <th className="p-4">Detected At</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-border/60">
                      {activeAlerts.map(alert => {
                        const isAck = alert.status === "ACKNOWLEDGED";
                        return (
                          <tr
                            key={alert.id}
                            className={`hover:bg-brand-card-hover/30 transition-colors ${isAck ? "opacity-60" : ""}`}
                          >
                            <td className="p-4 font-mono font-bold text-brand-text">
                              <button
                                onClick={() => setSelectedStringAddress(alert.stringAddress)}
                                className="text-brand-accent hover:underline font-mono text-left cursor-pointer"
                              >
                                {alert.stringAddress}
                              </button>
                            </td>
                            <td className="p-4 font-mono font-semibold">{alert.actualCurrent.toFixed(1)}A</td>
                            <td className="p-4 font-mono text-brand-text-muted">{alert.expectedCurrent.toFixed(1)}A</td>
                            <td className="p-4 font-mono font-bold text-brand-red">{alert.deviation.toFixed(1)}%</td>
                            <td className="p-4 text-brand-text-muted font-mono">{alert.detectedAt}</td>
                            <td className="p-4">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold border ${
                                alert.status === "FIRING"
                                  ? "bg-brand-red/10 border-brand-red/35 text-brand-red"
                                  : "bg-brand-amber/10 border-brand-amber/35 text-brand-amber"
                              }`}>
                                <span className={`h-1.5 w-1.5 rounded-full ${alert.status === "FIRING" ? "bg-brand-red animate-pulse" : "bg-brand-amber"}`}></span>
                                {alert.status}
                              </span>
                            </td>
                            <td className="p-4 text-right">
                              <div className="flex justify-end gap-2">
                                {!isAck && (
                                  <button
                                    onClick={() => handleAcknowledgeAlert(alert.id, alert.stringAddress)}
                                    className="px-2.5 py-1 bg-brand-accent hover:bg-brand-accent-hover text-brand-text rounded text-[11px] font-semibold transition-all duration-150 cursor-pointer"
                                  >
                                    Acknowledge
                                  </button>
                                )}
                                <button
                                  onClick={() => handleOpenNoteModal(alert)}
                                  className="px-2.5 py-1 bg-brand-card hover:bg-brand-card-hover border border-brand-border hover:border-brand-accent/50 text-brand-text-muted hover:text-brand-text rounded text-[11px] font-semibold transition-all duration-150 cursor-pointer"
                                >
                                  Add Note
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

              </div>

              {/* Alert History Section */}
              <div className="bg-brand-card rounded-xl border border-brand-border overflow-hidden">
                <div className="p-4 bg-brand-card-hover/40 border-b border-brand-border flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-brand-green" />
                    <h3 className="text-xs uppercase font-bold text-brand-text-muted tracking-wider">Alert History (Resolved Logs)</h3>
                  </div>
                  <span className="text-[10px] text-brand-text-muted font-bold font-mono">10 ARCHIVED ROWS</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="bg-brand-card-hover/20 text-brand-text-muted uppercase font-bold border-b border-brand-border">
                        <th className="p-4">String Address</th>
                        <th className="p-4">Actual Current</th>
                        <th className="p-4">Expected Current</th>
                        <th className="p-4">Deviation %</th>
                        <th className="p-4">Detected At</th>
                        <th className="p-4">Resolved At</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-border/60">
                      {resolvedHistory.map(history => {
                        return (
                          <tr key={history.id} className="hover:bg-brand-card-hover/30 transition-colors">
                            <td className="p-4 font-mono font-bold text-brand-text">
                              <button
                                onClick={() => setSelectedStringAddress(history.stringAddress)}
                                className="text-brand-accent hover:underline font-mono text-left cursor-pointer"
                              >
                                {history.stringAddress}
                              </button>
                            </td>
                            <td className="p-4 font-mono font-semibold">{history.actualCurrent.toFixed(1)}A</td>
                            <td className="p-4 font-mono text-brand-text-muted">{history.expectedCurrent.toFixed(1)}A</td>
                            <td className="p-4 font-mono text-brand-text-muted">{history.deviation.toFixed(1)}%</td>
                            <td className="p-4 text-brand-text-muted font-mono">{history.detectedAt}</td>
                            <td className="p-4 text-brand-green font-mono">{history.resolvedAt}</td>
                            <td className="p-4">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold border bg-brand-green/10 border-brand-green/35 text-brand-green">
                                <span className="h-1.5 w-1.5 rounded-full bg-brand-green"></span>
                                {history.status}
                              </span>
                            </td>
                            <td className="p-4 text-right">
                              <button
                                onClick={() => setViewHistoryNotesAlert(history)}
                                className="px-2.5 py-1 bg-brand-card hover:bg-brand-card-hover border border-brand-border hover:border-brand-accent/50 text-brand-text-muted hover:text-brand-text rounded text-[11px] font-semibold transition-all duration-150 cursor-pointer"
                              >
                                View Notes
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* VIEW 3: INVERTER DETAIL */}
          {activeView === "inverter-detail" && (
            <div className="space-y-6">
              
              {/* Header card with drop downs to select which inverter is being viewed */}
              <div className="bg-brand-card p-5 rounded-xl border border-brand-border flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-brand-text flex items-center gap-2">
                    Inverter Address: <span className="text-brand-accent font-mono">{selectedBlock}-{selectedInverter}</span>
                  </h2>
                  <p className="text-xs text-brand-text-muted">
                    Block label: <span className="text-brand-text font-semibold">Transformer Block {selectedBlock}</span> | Last updated: <span className="font-mono text-brand-text">Just now</span>
                  </p>
                </div>

                <div className="flex gap-3">
                  <div className="space-y-1 shrink-0">
                    <label className="text-[10px] uppercase font-bold text-brand-text-muted block">Block</label>
                    <select
                      value={selectedBlock}
                      onChange={(e) => setSelectedBlock(e.target.value)}
                      className="bg-brand-card-hover border border-brand-border rounded-lg px-3 py-1.5 text-xs text-brand-text focus:outline-none focus:border-brand-accent font-mono"
                    >
                      {BLOCKS.map(b => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </div>

                  <div className="space-y-1 shrink-0">
                    <label className="text-[10px] uppercase font-bold text-brand-text-muted block">Inverter</label>
                    <select
                      value={selectedInverter}
                      onChange={(e) => setSelectedInverter(e.target.value)}
                      className="bg-brand-card-hover border border-brand-border rounded-lg px-3 py-1.5 text-xs text-brand-text focus:outline-none focus:border-brand-accent font-mono"
                    >
                      {INVERTERS.map(i => <option key={i} value={i}>{i}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {/* Grid representation */}
              <div className="bg-brand-card p-6 rounded-xl border border-brand-border space-y-6">
                <div>
                  <h3 className="text-sm font-semibold tracking-wider uppercase text-brand-text-muted">
                    String Slot Allocation (28 Slots)
                  </h3>
                  <p className="text-xs text-brand-text-muted mt-0.5">
                    Click any slot panel below to open detailed historic performance metrics and logging options.
                  </p>
                </div>

                {/* 4 columns x 7 rows grid as per instructions */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {(slotConfigs[`${selectedBlock}-${selectedInverter}`] || []).map((slot, index) => {
                    const address = `${selectedBlock}-${selectedInverter}-${slot.id}`;
                    
                    // Determine string current & status dot
                    // Let's grab values matching the mock alerts if present
                    const activeAlert = activeAlerts.find(a => a.stringAddress === address);
                    
                    let statusDotColor = "bg-brand-green";
                    let currentText = "5.8 A"; // Normal reading
                    let tileBorder = "border-brand-border hover:border-brand-accent/50";
                    let tileBg = "bg-brand-card-hover/20 hover:bg-brand-card-hover/60";

                    if (!slot.active) {
                      statusDotColor = "bg-gray-600";
                      currentText = "OFFLINE";
                      tileBorder = "border-brand-border/40 opacity-50";
                      tileBg = "bg-brand-bg";
                    } else if (activeAlert) {
                      if (activeAlert.status === "FIRING") {
                        statusDotColor = "bg-brand-red animate-pulse";
                        currentText = `${activeAlert.actualCurrent.toFixed(1)} A`;
                        tileBorder = "border-brand-red/40 hover:border-brand-red";
                        tileBg = "bg-brand-red/5 hover:bg-brand-red/10";
                      } else {
                        // Acknowledged
                        statusDotColor = "bg-brand-amber";
                        currentText = `${activeAlert.actualCurrent.toFixed(1)} A`;
                        tileBorder = "border-brand-amber/40 hover:border-brand-amber";
                        tileBg = "bg-brand-amber/5 hover:bg-brand-amber/10";
                      }
                    } else {
                      // Some normal variation: check if this is one of our approaching/amber inverters without active alert to show some amber slots
                      const invStatus = getInverterStatus(selectedBlock, selectedInverter);
                      if (invStatus === "amber" && index === 14) { // Make slot 15 Amber
                        statusDotColor = "bg-brand-amber";
                        currentText = "4.3 A";
                        tileBorder = "border-brand-amber/40 hover:border-brand-amber";
                        tileBg = "bg-brand-amber/5 hover:bg-brand-amber/10";
                      }
                    }

                    return (
                      <button
                        key={slot.id}
                        onClick={() => {
                          setSelectedStringAddress(address);
                          addToast(`Viewing details for String Slot ${address}`, "info");
                        }}
                        className={`p-4 rounded-xl border text-left flex flex-col justify-between h-28 transition-all duration-200 cursor-pointer ${tileBg} ${tileBorder}`}
                      >
                        <div className="w-full flex justify-between items-start">
                          <span className="font-mono text-sm font-bold text-brand-text">
                            {slot.id}
                          </span>
                          <span className={`h-2.5 w-2.5 rounded-full ${statusDotColor}`}></span>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] text-brand-text-muted block uppercase tracking-wide">
                            Current Output
                          </span>
                          <span className={`font-mono text-lg font-extrabold tracking-tight ${
                            !slot.active ? "text-brand-text-muted" :
                            activeAlert && activeAlert.status === "FIRING" ? "text-brand-red" :
                            activeAlert || statusDotColor === "bg-brand-amber" ? "text-brand-amber" : "text-brand-green"
                          }`}>
                            {currentText}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Color Legend */}
                <div className="flex flex-wrap items-center gap-6 border-t border-brand-border/60 pt-4 text-xs text-brand-text-muted">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-brand-green"></span>
                    <span>Normal (Sufficient Output)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-brand-amber"></span>
                    <span>Approaching Deviation / Acknowledged Warning</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-brand-red"></span>
                    <span>Confirmed Firing Alert (&gt;30% Deviation)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-gray-600"></span>
                    <span>Empty / Inactive Slot</span>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* VIEW 5: SLOT MANAGEMENT */}
          {activeView === "slot-management" && (
            <div className="space-y-6">
              
              {/* Selector Controls at top */}
              <div className="bg-brand-card p-5 rounded-xl border border-brand-border flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-brand-text">String Slot Configuration</h2>
                  <p className="text-xs text-brand-text-muted">
                    Manage active/inactive properties of the string grid for <span className="text-brand-text font-semibold">{mgmtBlock}-{mgmtInverter}</span>
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-brand-text-muted block">Transformer</label>
                    <select
                      value={mgmtBlock}
                      onChange={(e) => setMgmtBlock(e.target.value)}
                      className="bg-brand-card-hover border border-brand-border rounded-lg px-3 py-1.5 text-xs text-brand-text focus:outline-none focus:border-brand-accent font-mono"
                    >
                      {BLOCKS.map(b => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-brand-text-muted block">Inverter</label>
                    <select
                      value={mgmtInverter}
                      onChange={(e) => setMgmtInverter(e.target.value)}
                      className="bg-brand-card-hover border border-brand-border rounded-lg px-3 py-1.5 text-xs text-brand-text focus:outline-none focus:border-brand-accent font-mono"
                    >
                      {INVERTERS.map(i => <option key={i} value={i}>{i}</option>)}
                    </select>
                  </div>

                  <button
                    onClick={() => setAuditLogModalOpen(true)}
                    className="mt-5 flex items-center gap-1.5 px-3.5 py-1.5 bg-brand-card hover:bg-brand-card-hover border border-brand-border text-xs font-semibold rounded-lg text-brand-text transition-all duration-150 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-brand-accent" />
                    <span>Audit Log</span>
                  </button>
                </div>
              </div>

              {/* Slot Table */}
              <div className="bg-brand-card rounded-xl border border-brand-border overflow-hidden">
                <div className="p-4 bg-brand-card-hover/40 border-b border-brand-border">
                  <h3 className="text-xs uppercase font-bold text-brand-text-muted tracking-wider">
                    Slot Status Directory for {mgmtBlock}-{mgmtInverter}
                  </h3>
                </div>

                <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="bg-brand-card-hover/20 text-brand-text-muted uppercase font-bold border-b border-brand-border sticky top-0 bg-brand-card z-10">
                        <th className="p-4">Slot ID</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Deactivation Reason</th>
                        <th className="p-4">Last Changed</th>
                        <th className="p-4">Changed By</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-border/60">
                      {(slotConfigs[`${mgmtBlock}-${mgmtInverter}`] || []).map((slot) => {
                        const isActive = slot.status === "Active";
                        return (
                          <tr
                            key={slot.id}
                            className={`hover:bg-brand-card-hover/30 transition-colors ${!isActive ? "bg-brand-red/5" : ""}`}
                          >
                            <td className="p-4 font-mono font-bold text-brand-text">{slot.id}</td>
                            <td className="p-4">
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${
                                isActive
                                  ? "bg-brand-green/10 border-brand-green/35 text-brand-green"
                                  : "bg-brand-red/10 border-brand-red/35 text-brand-red"
                              }`}>
                                <span className={`h-1 w-1 rounded-full ${isActive ? "bg-brand-green" : "bg-brand-red"}`}></span>
                                {slot.status}
                              </span>
                            </td>
                            <td className="p-4 text-brand-text-muted font-medium">
                              {slot.reason || <span className="text-gray-600 font-mono">-</span>}
                            </td>
                            <td className="p-4 text-brand-text-muted font-mono">{slot.lastChanged}</td>
                            <td className="p-4 text-brand-text-muted font-mono">{slot.changedBy}</td>
                            <td className="p-4 text-right">
                              <button
                                onClick={() => handleToggleSlotStatus(slot)}
                                className={`px-2.5 py-1 text-[11px] font-semibold rounded transition-all duration-150 cursor-pointer ${
                                  isActive
                                    ? "bg-brand-red/10 hover:bg-brand-red/20 text-brand-red border border-brand-red/30"
                                    : "bg-brand-green/10 hover:bg-brand-green/20 text-brand-green border border-brand-green/30"
                                }`}
                              >
                                {isActive ? "Deactivate" : "Activate"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* String Swap Section */}
              <div className="bg-brand-card p-6 rounded-xl border border-brand-border space-y-6">
                <div>
                  <h3 className="text-sm font-semibold tracking-wider uppercase text-brand-text-muted">
                    String Slot Parameter Swap
                  </h3>
                  <p className="text-xs text-brand-text-muted mt-0.5">
                    Virtually swap sensor links or connection bindings between two physical string slots in case of hardware re-routing.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-end gap-4 bg-brand-card-hover/20 p-4 rounded-xl border border-brand-border/60">
                  <div className="space-y-1.5 flex-1 w-full">
                    <label className="text-[10px] uppercase font-bold text-brand-text-muted block">Source Slot</label>
                    <select
                      value={swapSource}
                      onChange={(e) => setSwapSource(e.target.value)}
                      className="w-full bg-brand-card border border-brand-border rounded-lg px-3 py-2 text-xs text-brand-text focus:outline-none focus:border-brand-accent font-mono"
                    >
                      {SLOTS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>

                  <div className="flex items-center justify-center p-2 mb-1 shrink-0 text-brand-text-muted">
                    <ArrowLeftRight className="w-5 h-5 text-brand-accent" />
                  </div>

                  <div className="space-y-1.5 flex-1 w-full">
                    <label className="text-[10px] uppercase font-bold text-brand-text-muted block">Destination Slot</label>
                    <select
                      value={swapDest}
                      onChange={(e) => setSwapDest(e.target.value)}
                      className="w-full bg-brand-card border border-brand-border rounded-lg px-3 py-2 text-xs text-brand-text focus:outline-none focus:border-brand-accent font-mono"
                    >
                      {SLOTS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>

                  <button
                    onClick={handleRecordSwap}
                    className="px-5 py-2 bg-brand-accent hover:bg-brand-accent-hover text-brand-text text-xs font-bold rounded-lg transition-all duration-150 w-full sm:w-auto shrink-0 mb-0.5 cursor-pointer"
                  >
                    Record Swap
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* VIEW 6: BASELINES */}
          {activeView === "baselines" && (
            <div className="space-y-6">
              
              {/* Filter controls */}
              <div className="bg-brand-card p-5 rounded-xl border border-brand-border space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-brand-text">Baseline Reference Data</h2>
                  <p className="text-xs text-brand-text-muted mt-0.5">
                    Expected current values computed from historical Smart Logger data. Updated monthly on a rolling 90-day window.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2">
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-brand-text-muted block">Slot ID Search</label>
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="e.g. T1-I03-S07"
                        value={baselineSearchId}
                        onChange={(e) => setBaselineSearchId(e.target.value)}
                        className="w-full bg-brand-card-hover border border-brand-border rounded-lg pl-8 pr-3 py-1.5 text-xs text-brand-text focus:outline-none focus:border-brand-accent font-mono"
                      />
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-brand-text-muted" />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-brand-text-muted block">Month</label>
                    <select
                      value={baselineFilterMonth}
                      onChange={(e) => setBaselineFilterMonth(e.target.value)}
                      className="w-full bg-brand-card-hover border border-brand-border rounded-lg px-3 py-1.5 text-xs text-brand-text focus:outline-none focus:border-brand-accent"
                    >
                      <option value="All">All Months</option>
                      <option value="July">July</option>
                      <option value="August">August</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-brand-text-muted block">Hour of Day</label>
                    <select
                      value={baselineFilterHour}
                      onChange={(e) => setBaselineFilterHour(e.target.value)}
                      className="w-full bg-brand-card-hover border border-brand-border rounded-lg px-3 py-1.5 text-xs text-brand-text focus:outline-none focus:border-brand-accent font-mono"
                    >
                      <option value="All">All Hours</option>
                      <option value="10:00">10:00</option>
                      <option value="11:00">11:00</option>
                      <option value="12:00">12:00</option>
                      <option value="13:00">13:00</option>
                      <option value="14:00">14:00</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-brand-text-muted block">Irradiance Bucket</label>
                    <select
                      value={baselineFilterIrradiance}
                      onChange={(e) => setBaselineFilterIrradiance(e.target.value)}
                      className="w-full bg-brand-card-hover border border-brand-border rounded-lg px-3 py-1.5 text-xs text-brand-text focus:outline-none focus:border-brand-accent font-mono"
                    >
                      <option value="All">All Brackets</option>
                      <option value="600 W/m²">600 W/m²</option>
                      <option value="700 W/m²">700 W/m²</option>
                      <option value="800 W/m²">800 W/m²</option>
                      <option value="900 W/m²">900 W/m²</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Table */}
              <div className="bg-brand-card rounded-xl border border-brand-border overflow-hidden">
                <div className="p-4 bg-brand-card-hover/40 border-b border-brand-border flex items-center justify-between">
                  <h3 className="text-xs uppercase font-bold text-brand-text-muted tracking-wider">
                    Expected Reference Values Table
                  </h3>
                  <span className="text-[9px] uppercase font-bold text-brand-amber bg-brand-amber/10 border border-brand-amber/25 px-2 py-0.5 rounded">
                    READ-ONLY MODE
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="bg-brand-card-hover/20 text-brand-text-muted uppercase font-bold border-b border-brand-border">
                        <th className="p-4">Slot ID</th>
                        <th className="p-4">Month</th>
                        <th className="p-4">Hour</th>
                        <th className="p-4">Irradiance Bucket</th>
                        <th className="p-4">Expected Current</th>
                        <th className="p-4">Sample Count</th>
                        <th className="p-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-border/60">
                      {MOCK_BASELINES.map((baseline, idx) => {
                        const isInsufficient = baseline.status === "Insufficient Data";
                        return (
                          <tr key={idx} className="hover:bg-brand-card-hover/30 transition-colors">
                            <td className="p-4 font-mono font-bold text-brand-text">{baseline.slotId}</td>
                            <td className="p-4 font-medium">{baseline.month}</td>
                            <td className="p-4 font-mono text-brand-text-muted">{baseline.hour}</td>
                            <td className="p-4 font-mono text-brand-text-muted">{baseline.irradiance}</td>
                            <td className="p-4 font-mono font-semibold">{baseline.expectedCurrent.toFixed(1)}A</td>
                            <td className="p-4 font-mono text-brand-text-muted">{baseline.sampleCount}</td>
                            <td className="p-4">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold border ${
                                isInsufficient
                                  ? "bg-brand-amber/10 border-brand-amber/35 text-brand-amber"
                                  : "bg-brand-green/10 border-brand-green/35 text-brand-green"
                              }`}>
                                <span className={`h-1.5 w-1.5 rounded-full ${isInsufficient ? "bg-brand-amber animate-pulse-slow" : "bg-brand-green"}`}></span>
                                {baseline.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* VIEW 7: SETTINGS */}
          {activeView === "settings" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Threshold Configuration */}
              <div className="bg-brand-card p-6 rounded-xl border border-brand-border space-y-6">
                <div>
                  <h3 className="text-sm font-semibold tracking-wider uppercase text-brand-text-muted flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-brand-accent" />
                    <span>Alert Thresholds</span>
                  </h3>
                  <p className="text-xs text-brand-text-muted mt-0.5">
                    Define mathematical deviation thresholds for triggering AI alerts.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-brand-text block">Deviation Trigger Threshold</label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type="number"
                          value={deviationThreshold}
                          onChange={(e) => setDeviationThreshold(parseInt(e.target.value, 10))}
                          className="w-full bg-brand-card-hover border border-brand-border rounded-lg pl-3 pr-8 py-2 text-xs text-brand-text focus:outline-none focus:border-brand-accent font-mono"
                        />
                        <span className="absolute right-3 top-2.5 text-xs text-brand-text-muted font-bold">%</span>
                      </div>
                      <button
                        onClick={handleSaveThresholds}
                        className="px-4 py-2 bg-brand-accent hover:bg-brand-accent-hover text-brand-text text-xs font-bold rounded-lg transition-all duration-150 cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                    <span className="text-[10px] text-brand-text-muted block">
                      Alert fires when string output dips below this percent deviation from baseline.
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-brand-text block">Warm-up / Baseline Training Window</label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type="number"
                          value={warmupPeriod}
                          onChange={(e) => setWarmupPeriod(parseInt(e.target.value, 10))}
                          className="w-full bg-brand-card-hover border border-brand-border rounded-lg pl-3 pr-14 py-2 text-xs text-brand-text focus:outline-none focus:border-brand-accent font-mono"
                        />
                        <span className="absolute right-3 top-2.5 text-xs text-brand-text-muted font-bold">days</span>
                      </div>
                      <button
                        onClick={handleSaveThresholds}
                        className="px-4 py-2 bg-brand-accent hover:bg-brand-accent-hover text-brand-text text-xs font-bold rounded-lg transition-all duration-150 cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                    <span className="text-[10px] text-brand-text-muted block">
                      Minimum consecutive operations data required to build string baseline.
                    </span>
                  </div>
                </div>
              </div>

              {/* Email Notifications Configuration */}
              <div className="bg-brand-card p-6 rounded-xl border border-brand-border space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold tracking-wider uppercase text-brand-text-muted flex items-center gap-2">
                      <Mail className="w-4 h-4 text-brand-accent" />
                      <span>Email Notifications</span>
                    </h3>
                    <p className="text-xs text-brand-text-muted mt-0.5">
                      Configure distribution lists for urgent string alarms.
                    </p>
                  </div>
                  
                  {/* Toggle Switch */}
                  <button
                    onClick={() => {
                      setEmailNotificationsEnabled(!emailNotificationsEnabled);
                      addToast(
                        `Email notifications turned ${!emailNotificationsEnabled ? "ON" : "OFF"}`,
                        !emailNotificationsEnabled ? "success" : "info"
                      );
                    }}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      emailNotificationsEnabled ? "bg-brand-accent" : "bg-brand-card-hover border-brand-border"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        emailNotificationsEnabled ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-brand-text block">Recipient Email Addresses</label>
                    
                    {/* Add Email input */}
                    <form onSubmit={handleAddEmail} className="flex gap-2">
                      <input
                        type="text"
                        placeholder="engineer@company.com"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        className="flex-1 bg-brand-card-hover border border-brand-border rounded-lg px-3 py-2 text-xs text-brand-text focus:outline-none focus:border-brand-accent font-mono"
                      />
                      <button
                        type="submit"
                        className="px-3.5 py-2 bg-brand-accent hover:bg-brand-accent-hover text-brand-text rounded-lg text-xs font-bold transition-all duration-150 flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </form>

                    {/* Email list */}
                    <div className="space-y-1.5 pt-1">
                      {emails.map((email) => (
                        <div
                          key={email}
                          className="flex items-center justify-between bg-brand-card-hover/40 px-3 py-2 rounded-lg border border-brand-border/60 text-xs font-mono"
                        >
                          <span className="text-brand-text">{email}</span>
                          <button
                            onClick={() => handleRemoveEmail(email)}
                            className="text-brand-text-muted hover:text-brand-red p-1 rounded transition-colors cursor-pointer"
                            type="button"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={handleSaveNotificationConfig}
                    className="w-full py-2 bg-brand-accent hover:bg-brand-accent-hover text-brand-text text-xs font-bold rounded-lg transition-all duration-150 cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </div>

              {/* System status details */}
              <div className="bg-brand-card p-6 rounded-xl border border-brand-border lg:col-span-2 space-y-6">
                <div>
                  <h3 className="text-sm font-semibold tracking-wider uppercase text-brand-text-muted flex items-center gap-2">
                    <Activity className="w-4 h-4 text-brand-accent" />
                    <span>System Status</span>
                  </h3>
                  <p className="text-xs text-brand-text-muted mt-0.5">
                    Live parameters for SolarAIM edge logger and database connections.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center justify-between p-3.5 bg-brand-card-hover/20 rounded-xl border border-brand-border/60">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-brand-green/10 rounded-lg text-brand-green border border-brand-green/20">
                        <Wifi className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-bold text-brand-text">Smart Logger Connection</span>
                    </div>
                    <span className="text-xs font-bold text-brand-green font-mono uppercase">CONNECTED</span>
                  </div>

                  <div className="flex items-center justify-between p-3.5 bg-brand-card-hover/20 rounded-xl border border-brand-border/60">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-brand-green/10 rounded-lg text-brand-green border border-brand-green/20">
                        <Layers className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-bold text-brand-text">Database</span>
                    </div>
                    <span className="text-xs font-bold text-brand-green font-mono uppercase">ONLINE</span>
                  </div>

                  <div className="flex items-center justify-between p-3.5 bg-brand-card-hover/20 rounded-xl border border-brand-border/60">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-brand-green/10 rounded-lg text-brand-green border border-brand-green/20">
                        <Clock className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-bold text-brand-text">Scheduler</span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold text-brand-green font-mono uppercase block">RUNNING</span>
                      <span className="text-[9px] text-brand-text-muted block">last poll 3 min ago</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3.5 bg-brand-card-hover/20 rounded-xl border border-brand-border/60">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-brand-accent/10 rounded-lg text-brand-accent border border-brand-accent/20">
                        <RefreshCw className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-bold text-brand-text">Last Baseline Rebuild</span>
                    </div>
                    <span className="text-xs font-mono font-bold text-brand-text uppercase">MARCH 1, 2026</span>
                  </div>
                </div>
              </div>

            </div>
          )}

        </main>
      </div>

      {/* VIEW 4: STRING DETAIL SIDE DRAWER (Opens when selectedStringAddress is set) */}
      {selectedStringAddress && selectedStringInfo && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/60 backdrop-blur-xs transition-opacity duration-300">
          {/* Backdrop click to close */}
          <div
            className="absolute inset-0 cursor-pointer"
            onClick={() => setSelectedStringAddress(null)}
          />

          {/* Drawer Body */}
          <div className="relative w-full max-w-lg h-full bg-brand-card border-l border-brand-border shadow-2xl flex flex-col justify-between z-10 animate-slide-in-right overflow-y-auto">
            <div>
              {/* Header */}
              <div className="p-5 border-b border-brand-border flex items-center justify-between bg-brand-card-hover/20">
                <div>
                  <span className="text-[10px] uppercase font-bold text-brand-accent bg-brand-accent/10 px-2 py-0.5 border border-brand-accent/20 rounded">
                    String Slot Address
                  </span>
                  <h3 className="text-lg font-extrabold text-brand-text font-mono mt-1">
                    {selectedStringInfo.address}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedStringAddress(null)}
                  className="p-2 hover:bg-brand-card-hover border border-brand-border rounded-lg text-brand-text-muted hover:text-brand-text transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Drawer Content */}
              <div className="p-6 space-y-6">
                
                {/* Stats Row */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-brand-card-hover/30 p-3 rounded-lg border border-brand-border/60">
                    <span className="text-[10px] text-brand-text-muted uppercase font-semibold">Actual Current</span>
                    <p className={`text-lg font-bold font-mono ${
                      selectedStringInfo.alert && selectedStringInfo.alert.status === "FIRING" ? "text-brand-red animate-pulse" : "text-brand-text"
                    }`}>
                      {selectedStringInfo.alert ? `${selectedStringInfo.alert.actualCurrent.toFixed(1)} A` : "5.8 A"}
                    </p>
                  </div>
                  
                  <div className="bg-brand-card-hover/30 p-3 rounded-lg border border-brand-border/60">
                    <span className="text-[10px] text-brand-text-muted uppercase font-semibold">Expected Baseline</span>
                    <p className="text-lg font-bold text-brand-text font-mono">
                      {selectedStringInfo.alert ? `${selectedStringInfo.alert.expectedCurrent.toFixed(1)} A` : "5.8 A"}
                    </p>
                  </div>

                  <div className="bg-brand-card-hover/30 p-3 rounded-lg border border-brand-border/60">
                    <span className="text-[10px] text-brand-text-muted uppercase font-semibold">Deviation %</span>
                    <p className={`text-lg font-bold font-mono ${selectedStringInfo.alert ? "text-brand-red" : "text-brand-green"}`}>
                      {selectedStringInfo.alert ? `${selectedStringInfo.alert.deviation.toFixed(1)}%` : "0.0%"}
                    </p>
                  </div>

                  <div className="bg-brand-card-hover/30 p-3 rounded-lg border border-brand-border/60">
                    <span className="text-[10px] text-brand-text-muted uppercase font-semibold">Alert Status</span>
                    <div>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border mt-0.5 ${
                        selectedStringInfo.alert
                          ? selectedStringInfo.alert.status === "FIRING"
                            ? "bg-brand-red/10 border-brand-red/35 text-brand-red"
                            : "bg-brand-amber/10 border-brand-amber/35 text-brand-amber"
                          : "bg-brand-green/10 border-brand-green/35 text-brand-green"
                      }`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${
                          selectedStringInfo.alert
                            ? selectedStringInfo.alert.status === "FIRING" ? "bg-brand-red animate-pulse" : "bg-brand-amber"
                            : "bg-brand-green"
                        }`}></span>
                        {selectedStringInfo.alert ? selectedStringInfo.alert.status : "NORMAL"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Line Chart: Output vs Baseline */}
                <div className="space-y-3 bg-brand-card-hover/20 p-4 rounded-xl border border-brand-border/60">
                  <div>
                    <h4 className="text-xs uppercase font-bold text-brand-text-muted tracking-wider">
                      Output vs Baseline — Last 7 days
                    </h4>
                    <p className="text-[10px] text-brand-text-muted mt-0.5">
                      Dotted baseline represents target computed model values.
                    </p>
                  </div>

                  <div className="w-full">
                    <ResponsiveContainer width="100%" height={180}>
                      <LineChart data={STRING_TREND_DATA} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,130,180,0.08)" />
                        <XAxis dataKey="day" stroke="#8fa0bc" tickLine={false} fontSize={10} />
                        <YAxis stroke="#8fa0bc" tickLine={false} fontSize={10} unit="A" />
                        <Tooltip
                          contentStyle={{ backgroundColor: "#0f1218", borderColor: "rgba(99,130,180,0.2)", color: "#e8edf5" }}
                        />
                        <Line
                          type="monotone"
                          dataKey="actual"
                          stroke="#2e75b6"
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                          activeDot={{ r: 5 }}
                          name="Actual Current"
                        />
                        <Line
                          type="monotone"
                          dataKey="expected"
                          stroke="#8fa0bc"
                          strokeDasharray="4 4"
                          strokeWidth={1.5}
                          dot={false}
                          name="Expected"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Alert History for this string */}
                <div className="space-y-2">
                  <h4 className="text-xs uppercase font-bold text-brand-text-muted tracking-wider">
                    Alert History (Last 2 Events)
                  </h4>
                  
                  <div className="bg-brand-card rounded-lg border border-brand-border overflow-hidden">
                    <table className="w-full text-left text-[11px]">
                      <thead>
                        <tr className="bg-brand-card-hover/40 text-brand-text-muted font-bold border-b border-brand-border">
                          <th className="p-2.5">Date</th>
                          <th className="p-2.5">Deviation</th>
                          <th className="p-2.5">Reason / Fix</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-border/60 text-brand-text-muted">
                        <tr>
                          <td className="p-2.5 font-mono">2026-06-18</td>
                          <td className="p-2.5 font-mono text-brand-red">42.2%</td>
                          <td className="p-2.5">MC4 cable swap</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-mono">2026-05-10</td>
                          <td className="p-2.5 font-mono text-brand-red">100%</td>
                          <td className="p-2.5">Replaced fuse</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Engineer Notes */}
                <div className="space-y-3">
                  <h4 className="text-xs uppercase font-bold text-brand-text-muted tracking-wider">
                    Engineer Inspection Notes
                  </h4>
                  
                  <div className="space-y-2.5">
                    {/* Note Item 1 */}
                    <div className="bg-brand-card-hover/20 p-3 rounded-lg border border-brand-border/50 text-[11px]">
                      <div className="flex justify-between items-center text-brand-text-muted mb-1 font-semibold">
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3 text-brand-accent" />
                          <span>K. Wickremaratne (EE)</span>
                        </span>
                        <span className="font-mono">2026-06-25 10:14</span>
                      </div>
                      <p className="text-brand-text leading-normal">
                        Inspected panel surface — found significant dust accumulation on rows 3 and 4. Cleaned. Monitoring.
                      </p>
                    </div>

                    {/* Any notes added to the active alert dynamically */}
                    {selectedStringInfo.alert && selectedStringInfo.alert.notes && selectedStringInfo.alert.notes.map(note => (
                      <div key={note.id} className="bg-brand-card-hover/30 p-3 rounded-lg border border-brand-accent/20 text-[11px] border-l-2 border-l-brand-accent">
                        <div className="flex justify-between items-center text-brand-text-muted mb-1 font-semibold">
                          <span className="flex items-center gap-1">
                            <User className="w-3 h-3 text-brand-accent" />
                            <span>{note.author}</span>
                          </span>
                          <span className="font-mono">{note.timestamp}</span>
                        </div>
                        <p className="text-brand-text leading-normal">
                          {note.text}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Add note option inside the drawer if alert exists */}
                  {selectedStringInfo.alert && (
                    <button
                      onClick={() => handleOpenNoteModal(selectedStringInfo.alert)}
                      className="w-full py-2 bg-brand-card hover:bg-brand-card-hover border border-brand-border hover:border-brand-accent/50 text-brand-text text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                      + Add New Inspection Note
                    </button>
                  )}
                </div>

              </div>
            </div>
            
            {/* Footer */}
            <div className="p-4 bg-brand-card-hover/20 border-t border-brand-border text-center text-[10px] text-brand-text-muted">
              SolarAIM Analytical Sensor Node Address ID: 0x93FA29BC
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL: DEACTIVATE SLOT */}
      {deactivateSlotTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-brand-card border border-brand-border rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-scale-up">
            <div className="flex items-start gap-3 text-brand-amber">
              <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-bold text-brand-text">
                  Confirm Slot Status Toggle
                </h3>
                <p className="text-xs text-brand-text-muted mt-1">
                  You are changing the state of string slot <span className="font-mono text-brand-text font-bold">{deactivateSlotTarget.address}</span>.
                </p>
              </div>
            </div>

            {deactivateSlotTarget.status === "Active" ? (
              <div className="space-y-3 pt-2">
                <label className="text-xs font-bold text-brand-text block">
                  Reason for Deactivation (optional):
                </label>
                <select
                  value={deactivateReason}
                  onChange={(e) => setDeactivateReason(e.target.value)}
                  className="w-full bg-brand-card-hover border border-brand-border rounded-lg px-3 py-2 text-xs text-brand-text focus:outline-none focus:border-brand-accent"
                >
                  <option value="Temporarily Offline">Temporarily Offline (Maintenance)</option>
                  <option value="Slot Empty">Slot Empty (De-populated)</option>
                  <option value="Shading Suppressed">Shading Suppressed</option>
                </select>
              </div>
            ) : (
              <p className="text-xs text-brand-text-muted pt-2">
                This will activate the slot and register it back on the Smart Logger sensor feed.
              </p>
            )}

            <div className="flex justify-end gap-3 pt-4 border-t border-brand-border/60">
              <button
                onClick={() => setDeactivateSlotTarget(null)}
                className="px-4 py-2 bg-brand-card hover:bg-brand-card-hover border border-brand-border text-xs font-bold rounded-lg text-brand-text-muted hover:text-brand-text transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSlotToggle}
                className={`px-4 py-2 text-xs font-bold rounded-lg text-brand-text transition-colors cursor-pointer ${
                  deactivateSlotTarget.status === "Active"
                    ? "bg-brand-red hover:bg-brand-red/90"
                    : "bg-brand-green hover:bg-brand-green/90"
                }`}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL: STRING SWAP */}
      {swapConfirmData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-brand-card border border-brand-border rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-scale-up">
            <div className="flex items-start gap-3 text-brand-accent">
              <ArrowLeftRight className="w-6 h-6 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-bold text-brand-text">
                  Confirm String Parameter Swap
                </h3>
                <p className="text-xs text-brand-text-muted mt-1">
                  You are about to swap configuration metrics and status profiles between slots:
                </p>
              </div>
            </div>

            <div className="bg-brand-card-hover/40 p-3 rounded-lg border border-brand-border/60 text-center space-y-1.5">
              <p className="text-xs font-mono font-bold text-brand-text">{swapConfirmData.src}</p>
              <p className="text-[10px] text-brand-text-muted font-bold">⇅ SWAP WITH</p>
              <p className="text-xs font-mono font-bold text-brand-text">{swapConfirmData.dest}</p>
            </div>

            <p className="text-[10px] text-brand-amber font-semibold">
              ⚠️ Warning: This swap will be logged in the system audit registry immediately.
            </p>

            <div className="flex justify-end gap-3 pt-4 border-t border-brand-border/60">
              <button
                onClick={() => setSwapConfirmData(null)}
                className="px-4 py-2 bg-brand-card hover:bg-brand-card-hover border border-brand-border text-xs font-bold rounded-lg text-brand-text-muted hover:text-brand-text transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSwap}
                className="px-4 py-2 bg-brand-accent hover:bg-brand-accent-hover text-brand-text text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                Confirm Swap
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD NOTE TO ACTIVE ALERT */}
      {activeNoteModalAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <form
            onSubmit={handleSubmitNote}
            className="bg-brand-card border border-brand-border rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-scale-up"
          >
            <div className="flex justify-between items-center border-b border-brand-border/60 pb-3">
              <h3 className="text-sm font-bold text-brand-text">
                Add Inspection Note to {activeNoteModalAlert.stringAddress}
              </h3>
              <button
                type="button"
                onClick={() => setActiveNoteModalAlert(null)}
                className="p-1 hover:bg-brand-card-hover text-brand-text-muted hover:text-brand-text rounded transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-brand-text-muted">Engineer comments / Action taken:</label>
              <textarea
                rows="4"
                placeholder="Describe your inspection notes here..."
                required
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                className="w-full bg-brand-card-hover border border-brand-border rounded-lg p-3 text-xs text-brand-text focus:outline-none focus:border-brand-accent resize-none font-sans"
              />
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-brand-border/60">
              <button
                type="button"
                onClick={() => setActiveNoteModalAlert(null)}
                className="px-4 py-2 bg-brand-card hover:bg-brand-card-hover border border-brand-border text-xs font-bold rounded-lg text-brand-text-muted hover:text-brand-text transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-brand-accent hover:bg-brand-accent-hover text-brand-text text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                Save Note
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: VIEW PAST resolved alerts notes */}
      {viewHistoryNotesAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-brand-card border border-brand-border rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-scale-up">
            <div className="flex justify-between items-center border-b border-brand-border/60 pb-3">
              <h3 className="text-sm font-bold text-brand-text">
                Notes for String {viewHistoryNotesAlert.stringAddress}
              </h3>
              <button
                onClick={() => setViewHistoryNotesAlert(null)}
                className="p-1 hover:bg-brand-card-hover text-brand-text-muted hover:text-brand-text rounded transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-brand-card-hover/40 p-4 rounded-lg border border-brand-border/60 space-y-2">
              <div className="flex justify-between text-[10px] text-brand-text-muted font-bold font-mono">
                <span>SYSTEM LOG RECORD</span>
                <span>STATUS: RESOLVED</span>
              </div>
              <p className="text-xs text-brand-text leading-relaxed font-sans">
                {viewHistoryNotesAlert.notes}
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setViewHistoryNotesAlert(null)}
                className="px-4 py-2 bg-brand-card hover:bg-brand-card-hover border border-brand-border text-xs font-bold rounded-lg text-brand-text transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: AUDIT LOGS IN SLOT MANAGEMENT */}
      {auditLogModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-brand-card border border-brand-border rounded-xl max-w-2xl w-full p-6 space-y-4 shadow-2xl animate-scale-up">
            <div className="flex justify-between items-center border-b border-brand-border/60 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-brand-accent" />
                <h3 className="text-sm font-bold text-brand-text uppercase tracking-wider">
                  String Configuration Audit Log
                </h3>
              </div>
              <button
                onClick={() => setAuditLogModalOpen(false)}
                className="p-1 hover:bg-brand-card-hover text-brand-text-muted hover:text-brand-text rounded transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-x-auto max-h-[300px] overflow-y-auto rounded-lg border border-brand-border">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-brand-card-hover/40 text-brand-text-muted font-bold border-b border-brand-border sticky top-0 bg-brand-card z-10">
                    <th className="p-3">Slot ID</th>
                    <th className="p-3">Action</th>
                    <th className="p-3">Performed By</th>
                    <th className="p-3">Timestamp</th>
                    <th className="p-3">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border/60 text-brand-text-muted">
                  {auditLogs.map((log, index) => (
                    <tr key={index} className="hover:bg-brand-card-hover/20 transition-colors">
                      <td className="p-3 font-mono font-bold text-brand-text">{log.slotId}</td>
                      <td className="p-3">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[9px] font-bold border ${
                          log.action === "ACTIVATED" ? "bg-brand-green/10 border-brand-green/35 text-brand-green" :
                          log.action === "DEACTIVATED" ? "bg-brand-red/10 border-brand-red/35 text-brand-red" :
                          "bg-brand-accent/10 border-brand-accent/35 text-brand-accent"
                        }`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="p-3 font-mono">{log.performedBy}</td>
                      <td className="p-3 font-mono">{log.timestamp}</td>
                      <td className="p-3 font-medium text-brand-text">{log.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setAuditLogModalOpen(false)}
                className="px-4 py-2 bg-brand-card hover:bg-brand-card-hover border border-brand-border text-xs font-bold rounded-lg text-brand-text transition-colors cursor-pointer"
              >
                Close Logs
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
