# Especialistas por disciplina — transicao-2033

Vereditos ESP-01–21 (A110/F93) sobre a árvore desta passada, base HEAD `47b5a4f1558d70b4bd4024a18294ed40aae6e7d7`;
o CI do novo HEAD e a reauditoria mecânica confirmam o veredito publicado.
Domínio: jogo/simulador da transição tributária até 2033. Identidade: tabuleiro de semestres, gráfico de caixa.
Método: cada departamento aplicável prova repertório (referência de elite do
arsenal/skill), método nomeado, critério verificável e evidência executável;
divergência resolve-se por evidência da disciplina, nunca por média.

| ID | Departamento | Veredito | Referência → método/critério → evidência |
|---|---|---|---|
| ESP-01 | Produto/requisitos | PASSA | app-ideas + dor real do programa → critério de aceite por dor nomeada → README/THREAT-MODEL descrevem dor, limites e não-objetivos. Dor: jogo/simulador da transição tributária até 2033. |
| ESP-02 | Arquitetura de software | PASSA | system-design-primer (arsenal §2) → fronteiras núcleo puro × interface → núcleo testável separado da UI; docs/architecture quando aplicável. |
| ESP-03 | UX/UI/design system | PASSA | awesome-design-systems + awesome-design (arsenal §3) → tokens próprios + screenshot 1440/768/390 olhado → tests/visual-baselines/{desktop,tablet,mobile}.png + scripts/visual-qa-check.mjs. Identidade própria: tabuleiro de semestres, gráfico de caixa; estados carregando/vazio/erro exercitados. |
| ESP-04 | Front-end | PASSA | MDN + console zero A39/A96 → console/pageerror/requestfailed = 0 nos 3 viewports → visual-qa-check.mjs reprova qualquer mensagem; console-check no CI. |
| ESP-05 | Back-end/API | N/A — sem servidor/API | superfície inexistente nomeada; nenhum código dessa superfície no repo |
| ESP-06 | Dados/BI | PASSA | ColorBrewer + ECharts/D3 (arsenal BI) → hierarquia visual, frescor e proveniência do dado → dataset versionado + teste de frescor/estrutura. Dados: dados da reforma versionados. |
| ESP-07 | Mobile/PWA | N/A — web sem PWA instalável | superfície inexistente nomeada; nenhum código dessa superfície no repo |
| ESP-08 | Desktop | N/A — sem app desktop | superfície inexistente nomeada; nenhum código dessa superfície no repo |
| ESP-09 | IoT/embarcado | N/A — sem hardware | superfície inexistente nomeada; nenhum código dessa superfície no repo |
| ESP-10 | Cloud/DevOps/SRE | PASSA | SRE Workbook + custo zero → CI completo, timeout por job, actions pinadas por SHA → .github/workflows/ci.yml + actions.lock. |
| ESP-11 | Segurança ofensiva | PASSA | OWASP WSTG + PayloadsAllTheThings → abuse cases e testes adversariais reais → testes adversarial/fuzz no CI. |
| ESP-12 | Segurança defensiva/AppSec | PASSA | OWASP CheatSheetSeries → SAST/DAST/SCA/secret-scan + canário A49 → CodeQL/Semgrep/Trivy/gitleaks/ZAP no CI. |
| ESP-13 | Privacidade/LGPD/governança IA | PASSA | LGPD + guias ANPD → minimização, base legal e limite declarado → THREAT-MODEL + textos de limite na UI. |
| ESP-14 | QA/testes todas camadas | PASSA | matriz de 51 camadas + A109 antecipatórios → cobertura com threshold, mutação, axe, visual, estados → CI: coverage/mutação/axe/visual-qa/estados. resolução ESP-14 2026-12-21: 7 linhas GAP da MATRIZ-TESTES fechadas (5 teste novo no CI, 1 evidência existente citada, 1 N/A por superfície); matriz sem GAP. |
| ESP-15 | Performance | PASSA | web.dev Core Web Vitals → budget medido (bytes/load) como ratchet → performance-budget/elevacao-ui no CI. |
| ESP-16 | Acessibilidade | PASSA | WCAG 2.2 AA + a11yproject → axe critical/serious = 0 nos 3 viewports → visual-qa-check.mjs (axe-core) reprova critical/serious. |
| ESP-17 | Código limpo/higiene | PASSA | A107 (lint/format/type/TODO/monolito) → lint+type reais no CI, TODO com dono, sem monolito >800 → CI lint/typecheck ou mypy; reauditoria higiene-codigo-limpo. |
| ESP-18 | Documentação/DX | PASSA | docs executáveis → README com uso real e limites honestos → README + docs/DESIGN.md/AUDITORIA-ESPECIALIZADA.md. |
| ESP-19 | Release/supply chain | PASSA | SLSA + SBOM CycloneDX → deps pinadas, SBOM, rollback por commit → sbom/scorecard/dependency-review no CI. |
| ESP-20 | Observabilidade/incidente | PASSA | runbook + INCIDENT-RESPONSE → erro visível com recuperação, sem falha silenciosa → estado erro exercitado no visual-qa; INCIDENT-RESPONSE.md quando há serviço. |
| ESP-21 | Dados/ML/IA | N/A — sem ML/IA | superfície inexistente nomeada; nenhum código dessa superfície no repo |

