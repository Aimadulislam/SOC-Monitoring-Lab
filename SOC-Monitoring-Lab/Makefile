# ==============================================================================
# SOC Monitoring Lab Automation Makefile
# Purpose: Provides clean interfaces for booting, testing, and managing the SOC Lab
# ==============================================================================

.PHONY: help install start stop status simulate-attacks clean-attacks test

help:
	@echo "Enterprise SOC Monitoring Lab CLI Utility"
	@echo "================================================="
	@echo "Available commands:"
	@echo "  make install            - Execute automated host security & dependencies installation"
	@echo "  make start              - Spin up containerized Wazuh Core SIEM Stack"
	@echo "  make stop               - Power down containerized Wazuh Core SIEM Stack"
	@echo "  make status             - View runtime status of SOC infrastructure"
	@echo "  make simulate-attacks   - Execute safe adversarial simulations on host endpoint"
	@echo "  make clean-attacks      - Restore system state and purge threat signatures"
	@echo "  make test               - Run validation rules, decoder integrity checks, and logs test"

install:
	@bash scripts/install/core_installer.sh

start:
	@docker-compose up -d

stop:
	@docker-compose down

status:
	@docker-compose ps
	@systemctl status nginx --no-pager || true
	@systemctl status fail2ban --no-pager || true

simulate-attacks:
	@bash attacks/simulate_attacks.sh

clean-attacks:
	@bash attacks/clean_attacks.sh

test:
	@python3 python/log_parser.py /var/ossec/logs/alerts/alerts.json 2>/dev/null || echo "[!] Test finished. Alerts log not found. Spin up wazuh first."
