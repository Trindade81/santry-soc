# Changelog

## Unreleased

- Integrated the v2 Wazuh dashboard with loopback-only access and mocked indexer tests.
- Added deployment assets, systemd service, Fail2Ban configuration, and operations and reader runbooks.
- Documented the evidence and pending validation for INC-0001b.
- Deployed the dashboard, verified its three live views over SSH, and enabled the Fail2Ban SSH jail.

## 2026-12-16 — v0.2: agents, sensor and SSH detection validated
- Wazuh agent 4.14.11 enrolled on the Fedora workstation (agent 001) and on the Raspberry Pi sensor (agent 002), both reporting to the cloud manager over Tailscale
- Suricata 7.0.10 running on the sensor (passive, capturing on eth0); its `eve.json` alerts reach the Wazuh manager through the agent
- Firewall verified: ports 443, 1514 and 1515 are allowed only on the Tailscale interface
- Controlled SSH failures validated end to end: non-existent user (rule 5710) and wrong password for a real account (rule 5760) — see INC-0002
- Finding: password authentication is still enabled on the sensor; disabling it is the next hardening step
- Next: disable password authentication on the sensor, configure the switch mirror for the sensor (INC-0001b)

## 2026-12-13 — v0.2 kickoff: cloud SIEM
- Provisioned a cloud VPS (Contabo Cloud VPS 8: 8 vCPU, 24 GB RAM, EU region) running Ubuntu 24.04 LTS
- Hardening: non-root sudo user; SSH key-only (root login and password authentication disabled); UFW default-deny inbound with only SSH exposed; timezone set to UTC with NTP sync
- Tailscale mesh VPN between the VPS and the analyst workstation
- Wazuh 4.14 all-in-one (manager, indexer, dashboard) installed; dashboard and agent ports (443, 1514, 1515) reachable only over Tailscale
- Snapshots taken: `base-hardening`, `wazuh-installed`
- Next: enrol agents (Fedora workstation, Raspberry Pi Suricata sensor); write INC-0002 from real SSH brute-force attempts against the VPS
