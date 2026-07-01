#!/usr/bin/env python3
"""
Enterprise SOC Monitoring Lab - Threat Intelligence Hunting Engine
Purpose: Analyzes local SOC logs, queries VirusTotal and AbuseIPDB APIs for
         detected file hashes or source IP addresses, and returns security risk evaluations.
"""

import os
import sys
import json
import urllib.request
import urllib.error

# API Configuration - Parsed from local env context
VT_API_KEY = os.getenv("VIRUSTOTAL_API_KEY", "")
ABUSEIPDB_API_KEY = os.getenv("ABUSEIPDB_API_KEY", "")

def print_banner():
    print("=" * 70)
    print("      ENTERPRISE SOC THREAT INTELLIGENCE HUNTING ENGINE (VT & ABUSEIPDB)")
    print("=" * 70)

def query_virustotal_hash(file_hash):
    """
    Queries VirusTotal API v3 for threat intelligence reputation of a file hash.
    """
    if not VT_API_KEY or "PLACEHOLDER" in VT_API_KEY:
        print("[!] VirusTotal API Key not configured. Skipping hash hunting.")
        return None

    print(f"[*] Querying VirusTotal for hash: {file_hash}...")
    url = f"https://www.virustotal.com/api/v3/files/{file_hash}"
    req = urllib.request.Request(url)
    req.add_header("x-goog-api-key", VT_API_KEY)

    try:
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode())
            stats = data['data']['attributes']['last_analysis_stats']
            malicious_votes = stats.get('malicious', 0)
            suspicious_votes = stats.get('suspicious', 0)
            print(f"[+] VT Analysis Results -> Malicious: {malicious_votes}, Suspicious: {suspicious_votes}")
            return stats
    except urllib.error.HTTPError as e:
        if e.code == 404:
            print("[+] VT Analysis Results -> Hash clean / unknown (Not Found)")
        else:
            print(f"[-] Error querying VirusTotal: {e.reason}")
        return None

def query_abuseipdb_ip(ip_address):
    """
    Queries AbuseIPDB v2 database for historical threat score of an IP address.
    """
    if not ABUSEIPDB_API_KEY or "PLACEHOLDER" in ABUSEIPDB_API_KEY:
        print("[!] AbuseIPDB API Key not configured. Skipping IP hunting.")
        return None

    print(f"[*] Querying AbuseIPDB reputation for IP: {ip_address}...")
    url = f"https://api.abuseipdb.com/api/v2/check?ipAddress={ip_address}&maxAgeInDays=90"
    req = urllib.request.Request(url)
    req.add_header("Key", ABUSEIPDB_API_KEY)
    req.add_header("Accept", "application/json")

    try:
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode())
            abuse_score = data['data'].get('abuseConfidenceScore', 0)
            total_reports = data['data'].get('totalReports', 0)
            print(f"[+] AbuseIPDB Confidence Score: {abuse_score}% (Reports: {total_reports})")
            return data['data']
    except urllib.error.HTTPError as e:
        print(f"[-] Error querying AbuseIPDB: {e.reason}")
        return None

def main():
    print_banner()
    if len(sys.argv) < 3:
        print("Usage: python3 threat_hunter.py <hash|ip> <value>")
        sys.exit(1)

    query_type = sys.argv[1].lower()
    value = sys.argv[2]

    if query_type == "hash":
        query_virustotal_hash(value)
    elif query_type == "ip":
        query_abuseipdb_ip(value)
    else:
        print("[-] Invalid query type. Use 'hash' or 'ip'.")
        sys.exit(1)

if __name__ == "__main__":
    main()
