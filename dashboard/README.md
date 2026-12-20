# Santry SOC — painel

O painel consulta o Wazuh para exibir alertas recentes (nível 3+), incidentes
agrupados (nível 10+) e agentes que enviaram eventos nas últimas 24 horas.
Compliance, Topologia e Playbooks ainda aguardam fontes de dados.

## Teste e build

Com Node.js 22.18 ou mais novo e npm:

```bash
npm ci
npm test
npm run build
npm start
```

O painel escuta em `127.0.0.1:3000`. Os testes simulam o indexer e cobrem
sucesso, HTTP 401 e indisponibilidade. Para configurar o ambiente e consultar
dados reais, siga o [runbook de operação](../docs/SANTRY-OPERATIONS.md).

O painel usa o template Build Index sob a [licença fornecida](LICENSE.md).
