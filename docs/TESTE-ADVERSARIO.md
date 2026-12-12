# Teste adversário — Transição 2033

Baseline A21/A46. Vetores exercitados em `tests/adversarial.test.ts`,
`tests/engine.test.ts`, `tests/dados.test.ts` e `tests/storage.test.ts`.

## 1. Entrada malformada (A9/A10)
- Decisões com NaN, repreço fora da faixa, regime/fornecedor inexistentes: rejeitadas.
- JSON de dados com ano errado, alíquota negativa/infinita, split fora do intervalo:
  rejeitado sem alterar o conjunto vigente.
- Importação de JSON que nem parseia: mensagem clara, nada muda.

## 2. Ordem de operações (máquina de estados)
- Fechar semestre de partida encerrada: o motor lança erro, a interface nem oferece.
- Prévia não muta o estado (teste de imutabilidade por serialização).

## 3. Dinheiro (nunca some, nunca NaN)
- Fuzz de 300 partidas completas com decisões aleatórias (semente fixa, reproduzível):
  caixa sempre inteiro e finito, conformidade em 0–100, pontuação em 0–1000.
- Dados extremos (CBS/IBS em 60%) levam à quebra sem gerar NaN; alíquotas zeradas
  mantêm a partida estável por 14 semestres.

## 4. Persistência hostil (recorde editado à mão)
- `localStorage` com lixo, objeto em vez de lista, pontos acima do teto, data inválida
  e nome com marcação: registros inválidos descartados, válidos preservados.
- Nome do recorde renderiza como texto (React escapa) e tem teto de 40 caracteres.

## 5. XSS / injeção (A3/A10)
- Sem `dangerouslySetInnerHTML`/`innerHTML`/`eval` no código; CSP `script-src 'self'`.
- Sem requisição a terceiros: nada para injetar nem exfiltrar.

## 6. Conteúdo (o jogo ensina certo?)
- Crédito só existe no regime regular; fornecedor sem nota zera o crédito e derruba a
  conformidade; split só vale a partir do semestre definido nos dados; alíquota editada
  muda o tributo (prova de que é dado, não código).
- Aviso "confirme com o seu contador" presente na tela (teste de interface) e no README.

## 7. Correções aplicadas durante o teste (regra 23)
Registradas no log do lote de publicação, na mesma passada em que foram encontradas.
