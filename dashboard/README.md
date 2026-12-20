# Santry SOC

Painel de operações baseado no **Bastion**, template criado por **Build Index**
([buildindex.dev](https://buildindex.dev)). Consulte a [licença do template](LICENSE.md).

Threats, Incidents e Assets consultam o Wazuh Indexer para os alertas, as regras
de nível 10+ e os agentes das últimas 24 horas. O navegador atualiza os dados a
cada 15 segundos. O servidor guarda respostas bem-sucedidas por 10 segundos.

Os módulos com indicação **Sem fonte conectada** exibem a fonte necessária.

## Desenvolvimento

Use Node.js 22.18 ou mais recente.

```bash
npm ci
npm test
npm run build
npm start
```

O painel escuta em `127.0.0.1:3000`. Configure `WAZUH_INDEXER_URL`,
`WAZUH_INDEXER_USER`, `WAZUH_INDEXER_PASSWORD` e `WAZUH_INDEXER_CA` no ambiente
do serviço. Consulte o [runbook de operação](../docs/SANTRY-OPERATIONS.md).
