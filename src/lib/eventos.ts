/**
 * eventos.ts — o acontecimento de cada semestre da transição.
 * Cada evento tem duas respostas: uma que protege a conformidade (custa
 * caixa ou tempo) e um atalho (economiza agora, cobra depois). Os textos
 * ensinam o sinal por trás da decisão, em linguagem simples.
 */

export interface OpcaoEvento {
  rotulo: string;
  /** Efeito no caixa, em centavos (negativo = sai). */
  caixaCentavos: number;
  /** Efeito na conformidade (0–100). */
  conformidadeDelta: number;
  /** Efeito permanente na receita-base (fração, ex.: 0.02 = +2%). */
  receitaDelta: number;
  explicacao: string;
}

export interface Evento {
  titulo: string;
  texto: string;
  opcoes: [OpcaoEvento, OpcaoEvento];
}

/** Um evento por semestre: índice 0 = 2027/1 … 13 = 2033/2. */
export const EVENTOS: Evento[] = [
  {
    titulo: 'A primeira nota com CBS',
    texto:
      'Janeiro de 2027: a nota fiscal agora carrega os grupos de IBS e CBS, com CST e cClassTrib. O sistema rejeita nota sem o grupo — e o cliente está esperando na porta.',
    opcoes: [
      {
        rotulo: 'Parar e acertar o cadastro com o contador',
        caixaCentavos: -450_000,
        conformidadeDelta: 6,
        receitaDelta: 0,
        explicacao: 'Cadastro certo no começo evita rejeição em massa depois. Custa um fim de semana e a consultoria.',
      },
      {
        rotulo: 'Emitir como antes e torcer',
        caixaCentavos: 0,
        conformidadeDelta: -8,
        receitaDelta: 0,
        explicacao: 'Nota rejeitada é operação parada — e o histórico de rejeições fica registrado.',
      },
    ],
  },
  {
    titulo: 'Cliente empresa pede crédito',
    texto:
      'Um cliente PJ grande avisa: a partir de agora ele compara fornecedores pelo crédito de IBS/CBS que cada nota transfere. Quem está no DAS transfere só o valor pago no Simples.',
    opcoes: [
      {
        rotulo: 'Mostrar a conta do crédito e negociar preço',
        caixaCentavos: -200_000,
        conformidadeDelta: 3,
        receitaDelta: 0.02,
        explicacao: 'Cliente PJ não compra só preço: compra preço menos crédito. Quem explica a conta, fica.',
      },
      {
        rotulo: 'Ignorar — preço é preço',
        caixaCentavos: 0,
        conformidadeDelta: 0,
        receitaDelta: -0.03,
        explicacao: 'O concorrente no regime regular ficou mais barato para ele sem baixar um real do preço.',
      },
    ],
  },
  {
    titulo: 'A janela do Simples abre',
    texto:
      'Chegou a janela semestral de escolha: IBS e CBS dentro do DAS ou pelo regime regular. A escolha vale por seis meses e é irretratável no período.',
    opcoes: [
      {
        rotulo: 'Simular os dois lados com o mix de clientes',
        caixaCentavos: -300_000,
        conformidadeDelta: 5,
        receitaDelta: 0,
        explicacao: 'A decisão certa depende de quem compra de você e da sua margem — não da menor alíquota no papel.',
      },
      {
        rotulo: 'Deixar como está, sem conta',
        caixaCentavos: 0,
        conformidadeDelta: -4,
        receitaDelta: 0,
        explicacao: 'Sem conta, a escolha é no escuro — e o preço do erro dura o semestre inteiro.',
      },
    ],
  },
  {
    titulo: 'Split payment no seu banco',
    texto:
      'O banco oferece o split payment: na liquidação, a parte do IBS/CBS vai direto para o fisco e você recebe só o líquido. Acaba o "empréstimo" do imposto até o vencimento da guia.',
    opcoes: [
      {
        rotulo: 'Testar com um cliente e medir o caixa',
        caixaCentavos: -250_000,
        conformidadeDelta: 5,
        receitaDelta: 0,
        explicacao: 'Quem mede o rombo do caixa antes, ajusta preço e prazo sem susto.',
      },
      {
        rotulo: 'Esperar virar obrigatório',
        caixaCentavos: 150_000,
        conformidadeDelta: -3,
        receitaDelta: 0,
        explicacao: 'O fôlego do imposto no caixa continua — até o dia em que ele some de uma vez.',
      },
    ],
  },
  {
    titulo: 'Fornecedor novo, preço bom demais',
    texto:
      'Um fornecedor desconhecido oferece 15% abaixo do mercado, "sem burocracia". Sem nota completa, não há crédito — e a cadeia inteira fica exposta.',
    opcoes: [
      {
        rotulo: 'Exigir nota completa ou recusar',
        caixaCentavos: 0,
        conformidadeDelta: 4,
        receitaDelta: 0,
        explicacao: 'Desconto sem crédito e sem rastro costuma sair caro na apuração.',
      },
      {
        rotulo: 'Comprar uma vez, só para testar',
        caixaCentavos: 400_000,
        conformidadeDelta: -10,
        receitaDelta: 0,
        explicacao: 'Uma compra sem nota contamina o crédito do semestre e acende alerta na malha.',
      },
    ],
  },
  {
    titulo: 'O ERP pede atualização',
    texto:
      'O sistema de gestão anuncia o módulo da reforma: apuração assistida, campos novos, integração com o split. A licença de atualização não é barata.',
    opcoes: [
      {
        rotulo: 'Atualizar e treinar a equipe',
        caixaCentavos: -800_000,
        conformidadeDelta: 7,
        receitaDelta: 0.01,
        explicacao: 'Sistema atualizado transforma obrigação em rotina — e a apuração assistida confere por você.',
      },
      {
        rotulo: 'Segurar na planilha mais um ano',
        caixaCentavos: 0,
        conformidadeDelta: -6,
        receitaDelta: 0,
        explicacao: 'Planilha não rejeita nota, mas também não avisa o erro — quem avisa é a fiscalização.',
      },
    ],
  },
  {
    titulo: 'O IBS começa a pesar',
    texto:
      'ICMS e ISS caem para 90% e o IBS assume 10% do caminho. Preço montado com a lógica antiga começa a comer margem sem ninguém perceber.',
    opcoes: [
      {
        rotulo: 'Reprecificar a tabela inteira, item a item',
        caixaCentavos: -350_000,
        conformidadeDelta: 4,
        receitaDelta: 0.02,
        explicacao: 'CBS/IBS são calculados por fora do preço: quem não refaz a conta, vende no prejuízo disfarçado.',
      },
      {
        rotulo: 'Manter os preços e absorver',
        caixaCentavos: -500_000,
        conformidadeDelta: 0,
        receitaDelta: 0,
        explicacao: 'Absorver sem conta é doar margem todo mês, em silêncio.',
      },
    ],
  },
  {
    titulo: 'Fiscalização bate à porta',
    texto:
      'A malha fina cruzou suas notas com as dos fornecedores e achou divergência de crédito. Você tem prazo para responder com documentos.',
    opcoes: [
      {
        rotulo: 'Responder com a trilha completa',
        caixaCentavos: -400_000,
        conformidadeDelta: 6,
        receitaDelta: 0,
        explicacao: 'Quem guarda documento e apuração responde em dias — e sai da malha.',
      },
      {
        rotulo: 'Ganhar tempo e responder depois',
        caixaCentavos: 0,
        conformidadeDelta: -12,
        receitaDelta: 0,
        explicacao: 'Prazo perdido vira multa e o crédito divergente é glosado.',
      },
    ],
  },
  {
    titulo: 'Concorrente baixa o preço',
    texto:
      'Um concorrente que migrou cedo para o regime regular baixou o preço para cliente PJ — ele usa o crédito cheio como arma comercial.',
    opcoes: [
      {
        rotulo: 'Responder com preço líquido de crédito',
        caixaCentavos: -300_000,
        conformidadeDelta: 2,
        receitaDelta: 0.02,
        explicacao: 'Na reforma, preço de vitrine e preço de verdade são números diferentes para quem credita.',
      },
      {
        rotulo: 'Cobrir o desconto na margem',
        caixaCentavos: -700_000,
        conformidadeDelta: 0,
        receitaDelta: 0,
        explicacao: 'Desconto sem estrutura vira prejuízo com nota fiscal.',
      },
    ],
  },
  {
    titulo: 'Contrato antigo, regra nova',
    texto:
      'Contratos de longo prazo foram assinados com tributo embutido no preço. Com IBS/CBS por fora, a cláusula de reajuste virou armadilha para os dois lados.',
    opcoes: [
      {
        rotulo: 'Renegociar a cláusula tributária',
        caixaCentavos: -250_000,
        conformidadeDelta: 4,
        receitaDelta: 0.01,
        explicacao: 'Contrato que separa preço de tributo protege os dois lados na transição.',
      },
      {
        rotulo: 'Deixar o contrato como está',
        caixaCentavos: -450_000,
        conformidadeDelta: -2,
        receitaDelta: 0,
        explicacao: 'A diferença de tributo sai do seu caixa até o fim do contrato.',
      },
    ],
  },
  {
    titulo: 'Revisão dos regimes diferenciados',
    texto:
      'A lei prevê revisão dos tratamentos diferenciados se a alíquota de referência passar do teto. O setor inteiro está recalculando cenários.',
    opcoes: [
      {
        rotulo: 'Rodar cenários com alíquotas editáveis',
        caixaCentavos: -200_000,
        conformidadeDelta: 5,
        receitaDelta: 0,
        explicacao: 'Quem simula com dado editável decide em horas quando a regra muda — não em meses.',
      },
      {
        rotulo: 'Esperar a definição oficial',
        caixaCentavos: 0,
        conformidadeDelta: -3,
        receitaDelta: 0,
        explicacao: 'Esperar é uma decisão — e ela também tem preço quando o prazo aperta.',
      },
    ],
  },
  {
    titulo: 'Equipe nova, processo velho',
    texto:
      'Você contratou gente boa, mas o processo de emissão e conferência ainda é o de 2026. Erro de cClassTrib virou rotina de sexta-feira.',
    opcoes: [
      {
        rotulo: 'Treinar e criar checklist de emissão',
        caixaCentavos: -350_000,
        conformidadeDelta: 6,
        receitaDelta: 0,
        explicacao: 'Conformidade é processo, não sorte: checklist barato evita rejeição cara.',
      },
      {
        rotulo: 'Corrigir caso a caso',
        caixaCentavos: -150_000,
        conformidadeDelta: -5,
        receitaDelta: 0,
        explicacao: 'Apagar incêndio toda semana custa mais que prevenir um.',
      },
    ],
  },
  {
    titulo: 'A reta final do modelo antigo',
    texto:
      'ICMS e ISS em 60%, IBS em 40%. Saldos de crédito do modelo antigo precisam de destino — quem não mapeia, perde o saldo na virada.',
    opcoes: [
      {
        rotulo: 'Mapear saldos e planejar a virada',
        caixaCentavos: -300_000,
        conformidadeDelta: 6,
        receitaDelta: 0.01,
        explicacao: 'Saldo de crédito mapeado vira caixa; saldo esquecido vira história.',
      },
      {
        rotulo: 'Resolver na virada de 2033',
        caixaCentavos: -600_000,
        conformidadeDelta: -4,
        receitaDelta: 0,
        explicacao: 'Na virada, todo mundo resolve ao mesmo tempo — e o prazo não espera.',
      },
    ],
  },
  {
    titulo: 'Modelo novo, integral',
    texto:
      'ICMS e ISS extintos. Só IBS e CBS, crédito amplo, split no caixa. A empresa que atravessou a transição organizada agora colhe a simplicidade.',
    opcoes: [
      {
        rotulo: 'Fechar o ciclo com auditoria interna',
        caixaCentavos: -400_000,
        conformidadeDelta: 8,
        receitaDelta: 0.02,
        explicacao: 'Auditoria de fechamento transforma sete anos de transição em vantagem permanente.',
      },
      {
        rotulo: 'Seguir no piloto automático',
        caixaCentavos: 0,
        conformidadeDelta: -2,
        receitaDelta: 0,
        explicacao: 'O modelo simplificou — mas só para quem acompanhou a travessia.',
      },
    ],
  },
];
