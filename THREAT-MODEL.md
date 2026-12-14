# Modelo de ameaça — Transição 2033

Categoria: **jogo single-player local / site estático** — baseline de segurança seção 1
(A1–A51) + seção 3. Sem back-end, sem conta, sem dado de usuário; recordes e nada mais
ficam no `localStorage` do navegador.

## 1. O que o jogo é — e o que ele não é

É um simulador educacional da transição da reforma tributária (2027–2033). **Não é**
consultoria tributária, não emite nota, não apura imposto de empresa real e não promete
conformidade. O aviso "confirme com o seu contador" aparece na tela e no README; as
alíquotas são dados versionados e editáveis, com fonte e data.

## 2. Ativos (o que precisa ser protegido)

1. **Integridade do conteúdo** — um número errado ensina a decisão errada.
2. **O navegador de quem joga** — nenhum código de terceiros, nenhuma exfiltração.
3. **A cadeia de suprimentos** — dependências npm e Actions do CI.
4. **Os recordes locais** — sem dado pessoal, mas não devem quebrar o jogo se adulterados.
5. **A reputação do mantenedor** — site publicado com o nome dele.

## 3. Atores de ameaça

- Autor de pacote malicioso (typosquat, versão comprometida) mirando o build.
- Atacante de cadeia de CI (Action comprometida, workflow injetado).
- Página maliciosa tentando embutir o jogo em iframe (clickjacking).
- O próprio jogador adulterando `localStorage`/JSON importado (autoataque e robustez).
- Desinformação tributária: dado desatualizado apresentado como regra vigente.

## 4. Vetores e controles

### 4.1 Dado hostil no armazenamento e na importação
Recordes voltam do `localStorage` validados item a item (tipo, faixa, tamanho, data);
registro adulterado é descartado. O JSON de dados importado passa por `validarDados`
(anos exatos 2027–2033, alíquotas 0–60%, fatores 0–1, textos com teto) — fail-closed:
inválido não altera nada. Decisões da interface passam por `validarDecisoes`.

### 4.2 Cálculo ou regra errada (integridade do conteúdo)
Motor puro e determinístico com testes de regra (crédito só no regime regular, fornecedor
sem nota zera crédito e derruba conformidade, alíquota editada muda o tributo) e fuzz de
300 partidas. Alíquotas vivem em dado versionado com fonte; estimativa é rotulada como
estimativa. Aviso do contador em tela e no README.

### 4.3 Framing / clickjacking (A7 + A39)
GitHub Pages não permite header customizado: CSP via `<meta>` **sem** a diretiva de
framing (que só vale por header e sujaria o console) + frame-buster em JS
(`src/main.tsx`). Console totalmente silencioso verificado com Chromium real no CI.

### 4.4 Cadeia de suprimentos (dependências e Actions)
`npm ci` com lockfile versionado, `npm audit` bloqueante, Trivy, Socket.dev
(comportamental), Dependabot (alertas + security updates; PRs revisados à mão, nunca
mergeados automaticamente), dependency review em PRs, SBOM CycloneDX. Actions fixadas por
SHA com `actions.lock` (transitivas incluídas, identidades conferidas ao vivo) e zizmor
auditando os workflows. Sem dependência por URL git/tarball; lockfile conferido contra
versões maliciosas conhecidas (A36).

### 4.5 Segredos no código
O projeto não tem segredo nenhum. Gitleaks com histórico completo + trava de configuração
(A51: `[extend] useDefault = true`, validada antes do scan), TruffleHog com verificação de
validade, secret scanning + push protection do GitHub, pre-commit com Gitleaks.

### 4.6 XSS via conteúdo
React escapa toda renderização; sem `dangerouslySetInnerHTML`, sem `innerHTML`, sem
`eval`. Nome do recorde é texto puro com teto de 40 caracteres. CSP `script-src 'self'`
fecha a porta para script injetado.

### 4.7 DAST do site publicado (A43)
OWASP ZAP baseline contra a URL ao vivo, agendado e após deploy; falha em finding HIGH.

### 4.8 Canary de detecção (A49)
URL canary (tipo web, nunca credencial) plantada no README e neste documento como
tripwire (12/12/2026): https://canarytokens.com/about/5a8ef4eowm4ohcsg7rr0ogq93/submit.aspx — se alguém sondar o repositório, o alerta chega ao e-mail
do mantenedor. A URL nunca é acessada pelo mantenedor nem pelo CI.

## 5. Mapa OWASP Top 10:2025 (A30)