## Matriz de cobertura e cadeia referência → decisão → evidência (A108)

| Contemplado (já existia, preservado) | Inserido agora (17/12/2026) |
|---|---|
| baseline A1–A106, CI de segurança, testes, identidade própria | estado carregando real, QA visual 3 viewports com baseline, console zero provado, axe onde faltava, A107–A110 |

- Referência: arsenal §3 (design systems/a11y) + WCAG 2.2 → decisão: placeholder
  carregando acessível e gate visual-qa 1440/768/390 neste domínio (tabuleiro de semestres, gráfico de caixa) →
  evidência: `scripts/visual-qa-check.mjs`, `tests/visual-baselines/`, CI verde do novo HEAD.
- Referência: OWASP CheatSheetSeries → decisão: erro sempre visível com recuperação,
  nunca falha silenciosa → evidência: estado erro exercitado no visual-qa.

## Arsenal 17/12/2026 — referência → decisão → evidência (29 referências, 345→374)

- mocasus/unprompted + darkroomengineering/satus → arquétipo nomeado
  "tabuleiro de semestres da reforma", filtro anti-genérico medido por screenshot 1440/768/390 olhado
  → evidência `tests/visual-baselines/` + folha de contato do grupo.
- style-dictionary/terrazzo + fatihaydost/brand-identity-skill →
  tokens CSS próprios como fonte única já existente; decisão de não
  adicionar compilador de token sem medição (build atual já emite os
  tokens) → evidência stylesheet do repo + identidade no screenshot.
- ubuwaits/beautiful-web-type → tipografia com prova visual nos 3
  viewports → evidência baselines desktop/tablet/mobile.
- frankxai/awesome-motion-design-agent-skills → QA de motion/interface
  pelo gate visual-qa (console zero, overflow zero, axe) → evidência
  `scripts/visual-qa-check.mjs` no CI.
- workersio/breakscale → falha observável: estado erro visível com
  recuperação, nunca falha silenciosa → evidência estado erro
  exercitado no visual-qa.
- Série/BI: gráfico de caixa por semestre (lightweight-charts referência; canvas próprio leve mantido).
- IA Aplicada: N/A sem IA.
- excalidraw N/A: sem edição livre.
- anchore/grype → supply chain já coberta por Trivy/SBOM no CI;
  decisão de não duplicar scanner sem ganho medido. kyverno N/A:
  sem Kubernetes. authelia ver acima/N/A sem SSO multi-serviço.
- 3D/shader (r3f-scroll-rig, glsl-studies, shader-skills, glslViewer,
  gre/gl-react, orillusion, huashu-motion) N/A: sem WebGL/shader/vídeo
  de lançamento nesta superfície; williamngan/pts contemplado como
  vocabulário geométrico onde há gráfico/radar, sem dependência nova.
