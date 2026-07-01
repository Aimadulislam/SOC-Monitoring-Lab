# 📘 Enterprise Incident Response Playbook

## 1. Malware Infection Incident Response

### I. Identification
- **Trigger**: Wazuh Alert IDs 100800 (VirusTotal detection) or 100310 (Executable dropped in system directory).
- **Verification**:
  1. Access the endpoint through Wazuh active inventory management.
  2. Query running processes via osquery for matching hash or process signatures:
     `SELECT pid, name, path, cmdline FROM processes WHERE on_disk = 1;`
  3. Search VirusTotal for matching process SHA-256 signatures.

### II. Containment
- **Host Isolation**: Isolate the infected endpoint from the wider corporate network:
  `ufw insert 1 deny from any to any` (or via active-response script blocking host).
- **Process Termination**: Kill malicious active process tree:
  `kill -9 <PID>`

### III. Eradication
- Locate and safely purge malicious binaries from system partitions.
- Restore registry and startup locations (Windows run keys or Linux Crontabs).
- Run full system scan utilizing Wazuh Rootcheck engine.

### IV. Recovery
- Redeploy systems from validated pristine offline gold images if rootkits or persistence modifications were extensive.
- Restore backup directories.
- Reset all enterprise credentials associated with the affected systems.

### V. Lessons Learned
- Identify the root cause or attack vector (e.g., phishing email, unpatched vulnerability).
- Update central Wazuh custom rules (`local_rules.xml`) and Sysmon monitoring filters.

---

## 2. SSH Brute Force / Lateral Movement Response

### I. Identification
- **Trigger**: Wazuh Alert ID 100002 / 100011 (High Frequency Brute Force Detected).
- **Verification**: Investigate target log `/var/log/auth.log` or Windows Security Log event 4625. Verify if multiple login requests originate from the same suspicious external IP.

### II. Containment
- **Automated Block**: Wazuh Active Response command `firewall-drop` executes automatically, generating an IP table rule drop for 10 minutes.
- **Manual Isolation**: If the block fails, add an explicit firewall rule drop:
  `iptables -I INPUT -s <Attacker_IP> -j DROP`

### III. Eradication
- Identify and disable any potentially compromised user accounts immediately.
- Enforce secure credential password updates.

### IV. Recovery
- Audit successful logins occurring during or directly after the brute force window.
- Verify if any SSH keys were injected into `/home/<user>/.ssh/authorized_keys`.

### V. Lessons Learned
- Harden host SSH server config (`PermitRootLogin no`, enforce MFA/public-key auth only).
- Verify IP addresses against threat databases (AbuseIPDB).
