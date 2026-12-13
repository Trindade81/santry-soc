# Changelog

## 2026-12-13 — v0.2 kickoff: cloud SIEM
- Provisioned a cloud VPS (Contabo Cloud VPS 8: 8 vCPU, 24 GB RAM, EU region) running Ubuntu 24.04 LTS
- Hardening: non-root sudo user; SSH key-only (root login and password authentication disabled); UFW default-deny inbound with only SSH exposed; timezone set to UTC with NTP sync
- Tailscale mesh VPN between the VPS and the analyst workstation
- Wazuh 4.14 all-in-one (manager, indexer, dashboard) installed; dashboard and agent ports (443, 1514, 1515) reachable only over Tailscale
- Snapshots taken: `base-hardening`, `wazuh-installed`
- Next: enrol agents (Fedora workstation, Raspberry Pi Suricata sensor); write INC-0002 from real SSH brute-force attempts against the VPS