| Item | Aplicação aqui |
|---|---|
| A01 Controle de acesso | N/A — sem conta nem recurso protegido |
| A02 Configuração insegura | CSP restritiva, sem recurso externo, Pages HTTPS |
| A03 Cadeia de suprimentos | Lockfiles, audit, Trivy, Socket, SHA pins, actions.lock, SBOM |
| A04 Falhas criptográficas | N/A — sem dado sensível nem criptografia própria |
| A05 Injeção | React escapando, validação fail-closed de toda entrada |
| A06 Design inseguro | Modelo de ameaça escrito, motor puro testado, fuzz |
| A07 Autenticação | N/A — sem login |
| A08 Integridade de software/dados | CI bloqueante, branch protection, dados validados |
| A09 Log e alerta | Uptime com issue de alerta, canary A49, Scorecard |
| A10 Condições excepcionais | Save/importação corrompidos descartados sem quebrar |

API Top 10:2023: N/A — não há API.

## 6. Itens da baseline que NÃO se aplicam (seção 3)

B1–B13 (back-end/dados): sem servidor, sem banco, sem login, sem pagamento. A20
(timeout/payload), A24 (container), A27 (domínio próprio), A29 (service worker), A31/A37
(Supabase), A33 (descompactação), A38 (acesso remoto), A40/A41 (operador/estação — fora do
repo), A48 (modelo de ML): N/A com o motivo registrado aqui. A46 (fuzzing): coberto pelo
fuzz de partidas em `tests/adversarial.test.ts` (entrada não confiável = decisões, dados
importados e recordes). A7 (headers): compensado com CSP via meta + frame-buster, como a
seção 3 prescreve para Pages.

## 7. Riscos residuais aceitos

- O modelo econômico é simplificado (jogo): quem tomar decisão real a partir dele sem
  contador assume o risco — mitigado pelo aviso permanente e pelos dados editáveis.
- Alertas de postura do OSSF Scorecard (revisão de código, maturidade, fuzzing OSS-Fuzz,
  badge CII) podem ficar abertos: não são vulnerabilidades e são registrados, não
  dispensados em silêncio.
- PRs do Dependabot ficam abertos até revisão manual (decisão do mantenedor): as versões
  atuais não estão em fim de vida e `npm audit` está limpo.

## 8. Plano de resposta a incidente (A26)

Ver [docs/INCIDENT-RESPONSE.md](docs/INCIDENT-RESPONSE.md).

## 9. Exceções registradas

Nenhuma. Nenhum item obrigatório da baseline está em NÃO PASSA neste repositório.

## 10. Histórico de auditoria

- 2026-12-12 — publicação inicial com auditoria item a item da baseline (A1–A51 + seção 3)
  registrada no log do lote.

## Cobertura por catálogo de ameaças (A57–A64) — 13/12/2026

Fechamento da auditoria integral: cobertura declarada **por catálogo e por
superfície**, nunca absoluta. Catálogos: OWASP Top10 2025/ASVS 5/API 2023/
LLM+Agentic 2026/MCP, MITRE ATT&CK/ATLAS, CWE Top25 2025, NIST CSF2/SSDF/
AI RMF, CIS v8.1, CISA KEV, STRIDE/LINDDUN, SLSA v1.2, LGPD/ANPD.
Superfície deste repo: web.
Nível ASVS (A58): L1 aplicável (estático/sem login). Achado mapeia ASVS+OWASP+CWE.
Evidência automatizada presente: Gitleaks+TruffleHog `--results=verified,unknown` (action injeta `--fail`; repetir a flag quebra o CLI — provado em log 13/12); SBOM CycloneDX em CI; ZAP baseline agendado; uptime horário Pages (A28); console silencioso A39 em CI.
KEV∩inventário (A60): catálogo CISA KEV 2026.12.11 (11/12/2026) × alertas
Dependabot abertos = **0 matches** em 13/12/2026 (alertas abertos: 0).
SLSA (A61): sem release pública binária: N/A registrado (A61); SBOM em CI cobre o inventário. LLM/agente (A59): sem LLM/agente/MCP neste repo: linhas 14–17/36–37 N/A por superfície (A59).
Humano (A63): callback em número conhecido + dupla aprovação para mudança
sensível; voz/vídeo/rosto não autenticam. Resposta (A64): plano em
`INCIDENT-RESPONSE.md`; tabletop simulado registrado em 13/12/2026,
próximo trimestral até 2027-03-13; restore drill onde houver dados
persistentes (ver exceções/gatilhos neste documento, se houver).
Toda vulnerabilidade, ainda que improvável, entra na matriz ou é N/A por
superfície inexistente — probabilidade baixa nunca exclui ameaça.

