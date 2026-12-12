# Resposta a Incidente — Transição 2033

Baseline A26. Jogo estático e local: o incidente típico é dependência comprometida,
site adulterado ou falha reportada por pesquisador.

## 1. Quem age
O mantenedor (Manoel Victor Duarte). Reportes chegam pelo canal privado do GitHub ou
pelo e-mail do SECURITY.md; o alerta da canary (A49) e o monitoramento de uptime abrem
issue automaticamente.

## 2. Como conter
1. Dependência comprometida: fixar a última versão limpa no lockfile, `npm audit`,
   republicar; se o build publicado foi afetado, republicar a partir do commit limpo.
2. Site adulterado: republicar o Pages a partir do `main` verificado (o artefato é
   sempre gerado por CI a partir do código, nunca editado à mão).
3. Segredo vazado (não deveria existir nenhum): revogar/rotacionar primeiro, depois
   limpar o histórico; Gitleaks/TruffleHog confirmam a limpeza.
4. Falha no jogo: corrigir, testar (incluindo o teste adversário) e republicar na
   mesma passada.

## 3. Prazos
Confirmação de reporte em até 7 dias; contenção de site adulterado ou dependência
comprometida no mesmo dia em que for confirmada.

## 4. Como comunicar
Issue pública com o que aconteceu, o impacto (limitado ao navegador, sem dado de
usuário) e a correção — sem expor detalhe explorável antes da correção estar no ar.

## 5. Como registrar (post-mortem)
Entrada no histórico de auditoria do THREAT-MODEL.md com causa raiz e o controle novo
que impede a repetição (a baseline é viva: achado vira item e trava de CI).
