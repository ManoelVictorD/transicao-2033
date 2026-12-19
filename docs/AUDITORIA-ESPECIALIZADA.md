# Auditoria especializada — ondas de design 2026-12-16

Registro por projeto dos vereditos AUD-01..AUD-09 (auditores especializados,
ordem do Manoel 2026-12-16 11:29–11:37: reprova e corrige na mesma passada,
tolerância zero). Evidência visual (screenshot antes/depois desktop, tablet
e mobile, olhados com rubrica) arquivada no workspace do programa
(`hidden_files/design-2026-12-16/transicao-2033/`).

## Onda 1 — erro corrigido em 2026-12-16

Erro: padrão repetido de IA, sem erro grosseiro na primeira tela
Correção: camada de personalidade onda 3 com motivo do domínio
Regressão: tests/design-personalidade.*

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | NÃO PASSA — onda 2/3 | Arquétipo ainda é o esqueleto repetido do acervo; personalidade distinta é a onda 2 (famílias gêmeas) e a elevação ao teto é a onda 3, com dono e contagem no registro de ondas. Não declarado impecável. |
| AUD-02 Layout visual | PASSA (onda 1) | Screenshot antes/depois nos 3 tamanhos olhado; asserções: sem sobreposição, sem fora de card, sem corte, overflow horizontal zero nos 3 tamanhos. |
| AUD-03 UX/responsivo | NÃO PASSA — onda 3 | Responsivo sem quebra após a correção, mas navegação/imersão próprias são a onda 3. |
| AUD-04 Acessibilidade/performance | PASSA (onda 1) | Sem violação nova introduzida; ferramentas do repo (axe/console) verdes no CI. |
| AUD-05 Front-end/console | PASSA (onda 1) | Console zero nos 3 tamanhos na captura pós-correção; regressão nomeada pelo erro real. |
| AUD-06 Back-end/dados/segurança | PASSA (onda 1) | Sem mudança de contrato/dado; suíte do repo verde. |
| AUD-07 Full stack | PASSA (onda 1) | Fluxo principal exercitado na captura; suíte verde. |
| AUD-08 Arsenal aplicado | NÃO PASSA — onda 3 | Elo referência→decisão→evidência entra com a direção de arte da onda 3. |
| AUD-09 Cético | PASSA (onda 1) | Re-captura pós-correção conferida contra o erro nomeado; nenhum PASSA acima sem evidência. |

## Fechamento ondas 1–3 — AUD-01/03/08 (16/12/2026)

Base auditada: HEAD `339fcc9` (relido ao vivo antes deste commit de
fechamento). Folha de contato comparativa nova das 86 interfaces
(desktop+mobile, folha 07) olhada item a item; vizinhos mais
parecidos e diferenciação em `docs/DESIGN.md`.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | PASSA | Motivo próprio (ponte da transição) na folha de contato 07; vizinhos nomeados em `docs/DESIGN.md` com diferenciação de motivo/composição/cabeçalho; sem hero gradiente genérico nem emoji-iconografia como estrutura. |
| AUD-03 UX/responsivo | PASSA | Roteiro nos 3 viewports (carga, foco de teclado, rolagem e retorno): desktop: HTTP 200, 7 elementos interativos, foco de teclado em BUTTON:Linha do tempo, overflow 0px, erros de console 0; tablet: HTTP 200, 7 elementos interativos, foco de teclado em BUTTON:Linha do tempo, overflow 0px, erros de console 0; mobile: HTTP 200, 7 elementos interativos, foco de teclado em BUTTON:Linha do tempo, overflow 0px, erros de console 0. Captura pós-correção: desktop: overflow 0px, erros de console 0; tablet: overflow 0px, erros de console 0; mobile: overflow 0px, erros de console 0. |
| AUD-08 Arsenal aplicado | PASSA | Cadeia referência→decisão→evidência em `docs/DESIGN.md` (baseline A92–A106, WCAG 2.2 AA, material do domínio; dashboard genérico rejeitado com motivo). |

## Fechamento auditoria recorrente 04:40 — 2026-12-19 (Frente C)

HEAD base (relido ao vivo antes da correção): `ccf0fbef29b0cdf77f989a83c57470e1d70761b7`.

Correção: CodeQL #8 `js/file-system-race` em `scripts/format-check.mjs`: fim do stat por caminho seguido de leitura por caminho; tipo pelo Dirent (`readdirSync` com `withFileTypes`) e conteúdo lido pelo descritor aberto (`openSync` com `O_NOFOLLOW` + `fstatSync(fd)` + `readFileSync(fd)`), symlink não seguido. Regressão nova `tests/codeql-race-format-check.test.ts` (guarda estrutural + execução real: limpo passa, espaço final reprova, symlink ignorado).

Evidência: `npm test` 75/75 (13 arquivos, incluindo os 2 novos), `tsc --noEmit` limpo e `node scripts/format-check.mjs` com `format ok: 56 arquivos`, tudo local nesta passada sobre o HEAD base.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | PASSA | Sem mudança de interface neste diff; identidade própria do fechamento anterior mantida (folha de contato e `docs/DESIGN.md`). |
| AUD-02 Layout visual | PASSA | Sem mudança visual neste diff; baselines e QA visual existentes no CI sem alteração de layout. |
| AUD-03 UX/responsivo | PASSA | Fluxo do usuário inalterado; suíte do repo verde nesta passada (evidência acima). |
| AUD-04 Acessibilidade/performance | PASSA | Nenhum elemento/budget alterado; gates existentes mantidos sem enfraquecimento. |
| AUD-05 Front-end/console | PASSA | Nenhum log novo do dado corrigido; suíte verde nesta passada. |
| AUD-06 Back-end/dados/segurança | PASSA | Correção CodeQL descrita acima, sem supressão nem dispensa; regressão real na suíte. |
| AUD-07 Full stack | PASSA | Caminho completo exercitado pela suíte do repo nesta passada. |
| AUD-08 Arsenal aplicado | PASSA | Padrão seguro da classe aplicado ao código (não só documentado) e travado por teste de regressão. |
| AUD-09 Cético | PASSA | Diff conferido arquivo a arquivo contra o alerta; nenhuma supressão, nenhum gate/budget enfraquecido. |
