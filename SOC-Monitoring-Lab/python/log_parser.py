#!/usr/bin/env python3
"""
Enterprise SOC Monitoring Lab - Threat Event Log Parser
Purpose: Ingests, parses, and formats raw JSON log records produced by Wazuh, Suricata, and Sysmon.
         Identifies high severity events, extracts metadata, and formats security reporting.
"""

import sys
import json
from datetime import datetime

def parse_log_stream(file_path):
    """
    Ingests and processes raw alert logs from Wazuh or Sysmon alerts.
    """
    print(f"[*] Commencing parsing of log repository: {file_path}")
    high_priority_events = []

    try:
        with open(file_path, 'r') as log_file:
            for line in log_file:
                if not line.strip():
                    continue
                try:
                    record = json.loads(line)
                    # Extract severity metrics
                    severity = record.get("rule", {}).get("level", 0)
                    if severity >= 8: # Filter high priority incidents (8+)
                        event_time = record.get("timestamp", datetime.utcnow().isoformat())
                        rule_desc = record.get("rule", {}).get("description", "Unknown Alert")
                        src_ip = record.get("srcip", "N/A")
                        dest_ip = record.get("dstip", "N/A")
                        agent_name = record.get("agent", {}).get("name", "Wazuh Master")

                        high_priority_events.append({
                            "timestamp": event_time,
                            "severity": severity,
                            "agent": agent_name,
                            "description": rule_desc,
                            "src_ip": src_ip,
                            "dest_ip": dest_ip
                        })
                except json.JSONDecodeError:
                    continue
    except FileNotFoundError:
        print(f"[-] Error: File not found: {file_path}")
        return

    # Print Formatted SOC Incident summary report
    print("\n" + "=" * 80)
    print(f"                  SOC THREAT PARSER: HIGH SEVERITY ALERTS IDENTIFIED ({len(high_priority_events)})")
    print("=" * 80)
    for alert in high_priority_events:
        print(f"[{alert['timestamp']}] | SEVERITY: {alert['severity']} | HOST: {alert['agent']}")
        print(f" -> DETECTED: {alert['description']}")
        if alert['src_ip'] != "N/A":
            print(f" -> SRC IP: {alert['src_ip']} ----> DST IP: {alert['dest_ip']}")
        print("-" * 80)

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python3 log_parser.py <path_to_wazuh_alerts.json>")
        sys.exit(1)
    parse_log_stream(sys.argv[1])
+
