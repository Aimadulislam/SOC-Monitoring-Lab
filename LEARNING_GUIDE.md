# 🎓 Enterprise SOC Monitoring Lab - Comprehensive Learning Guide

Welcome to the **Enterprise SOC Monitoring Lab (Wazuh Stack)** Learning Guide! This manual is designed to take you from a complete beginner in security monitoring to an advanced Security Operations Center (SOC) engineer or DevSecOps professional.

This lab simulates an enterprise environment monitoring hardened Linux/Windows endpoints, detecting advanced attack vectors (mapped to MITRE ATT&CK), and orchestrating automated Incident Response.

---

## 🗺️ Learning Roadmap Overview

| Stage | Target Audience | Key Takeaways | Primary Focus |
| :--- | :--- | :--- | :--- |
| **1. Beginner** | Entry-Level Analysts, Students | Core SIEM architecture, log shipping, basic dashboard navigation | Understanding logs & alerts, deploying the Docker stack |
| **2. Intermediate** | Security Analysts, Incident Responders | File-by-file blueprint breakdown, simulating attacks, alert analysis | File roles, threat simulation, log tracking |
| **3. Advanced** | Detection Engineers, SOC Leads | Custom decoders, XML rule tuning, Active Response automation, Sysmon configuration | Custom rules, active defenses |
| **4. Expert** | Threat Hunters, DevSecOps Engineers | API-driven Threat Intel hunting, terraform multi-cloud orchestration, production hardening | Custom Python hunting, Cloud deployment, security hardening |

---

# 🟢 Module 1: The Beginner Track (SIEM & Wazuh Foundations)

### 1. What is a SIEM & XDR?
*   **SIEM (Security Information and Event Management)**: A centralized platform that aggregates log data from endpoints, networks, and cloud environments, parses them into readable fields, and uses a correlation engine to trigger security alerts.
*   **XDR (Extended Detection and Response)**: An evolution of SIEM that adds endpoint agent telemetry (FIM, processes, network connections) and **Active Response** capabilities to block threats directly at the host.
*   **Wazuh**: An open-source enterprise-grade SIEM/XDR. It consists of three main components:
    1.  **Wazuh Agent**: A lightweight service installed on endpoints (Windows, Linux, macOS) that collects logs, system state, open ports, and forwards them over secure TLS (Port 1514) to the manager.
    2.  **Wazuh Manager**: The "brain". It receives logs from agents, matches them against regex-based decoders, runs them through XML-based detection rules, and initiates automated active responses (e.g., blocking an IP).
    3.  **Wazuh Indexer (OpenSearch)**: A high-performance database that indexes and stores parsed alert data.
    4.  **Wazuh Dashboard**: An interactive web GUI (Kibana/OpenSearch fork) used by security analysts to search alerts, visualize metrics, and manage configurations.

### 2. The Log-to-Alert Lifecycle
Here is how raw data on an endpoint turns into a visual dashboard notification:
```
[User logs into SSH]  --> Ingested by Wazuh Agent 
                      --> Sent to Wazuh Manager over Port 1514
                      --> Parsed by decoder (regex parses: source IP, username)
                      --> Evaluated by Rule Engine (Matches Rule ID: 100001)
                      --> Indexer saves to JSON (alerts.json)
                      --> Dashboard renders real-time alert (Level 5+)
```

### 3. Deploying Your Lab (Quickstart)
To spin up the entire cluster:
1.  Ensure you have **Docker** and **Docker Compose** installed.
2.  Copy `.env.example` to `.env` and configure strong secrets:
    ```bash
    cp .env.example .env
    ```
3.  Deploy the stack:
    ```bash
    docker-compose up -d
    ```
4.  Navigate to `https://localhost:443` and sign in using the configured credentials.

---

# 🟡 Module 2: The Intermediate Track (Blueprint & Simulation)

This module explains **which file does what** in detailed depth, and shows you how to run threat simulations.

## 📂 File-by-File Technical Directory

### 🚀 Orchestration & Administration
*   **`/SOC-Monitoring-Lab/docker-compose.yml`**: Define the isolated network and launch multi-node containers: `wazuh.indexer`, `wazuh.manager`, and `wazuh.dashboard`. It mounts local configuration folders so updates in your repository take effect instantly.
*   **`/SOC-Monitoring-Lab/.env.example`**: Houses configuration placeholders and API keys (VirusTotal, AbuseIPDB, Slack/Discord webhooks) to secure your environment. Never push real keys to GitHub; instead, copy this file to `.env` locally.
*   **`/SOC-Monitoring-Lab/Makefile`**: Provides quick shortcuts for administration. Beginners can type `make start` or `make stop` to control the environment, or `make clean` to purge simulated log traces.

