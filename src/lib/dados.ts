/**
 * dados.ts — dados versionados e EDITÁVEIS da reforma tributária.
 *
 * Regra da casa (reforma tributária): simuladores informam, não dão
 * consultoria — "confirme com o seu contador". As alíquotas vivem AQUI,
 * como dado versionado com fonte e data, nunca como número fixo espalhado
 * pelo motor do jogo: o motor recebe `DadosReforma` como parâmetro e a
 * interface permite editar/exportar/importar este conjunto (validado).
 *
 * Fontes do conjunto padrão (estudo interno de 2026-12-05, fontes de
 * nov/dez de 2026): EC 132/2023, LC 214/2025, LC 227/2026. CBS 2027:
 * referência do TCU de 11,3% menos 0,1 p.p. = 11,2% (LC 214, art. 347),
 * ainda dependente de resolução do Senado — hipótese de trabalho editável.
 * IBS 2027–2028: 0,1% (art. 344). ICMS/ISS: 90/80/70/60% em 2029–2032 e
 * extinção em 2033. A alíquota plena do IVA dual (~26,5%) é ESTIMATIVA,
 * não número oficial — por isso o jogador pode alterá-la.
 */

export interface AnoTransicao {
  ano: number;
  /** CBS do ano, em % (ex.: 11.2 = 11,2%). */
  cbsPct: number;
  /** IBS do ano, em %. */
  ibsPct: number;
  /** Fração restante de ICMS/ISS (1 = integral, 0 = extinto). */
  legadoFator: number;
  /** Marco do ano, em linguagem simples. */
  marco: string;
}

export interface DadosReforma {
  versao: string;
  atualizadoEm: string;
  fonte: string;
  anos: AnoTransicao[];
  /** Semestre (índice 0 = 2027/1) a partir do qual o split payment está disponível no jogo. */
  splitDesdeSemestre: number;
}

export const DADOS_PADRAO: DadosReforma = {
  versao: '2026-12-12',
  atualizadoEm: '2026-12-12',
  fonte:
    'EC 132/2023; LC 214/2025; LC 227/2026; CBS 2027 = referência TCU 11,3% − 0,1 p.p. (hipótese editável, Senado pode fixar outro valor); IVA dual pleno ~26,5% é estimativa, não número oficial.',
  splitDesdeSemestre: 1, // 2027/2 — disponibilização prevista a partir de ago/2027 (previsão, editável)
  anos: [
    { ano: 2027, cbsPct: 11.2, ibsPct: 0.1, legadoFator: 1, marco: 'CBS passa a ser cobrada; PIS e Cofins extintos; IPI zerado (exceto Zona Franca de Manaus).' },
    { ano: 2028, cbsPct: 11.2, ibsPct: 0.1, legadoFator: 1, marco: 'CBS plena e IBS em 0,1%; ICMS e ISS ainda integrais. Split payment avança no B2B.' },
    { ano: 2029, cbsPct: 10.4, ibsPct: 1.7, legadoFator: 0.9, marco: 'ICMS e ISS caem para 90%; o IBS assume 10% do caminho.' },
    { ano: 2030, cbsPct: 9.8, ibsPct: 3.5, legadoFator: 0.8, marco: 'ICMS e ISS em 80%; IBS em 20% do caminho.' },
    { ano: 2031, cbsPct: 9.4, ibsPct: 5.2, legadoFator: 0.7, marco: 'ICMS e ISS em 70%; IBS em 30%. Revisão dos regimes diferenciados prevista.' },
    { ano: 2032, cbsPct: 9.2, ibsPct: 7.0, legadoFator: 0.6, marco: 'ICMS e ISS em 60%; IBS em 40%. Último ano do modelo antigo.' },
    { ano: 2033, cbsPct: 9.2, ibsPct: 17.3, legadoFator: 0, marco: 'ICMS e ISS extintos: o novo modelo vale integralmente.' },
  ],
};

export type PerfilId = 'comercio' | 'servicos' | 'industria';

export interface Perfil {
  id: PerfilId;
  nome: string;
  descricao: string;
  /** Receita-base por semestre, em centavos. */
  receitaSemestreCentavos: number;
  /** Caixa inicial, em centavos. */
  caixaInicialCentavos: number;
  /** Insumos comprados, % da receita (geram crédito no regime regular). */
  insumoPct: number;
  /** Folha de pagamento, % da receita (NÃO gera crédito). */
  folhaPct: number;
  /** Outros custos fixos, % da receita. */
  fixoPct: number;
  /** Alíquota efetiva do DAS (Simples, IBS/CBS dentro), % da receita. */
  dasPct: number;
  /** Alíquota legada ICMS/ISS cheia do perfil, % da receita. */
  legadoPct: number;
  /** Fração das vendas para outras empresas (cliente PJ valoriza crédito). */
  mixPj: number;
  /** Elasticidade: quanto a demanda cai quando o preço sobe 1%. */
  elasticidade: number;
}

