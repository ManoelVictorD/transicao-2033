# SLO e recuperação — Transição 2033

- **Objetivo:** demonstração/serviço disponível e íntegro; orçamento
  de erro mensal de 1% das verificações de uptime (quando há uptime).
- **Detecção:** workflow de uptime/console do CI; falha abre alerta e
  só fecha com recuperação verificada, nunca por silêncio.
- **Recuperação:** rollback pela release anterior (docs/ROLLBACK.md);
  dado local do usuário não é tocado pela recuperação.
- **Revisão:** SLO e orçamento revistos a cada rotação de especialistas.

## Ensaio de recuperação de desastre (DiRT), decisão de 2027-01-01

Prática da A204, ESP-10. Este repositório entrega jogo estático no
GitHub Pages: zero processo residente próprio, zero banco, partida
guardada só no navegador de quem joga. Interromper o Pages não causa
dano relevante a terceiro e não há componente, dependência ou local
próprio para derrubar em ensaio; ensaio DiRT aqui seria teatro sobre
infraestrutura de outra empresa. Decisão: N/A por superfície
inexistente, com números: 0 servidores, 0 filas, 0 dados de jogador
fora do aparelho. Gatilho que reabre a prática: nascer placar online,
conta de jogador ou API de partida, aí o ensaio periódico com regras
de engajamento e critério de parada entra neste arquivo antes do
lançamento. Recuperação da vitrine segue o rollback de docs/ROLLBACK.md.
