# RUNBOOK de operação: Transição 2033

Procedimento operacional derivado do README, dos workflows,
do SLO, do plano de rollback e da resposta a incidentes deste
repositório (ESP-20, registrado em 2026-12-23). Nada aqui
substitui esses documentos; em conflito, eles vencem.

## O que é

Jogo de gestão da transição da reforma tributária brasileira (2027-2033), em pt-BR. Escolha o perfil da empresa : comércio, serviços ou indústria : e atravesse os 14 semestres da transição decidindo, um de cada vez: IBS/CBS dentro ou fora do DAS, reprecificação, fornecedor pelo crédito, adesão ao split payment e destino do caixa. No fim, a pontuação mede margem, caixa e conformidade.

## Subida e verificação local

Comandos documentados no README:

```bash
npm ci
npm run dev      # desenvolvimento
npm test         # 61 testes (Vitest; contagem estática 14/12/2026)
npm run lint     # ESLint
npm run build    # build de produção (dist/)
npm ci --ignore-scripts
npm run dev
```

Antes de publicar: suíte de testes verde, CI verde no HEAD
novo e página publicada conferida como visitante (título,
conteúdo e console sem erro).

## Saúde e monitoramento

Workflows que guardam a operação:
- `canary-trava.yml` (Trava do canário (A49)): push, pull request, manual
- `ci.yml` (CI): push, pull request
- `elevacao-esp.yml` (Elevacao ESP (teclado, formato, lint)): push, pull request, manual
- `mutacao.yml` (Mutação (Stryker)): agendado, manual
- `pages.yml` (Deploy GitHub Pages): push, manual
- `pre-commit.yml` (pre-commit): push, pull request
- `release.yml` (release): push
- `scorecard.yml` (Scorecard): agendado, push
- `secret-scan.yml` (Secret scan (TruffleHog --verify)): agendado, push, pull request, manual
- `socket.yml` (socket): agendado, push, pull request
- `uptime.yml` (Monitoramento (uptime)): agendado, manual
- `zap.yml` (ZAP DAST (baseline)): agendado, push, manual

Alvos do SLO (`docs/SLO.md`):
- de erro mensal de 1% das verificações de uptime (quando há uptime).

Sinal de problema: workflow vermelho no HEAD, página fora do
ar ou conteúdo divergente do publicado. A primeira ação é
confirmar o sintoma na página publicada e no último run do
workflow, sem republicar por cima no escuro.

## Incidente

- 2. Como conter
- 4. Como comunicar

Registrar o incidente com horário, sintoma, causa e correção;
a correção entra na mesma passada, com teste que reprova se o
problema voltar, e a página é conferida de novo ao vivo.

## Rollback

- 1. Identifique a última release/tag boa (GitHub Releases).
- 2. Restaure o artefato dela (Pages: redeploy do commit da tag;
- serviço: imagem/binário da release) sem tocar dado do usuário.
- 4. Registre causa e correção no CHANGELOG antes de nova release.
- Drill: exercitar este roteiro a cada release maior.

Caminho curto: voltar para a última release boa conhecida,
republicar pelo workflow normal, conferir a página ao vivo e
só então corrigir a causa com calma. Nunca forçar histórico
nem apagar release sem registro.

## Contatos

- Bug ou melhoria: templates de issue do GitHub.
- Segurança: SECURITY.md (nunca issue pública com detalhe explorável).
- Reportar uma vulnerabilidade
- Use o reporte privado de vulnerabilidades deste repositório (aba Security →

Mantenedor: Manoel Victor Duarte (conta ManoelVictorD no
GitHub). Vulnerabilidade: seguir o `SECURITY.md` do repo.
A URL do canário de segurança nunca deve ser acessada.
