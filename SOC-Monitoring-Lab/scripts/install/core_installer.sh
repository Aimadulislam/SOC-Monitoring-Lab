#!/bin/bash
# ==============================================================================
# Enterprise SOC Monitoring Lab - Debian/Ubuntu Core Automated Installer
# Supported OS: Ubuntu 20.04 / 22.04 LTS
# Purpose: Installs dependencies, updates systems, configures firewall, SSL and Wazuh Core.
# ==============================================================================

set -euo pipefail

# Text Formatting
INFO='\033[0;34m[INFO]\033[0m'
SUCCESS='\033[0;32m[SUCCESS]\033[0m'
ERROR='\033[0;31m[ERROR]\033[0m'

echo -e "${INFO} Starting Automated SOC Monitoring Lab Installation..."

# Check Root Privileges
if [ "$EUID" -ne 0 ]; then
  echo -e "${ERROR} Please run as root (sudo)."
  exit 1
fi

# Update Packages and Install Essential Dependencies
echo -e "${INFO} Updating package sources and upgrading packages..."
apt-get update && apt-get upgrade -y

echo -e "${INFO} Installing system dependencies..."
apt-get install -y \
  apt-transport-https \
  ca-certificates \
  curl \
  gnupg \
  lsb-release \
  software-properties-common \
  git \
  wget \
  ufw \
  fail2ban \
  nginx \
  openssl

# Firewall Configuration (Hardening)
echo -e "${INFO} Configuring system firewall (UFW)..."
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp comment 'SSH Port'
ufw allow 443/tcp comment 'Nginx HTTPS Port'
ufw allow 1514/tcp comment 'Wazuh Agent Connection'
ufw allow 1515/tcp comment 'Wazuh Agent Enrollment'
ufw allow 514/udp comment 'Syslog'
ufw --force enable
echo -e "${SUCCESS} Firewall successfully configured and hardened."

# Hardening SSH Server
echo -e "${INFO} Injecting security hardening measures for SSH..."
sed -i 's/#PermitRootLogin yes/PermitRootLogin no/g' /etc/ssh/sshd_config
sed -i 's/PermitRootLogin yes/PermitRootLogin no/g' /etc/ssh/sshd_config
sed -i 's/#MaxAuthTries 6/MaxAuthTries 3/g' /etc/ssh/sshd_config
systemctl restart sshd

# Configure Fail2Ban
echo -e "${INFO} Configuring Fail2Ban brute-force protection..."
cat <<EOF > /etc/fail2ban/jail.local
[DEFAULT]
bantime = 1h
findtime = 10m
maxretry = 3

[sshd]
enabled = true
port = ssh
filter = sshd
logpath = /var/log/auth.log
backend = %(sshd_backend)s
EOF
systemctl restart fail2ban

# Configure Nginx SSL Certificates
echo -e "${INFO} Generating self-signed TLS certificates for secure management..."
mkdir -p /etc/nginx/ssl
openssl req -x509 -nodes -days 365 -newkey rsa:4096 \
  -keyout /etc/nginx/ssl/wazuh.key \
  -out /etc/nginx/ssl/wazuh.crt \
  -subj "/C=US/ST=State/L=City/O=Enterprise SOC/OU=SecOps/CN=localhost"

# Build hardened Nginx Proxy Config
echo -e "${INFO} Hardening Nginx configurations..."
cat <<EOF > /etc/nginx/sites-available/wazuh
server {
    listen 443 ssl http2;
    server_name _;

    ssl_certificate /etc/nginx/ssl/wazuh.crt;
    ssl_certificate_key /etc/nginx/ssl/wazuh.key;

    # Strong SSL parameters
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers on;
    ssl_ciphers 'ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384';

    # Content Security Policies
    add_header X-Frame-Options "SAMEORIGIN";
    add_header X-Content-Type-Options "nosniff";
    add_header X-XSS-Protection "1; mode=block";

    location / {
        proxy_pass https://127.0.0.1:3443;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 90;
    }
}
EOF

ln -sf /etc/nginx/sites-available/wazuh /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
systemctl restart nginx

# Install Docker & Docker Compose for Containerized Wazuh Stack Setup
if ! command -v docker &> /dev/null; then
    echo -e "${INFO} Installing Docker..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sh get-docker.sh
    rm get-docker.sh
fi

echo -e "${SUCCESS} Automated Core Installer complete. Ready to boot Docker-Compose cluster."
