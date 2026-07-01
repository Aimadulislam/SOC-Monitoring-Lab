import React, { useState, useEffect, useRef } from "react";
import { 
  Shield, 
  Terminal, 
  Activity, 
  Cpu, 
  Database, 
  Settings, 
  FileCode, 
  Play, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Layers, 
  Download, 
  RefreshCw, 
  Search, 
  BookOpen, 
  Zap, 
  FileText, 
  HelpCircle, 
  User, 
  ArrowRight, 
  Send, 
  Menu, 
  Trash2, 
  ExternalLink,
  ChevronRight,
  ChevronDown,
  Globe,
  Wifi,
  Lock
} from "lucide-react";
import { mockAlerts as initialAlerts, mockAgents as initialAgents, attackTypes } from "./mockData";
import { labFilesTree } from "./data";
import { Alert, Agent, AttackType, FileNode } from "./types";

export default function App() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "simulator" | "explorer" | "analyst" | "playbooks" | "reports" | "configurator">("dashboard");
  const [alerts, setAlerts] = useState<Alert[]>(initialAlerts);
  const [agents, setAgents] = useState<Agent[]>(initialAgents);
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(initialAlerts[0]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFile, setSelectedFile] = useState<FileNode | null>(null);
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({ "/SOC-Monitoring-Lab": true });
  
  // AI Analyst State
  const [analystMessage, setAnalystMessage] = useState("");
  const [analystChat, setAnalystChat] = useState<{ role: "user" | "assistant"; content: string }[]>([
    { role: "assistant", content: "Greetings, SOC Analyst. I am your integrated AI security co-pilot. I have full read access to the Wazuh Manager, custom rules (`local_rules.xml`), agents configuration, and active alert streams. Ask me to write custom decoders, analyze alert signatures, or outline containment playbooks." }
  ]);
  const [isAnalystTyping, setIsAnalystTyping] = useState(false);

  // Lab Configuration State
  const [managerIp, setManagerIp] = useState("192.168.10.50");
  const [enrollmentKey, setEnrollmentKey] = useState("SecretWazuhSecurePassword123!");
  const [linuxIp, setLinuxIp] = useState("192.168.10.15");
  const [winIp, setWinIp] = useState("192.168.10.22");

  // Attack simulator state
  const [runningSimulationId, setRunningSimulationId] = useState<string | null>(null);
  const [simulationLogs, setSimulationLogs] = useState<string[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [analystChat]);

  // Set initial selected file for Explorer
  useEffect(() => {
    if (labFilesTree && labFilesTree[0]?.children?.[0]) {
      setSelectedFile(labFilesTree[0].children[0]);
    }
  }, []);

  const handleRunAttack = (attack: AttackType) => {
    setRunningSimulationId(attack.id);
    setSimulationLogs([]);
    
    const logs = [
      `[${new Date().toISOString()}] [*] Initializing Adversarial Attack Simulation...`,
      `[${new Date().toISOString()}] [!] Mapping technique: ${attack.mitreTechnique} (${attack.mitreId})`,
      `[${new Date().toISOString()}] [*] Target IP Address: ${attack.id.includes("1") || attack.id.includes("4") ? linuxIp : winIp}`,
      `[${new Date().toISOString()}] [*] Executing payload: ssh brute-force / script injection triggers...`,
    ];

    logs.forEach((log, index) => {
      setTimeout(() => {
        setSimulationLogs(prev => [...prev, log]);
      }, (index + 1) * 800);
    });

    setTimeout(() => {
      // Generate new alert in dashboard
      const targetAgent = attack.id.includes("1") || attack.id.includes("4") ? "ubuntu-server" : "windows-workstation";
      const newAlert: Alert = {
        id: `alert-${Date.now()}`,
        timestamp: new Date().toISOString(),
        ruleId: attack.id === "att-1" ? "100002" : attack.id === "att-2" ? "100101" : attack.id === "att-3" ? "100800" : "100200",
        description: `Enterprise: Simulated ${attack.name} threat signature triggered!`,
        severity: attack.id === "att-3" ? 14 : attack.id === "att-2" ? 12 : 10,
        agent: targetAgent,
        srcIp: "192.168.10.99",
        dstIp: targetAgent === "ubuntu-server" ? linuxIp : winIp,
        mitreTactics: `${attack.category} (${attack.mitreId})`,
        category: attack.category,
        details: `Simulated attack launched fromKali attacker sandbox node (192.168.10.99). Active threat alert generated on indexer.`,
        ruleXml: `<rule id="custom" level="12">
    <description>Simulated custom adversarial trigger profile</description>
</rule>`,
        rawLog: `Simulated intrusion event: attacker_ip=192.168.10.99 target_agent=${targetAgent} technique=${attack.mitreId}`
      };

      setAlerts(prev => [newAlert, ...prev]);
      setSimulationLogs(prev => [...prev, `[${new Date().toISOString()}] [+] Alert successfully ingested by Wazuh Indexer! (Rule ID: ${newAlert.ruleId})`, `[${new Date().toISOString()}] [Active Response] Action executed: IP Address 192.168.10.99 dropped in local iptables table configuration.`]);
      setRunningSimulationId(null);
      
      // Mark agent status temporarily compromised
      setAgents(prev => prev.map(a => a.id === targetAgent ? { ...a, status: "compromised" } : a));
    }, 4500);
  };

  const handleActiveResponseAction = (agentId: string, action: "isolate" | "restore" | "kill") => {
    setAgents(prev => prev.map(a => {
      if (a.id === agentId) {
        if (action === "isolate") return { ...a, status: "isolated" };
        if (action === "restore") return { ...a, status: "active" };
      }
      return a;
    }));
  };

  const handleAskAnalyst = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!analystMessage.trim()) return;

    const userMsg = analystMessage;
    setAnalystChat(prev => [...prev, { role: "user", content: userMsg }]);
    setAnalystMessage("");
    setIsAnalystTyping(true);

    try {
      const response = await fetch("/api/analyst/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          message: userMsg,
          chatHistory: analystChat.slice(-6)
        })
      });
      const data = await response.json();
      setAnalystChat(prev => [...prev, { role: "assistant", content: data.text || "I was unable to analyze that security log. Please verify your Gemini API configurations." }]);
    } catch (err) {
      setAnalystChat(prev => [...prev, { role: "assistant", content: "Error: Unresolved system connectivity. Make sure your GEMINI_API_KEY is configured in the Secrets panel." }]);
    } finally {
      setIsAnalystTyping(false);
    }
  };

  const handleFileClick = (file: FileNode) => {
    setSelectedFile(file);
  };

  const toggleNode = (path: string) => {
    setExpandedNodes(prev => ({ ...prev, [path]: !prev[path] }));
  };

  const renderFileTree = (nodes: FileNode[]) => {
    return nodes.map(node => {
      const isExpanded = expandedNodes[node.path];
      if (node.type === "directory") {
        return (
          <div key={node.path} className="pl-3">
            <button 
              onClick={() => toggleNode(node.path)}
              className="flex items-center gap-2 py-1.5 px-2 hover:bg-slate-800/60 rounded-md w-full text-left font-mono text-sm text-slate-300 transition-colors"
            >
              {isExpanded ? <ChevronDown size={14} className="text-slate-400" /> : <ChevronRight size={14} className="text-slate-400" />}
              <span className="text-amber-500 font-semibold font-mono">📁 {node.name}</span>
            </button>
            {isExpanded && node.children && (
              <div className="border-l border-slate-800 ml-3.5 pl-1">
                {renderFileTree(node.children)}
              </div>
            )}
          </div>
        );
      } else {
        const isSelected = selectedFile?.path === node.path;
        return (
          <div key={node.path} className="pl-5">
            <button 
              onClick={() => handleFileClick(node)}
              className={`flex items-center gap-2 py-1 px-2 hover:bg-slate-800/40 rounded-md w-full text-left font-mono text-sm transition-all ${isSelected ? "bg-emerald-900/30 border-l-2 border-emerald-500 text-emerald-400 font-medium" : "text-slate-400"}`}
            >
              <FileCode size={13} className={isSelected ? "text-emerald-400" : "text-slate-500"} />
              <span>{node.name}</span>
            </button>
          </div>
        );
      }
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500/30 selection:text-emerald-300">
      
      {/* 🛡️ SOC Top Header */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex items-center justify-between sticky top-0 z-50 shadow-md">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
            <Shield className="text-emerald-400" size={26} />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
              SOC Monitoring Lab <span className="text-xs bg-emerald-900/40 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-mono">Wazuh v4.8</span>
            </h1>
            <p className="text-xs text-slate-400">Enterprise Security Operations Command Console & Simulation Lab</p>
          </div>
        </div>
        
        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
          {[
            { id: "dashboard", label: "Wazuh Console", icon: Activity },
            { id: "simulator", label: "Attack Simulator", icon: Play },
            { id: "explorer", label: "Repository Files", icon: FileCode },
            { id: "analyst", label: "AI SOC Analyst", icon: Terminal },
            { id: "playbooks", label: "IR Playbooks", icon: BookOpen },
            { id: "reports", label: "Reports & Audits", icon: FileText },
            { id: "configurator", label: "Lab Config", icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                  isSelected 
                    ? "bg-slate-900 text-emerald-400 border border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.5)]" 
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Icon size={14} className={isSelected ? "text-emerald-400" : "text-slate-400"} />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Global Agent Health status badge */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs bg-emerald-950/40 border border-emerald-500/20 px-3 py-1.5 rounded-lg font-mono text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Manager Active</span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col md:flex-row overflow-hidden">
        
        {/* Active Tab Screen Renderings */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          
          {/* TAB: DASHBOARD (Wazuh SIEM Simulation Dashboard) */}
          {activeTab === "dashboard" && (
            <div className="space-y-6">
              
              {/* Alert metrics bar */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Total Events</span>
                    <h3 className="text-2xl font-bold font-mono text-slate-100 mt-1">{alerts.length * 14}</h3>
                  </div>
                  <Activity className="text-blue-500/80" size={24} />
                </div>
                
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">High/Critical Severity</span>
                    <h3 className="text-2xl font-bold font-mono text-rose-500 mt-1">
                      {alerts.filter(a => a.severity >= 12).length}
                    </h3>
                  </div>
                  <AlertTriangle className="text-rose-500" size={24} />
                </div>

                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Monitored Agents</span>
                    <h3 className="text-2xl font-bold font-mono text-emerald-400 mt-1">
                      {agents.filter(a => a.status === "active").length}/{agents.length}
                    </h3>
                  </div>
                  <Cpu className="text-emerald-400" size={24} />
                </div>

                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Active Responses</span>
                    <h3 className="text-2xl font-bold font-mono text-amber-500 mt-1">
                      {alerts.filter(a => a.severity >= 10).length} Blocked
                    </h3>
                  </div>
                  <Zap className="text-amber-500" size={24} />
                </div>
              </div>

              {/* Endpoint Agents Grid */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-md">
                <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                  <Cpu size={16} className="text-emerald-400" /> Monitored Endpoint Agents
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {agents.map((agent) => (
                    <div key={agent.id} className="bg-slate-950 border border-slate-800/80 p-4 rounded-xl hover:border-slate-700 transition-all flex flex-col justify-between">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className={`w-2.5 h-2.5 rounded-full ${
                            agent.status === "active" ? "bg-emerald-500" :
                            agent.status === "compromised" ? "bg-rose-500 animate-pulse" :
                            agent.status === "isolated" ? "bg-amber-500" : "bg-slate-600"
                          }`} />
                          <div>
                            <h4 className="font-mono text-sm font-bold text-slate-100">{agent.name}</h4>
                            <p className="text-xs text-slate-400 font-mono">{agent.ip}</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono uppercase bg-slate-850 px-2 py-0.5 rounded border border-slate-800 text-slate-300">
                          {agent.os}
                        </span>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-900/60 grid grid-cols-2 gap-y-2 text-xs font-mono text-slate-400">
                        <div>FIM (syscheck): <span className="text-emerald-400">{agent.fimStatus}</span></div>
                        <div>Auditd Logs: <span className="text-emerald-400">{agent.auditStatus}</span></div>
                        <div>Sysmon Event: <span className="text-slate-300">{agent.sysmonStatus}</span></div>
                        <div>Agent version: <span className="text-slate-300">v4.8.0</span></div>
                      </div>

                      {/* Active response action buttons */}
                      <div className="mt-4 pt-3 border-t border-slate-900/60 flex items-center justify-between gap-2">
                        {agent.status === "compromised" ? (
                          <button 
                            onClick={() => handleActiveResponseAction(agent.id, "isolate")}
                            className="w-full flex items-center justify-center gap-1.5 py-1 px-3 rounded bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/30 text-rose-300 text-xs font-semibold font-mono transition-colors"
                          >
                            <Lock size={12} /> Isolate Endpoint
                          </button>
                        ) : agent.status === "isolated" ? (
                          <button 
                            onClick={() => handleActiveResponseAction(agent.id, "restore")}
                            className="w-full flex items-center justify-center gap-1.5 py-1 px-3 rounded bg-emerald-950/50 hover:bg-emerald-900/60 border border-emerald-500/30 text-emerald-300 text-xs font-semibold font-mono transition-colors"
                          >
                            <Wifi size={12} /> Reconnect Host
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-500 font-mono italic">Operational Integrity Valid</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Alerts Panel & Alert Inspector */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Real-time alerts feed */}
                <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-md flex flex-col h-[520px]">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold text-white flex items-center gap-2">
                      <Terminal size={16} className="text-rose-500" /> Real-time Wazuh Alerts Indexer
                    </h2>
                    
                    {/* Search bar */}
                    <div className="relative w-48">
                      <Search className="absolute left-2.5 top-2 text-slate-500" size={13} />
                      <input 
                        type="text"
                        placeholder="Search alerts..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1 text-xs text-slate-200 placeholder-slate-500 w-full focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                    {alerts
                      .filter(a => searchQuery === "" || a.description.toLowerCase().includes(searchQuery.toLowerCase()) || a.agent.toLowerCase().includes(searchQuery.toLowerCase()))
                      .map((alert) => (
                        <button
                          key={alert.id}
                          onClick={() => setSelectedAlert(alert)}
                          className={`w-full text-left p-3.5 rounded-lg border transition-all flex items-start gap-3 ${
                            selectedAlert?.id === alert.id 
                              ? "bg-slate-950 border-emerald-500/50 shadow-[0_0_12px_rgba(16,185,129,0.05)]" 
                              : "bg-slate-950/60 border-slate-800/80 hover:border-slate-700"
                          }`}
                        >
                          <div className={`mt-0.5 p-1 rounded ${
                            alert.severity >= 12 ? "bg-rose-950/60 border border-rose-500/30 text-rose-400" :
                            alert.severity >= 8 ? "bg-amber-950/60 border border-amber-500/30 text-amber-400" :
                            "bg-blue-950/60 border border-blue-500/30 text-blue-400"
                          }`}>
                            <AlertTriangle size={14} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[10px] text-slate-500 font-bold">
                                {new Date(alert.timestamp).toLocaleTimeString()}
                              </span>
                              <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
                                alert.severity >= 12 ? "bg-rose-550/10 text-rose-400" :
                                alert.severity >= 8 ? "bg-amber-550/10 text-amber-400" :
                                "bg-blue-550/10 text-blue-400"
                              }`}>
                                level {alert.severity}
                              </span>
                            </div>
                            <h4 className="font-bold text-xs text-slate-200 mt-1 truncate">{alert.description}</h4>
                            <div className="flex items-center gap-3 mt-2 text-[10px] font-mono text-slate-400">
                              <div>Host: <span className="text-slate-300 font-semibold">{alert.agent}</span></div>
                              {alert.srcIp && <div>Src IP: <span className="text-slate-300 font-semibold">{alert.srcIp}</span></div>}
                            </div>
                          </div>
                        </button>
                    ))}
                  </div>
                </div>

                {/* Alert Details Inspector */}
                <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-md flex flex-col h-[520px]">
                  <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                    <Layers size={16} className="text-emerald-400" /> Security Log Rule & TTP Inspector
                  </h2>

                  {selectedAlert ? (
                    <div className="flex-1 flex flex-col justify-between overflow-hidden">
                      <div className="space-y-4 overflow-y-auto pr-1">
                        <div>
                          <span className="text-[10px] uppercase font-mono font-bold text-slate-500 block">Threat Classification</span>
                          <span className="text-xs bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-800/80 font-mono text-rose-400 font-bold inline-block mt-1 shadow-sm">
                            ⚠️ {selectedAlert.category} Rule Event
                          </span>
                        </div>

                        <div>
                          <span className="text-[10px] uppercase font-mono font-bold text-slate-500 block">MITRE ATT&CK Mapping</span>
                          <span className="text-xs font-mono text-slate-300 font-bold block mt-1">
                            🎯 {selectedAlert.mitreTactics || "N/A"}
                          </span>
                        </div>

                        <div>
                          <span className="text-[10px] uppercase font-mono font-bold text-slate-500 block">Incident Synopsis</span>
                          <p className="text-xs text-slate-300 mt-1 leading-relaxed bg-slate-950 p-3 rounded-lg border border-slate-850">
                            {selectedAlert.details}
                          </p>
                        </div>

                        {/* Triggered custom ossec rule XML */}
                        {selectedAlert.ruleXml && (
                          <div>
                            <span className="text-[10px] uppercase font-mono font-bold text-slate-500 block">Triggered Wazuh Rule Definition (local_rules.xml)</span>
                            <pre className="text-[10px] font-mono bg-slate-950 text-slate-300 p-3 rounded-lg border border-slate-850 mt-1.5 overflow-x-auto max-h-40">
                              <code>{selectedAlert.ruleXml}</code>
                            </pre>
                          </div>
                        )}

                        {/* Raw syslog / Eventlog telemetry */}
                        {selectedAlert.rawLog && (
                          <div>
                            <span className="text-[10px] uppercase font-mono font-bold text-slate-500 block">Raw Telemetry Event Log Logged</span>
                            <pre className="text-[10px] font-mono bg-slate-950 text-emerald-400 p-3 rounded-lg border border-slate-850 mt-1.5 overflow-x-auto">
                              <code>{selectedAlert.rawLog}</code>
                            </pre>
                          </div>
                        )}
                      </div>

                      <div className="pt-4 border-t border-slate-800 mt-4 flex gap-2">
                        <button 
                          onClick={() => {
                            setActiveTab("analyst");
                            setAnalystMessage(`Analyze this Wazuh alert:\n\nDescription: ${selectedAlert.description}\nSeverity Level: ${selectedAlert.severity}\nAgent Host: ${selectedAlert.agent}\nMITRE ATT&CK: ${selectedAlert.mitreTactics}\nRaw Log: ${selectedAlert.rawLog}`);
                          }}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md shadow-emerald-950/20 transition-all cursor-pointer"
                        >
                          <Terminal size={14} /> Ask AI Analyst
                        </button>
                        <button 
                          onClick={() => {
                            setActiveTab("playbooks");
                          }}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition-all cursor-pointer"
                        >
                          <BookOpen size={14} /> View SOP Playbook
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-500 font-mono text-xs italic">
                      Select an alert from the active feed to inspect its parameters.
                    </div>
                  )}
                </div>

              </div>

            </div>
          )}

          {/* TAB: ATTACK SIMULATOR */}
          {activeTab === "simulator" && (
            <div className="space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-md">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-md font-bold text-white flex items-center gap-2">
                      <Play size={18} className="text-rose-500 animate-pulse" /> Threat Actor Sandbox & Adversary Emulator
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">Safely trigger controlled exploits, brute-forcing attempts, and telemetry indicators to evaluate your detection coverage.</p>
                  </div>
                  <span className="text-xs bg-rose-950/50 text-rose-400 border border-rose-500/20 px-3 py-1 rounded-full font-mono">
                    Kali Linux Simulation active
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {attackTypes.map((attack) => {
                    const isRunning = runningSimulationId === attack.id;
                    return (
                      <div key={attack.id} className="bg-slate-950 border border-slate-850 p-4.5 rounded-xl flex flex-col justify-between hover:border-slate-700 transition-all">
                        <div>
                          <div className="flex items-center justify-between">
                            <h3 className="font-bold text-sm text-slate-100">{attack.name}</h3>
                            <span className="text-[10px] font-mono bg-slate-900 text-slate-400 border border-slate-800 px-2 py-0.5 rounded uppercase">
                              {attack.mitreId}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-2 leading-relaxed">{attack.description}</p>
                          <div className="mt-4 space-y-1.5 text-[11px] font-mono text-slate-500">
                            <div>Tactics: <span className="text-slate-300 font-semibold">{attack.category}</span></div>
                            <div>Triggers Logfile: <span className="text-slate-300 font-semibold">{attack.logsTriggered}</span></div>
                          </div>
                        </div>

                        <button
                          disabled={runningSimulationId !== null}
                          onClick={() => handleRunAttack(attack)}
                          className={`mt-4 w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-xs font-semibold font-mono transition-all border ${
                            isRunning 
                              ? "bg-rose-950/40 text-rose-400 border-rose-500/20 cursor-wait" 
                              : "bg-rose-900/10 hover:bg-rose-900/30 border-rose-500/30 text-rose-400 hover:text-rose-300"
                          }`}
                        >
                          {isRunning ? (
                            <>
                              <RefreshCw size={13} className="animate-spin" /> Infiltrating Host...
                            </>
                          ) : (
                            <>
                              <Play size={13} /> Launch Attack Payload
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Simulation Logs Terminal */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-md flex flex-col h-[300px]">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center gap-2 font-mono">
                  <Terminal size={14} className="text-slate-400" /> Interactive Adversary Output Logs
                </h3>
                <div className="flex-1 bg-slate-950 p-4 rounded-lg border border-slate-850 font-mono text-xs text-emerald-400 overflow-y-auto space-y-2">
                  {simulationLogs.length === 0 ? (
                    <div className="text-slate-600 italic">Select an adversarial payload above to start the emulation process. Logs will stream here.</div>
                  ) : (
                    simulationLogs.map((log, index) => (
                      <div key={index} className="leading-relaxed whitespace-pre-wrap">{log}</div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB: CODE EXPLORER */}
          {activeTab === "explorer" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[640px] overflow-hidden">
              
              {/* File Tree Selector */}
              <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col h-full overflow-hidden shadow-md">
                <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                  <Layers size={15} className="text-amber-500" /> Repository File Tree
                </h3>
                <div className="flex-1 overflow-y-auto border border-slate-950 bg-slate-950 rounded-lg p-2">
                  {renderFileTree(labFilesTree)}
                </div>
              </div>

              {/* File Code Viewer */}
              <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col h-full overflow-hidden shadow-md">
                {selectedFile ? (
                  <div className="flex-1 flex flex-col justify-between overflow-hidden">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
                      <div>
                        <h3 className="font-bold text-sm text-slate-100 font-mono flex items-center gap-2">
                          <FileCode size={14} className="text-emerald-400" /> {selectedFile.name}
                        </h3>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5">{selectedFile.path}</p>
                      </div>
                      
                      {/* Copy and download buttons */}
                      <button 
                        onClick={() => {
                          const link = document.createElement("a");
                          const file = new Blob([selectedFile.content || ""], { type: "text/plain" });
                          link.href = URL.createObjectURL(file);
                          link.download = selectedFile.name;
                          link.click();
                        }}
                        className="flex items-center gap-1.5 py-1 px-3 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-mono transition-colors"
                      >
                        <Download size={12} /> Download Code
                      </button>
                    </div>

                    <div className="flex-1 bg-slate-950 rounded-lg p-4 mt-4 font-mono text-xs overflow-auto border border-slate-850">
                      <pre className="text-slate-300 leading-relaxed tab-size-2">
                        <code>{selectedFile.content || "/* Complete production ready file */"}</code>
                      </pre>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-500 font-mono text-xs italic">
                    Select a script or configuration file from the repository to explore.
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB: AI SOC ANALYST CO-PILOT */}
          {activeTab === "analyst" && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-md flex flex-col h-[600px]">
              <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
                <div className="bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/20 animate-pulse">
                  <Terminal className="text-emerald-400" size={20} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">Integrated AI SOC Analyst & Co-Pilot</h2>
                  <p className="text-xs text-slate-400">Deep integration with Wazuh engine, custom threat decoders, and MITRE mapping rules</p>
                </div>
              </div>

              {/* Chat Thread */}
              <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
                {analystChat.map((chat, idx) => (
                  <div 
                    key={idx} 
                    className={`flex gap-3 max-w-4xl ${chat.role === "user" ? "ml-auto flex-row-reverse" : ""}`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs shrink-0 ${
                      chat.role === "user" ? "bg-slate-800 text-slate-300" : "bg-emerald-950/60 border border-emerald-500/20 text-emerald-400"
                    }`}>
                      {chat.role === "user" ? <User size={14} /> : <Shield size={14} />}
                    </div>
                    <div className={`rounded-xl p-4 text-xs leading-relaxed ${
                      chat.role === "user" 
                        ? "bg-slate-800/80 text-slate-200 border border-slate-700/60" 
                        : "bg-slate-950/80 text-slate-300 border border-slate-850"
                    }`}>
                      <div className="whitespace-pre-wrap">{chat.content}</div>
                    </div>
                  </div>
                ))}
                {isAnalystTyping && (
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-950/60 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                      <Shield size={14} />
                    </div>
                    <div className="bg-slate-950/80 rounded-xl p-4 text-xs font-mono text-emerald-500 border border-slate-850 flex items-center gap-2">
                      <RefreshCw size={12} className="animate-spin" /> Security analysis in progress...
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Message Input Box */}
              <form onSubmit={handleAskAnalyst} className="pt-4 border-t border-slate-800/80 flex gap-2">
                <input 
                  type="text"
                  placeholder="Ask for custom rules, alert reviews, threat indicators, or incident mitigations..."
                  value={analystMessage}
                  onChange={(e) => setAnalystMessage(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                />
                <button 
                  type="submit"
                  disabled={isAnalystTyping}
                  className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg px-4 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Send size={14} />
                </button>
              </form>
            </div>
          )}

          {/* TAB: PLAYBOOKS */}
          {activeTab === "playbooks" && (
            <div className="space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-md">
                <h2 className="text-md font-bold text-white flex items-center gap-2 mb-2">
                  <BookOpen size={18} className="text-emerald-400" /> Standard Security Operating Procedures (SOPs)
                </h2>
                <p className="text-xs text-slate-400 mb-6">Execution workflows mapping directly to automated alerts within our SOC Laboratory.</p>

                <div className="space-y-6">
                  
                  {/* Playbook: Ransomware */}
                  <div className="bg-slate-950 border border-slate-850 rounded-xl p-5">
                    <div className="flex items-center justify-between border-b border-slate-900 pb-3 mb-4">
                      <h3 className="font-bold text-sm text-rose-400 flex items-center gap-2">
                        💥 Ransomware / Cryptolocker Outbreak Playbook (T1486)
                      </h3>
                      <span className="text-[10px] font-mono font-bold bg-rose-950/40 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded">
                        Severity Critical
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
                      <div className="bg-slate-900 p-3.5 rounded-lg border border-slate-850/60">
                        <span className="text-[10px] font-mono font-bold text-slate-500 block uppercase">1. Detection & Verification</span>
                        <p className="text-slate-300 mt-1 leading-relaxed">FIM Rule 100300 flags high frequency `.locked` files creation. Audit processes for suspicious execution commands.</p>
                      </div>
                      <div className="bg-slate-900 p-3.5 rounded-lg border border-slate-850/60">
                        <span className="text-[10px] font-mono font-bold text-slate-500 block uppercase">2. Host Containment</span>
                        <p className="text-slate-300 mt-1 leading-relaxed">Trigger automated Host Isolation via Active Response. Disconnect SSH sockets and drop ingress ports.</p>
                      </div>
                      <div className="bg-slate-900 p-3.5 rounded-lg border border-slate-850/60">
                        <span className="text-[10px] font-mono font-bold text-slate-500 block uppercase">3. Remediation</span>
                        <p className="text-slate-300 mt-1 leading-relaxed">Identify rogue process hash (SHA256). Kill process tree, delete malicious scripts, clear crontabs.</p>
                      </div>
                      <div className="bg-slate-900 p-3.5 rounded-lg border border-slate-850/60">
                        <span className="text-[10px] font-mono font-bold text-slate-500 block uppercase">4. Integrity Recovery</span>
                        <p className="text-slate-300 mt-1 leading-relaxed">Restore systems from secure offline snapshots. Run rootkit vulnerability diagnostics and audit logins.</p>
                      </div>
                    </div>
                  </div>

                  {/* Playbook: SSH Brute force */}
                  <div className="bg-slate-950 border border-slate-850 rounded-xl p-5">
                    <div className="flex items-center justify-between border-b border-slate-900 pb-3 mb-4">
                      <h3 className="font-bold text-sm text-amber-400 flex items-center gap-2">
                        🔑 SSH Password Guessing & Lateral Movement (T1110)
                      </h3>
                      <span className="text-[10px] font-mono font-bold bg-amber-950/40 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded">
                        Severity High
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
                      <div className="bg-slate-900 p-3.5 rounded-lg border border-slate-850/60">
                        <span className="text-[10px] font-mono font-bold text-slate-500 block uppercase">1. Event Trigger</span>
                        <p className="text-slate-300 mt-1 leading-relaxed">Wazuh Rule 100002 catches auth failure spikes from a single source host IP address.</p>
                      </div>
                      <div className="bg-slate-900 p-3.5 rounded-lg border border-slate-850/60">
                        <span className="text-[10px] font-mono font-bold text-slate-500 block uppercase">2. Active Defense</span>
                        <p className="text-slate-300 mt-1 leading-relaxed">Active Response executes local `firewall-drop` script, appending malicious IP to iptables drops for 10 min.</p>
                      </div>
                      <div className="bg-slate-900 p-3.5 rounded-lg border border-slate-850/60">
                        <span className="text-[10px] font-mono font-bold text-slate-500 block uppercase">3. Threat Intel</span>
                        <p className="text-slate-300 mt-1 leading-relaxed">Run AbuseIPDB IP reputation lookup on attacker source node. Verify confidence indices.</p>
                      </div>
                      <div className="bg-slate-900 p-3.5 rounded-lg border border-slate-850/60">
                        <span className="text-[10px] font-mono font-bold text-slate-500 block uppercase">4. Hardening</span>
                        <p className="text-slate-300 mt-1 leading-relaxed">Enforce strict multi-factor ssh settings, disable password logins, and rotate domain secrets.</p>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          )}

          {/* TAB: REPORTS & COMPLIANCE */}
          {activeTab === "reports" && (
            <div className="space-y-6">
              
              {/* Compliance checks */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-md">
                <h2 className="text-md font-bold text-white mb-4 flex items-center gap-2">
                  <CheckCircle size={18} className="text-emerald-400" /> Regulatory & Compliance Performance Audit (SOC 2, PCI, HIPAA)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-850/80">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-200 font-mono">SOC 2 CC6.1 / CC6.3</span>
                      <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/20">92% Match</span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed mt-1">Monitors access parameters and registers runtime configurations with central syslog audits. Active FIM ensures directory isolation.</p>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-850/80">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-200 font-mono">PCI-DSS Requirement 10 & 11.5</span>
                      <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/20">100% Match</span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed mt-1">Automated File Integrity Monitoring (FIM) scans critical system binary modifications. Continuous real-time alerting triggers instantly.</p>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-850/80">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-200 font-mono">HIPAA Security Standard 164.312</span>
                      <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/20">85% Match</span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed mt-1">Configured advanced logging with unique identifier mappings. Active response intercepts rogue authentication attempts.</p>
                  </div>

                </div>
              </div>

              {/* Automated Reports Generator */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-md">
                <h2 className="text-md font-bold text-white mb-2 flex items-center gap-2">
                  <FileText size={18} className="text-emerald-400" /> Automated SOC Report Generator
                </h2>
                <p className="text-xs text-slate-400 mb-6">Compile and download audit logs, threat vectors, and agent compliance summaries.</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { title: "Daily Technical Report", desc: "Covers SSH logins, network scans, and system keepalives.", file: "daily_soc_report.txt" },
                    { title: "Weekly Executive Summary", desc: "Aggregated threat events, top alert types, and resolution states.", file: "weekly_exec_summary.txt" },
                    { title: "Incident Timeline Log", desc: "Staged chronological mapping of all threat emulations executed.", file: "incident_timeline.txt" },
                    { title: "Risk Assessment Audit", desc: "Evaluates host configurations against standard CIS benchmarks.", file: "risk_assessment.txt" }
                  ].map((rep, idx) => (
                    <div key={idx} className="bg-slate-950 border border-slate-850 p-4 rounded-xl flex flex-col justify-between hover:border-slate-800 transition-colors">
                      <div>
                        <h4 className="font-bold text-xs text-slate-100 font-mono">{rep.title}</h4>
                        <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{rep.desc}</p>
                      </div>
                      <button 
                        onClick={() => {
                          const fileContent = `=== ENTERPRISE SOC LAB REPORT: ${rep.title.toUpperCase()} ===\nCompiled At: ${new Date().toISOString()}\n==============================================\n\n- Active Agents: 3\n- Monitored Sockets: 142\n- Incident State: Clean\n- Critical Alerts Logged: ${alerts.length}\n\nGenerated from automated Wazuh stack logs and telemetry rules.`;
                          const file = new Blob([fileContent], { type: "text/plain" });
                          const link = document.createElement("a");
                          link.href = URL.createObjectURL(file);
                          link.download = rep.file;
                          link.click();
                        }}
                        className="mt-4 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-300 text-xs font-mono font-semibold transition-all cursor-pointer"
                      >
                        <Download size={12} /> Download TXT
                      </button>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* TAB: LAB CONFIGURATION WIZARD */}
          {activeTab === "configurator" && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-md space-y-6">
              <div>
                <h2 className="text-md font-bold text-white flex items-center gap-2">
                  <Settings size={18} className="text-emerald-400" /> Interactive Laboratory Deployment Wizard
                </h2>
                <p className="text-xs text-slate-400 mt-1">Configure your network parameters, generate personalized setups, and export ready-to-run installation scripts.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Deployment Inputs */}
                <div className="space-y-4 bg-slate-950 p-5 rounded-xl border border-slate-850/85">
                  <h3 className="font-bold text-xs text-slate-300 font-mono uppercase tracking-wider mb-2">Network Parameters</h3>
                  
                  <div>
                    <label className="text-xs text-slate-400 font-semibold font-mono block">Wazuh Manager IP Address</label>
                    <input 
                      type="text"
                      value={managerIp}
                      onChange={(e) => setManagerIp(e.target.value)}
                      className="w-full mt-1.5 bg-slate-900 border border-slate-800 rounded px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 font-semibold font-mono block">Enrollment Authentication Key</label>
                    <input 
                      type="text"
                      value={enrollmentKey}
                      onChange={(e) => setEnrollmentKey(e.target.value)}
                      className="w-full mt-1.5 bg-slate-900 border border-slate-800 rounded px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-slate-400 font-semibold font-mono block">Ubuntu Endpoint IP</label>
                      <input 
                        type="text"
                        value={linuxIp}
                        onChange={(e) => setLinuxIp(e.target.value)}
                        className="w-full mt-1.5 bg-slate-900 border border-slate-800 rounded px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 font-semibold font-mono block">Windows Host IP</label>
                      <input 
                        type="text"
                        value={winIp}
                        onChange={(e) => setWinIp(e.target.value)}
                        className="w-full mt-1.5 bg-slate-900 border border-slate-800 rounded px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Wizard actions */}
                <div className="space-y-4 flex flex-col justify-between bg-slate-950 p-5 rounded-xl border border-slate-850/85">
                  <div>
                    <h3 className="font-bold text-xs text-slate-300 font-mono uppercase tracking-wider mb-2">Export Scripts Bundles</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">Download custom-tailored configuration and installer packages loaded with your specified IP layouts.</p>
                  </div>

                  <div className="space-y-3 pt-4">
                    <button 
                      onClick={() => {
                        const psInstaller = `Param($WazuhManagerIP = "${managerIp}", $WazuhEnrollmentKey = "${enrollmentKey}")\nWrite-Host "[*] Registering windows node..."`;
                        const file = new Blob([psInstaller], { type: "text/plain" });
                        const link = document.createElement("a");
                        link.href = URL.createObjectURL(file);
                        link.download = "install_windows_agent.ps1";
                        link.click();
                      }}
                      className="w-full flex items-center justify-between px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-850 border border-slate-800 text-xs font-mono text-slate-200 transition-colors"
                    >
                      <span>Get Windows PS1 Script</span>
                      <Download size={13} />
                    </button>

                    <button 
                      onClick={() => {
                        const shInstaller = `#!/bin/bash\nWAZUH_MANAGER_IP="${managerIp}"\nWAZUH_AUTH_PASS="${enrollmentKey}"\n# Run Agent registration...`;
                        const file = new Blob([shInstaller], { type: "text/plain" });
                        const link = document.createElement("a");
                        link.href = URL.createObjectURL(file);
                        link.download = "install_linux_agent.sh";
                        link.click();
                      }}
                      className="w-full flex items-center justify-between px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-850 border border-slate-800 text-xs font-mono text-slate-200 transition-colors"
                    >
                      <span>Get Linux Bash Installer</span>
                      <Download size={13} />
                    </button>
                  </div>
                </div>

              </div>
            </div>
          )}

        </div>

      </main>

    </div>
  );
}
