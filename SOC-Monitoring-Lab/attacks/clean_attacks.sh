#!/bin/bash
# ==============================================================================
# Enterprise SOC Monitoring Lab - Post-Simulation Cleanup Script
# Purpose: Erases attack remnants, restores host crontab parameters,
#          and cleans test logfiles to maintain pristine environment health.
# ==============================================================================

set -euo pipefail

GREEN='\033[0;32m'
NC='\033[0m'
YELLOW='\033[0;33m'

echo -e "${YELLOW}[*] Restoring environment state, cleaning threat assets...${NC}"

# Remove Dropped Threat Indicators
if [ -f "/tmp/eicar_test_malware.com" ]; then
  rm -f /tmp/eicar_test_malware.com
  echo -e "${GREEN}[+] Dropped EICAR malware signature removed.${NC}"
fi

# Clean persistence / Crontab hacks
if grep -q "malicious_payload.sh" /etc/crontab 2>/dev/null; then
  sed -i '/malicious_payload.sh/d' /etc/crontab
  echo -e "${GREEN}[+] Cron persistence hack purged successfully.${NC}"
fi

# Kill lingering NC listener or sockets
pkill -f "nc -nv" || true

# Purge simulation tracking file
rm -f /tmp/simulated_attacks.log

echo -e "${GREEN}[+] Post-simulation cleanup completed successfully.${NC}"