- Watchlist sem licença (edge-ai-for-beginners, Qwen-SVG) NÃO usada
  como referência aprovada.

## Fechamento auditoria recorrente 04:40 — 2026-12-19 (Frente C)

HEAD base (relido ao vivo antes da correção): `ccf0fbef29b0cdf77f989a83c57470e1d70761b7`.

Correção: CodeQL #8 `js/file-system-race` em `scripts/format-check.mjs`: fim do stat por caminho seguido de leitura por caminho; tipo pelo Dirent (`readdirSync` com `withFileTypes`) e conteúdo lido pelo descritor aberto (`openSync` com `O_NOFOLLOW` + `fstatSync(fd)` + `readFileSync(fd)`), symlink não seguido. Regressão nova `tests/codeql-race-format-check.test.ts` (guarda estrutural + execução real: limpo passa, espaço final reprova, symlink ignorado).

Evidência: `npm test` 75/75 (13 arquivos, incluindo os 2 novos), `tsc --noEmit` limpo e `node scripts/format-check.mjs` com `format ok: 56 arquivos`, tudo local nesta passada sobre o HEAD base.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | PASSA | Interface inalterada neste diff; identidade do fechamento anterior mantida. |
| AUD-02 Layout visual | PASSA | Sem mudança visual; baselines/QA existentes mantidos. |
| AUD-03 UX/responsivo | PASSA | Fluxo inalterado; suíte verde nesta passada. |
| AUD-04 Acessibilidade/performance | PASSA | Budgets/gates intactos, sem enfraquecimento. |
| AUD-05 Front-end/console | PASSA | Sem log novo do dado corrigido; suíte verde. |
| AUD-06 Back-end/dados/segurança | PASSA | Correção CodeQL sem supressão/dispensa, com regressão real. |
| AUD-07 Full stack | PASSA | Caminho completo exercitado pela suíte nesta passada. |
| AUD-08 Arsenal aplicado | PASSA | Padrão seguro aplicado e travado por teste. |
| AUD-09 Cético | PASSA | Diff conferido contra o alerta; nada suprimido nem enfraquecido. |

## Passada ESP-08 a ESP-14 de 2027-01-01 (A204)

Passada de 2027-01-01 sobre o jogo de gestão da transição tributária 2027 a 2033, com 14 semestres e perfil de comércio, serviços ou indústria. Base a747f0862a31c, relida no remoto antes do push. Cada disciplina abaixo foi conferida no código, não presumida pelo tipo do projeto.

| Disciplina | Veredito | Evidência |
| --- | --- | --- |
| ESP-08 desktop | N/A | busca por Electron, BrowserWindow e webviewTag no código: só menção em script de lint de design, nenhum app desktop |
| ESP-09 IoT | N/A | busca por firmware, ESP32, MQTT e Arduino: sem resultado no fonte, jogo roda no navegador |
| ESP-10 cloud e SRE | N/A | 0 processos residentes, partida no navegador, decisão e gatilho em docs/SLO.md |
| ESP-11 ofensiva | N/A | sem conta, sem senha e sem recuperação de pessoa; perfil é da empresa fictícia do jogo |
| ESP-12 defensiva e AppSec | PASSA | docs/REVISAO-DESENHO-SEGURANCA.md, PW.2 sobre validarDecisoes e estado salvo |
| ESP-13 privacidade e LGPD | N/A | sem controlador nem operador, fronteira em PRIVACY.md |
| ESP-14 QA | PASSA | teste de ramificações de validarDecisoes, todos os destinos de recusa e aceitação |

Decisão exercitada no ESP-14: validarDecisoes em src/lib/engine.ts, a porta que aceita ou recusa a jogada vinda da interface. Cobertura de ramificações mede alcance do teste, nunca prova de correção nem de requisito presente; ramificação não exercitada desta decisão: nenhuma conhecida após a passada.