### ⚙️ System Configurations (`/configs`)
*   **`configs/ossec.conf`**: The master configuration of the Wazuh Manager. It controls global parameters: which ports are listening (1514 for agents, 1515 for registration), File Integrity Monitoring (FIM) directories, mail server configurations, custom active response bindings, and remote log collectors (syslog).
*   **`configs/agent.conf`**: Centralized agent configuration. Instead of logging into dozens of endpoints to update individual configurations, you can define shared operating policies in this file (e.g., "All Windows agents monitor Sysmon; all Linux agents monitor `/var/log/nginx`"). The Manager automatically pushes these policy updates to group agents.
*   **`configs/sysmon_config.xml`**: High-fidelity XML config file for Microsoft Sysmon (System Monitor). It specifies strict rule-filtering to log process creations, registry tweaks, named pipe operations, and raw network sockets on Windows endpoints while suppressing benign background noise.
*   **`configs/suricata_config.yaml`**: The primary configuration for Suricata (Network Intrusion Detection System). It configures packet capture (EVE JSON format), monitors network interfaces, and sets paths to parse signature rules.
*   **`configs/zeek_config.cfg`**: Configures Zeek (formerly Bro), a powerful metadata network analysis tool that translates raw network packets into clean, queryable connection logs, DNS logs, and SSL handshake states.
*   **`configs/osquery.conf`**: Houses query profiles for osquery. This allows you to query operating system configurations (active processes, open ports, loaded kernel modules) via SQL directly from the Wazuh manager interface.
*   **`configs/nginx_hardened.conf`**: Hardened Nginx configuration files enforcing secure reverse-proxy rules. It wraps the Wazuh Dashboard in TLS 1.3, implements HTTP Security Headers (HSTS, CSP, X-Frame-Options), and enforces client request limits to prevent Denial of Service (DoS) attacks.

### 🛡️ Detection & Parsing (`/rules` & `/decoders`)
*   **`rules/local_rules.xml`**: Your custom XML signature file. It contains custom logical rules (IDs `100000 - 100999`) mapping specific log patterns to severities (e.g., matching PowerShell execution, brute force SSH, SQL Injection, and Ransomware file-extensions).
*   **`decoders/local_decoder.xml`**: Standard regex patterns that extract key variable fields from unformatted logs (e.g., separating `source_ip`, `user_name`, and `action` from custom web server logs), allowing the rules engine to execute logical conditions on them.

### 💻 Endpoint Agents (`/agents`)
*   **`agents/windows/windows_installer.ps1`**: A PowerShell script designed to boot endpoints securely. It downloads and installs Microsoft Sysmon, loads the custom `sysmon_config.xml`, installs the Wazuh MSI package, securely registers the agent to the Manager over TLS, and turns on the services.
*   **`agents/linux/linux_installer.sh`**: A shell script automating Linux endpoint enrollment. It updates system packages, installs auditd (Linux audit daemon), establishes hardened auditing rules, downloads the Debian/Ubuntu Wazuh Agent package, registers it, and initiates telemetry reporting.

### ⚔️ Adversary Emulation & Defenses (`/attacks` & `/playbooks`)
*   **`attacks/simulate_attacks.sh`**: Your custom automated adversarial attack suite. It executes scripted mock actions matching MITRE ATT&CK techniques:
    1.  **T1110.001 (Brute Force)**: Floods local SSH authentication sockets.
    2.  **T1204.002 (Malicious File Drop)**: Drops a non-destructive EICAR standard antivirus test signature.
    3.  **T1059.004 (Reverse Shell)**: Invokes highly recognizable interactive bash/netcat command line strings.
    4.  **T1053.005 (Persistence via Cron)**: Registers an unauthorized crontab persistent task.
*   **`attacks/clean_attacks.sh`**: Automates simulated evidence cleanup. Purges test malware traces, deletes active persistence cron entries, and rotates test-environment logs back to zero.
*   **`playbooks/incident_response.md`**: Step-by-step SOP (Standard Operating Procedure) playbooks guiding SOC analysts through the SANS/NIST Incident Response phases (Identification, Containment, Eradication, Recovery) for threats detected inside the lab.

### 🐍 Automation Scripts (`/python`)
*   **`python/threat_hunter.py`**: A python script that consumes logs or hashes, querying open APIs (VirusTotal and AbuseIPDB) to dynamically rate the maliciousness of files and external IPs.
*   **`python/log_parser.py`**: Automatically parses unstructured raw logs and extracts high-fidelity Indicators of Compromise (IOCs) like external IPs, file domains, and processes into clean JSON feeds for threat intelligence ingestion.

