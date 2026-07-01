import { FileNode } from "./types";

export const labFilesTree: FileNode[] = [
  {
    name: "SOC-Monitoring-Lab",
    path: "/SOC-Monitoring-Lab",
    type: "directory",
    children: [
      {
        name: "README.md",
        path: "/SOC-Monitoring-Lab/README.md",
        type: "file",
        content: `# Enterprise SOC Monitoring Lab (Wazuh Stack)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Wazuh](https://img.shields.io/badge/Wazuh-4.8.0-blueviolet)](https://wazuh.com)

Automated installer configurations, telemetry rules, active response logic, and threat simulator blueprints for Security Operation Centers.`
      },
      {
        name: "docker-compose.yml",
        path: "/SOC-Monitoring-Lab/docker-compose.yml",
        type: "file",
        content: `version: '3.8'
services:
  wazuh-indexer:
    image: wazuh/wazuh-indexer:4.8.0
    container_name: wazuh-indexer
...`
      },
      {
        name: "configs",
        path: "/SOC-Monitoring-Lab/configs",
        type: "directory",
        children: [
          {
            name: "ossec.conf",
            path: "/SOC-Monitoring-Lab/configs/ossec.conf",
            type: "file",
            content: `<ossec_config>
  <global>
    <email_notification>no</email_notification>
    <logall_json>yes</logall_json>
  </global>
...</ossec_config>`
          },
          {
            name: "agent.conf",
            path: "/SOC-Monitoring-Lab/configs/agent.conf",
            type: "file",
            content: `<agent_config os="linux">
  <syscheck>
    <disabled>no</disabled>
...</agent_config>`
          },
          {
            name: "sysmon_config.xml",
            path: "/SOC-Monitoring-Lab/configs/sysmon_config.xml",
            type: "file",
            content: `<Sysmon schemaversion="4.81">
  <HashAlgorithms>md5,sha256</HashAlgorithms>
...</Sysmon>`
          }
        ]
      },
      {
        name: "rules",
        path: "/SOC-Monitoring-Lab/rules",
        type: "directory",
        children: [
          {
            name: "local_rules.xml",
            path: "/SOC-Monitoring-Lab/rules/local_rules.xml",
            type: "file",
            content: `<group name="local,enterprise,sysmon,attack,">
  <rule id="100001" level="5">
    <if_sid>5710</if_sid>
    <match>sshd</match>
    <description>Enterprise: Failed password for SSH login.</description>
  </rule>
...</group>`
          }
        ]
      },
      {
        name: "agents",
        path: "/SOC-Monitoring-Lab/agents",
        type: "directory",
        children: [
          {
            name: "windows",
            path: "/SOC-Monitoring-Lab/agents/windows",
            type: "directory",
            children: [
              {
                name: "windows_installer.ps1",
                path: "/SOC-Monitoring-Lab/agents/windows/windows_installer.ps1",
                type: "file",
                content: `Param($WazuhManagerIP = "192.168.10.50")
Write-Host "[*] Installing Wazuh Agent and Microsoft Sysmon..."`
              }
            ]
          },
          {
            name: "linux",
            path: "/SOC-Monitoring-Lab/agents/linux",
            type: "directory",
            children: [
              {
                name: "linux_installer.sh",
                path: "/SOC-Monitoring-Lab/agents/linux/linux_installer.sh",
                type: "file",
                content: `#!/bin/bash
apt-get update && apt-get install -y auditd audispd-plugins`
              }
            ]
          }
        ]
      }
    ]
  }
];
