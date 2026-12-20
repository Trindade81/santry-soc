# Operação do painel Santry

## Instalação inicial

1. Tire um snapshot do VPS no painel da Contabo e confirme que ele está
   disponível. Valide uma sessão SSH com o usuário administrativo por chave.
2. Coloque o checkout em `/opt/santry`. Instale Node.js 22 (22.18 ou mais novo
   para os testes) e npm no sistema. O serviço e o script de deploy também
   aceitam o runtime em `/opt/santry/runtime/bin`, como no VPS Santry.
3. Prepare o usuário de serviço e uma cópia legível da CA pública. Substitua
   o caminho de origem pelo da instalação Wazuh em uso.

   ```bash
   sudo useradd --system --user-group --home-dir /opt/santry \
     --shell /usr/sbin/nologin santry-dashboard
   sudo chown -R santry-dashboard:santry-dashboard /opt/santry
   sudo install -d -m 0755 /opt/santry/certs
   sudo install -m 0644 /etc/wazuh-indexer/certs/root-ca.pem /opt/santry/certs/wazuh-root-ca.pem
   ```

4. Crie a [conta de leitura](SANTRY-READER.md). Com `sudoedit`, preencha
   `/opt/santry/dashboard/.env.local` e ajuste as permissões para `0600`.
   Use linhas `CHAVE=valor` compatíveis com `EnvironmentFile`. Para o serviço,
   o systemd lê o arquivo e injeta as variáveis no processo.

   | Variável | Valor |
   | --- | --- |
   | `WAZUH_INDEXER_URL` | URL HTTPS com o nome presente no certificado |
   | `WAZUH_INDEXER_USER` | `santry-reader` |
   | `WAZUH_INDEXER_PASSWORD` | Senha mantida no cofre |
   | `WAZUH_INDEXER_CA` | `/opt/santry/certs/wazuh-root-ca.pem` |

5. Instale e valide o serviço.

   ```bash
   cd /opt/santry
   sudo chown santry-dashboard:santry-dashboard dashboard/.env.local
   sudo chmod 0600 dashboard/.env.local
   sudo install -m 0644 deploy/santry-dashboard.service /etc/systemd/system/
   sudo systemctl daemon-reload
   sudo ./deploy.sh
   sudo systemctl enable santry-dashboard.service
   sudo systemctl status santry-dashboard.service
   ss -ltn 'sport = :3000'
   curl --fail --silent --show-error -o /dev/null http://127.0.0.1:3000/
   ```

6. No Fedora, abra um túnel para o usuário e o endereço do VPS em uso.
   O endereço abaixo é ilustrativo.

   ```bash
   ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:3000:127.0.0.1:3000 ghosth@192.0.2.10
   ```

   Abra `http://localhost:3000` e confira **Alertas · 24 h**, **Incidents** e
   **Assets** com dados reais. O HTTP 200 confirma apenas que o painel responde.

## Reinício, logs e recuperação

- Para reiniciar, use `sudo systemctl restart santry-dashboard.service`.
- Para diagnosticar, use `sudo journalctl -u santry-dashboard.service -n 100 --no-pager`.
- Se precisar restaurar, preserve dados novos que deseja manter antes de iniciar
  a recuperação. No painel da Contabo, confirme o VPS e a data do snapshot.
  Após a restauração, valide SSH, Wazuh, serviço e painel pelo túnel.

| Sintoma | O que conferir |
| --- | --- |
| Conexão recusada ou timeout | Estado de `wazuh-indexer`, endereço e escuta do indexer |
| HTTP 401 | Conta e senha de `santry-reader`, seguidas de reinício se o ambiente mudou |
| HTTP 403 | Mapeamento de `santry-reader` para a função de leitura e padrão de índice |
| Erro de certificado | CA disponível para o serviço, nome da URL no certificado, validade e relógio do VPS |
| Painel indisponível pelo túnel | Estado do serviço, escuta no loopback e porta local disponível |

## Fail2Ban

A configuração em `deploy/fail2ban/sshd-santry.local` é para revisão.
Antes de instalar, confirme a porta real do SSH e o backend systemd e mantenha
uma sessão administrativa funcionando. Use `fail2ban-client -t` para validar
a configuração instalada antes de recarregar e `fail2ban-client status sshd`
para verificar o jail. Valide o acesso por chave em uma segunda sessão antes
de alterar a política de login de root.

## Telemetria operacional do painel

O deploy instala `santry-ops.timer`. O coletor roda no VPS do Wazuh Manager e grava
um resumo em `/run/santry-ops/status.json` com acesso de leitura para o grupo do
painel. A coleta consulta o SQLite do SCA com `mode=ro` e executa
`fail2ban-client status sshd` para ler os contadores do jail. O resumo contém
contagens e identificadores de política, sem conteúdo de logs, segredos ou
listas de IPs banidos. O Node continua sob o usuário dedicado sem sudo.

Confira a coleta com `systemctl status santry-ops.timer` e, se necessário,
`sudo journalctl -u santry-ops.service -n 40 --no-pager`. Resumos com mais de
cinco minutos aparecem como indisponíveis no painel. O total do jail segue o
contador do Fail2Ban, sem uma janela fixa de 24 horas.

Serviços alvo e Mapa de exposição usam alertas observados pelo sensor, com porta
e protocolo de destino. O mapa mostra observações, e a topologia mostra o fluxo
documentado de coleta. A cobertura depende do espelhamento em uso.
