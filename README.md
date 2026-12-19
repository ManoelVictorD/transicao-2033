# Transição 2033

**Jogo de gestão da transição da reforma tributária brasileira (2027–2033), em pt-BR.**
Escolha o perfil da empresa — comércio, serviços ou indústria — e atravesse os 14 semestres
da transição decidindo, um de cada vez: IBS/CBS dentro ou fora do DAS, reprecificação,
fornecedor pelo crédito, adesão ao split payment e destino do caixa. No fim, a pontuação
mede margem, caixa e conformidade.

▶ **Jogar agora:** https://manoelvictord.github.io/transicao-2033/

> **Aviso importante:** este é um jogo de simulação, não consultoria tributária. As alíquotas
> são dados versionados e editáveis (podem mudar por lei ou resolução) e o modelo é
> simplificado de propósito. Para decidir na sua empresa, **confirme com o seu contador**.

## Captura de tela

![Captura de tela da interface do projeto](tests/visual-baselines/desktop.png)

## A dor

A transição é sete anos de decisões caras — e ninguém treina para ela. A escolha do Simples
é semestral e irretratável; a CBS é calculada por fora do preço e obriga a reprecificar tudo;
o split payment tira o imposto do caixa no dia do pagamento; o fornecedor "barato" sem nota
destrói o crédito. Calculadora de CBS/IBS existe aos montes; o que não existia era um lugar
para **errar de mentira** antes de errar de verdade. É esse o buraco que o jogo ocupa.

## Como jogar

1. **Escolha o perfil** — comércio (compra muito insumo, cliente misto), serviços (folha
   pesada, pouco crédito) ou indústria (cadeia longa, cliente quase todo empresa).
2. **A cada semestre** (2027/1 a 2033/2), responda ao acontecimento do semestre e decida:
   - **Regime:** IBS/CBS dentro do DAS (guia única, sem crédito nas compras, cliente empresa
     credita pouco) ou regime regular (débito menos crédito, crédito integral ao cliente PJ).
   - **Reprecificação:** de −5% a +20% — subir protege a margem e custa volume.
   - **Fornecedor:** regime regular (crédito integral), Simples (mais barato, crédito
     parcial) ou sem nota (mais barato ainda, crédito zero e conformidade no chão).
   - **Split payment:** aderir (imposto sai na liquidação, caixa previsível) ou esperar
     (o float do imposto rende — enquanto der).
   - **Caixa:** reserva, investir em processo/sistema (+2% de receita-base para sempre) ou
     distribuir metade do lucro aos sócios.
3. **Veja a prévia** do semestre antes de fechar — receita, tributo líquido, lucro e caixa.
4. **Pontuação final (0–1000):** margem média (400) + caixa e retiradas (350) +
   conformidade (250). Caixa abaixo do limite de crédito encerra a partida: quebrou na
   travessia. Recordes ficam salvos **só no seu aparelho** (sem conta, sem servidor).

## Os dados são editáveis — de propósito

Nenhuma alíquota é número fixo no código. O motor recebe um conjunto de dados versionado
(`src/lib/dados.ts`, com fonte e data) e a aba **Dados & fontes** permite editar CBS/IBS de
cada ano, exportar e importar o JSON. O conjunto padrão (versão 2026-12-12) usa: CBS 2027 de
11,2% (referência do TCU de 11,3% menos 0,1 p.p., LC 214/2025 art. 347 — hipótese de
trabalho, o Senado pode fixar outro valor), IBS de 0,1% em 2027–2028 (art. 344), ICMS/ISS em
90/80/70/60% de 2029 a 2032 e extinção em 2033 (EC 132/2023). A alíquota plena do IVA dual
(~26,5%) é **estimativa**, não número oficial — por isso ela é editável.

## Rodar localmente

Requer Node.js 24.24.0 ou mais novo (patch de segurança vigente).

```bash
npm ci
npm run dev      # desenvolvimento
npm test         # 61 testes (Vitest; contagem estática 14/12/2026)
npm run lint     # ESLint
npm run build    # build de produção (dist/)
```

## Arquitetura

TypeScript + React + Vite + Tailwind CSS; gráfico da travessia em Canvas 2D desenhado à mão
(sem biblioteca de gráficos). O motor (`src/lib/engine.ts`) é puro e determinístico — sem
aleatoriedade, sem rede, valores em centavos inteiros — e recebe os dados da reforma como
parâmetro. Módulos: `dados.ts` (dados versionados e validação), `eventos.ts` (o
acontecimento de cada semestre), `engine.ts` (simulação e pontuação), `storage.ts`
(recordes locais validados), `format.ts` (pt-BR). Detalhes em
[docs/architecture.md](docs/architecture.md).

Fora do escopo, de propósito: multiplayer, emissão real de nota fiscal e qualquer
recomendação tributária para uma empresa concreta.

## Segurança

Jogo 100% local e estático (GitHub Pages): sem back-end, sem conta, sem rastreadores,
nenhuma requisição a terceiros. CSP restritiva via `<meta>`, frame-buster em JS, console do
navegador totalmente silencioso verificado em CI com Chromium real. O CI roda lint, testes,
build, `npm audit`, Gitleaks (com trava de configuração), TruffleHog, Semgrep, CodeQL
(security-extended), Trivy, zizmor, dependency review, SBOM CycloneDX, verificação do
`actions.lock`, Socket.dev, OSSF Scorecard e OWASP ZAP contra o site publicado. Modelo de
ameaça completo em [THREAT-MODEL.md](THREAT-MODEL.md); como reportar uma falha em
[SECURITY.md](SECURITY.md). Cybersecurity é parte do projeto, não enfeite.

## Próximos passos / Roadmap

- Cenários nomeados (ex.: "CBS sobe 2 p.p. em 2030") compartilháveis por link.
- Modo contador: exportar o relatório da partida em PDF para discutir com o contador de verdade.
- Novos eventos conforme a regulamentação sair (split obrigatório, apuração assistida).

## Licença

MIT — veja [LICENSE](LICENSE).

- **Canary token (A49):** tripwire de detecção — https://canarytokens.com/about/5a8ef4eowm4ohcsg7rr0ogq93/submit.aspx — se alguém acessar essa URL, um alerta vai para o e-mail de monitoramento do mantenedor.


Matriz de camadas de testes (baseline A65): [docs/MATRIZ-TESTES.md](docs/MATRIZ-TESTES.md).

## Como usar

```bash
npm ci --ignore-scripts
npm run dev
```

Testes: rode a suíte do repositório antes de qualquer mudança (comando no `package.json`/CI). Contribuição: veja `CONTRIBUTING.md`.
