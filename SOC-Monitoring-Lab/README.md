# Enterprise SOC Monitoring Lab (Wazuh Stack)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Wazuh](https://img.shields.io/badge/Wazuh-4.8.0-blueviolet)](https://wazuh.com)
[![Sysmon](https://img.shields.io/badge/Sysmon-v15.0-orange)](https://docs.microsoft.com/en-us/sysinternals/downloads/sysmon)
[![MITRE ATT&CK](https://img.shields.io/badge/MITRE%20ATT%26CK-v14-red)](https://attack.mitre.org)

An enterprise-grade, fully automated Security Operations Center (SOC) laboratory environment built around the **Wazuh SIEM/XDR** platform. This repository provides a comprehensive blueprint and completely automated execution scripts for deploying, configuring, securing, and testing a fully functional SOC environment.

---

## 🗺️ Architectural Design

```
                                  [ SOC SECURITY ZONE ]
                                +-----------------------+
                                |    Wazuh Dashboard    |
                                |       (Port 443)      |
                                +-----------+-----------+
                                            |
                                            v
+-----------------------+       +-----------------------+       +-----------------------+
|     Wazuh Indexer     |<----->|     Wazuh Manager     |<----->|     Nginx Reverse     |
|   (Ports 9200/9300)   |       |   (Ports 1514/1515)   |       |   Proxy (SSL/Hardened)|
+-----------------------+       +-----------+-----------+       +-----------------------+
                                            ^
                                            |
                         +------------------+------------------+
                         | (Agent Log Shipping over TLS/1514)  |
                         |                                     |
                         v                                     v
             +-----------------------+             +-----------------------+
             |    Windows Endpoint   |             |    Ubuntu Endpoint    |
             |   - Wazuh Agent v4.8  |             |   - Wazuh Agent v4.8  |
             |   - Microsoft Sysmon  |             |   - Linux Auditd      |
             |   - Event Forwarder   |             |   - FIM / Syscheck    |
             |   - Active Response   |             |   - Active Response   |
             +-----------------------+             +-----------------------+
                         ^                                     ^
                         |                                     |
                         +------------------+------------------+
                                            |
                                            | (Attacks Sim / Network Taps)
                                            |
                                 +----------+----------+
                                 |  Kali Linux Attacker|
                                 |  (Nmap, Hydra, NC)  |
                                 +---------------------+
```

The laboratory consists of three primary security zones:
1. **Core Monitoring Cluster**: Wazuh Manager, Wazuh Indexer, and Wazuh Dashboard orchestrating logs, analysis, correlation, and administration.
2. **Hardened Endpoints**: Windows and Ubuntu systems with lightweight, multi-purpose agents gathering telemetry (Sysmon, Event logs, Auditd, FIM, Syscheck).
3. **Attack Sandbox**: A simulated adversarial node (Kali Linux) executing automated test suites against the endpoints to evaluate threat detection coverage.

---

## 📂 Repository Directory Structure

```
SOC-Monitoring-Lab/
├── README.md                  # Comprehensive blueprint and lab documentation
├── LICENSE                    # MIT License open-source guidelines
├── docker-compose.yml         # Self-contained Wazuh cluster Docker environment
├── .env.example               # Environmental variable templates
├── Makefile                   # Utility commands for automated provisioning
│
├── docs/                      # Architectural, setup, and engineering manuals
│   └── architecture/          # Detailed network flow and agent design specs
│
├── scripts/                   # Automated operations scripts
│   ├── install/               # Shell installers for Manager, Indexer, and Dashboard
│   └── active-response/       # Active response scripts (block IP, kill process)
│
├── configs/                   # System configurations
│   ├── ossec.conf             # Standard Wazuh Manager configuration
│   ├── agent.conf             # Centralized agent profile overrides
│   ├── sysmon_config.xml      # Ultra-high fidelity Windows Sysmon telemetry configuration
│   ├── suricata_config.yaml   # Intrusion Detection System rules and variables
│   ├── zeek_config.cfg        # Zeek network analysis and logging config
│   ├── osquery.conf           # OS telemetry queries for runtime states
│   └── nginx_hardened.conf    # SSL-secured Nginx reverse-proxy configuration
│
├── rules/                     # Custom XML Detection rules
│   └── local_rules.xml        # Correlations for brute force, reverse shells, malware
│
├── decoders/                  # Custom decoders for unrecognized log types
│   └── local_decoder.xml      # Decoder regex for network scanners and endpoints
│
├── agents/                    # Automated Endpoint deployment bundles
│   ├── windows/               # PowerShell Sysmon + Wazuh Agent installer
│   └── linux/                 # Bash Auditd + FIM + Wazuh Agent installer
│
├── attacks/                   # Threat simulation files (Adversary Emulation)
│   ├── simulate_attacks.sh    # Scripted attacks mapping to MITRE ATT&CK
│   └── clean_attacks.sh       # Scripted containment and log cleanup
│
├── python/                    # Python-based automation tools
│   ├── threat_hunter.py       # Live hunting engine querying VT and AbuseIPDB APIs
│   └── log_parser.py          # Threat Intelligence extraction from logs
│
├── playbooks/                 # Incident Response standard operating procedures
│   └── incident_response.md   # Containment, Eradication, and Recovery manuals
│
├── dashboards/                # Raw custom dashboard configurations
│   └── soc_summary.json       # Interactive visualizations for security postures
│
└── terraform/                 # Multi-cloud infrastructure blueprints
    └── main.tf                # AWS / GCP / Azure provisioning setups
```

---

## 🚀 Quick Start Deployment

Deploy the entire SOC Monitoring Stack via Docker Compose on your host system:

```bash
# Clone the repository
git clone https://github.com/yourusername/SOC-Monitoring-Lab.git
cd SOC-Monitoring-Lab

# Initialize configuration parameters
cp .env.example .env

# Generate security certificates and start the cluster
docker-compose up -d
```

Access the Wazuh Dashboard at **`https://localhost:443`** using default credentials:
- **Username**: `admin`
- **Password**: `SecretWazuhSecurePassword123!`

---

## 🔒 Security Policy & Hardening

Every component is deployed following rigorous DevSecOps hardening standards:
- **Network Isolation**: Strict firewall rules via `iptables` limiting SSH and API access.
- **Fail2Ban Integration**: Configured on ports `22` and `443` to dynamically block brute-force attempts.
- **TLS 1.3 Encryption**: Enforced across all internal communication channels (Manager-to-Indexer, Agent-to-Manager).
- **Least-Privilege Accounts**: System services run under non-root service credentials.

---

## 📜 License
Distributed under the **MIT License**. See `LICENSE` for more information.
