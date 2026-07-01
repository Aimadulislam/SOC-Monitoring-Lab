#!/bin/bash
# ==============================================================================
# Enterprise SOC Linux Endpoint Automated Installer (Wazuh Agent + auditd + FIM)
# Supported OS: Ubuntu 18.04/20.04/22.04 LTS, Debian 10/11/12
# ==============================================================================

set -euo pipefail

INFO='\033[0;34m[INFO]\033[0m'
SUCCESS='\033[0;32m[SUCCESS]\033[0m'
ERROR='\033[0;31m[ERROR]\033[0m'

# Hardcoded Defaults - Customized during deployment
WAZUH_MANAGER_IP="${1:-192.168.10.50}"
WAZUH_AUTH_PASS="${2:-SecretWazuhSecurePassword123!}"

echo -e "${INFO} Starting Automated Linux Endpoint SOC Ingestion..."

if [ "$EUID" -ne 0 ]; then
  echo -e "${ERROR} Please run as root (sudo)."
  exit 1
fi

# Install auditd and system packages
echo -e "${INFO} Installing Linux Auditd service..."
apt-get update && apt-get install -y auditd audispd-plugins curl gpg

# Download Wazuh GPG key and register repository
echo -e "${INFO} Registering Wazuh repository package sources..."
curl -s https://packages.wazuh.com/key/GPG-KEY-WAZUH | gpg --no-default-keyring --keyring gnupg-ring:/usr/share/keyrings/wazuh.gpg --import
chmod 644 /usr/share/keyrings/wazuh.gpg
echo "deb [signed-by=/usr/share/keyrings/wazuh.gpg] https://packages.wazuh.com/4.x/apt/ stable main" | tee -a /etc/apt/sources.list.d/wazuh.list
apt-get update

# Install Wazuh Agent
echo -e "${INFO} Installing Wazuh Agent..."
WAZUH_MANAGER="$WAZUH_MANAGER_IP" WAZUH_REGISTRATION_SERVER="$WAZUH_MANAGER_IP" WAZUH_REGISTRATION_PASSWORD="$WAZUH_AUTH_PASS" apt-get install -y wazuh-agent

# Configure Auditd to monitor sensitive system calls
echo -e "${INFO} Deploying advanced system Auditd telemetry profiles..."
cat <<EOF > /etc/audit/rules.d/audit.rules
# First delete all rules
-D

# Increase buffers
-b 8192

# Failure mode (1 = print rate-limiting warnings)
-f 1

# Monitor command executions
-a always,exit -F arch=b64 -S execve -k audit_cmds
-a always,exit -F arch=b32 -S execve -k audit_cmds

# Monitor sensitive file access / modifications
-w /etc/passwd -p wa -k identity_changes
-w /etc/shadow -p wa -k identity_changes
-w /etc/sudoers -p wa -k privilege_escalation
-w /var/log/auth.log -p wa -k security_log_mods
EOF

service auditd restart

# Start and enable Agent
echo -e "${INFO} Registering and starting Wazuh Agent service..."
systemctl daemon-reload
systemctl enable wazuh-agent
systemctl restart wazuh-agent

echo -e "${SUCCESS} Linux SOC Agent successfully registered and active!"
