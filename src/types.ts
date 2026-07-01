export interface Alert {
  id: string;
  timestamp: string;
  ruleId: string;
  description: string;
  severity: number; // 1-15
  agent: string;
  srcIp?: string;
  dstIp?: string;
  mitreTactics?: string;
  category: string;
  details?: string;
  ruleXml?: string;
  rawLog?: string;
}

export interface Agent {
  id: string;
  name: string;
  ip: string;
  status: "active" | "isolated" | "disconnected" | "compromised";
  os: "windows" | "linux" | "kali";
  lastKeepalive: string;
  agentVersion: string;
  auditStatus: "enabled" | "disabled";
  fimStatus: "enabled" | "disabled";
  sysmonStatus: "enabled" | "disabled" | "not_applicable";
}

export interface AttackType {
  id: string;
  name: string;
  description: string;
  category: string;
  mitreTechnique: string;
  mitreId: string;
  logsTriggered: string;
}

export interface FileNode {
  name: string;
  path: string;
  type: "file" | "directory";
  children?: FileNode[];
  content?: string;
}