| # | Ameaça (catálogo) | Aplicação | Prevenção/detecção/teste/evidência ou motivo do N/A |
|---|---|---|---|
| 1 | Broken Access Control/IDOR/BOLA | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 2 | Misconfiguration/headers/CSP | aplicável | controles da baseline + evidência em CI (ver acima) |
| 3 | Supply chain/pacote malicioso | aplicável | controles da baseline + evidência em CI (ver acima) |
| 4 | Injection | N/A | superfície inexistente neste repo (backend/ia/mcp) — nunca por improbabilidade |
| 5 | XSS | aplicável | controles da baseline + evidência em CI (ver acima) |
| 6 | SSRF | N/A | superfície inexistente neste repo (backend/mcp) — nunca por improbabilidade |
| 7 | Auth quebrada/credential stuffing | N/A | superfície inexistente neste repo (auth) — nunca por improbabilidade |
| 8 | Phishing/deepfake IA (humano) | aplicável | controles da baseline + evidência em CI (ver acima) |
| 9 | Segredo vazado | aplicável | controles da baseline + evidência em CI (ver acima) |
| 10 | Crypto fraca/JWT | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 11 | Desserialização/upload/path traversal | aplicável | importação de JSON colado/localStorage é entrada não confiável: teto 100 mil antes do parse, `validarDados` fail-closed e validação item a item (`src/App.tsx`, `src/lib/dados.ts`, `src/lib/storage.ts`); teste: `tests/dados.test.ts`, `tests/storage.test.ts`, fuzz |
| 12 | XXE/zip-slip | N/A | superfície inexistente neste repo (backend/desktop) — nunca por improbabilidade |
| 13 | Rate limit/custo/DoS | N/A | superfície inexistente neste repo (backend/ia/mcp) — nunca por improbabilidade |
| 14 | Prompt injection | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 15 | Excessive agency/tool misuse MCP | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 16 | Tool poisoning/memória/RAG | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 17 | Vazamento prompt/PII em LLM | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 18 | Modelo ML malicioso/pickle | N/A | superfície inexistente neste repo (ia/ml) — nunca por improbabilidade |
| 19 | CI/CD poisoning/PPE | aplicável | controles da baseline + evidência em CI (ver acima) |
| 20 | Conta bot/GitHub roubada | aplicável | controles da baseline + evidência em CI (ver acima) |
| 21 | KEV sem patch | aplicável | controles da baseline + evidência em CI (ver acima) |
| 22 | Container/K8s privilegiado | N/A | superfície inexistente neste repo (docker/k8s) — nunca por improbabilidade |
| 23 | Cloud IAM/rede exposta | N/A | superfície inexistente neste repo (cloud/k8s) — nunca por improbabilidade |
| 24 | IoT credencial/OTA/debug | N/A | superfície inexistente neste repo (iot) — nunca por improbabilidade |
| 25 | Mobile storage/pinning | N/A | superfície inexistente neste repo (mobile) — nunca por improbabilidade |
| 26 | Desktop auto-update/segredo binário | N/A | superfície inexistente neste repo (desktop) — nunca por improbabilidade |
| 27 | Insider/offboarding | aplicável | controles da baseline + evidência em CI (ver acima) |
| 28 | Físico: tela/dispositivo | aplicável | controles da baseline + evidência em CI (ver acima) |
| 29 | Privacidade/LGPD/RIPD | aplicável | recordes locais com nome em localStorage/export-import: minimização (só nome+pontuação, sem envio a servidor), teto de tamanho na leitura; teste: `tests/storage.test.ts` |
| 30 | Webhook replay/pagamento | N/A | superfície inexistente neste repo (pagamento) — nunca por improbabilidade |
| 31 | Race/TOCTOU | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 32 | DNS takeover/email spoof | aplicável | controles da baseline + evidência em CI (ver acima) |
| 33 | Localhost/dev server exposto | aplicável | controles da baseline + evidência em CI (ver acima) |
| 34 | Extensão editor/navegador maliciosa | aplicável | controles da baseline + evidência em CI (ver acima) |
| 35 | Malware que chama LLM/agente atacante | aplicável | controles da baseline + evidência em CI (ver acima) |
| 36 | Data poisoning/backdoor | N/A | superfície inexistente neste repo (ia/ml) — nunca por improbabilidade |
| 37 | Roubo de modelo/inferência | N/A | superfície inexistente neste repo (ia) — nunca por improbabilidade |
| 38 | Backup/ransomware/restore | N/A | superfície inexistente neste repo (backend/dados) — nunca por improbabilidade |
| 39 | Log forjado/ausente | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 40 | Licença/acessibilidade/performance | aplicável | controles da baseline + evidência em CI (ver acima) |