### 📊 Visualization & Infrastructure (`/dashboards` & `/terraform`)
*   **`dashboards/soc_summary.json`**: An exportable JSON file loaded into OpenSearch / Wazuh Dashboard. It builds graphs, map visualizations of brute-force IP geographic locations, and monitors triggered Active Responses.
*   **`terraform/main.tf`**: High-availability cloud infrastructure file. Provisions secure VPC networks, firewalls, and VMs (Kali attacker, Ubuntu monitor, Windows endpoint) on major providers like AWS, GCP, or Azure.

---

## 🏃 Test-Drive Your Lab: Executing Threat Simulations

To understand how to use the lab, run your first attack scenario:

1.  **Launch the Host Attacker Simulator**:
    Inside the lab environment, trigger the automated attack suite against your target endpoint:
    ```bash
    ./attacks/simulate_attacks.sh 127.0.0.1
    ```
2.  **Verify Attack Output**:
    The script will execute:
    *   **High Frequency Brute Force** (8 rapid auth attempts logged to syslog).
    *   **Malicious File Drop** (Creates a file at `/tmp/eicar_test_malware.com` with the antivirus test signature).
    *   **Interactive Reverse Shell Execution** (Fires a netcat string `nc -nv 127.0.0.1 4444 -e /bin/sh`).
    *   **Cron Persistence** (Appends an hourly script execution payload to `/etc/crontab`).

3.  **Inspect Parsed SIEM Alerts**:
    Open the Wazuh Dashboard or search the raw alert logs file `/var/ossec/logs/alerts/alerts.json` on the Manager:
    ```bash
    tail -n 100 /var/ossec/logs/alerts/alerts.json | grep -E "100002|100310|100200"
    ```
    You will see high-severity JSON alerts describing the exact MITRE ATT&CK mappings!

---

# 🔴 Module 3: The Advanced Track (Detection Engineering)

Advanced users configure customized rules, write decoders, tune Windows endpoint telemetry, and orchestrate Active Response defenses.

### 1. Writing Custom Decoders (`local_decoder.xml`)
Decoders use Regex patterns to extract valuable security fields from raw strings. Let's look at how a custom decoder parses unstructured log messages:

**Unstructured Raw Log**:
```text
WEB_IDS_ALERT: type="exploit" src="192.168.1.150" dest="10.0.0.5" payload="UNION SELECT ALL FROM accounts;"
```

**Decoder XML Pattern** (`decoders/local_decoder.xml`):
```xml
<decoder name="web_ids">
  <prematch>^WEB_IDS_ALERT:</prematch>
</decoder>

<decoder name="web_ids_fields">
  <parent>web_ids</parent>
  <regex>type="(\w+)" src="(\d+\.\d+\.\d+\.\d+)" dest="(\d+\.\d+\.\d+\.\d+)" payload="([^"]+)"</regex>
  <order>attack_type, srcip, dstip, attack_payload</order>
</decoder>
```
*   **`<prematch>`**: Quickly scans the log line for a keyword (`WEB_IDS_ALERT:`) before spending CPU processing full regex evaluation.
*   **`<regex>`**: Extracts values inside parenthesis `(...)`.
*   **`<order>`**: Maps the extracted regex parenthesis to queryable JSON fields inside the indexer database.

---

### 2. Writing Logic-Based Rules (`local_rules.xml`)
Rules evaluate the extracted fields and trigger alerts with varying severity levels.
Let's inspect how the SSH Brute Force correlation rule works:

```xml
<!-- 1. Match individual authentication failures -->
<rule id="100001" level="5">
  <if_sid>5710</if_sid>
  <match>sshd</match>
  <description>Enterprise: Failed password for SSH login.</description>
  <mitre>
    <id>T1110.001</id>
  </mitre>
  <group>authentication_failed,syslog,</group>
</rule>

<!-- 2. Correlate multiple failures from the SAME IP inside a small window -->
<rule id="100002" level="10" frequency="5" timeframe="120">
  <if_matched_sid>100001</if_matched_sid>
  <same_source_ip />
  <description>Enterprise: High frequency SSH brute-force attack detected.</description>
  <mitre>
    <id>T1110.001</id>
  </mitre>
  <group>authentication_failures,brute_force,gdpr_IV_35.7.d,</group>
</rule>
```
#### Rule Tuning Anatomy:
*   **`level="10"`**: Assigns a high priority. Alert levels range from `0` (ignored) to `15` (critical/immediate threat).
*   **`frequency="5"`**: This rule will not trigger unless the parent rule (`100001`) fires **5 times** in the specified window.
*   **`timeframe="120"`**: The time window (in seconds) in which those 5 failures must occur (2 minutes).
*   **`<same_source_ip />`**: Ensures that the failures are originating from the *same* IP address, preventing alerts from unrelated scattered failures.

---

### 3. Orchestrating Active Response Defense
Active Response allows the Wazuh Manager to execute commands directly on endpoints when specific rules trigger. 