export const PERFIS: Perfil[] = [
  {
    id: 'comercio',
    nome: 'Comércio',
    descricao:
      'Loja que compra mercadoria e revende. Compra muito insumo (crédito amplo ajuda), vende para pessoa física e para empresas.',
    receitaSemestreCentavos: 90_000_000, // R$ 900 mil/semestre
    caixaInicialCentavos: 12_000_000,
    insumoPct: 58,
    folhaPct: 14,
    fixoPct: 12,
    dasPct: 12,
    legadoPct: 6,
    mixPj: 0.35,
    elasticidade: 0.9,
  },
  {
    id: 'servicos',
    nome: 'Serviços',
    descricao:
      'Prestadora cuja maior despesa é gente — e salário não gera crédito de IBS/CBS. É o perfil que a reforma aperta mais.',
    receitaSemestreCentavos: 60_000_000,
    caixaInicialCentavos: 9_000_000,
    insumoPct: 12,
    folhaPct: 52,
    fixoPct: 10,
    dasPct: 16.5,
    legadoPct: 3,
    mixPj: 0.7,
    elasticidade: 0.6,
  },
  {
    id: 'industria',
    nome: 'Indústria',
    descricao:
      'Fábrica que compra matéria-prima, energia e frete — cadeia longa, crédito em cada etapa, cliente quase todo empresa.',
    receitaSemestreCentavos: 140_000_000,
    caixaInicialCentavos: 20_000_000,
    insumoPct: 52,
    folhaPct: 20,
    fixoPct: 11,
    dasPct: 12.5,
    legadoPct: 6,
    mixPj: 0.85,
    elasticidade: 0.7,
  },
];

export function perfilPorId(id: PerfilId): Perfil {
  const perfil = PERFIS.find((p) => p.id === id);
  if (!perfil) throw new Error(`Perfil desconhecido: ${id}`);
  return perfil;
}

export interface Fornecedor {
  id: string;
  nome: string;
  descricao: string;
  /** Fator sobre o preço do insumo (1 = preço de tabela). */
  fatorPreco: number;
  /** Fração do crédito de IBS/CBS que a compra gera (0–1). */
  creditoPct: number;
  /** Efeito na conformidade por semestre. */
  conformidadeDelta: number;
}

export const FORNECEDORES: Fornecedor[] = [
  {
    id: 'regular',
    nome: 'Fornecedor no regime regular',
    descricao: 'Preço de tabela, nota completa: a compra gera crédito integral de IBS/CBS.',
    fatorPreco: 1,
    creditoPct: 1,
    conformidadeDelta: 1,
  },
  {
    id: 'simples',
    nome: 'Fornecedor do Simples (DAS)',
    descricao: '3% mais barato, mas o crédito que ele transfere é só o valor pago no Simples — crédito parcial.',
    fatorPreco: 0.97,
    creditoPct: 0.35,
    conformidadeDelta: 0,
  },
  {
    id: 'sem-nota',
    nome: 'Fornecedor sem nota',
    descricao: '14% mais barato e nenhum crédito — e a fiscalização adora esse rastro. Conformidade despenca.',
    fatorPreco: 0.86,
    creditoPct: 0,
    conformidadeDelta: -9,
  },
];

export function fornecedorPorId(id: string): Fornecedor {
  const fornecedor = FORNECEDORES.find((f) => f.id === id);
  if (!fornecedor) throw new Error(`Fornecedor desconhecido: ${id}`);
  return fornecedor;
}

/** Teto da importação colada, conferido ANTES do JSON.parse (A20). */
export const MAX_IMPORTACAO_CARACTERES = 100_000;

/** Valida um conjunto de dados vindo da interface/importação. Fail-closed. */
export function validarDados(valor: unknown): DadosReforma | null {
  if (typeof valor !== 'object' || valor === null) return null;
  const d = valor as Record<string, unknown>;
  if (typeof d.versao !== 'string' || d.versao.length === 0 || d.versao.length > 40) return null;
  if (typeof d.atualizadoEm !== 'string' || d.atualizadoEm.length > 40) return null;
  if (typeof d.fonte !== 'string' || d.fonte.length > 600) return null;
  if (!Number.isInteger(d.splitDesdeSemestre)) return null;
  const split = d.splitDesdeSemestre as number;
  if (split < 0 || split > 13) return null;
  if (!Array.isArray(d.anos) || d.anos.length !== 7) return null;
  const anos: AnoTransicao[] = [];
  for (let i = 0; i < 7; i += 1) {
    const bruto = d.anos[i] as Record<string, unknown> | null;
    if (typeof bruto !== 'object' || bruto === null) return null;
    const { ano, cbsPct, ibsPct, legadoFator, marco } = bruto;
    if (ano !== 2027 + i) return null;
    if (typeof cbsPct !== 'number' || !Number.isFinite(cbsPct) || cbsPct < 0 || cbsPct > 60) return null;
    if (typeof ibsPct !== 'number' || !Number.isFinite(ibsPct) || ibsPct < 0 || ibsPct > 60) return null;
    if (typeof legadoFator !== 'number' || !Number.isFinite(legadoFator) || legadoFator < 0 || legadoFator > 1) return null;
    if (typeof marco !== 'string' || marco.length > 300) return null;
    anos.push({ ano, cbsPct, ibsPct, legadoFator, marco });
  }
  return {
    versao: d.versao,
    atualizadoEm: d.atualizadoEm,
    fonte: d.fonte,
    splitDesdeSemestre: split,
    anos,
  };
}
