# Conta de leitura do indexer

1. No Wazuh Dashboard, abra **Indexer management → Users and data access → Roles**.
   Crie a função `santry-alerts-read` com `cluster_composite_ops_ro` e conceda
   `read` somente para o padrão de índice `wazuh-alerts-*`. Deixe as permissões
   de tenant vazias.
2. Em **Internal users**, crie `santry-reader` com uma senha gerada e guardada
   no cofre. Em **Mapped users**, associe esse usuário à função criada. O painel
   consulta diretamente o indexer e só precisa dessa função.
3. No VPS, configure a conta conforme o [runbook de operação](SANTRY-OPERATIONS.md).
   Use o nome de host presente no certificado e a CA correspondente. Garanta
   que o usuário de serviço consiga ler a CA.
4. Valide o acesso com uma busca mínima. O curl solicita a senha no terminal.

   ```bash
   INDEXER_URL=https://localhost:9200
   INDEXER_CA=/opt/santry/certs/wazuh-root-ca.pem
   curl --fail-with-body --cacert "$INDEXER_CA" --user santry-reader \
     -H 'Content-Type: application/json' --data '{"size":0,"track_total_hits":true}' \
     "$INDEXER_URL/wazuh-alerts-*/_search"
   ```

[Documentação de usuários e funções do Wazuh](https://documentation.wazuh.com/current/user-manual/user-administration/rbac.html)
