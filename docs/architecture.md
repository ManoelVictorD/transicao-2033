# Arquitetura — Transição 2033

## 1. Visão geral

Jogo web estático e 100% local: TypeScript + React + Vite + Tailwind CSS, publicado no
GitHub Pages. Sem back-end, sem conta, sem rede em tempo de execução. O gráfico da
travessia é Canvas 2D desenhado à mão (`src/GraficoCaixa.tsx`), com
`devicePixelRatio` e redesenho em resize.

## 2. Módulos

| Módulo | Responsabilidade |
|---|---|
| `src/lib/dados.ts` | Dados versionados e editáveis da reforma (alíquotas, cronograma, perfis, fornecedores) + validação fail-closed |
| `src/lib/eventos.ts` | O acontecimento de cada um dos 14 semestres, com 2 respostas explicadas |
| `src/lib/engine.ts` | Motor puro e determinístico: simulação do semestre, quebra, pontuação |
| `src/lib/storage.ts` | Recordes locais validados item a item |
| `src/lib/format.ts` | Formatação pt-BR (reais em centavos, percentuais) |
| `src/App.tsx` | Interface: abas Jogar / Linha do tempo / Dados & fontes / Recordes |
| `src/GraficoCaixa.tsx` | Canvas: barras de lucro do semestre + linha do caixa |
| `scripts/console-check.mjs` | Verificação A39 com Chromium real (console silencioso) |

## 3. Decisões

- **Alíquota é dado, não código.** O motor recebe `DadosReforma` como parâmetro; a aba
  Dados & fontes edita/exporta/importa o conjunto com validação. Quando a regra oficial
  mudar, muda o dado — não o programa.
- **Centavos inteiros** em todo o motor: sem erro de ponto flutuante no caixa.
- **Determinismo total:** sem aleatoriedade na partida; o mesmo perfil com as mesmas
  decisões produz o mesmo resultado (testável, reproduzível).
- **Sem biblioteca de gráficos:** Canvas próprio mantém o bundle enxuto e a identidade
  visual sob controle.
- **Fail-closed em toda entrada:** decisões, JSON importado e recordes são validados;
  inválido é descartado sem quebrar o jogo.

## 4. Economia do jogo (modelo simplificado)

Por semestre: receita = base do perfil × fator acumulado × demanda (elasticidade ao
repreço; no DAS, perda de demanda PJ pelo crédito parcial) × (1 + repreço). Custos:
insumos (com fator de preço do fornecedor), folha e fixos como % da receita. Tributo:
no DAS, alíquota efetiva do perfil sobre a receita; no regime regular, débito de
IBS/CBS menos crédito sobre insumos (fração do fornecedor) mais o legado ICMS/ISS
proporcional ao fator do ano. Split aderido sobe a conformidade e elimina o float;
sem split, o float rende 2% do tributo. Caixa negativo paga 8% de juros no semestre;
abaixo de −R$ 150 mil, a empresa quebra.

## 5. Pontuação

Margem média acumulada (0–400) + caixa final e retiradas (0–350) + conformidade final
(0–250) = 0–1000. Quebra limita o total a 199.

## 6. Segurança

Ver [../THREAT-MODEL.md](../THREAT-MODEL.md). Resumo: CSP restritiva via meta,
frame-buster, zero requisições a terceiros, CI com Gitleaks/TruffleHog/Semgrep/CodeQL/
Trivy/zizmor/Socket/Scorecard/ZAP e console silencioso verificado de verdade.
