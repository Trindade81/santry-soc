# Status

- Painel v2 integrado em `dashboard/`, com consultas ao Wazuh para alertas,
  incidentes e ativos. Compliance, Topologia e Playbooks seguem sem integração
  com fontes de dados.
- Painel implantado como serviço no VPS e restrito à interface de loopback.
  Threats, Incidents e Assets validados com dados reais pelo túnel SSH.
- Fail2Ban instalado com o jail `sshd` habilitado.
- [INC-0001b](docs/INC-0001b.md) aguarda validação do espelhamento.
