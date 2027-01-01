# Revisão de desenho contra requisitos de segurança, Transição 2033

Registro de 2027-01-01, prática PW.2 do NIST SSDF 1.1 (A204, ESP-12).
Quem revisou não desenhou o motor: a conferência foi feita contra o
código do HEAD base, com a cadeia de ferramentas do CI como processo
automatizado instanciado (ESLint, tsc, vitest, CodeQL e gitleaks).

Requisitos conferidos no desenho do jogo: jogada vinda da interface é
entrada não confiável e só entra por validarDecisoes, que recusa
regime, repreço, fornecedor, split, caixa e evento fora do catálogo;
estado salvo no navegador é relido com a mesma validação, nunca aceito
como verdade; alíquota é dado versionado exibido com aviso de que o
jogo não é consultoria; nenhum campo pede CPF, senha ou dado da
empresa real. Modelo de risco: o dano plausível é o jogador tratar a
simulação como decisão fiscal, e o desenho responde com aviso na tela
inicial e fonte datada das alíquotas.

Achados: nenhum desvio entre desenho e requisito nesta revisão. A
ramificação de recusa por fornecedor desconhecido dependia de exceção
capturada; ficou provada em teste na mesma passada, sem mudar o
desenho. Mudança relevante futura no motor exige nova revisão
registrada aqui antes da entrega.