To configure Wazuh to block an IP address automatically for 10 minutes when an SSH Brute Force (`100002`) occurs:

1.  **Define the Response Command** inside `configs/ossec.conf`:
    ```xml
    <command>
      <name>firewall-drop</name>
      <executable>firewall-drop</executable>
      <timeout_allowed>yes</timeout_allowed>
    </command>
    ```
2.  **Bind the Command to the Rule ID**:
    ```xml
    <active-response>
      <command>firewall-drop</command>
      <location>local</location>
      <rules_id>100002</rules_id>
      <timeout>600</timeout> <!-- 600 seconds = 10 minutes -->
    </active-response>
    ```
    *When the brute force script is run, the attacker's IP will immediately be dropped by the local firewall rules!*

---

# ⚗️ Module 4: The Expert Track (Automation, DevSecOps & Cloud)

Expert engineers automate detection pipelines, use API-driven integrations, deploy high-availability infrastructure in public clouds via code, and harden services to compliance standards.

### 1. API-Driven Threat Hunting (`threat_hunter.py`)
In modern enterprise SOCs, writing static rules is not enough. You must automate **Threat Intelligence enrichment**.

This lab provides a Python-based hunting pipeline (`python/threat_hunter.py`) that queries **VirusTotal** and **AbuseIPDB** API endpoints to fetch threat ratings for dropped file hashes and scanning IPs.

#### Running the Threat Hunter Manually:
Ensure your `.env` contains valid credentials, then run:
```bash
# Query file hash reputation on VirusTotal (checks detection votes)
python3 python/threat_hunter.py hash e2bc3d7198a28e831630b91e...

# Query IP threat score on AbuseIPDB (returns abuse confidence index)
python3 python/threat_hunter.py ip 185.220.101.5
```

#### Integrating Python Script into Wazuh Integrator Pipeline:
You can configure Wazuh to automatically trigger the python script whenever a file modified alert is registered. Add this config block to `configs/ossec.conf`:
```xml
<integration>
  <name>custom-threat-intel</name>
  <hook_url>http://localhost:5000/enrich</hook_url>
  <level>10</level>
  <alert_format>json</alert_format>
</integration>
```

---

### 2. Multi-Cloud Infrastructure as Code (`terraform/main.tf`)
For deployment, setting up servers manually is fragile. The `/terraform` folder contains configuration files to provision an entire virtual SOC environment on AWS, GCP, or Azure with one command:
```bash
cd terraform
terraform init
terraform apply -auto-approve
```
#### Security Group Hardening Enforced in main.tf:
*   **External Access**: Open port `443` (Dashboard Access) restricted strictly to your authorized home/office public IP prefix.
*   **Internal Communication**: Port `1514` (Agent log streaming) and `1515` (Agent secure enrollment) open exclusively to VPC subnet ranges.
*   **Management Ports**: SSH Port `22` hardened with security group filters.

---

### 3. Production Hardening Checklist
When taking this configuration from a laboratory environment into corporate production networks, apply these rigorous hardening standards:

1.  **Disable Weak TLS Ciphers**:
    Update `configs/nginx_hardened.conf` to enforce high-strength ciphers and disable TLS 1.0, 1.1, and 1.2:
    ```nginx
    ssl_protocols TLSv1.3;
    ssl_prefer_server_ciphers off;
    ```
2.  **MFA for SIEM Administration**:
    Integrate OpenSearch with SAML/OIDC (e.g., Okta, Azure AD, Ping Identity) to force Multi-Factor Authentication (MFA) before allowing access to the Wazuh Dashboard.
3.  **Active-Response Safeguards**:
    To prevent adversaries from triggering denial of service against critical infrastructure (e.g., spoofing source IPs of core DNS servers or Domain Controllers to force the Active Response to block them), configure **whitelist IP rules** in `/var/ossec/active-response/bin/firewall-drop`:
    ```bash
    # Exclude internal Domain Controllers and Core Router IPs from blocks
    WHITELIST="10.0.0.1 10.0.0.10 10.0.0.11"
    ```

---

## 📚 Summary of Learning Milestones

By walking through this repository, you learn how to:
1.  **Deploy & Administer** a complete secure multi-node SIEM cluster locally using container configurations.
2.  **Configure Telemetry** using high-fidelity Microsoft Sysmon, Auditd, Suricata, and OSQuery configurations to capture complete system behavior.
3.  **Write Custom Detections** by crafting regex decoders and XML rule blocks to map and alert on advanced adversarial techniques.
4.  **Emulate Adversaries** in a controlled manner to test and validate defensive controls.
5.  **Automate Defense Pipelines** using custom Python APIs (VirusTotal/AbuseIPDB), Active Response firewalls, and cloud infrastructure deployments.
