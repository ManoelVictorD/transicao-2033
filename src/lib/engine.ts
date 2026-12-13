/**
 * engine.ts — motor puro e determinístico do Transição 2033.
 *
 * 14 semestres (2027/1 a 2033/2). A cada semestre o jogador decide:
 * regime do Simples (DAS x regular), reprecificação, fornecedor (crédito),
 * adesão ao split payment e destino do caixa — e responde ao evento do
 * semestre. O motor NÃO conhece alíquota fixa: recebe `DadosReforma`
 * (dados.ts) como parâmetro. Valores monetários em centavos inteiros.
 *
 * Modelo simplificado e documentado (jogo, não apuração):
 * - DAS: tributo = dasPct sobre a receita, sem crédito nas compras;
 *   cliente PJ credita pouco, então parte da demanda PJ migra.
 * - Regular: débito de IBS/CBS sobre a receita menos crédito sobre os
 *   insumos (fração conforme o fornecedor), mais o legado ICMS/ISS
 *   proporcional ao fator do ano.
 * - Split aderido: o tributo sai na liquidação (sem float), conformidade
 *   sobe; sem split, o float rende um pouco e a conformidade cai.
 * - Caixa negativo paga juros e derruba a conformidade; abaixo do limite
 *   de crédito, a empresa quebra e a partida termina.
 */

import { fornecedorPorId, perfilPorId, type DadosReforma, type PerfilId } from './dados';
import { EVENTOS } from './eventos';

export const TOTAL_SEMESTRES = 14;

export type Regime = 'das' | 'regular';
export type Split = 'aderir' | 'esperar';
export type DestinoCaixa = 'reserva' | 'investir' | 'distribuir';

export interface Decisoes {
  regime: Regime;
  /** Reajuste de preço do semestre, em % (-5 a +20). */
  reprecoPct: number;
  fornecedorId: string;
  split: Split;
  caixa: DestinoCaixa;
  /** Índice da opção escolhida no evento do semestre (0 ou 1). */
  eventoOpcao: 0 | 1;
}

export interface ResultadoSemestre {
  semestre: number; // 0..13
  rotulo: string; // "2027/1"
  receitaCentavos: number;
  insumosCentavos: number;
  folhaCentavos: number;
  fixosCentavos: number;
  tributoCentavos: number;
  creditoCentavos: number;
  lucroCentavos: number;
  margemPct: number;
  caixaAposCentavos: number;
  conformidadeApos: number;
  notas: string[];
}

export interface Estado {
  perfilId: PerfilId;
  semestre: number; // próximo a jogar, 0..14
  caixaCentavos: number;
  conformidade: number; // 0..100
  /** Multiplicador permanente da receita-base (investimentos/eventos). */
  receitaFator: number;
  /** Nível de investimento acumulado (cada um +4% de receita-base). */
  investimentos: number;
  retiradasCentavos: number;
  lucroAcumuladoCentavos: number;
  receitaAcumuladaCentavos: number;
  historico: ResultadoSemestre[];
  encerrado: boolean;
  quebrou: boolean;
}

export function rotuloSemestre(semestre: number): string {
  const ano = 2027 + Math.floor(semestre / 2);
  return `${ano}/${(semestre % 2) + 1}`;
}

export function novoJogo(perfilId: PerfilId): Estado {
  const perfil = perfilPorId(perfilId);
  return {
    perfilId,
    semestre: 0,
    caixaCentavos: perfil.caixaInicialCentavos,
    conformidade: 65,
    receitaFator: 1,
    investimentos: 0,
    retiradasCentavos: 0,
    lucroAcumuladoCentavos: 0,
    receitaAcumuladaCentavos: 0,
    historico: [],
    encerrado: false,
    quebrou: false,
  };
}

const LIMITE_CREDITO_CENTAVOS = -15_000_000; // -R$ 150 mil

function clamp(valor: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valor));
}

/** Valida decisões vindas da interface (fail-closed: devolve null). */
export function validarDecisoes(valor: unknown): Decisoes | null {
  if (typeof valor !== 'object' || valor === null) return null;
  const d = valor as Record<string, unknown>;
  if (d.regime !== 'das' && d.regime !== 'regular') return null;
  if (typeof d.reprecoPct !== 'number' || !Number.isFinite(d.reprecoPct)) return null;
  if (d.reprecoPct < -5 || d.reprecoPct > 20) return null;
  if (typeof d.fornecedorId !== 'string') return null;
  try {
    fornecedorPorId(d.fornecedorId);
  } catch {
    return null;
  }
  if (d.split !== 'aderir' && d.split !== 'esperar') return null;
  if (d.caixa !== 'reserva' && d.caixa !== 'investir' && d.caixa !== 'distribuir') return null;
  if (d.eventoOpcao !== 0 && d.eventoOpcao !== 1) return null;
  return {
    regime: d.regime,
    reprecoPct: d.reprecoPct,
    fornecedorId: d.fornecedorId,
    split: d.split,
    caixa: d.caixa,
    eventoOpcao: d.eventoOpcao,
  };
}

/**
 * Simula um semestre sem aplicar o evento (prévia da interface) ou com
 * ele (fechamento). Não muta o estado recebido.
 */
export function simularSemestre(
  estado: Estado,
  dados: DadosReforma,
  decisoes: Decisoes,
  aplicarEvento: boolean,
): { estado: Estado; resultado: ResultadoSemestre } {
  if (estado.encerrado) throw new Error('Partida encerrada.');
  const perfil = perfilPorId(estado.perfilId);
  const fornecedor = fornecedorPorId(decisoes.fornecedorId);
  const semestre = estado.semestre;
  const ano = dados.anos[Math.floor(semestre / 2)];
  if (!ano) throw new Error(`Semestre fora da transição: ${semestre}`);
  const notas: string[] = [];

  // Demanda: preço sobe, volume cai (elasticidade do perfil). No DAS, o
  // cliente PJ recebe pouco crédito e parte migra para o concorrente.
  let demanda = 1 - (perfil.elasticidade * decisoes.reprecoPct) / 100;
  if (decisoes.regime === 'das') {
    // A perda de demanda PJ cresce com o IVA: quanto maior a alíquota,
    // mais vale o crédito que o DAS não transfere.
    const perdaPj = perfil.mixPj * Math.min(((ano.cbsPct + ano.ibsPct) / 100) * 2, 0.45);
    demanda *= 1 - perdaPj;
    notas.push(
      `No DAS, o cliente empresa credita só o valor do Simples: parte da demanda PJ migra (-${(perdaPj * 100).toFixed(1).replace('.', ',')}%).`,
    );
  }
  demanda = clamp(demanda, 0.4, 1.3);

  const receita = Math.round(
    perfil.receitaSemestreCentavos *
      estado.receitaFator *
      demanda *
      (1 + decisoes.reprecoPct / 100),
  );
  const insumos = Math.round(receita * (perfil.insumoPct / 100) * fornecedor.fatorPreco);
  const folha = Math.round(receita * (perfil.folhaPct / 100));
  const fixos = Math.round(receita * (perfil.fixoPct / 100));

  const aliquotaIva = (ano.cbsPct + ano.ibsPct) / 100;
  let tributo: number;
  let credito = 0;
  if (decisoes.regime === 'das') {
    tributo = Math.round(receita * (perfil.dasPct / 100));
    notas.push('IBS e CBS dentro do DAS: guia única, sem crédito nas compras.');
  } else {
    const debito = receita * aliquotaIva;
    credito = Math.round(insumos * aliquotaIva * fornecedor.creditoPct);
    const legado = receita * (perfil.legadoPct / 100) * ano.legadoFator;
    tributo = Math.max(0, Math.round(debito - credito + legado));
    notas.push(
      `Regime regular: débito de IBS/CBS menos crédito das compras, mais o legado ICMS/ISS (${Math.round(ano.legadoFator * 100)}% do caminho).`,
    );
    if (fornecedor.creditoPct < 1) {
      notas.push('Fornecedor sem crédito integral: parte do imposto da compra vira custo.');
    }
  }

  let conformidade = estado.conformidade + fornecedor.conformidadeDelta;
  if (decisoes.regime === 'regular') conformidade += 1;

  // Split payment: disponível a partir do semestre definido nos dados.
  let floatCentavos = 0;
  const splitDisponivel = semestre >= dados.splitDesdeSemestre;
  if (decisoes.split === 'aderir' && splitDisponivel) {
    conformidade += 2;
    notas.push('Split aderido: o imposto sai na liquidação — caixa previsível, sem float.');
  } else if (decisoes.split === 'aderir' && !splitDisponivel) {
    notas.push('Split ainda não disponível neste semestre: a adesão vale quando ele abrir.');
  } else {
    floatCentavos = Math.round(tributo * 0.02);
    conformidade -= 1;
    notas.push('Sem split: o imposto fica no caixa até o vencimento e rende o float — por enquanto.');
  }

  let lucro = receita - insumos - folha - fixos - tributo + floatCentavos;
  let caixa = estado.caixaCentavos + lucro;
  let receitaFator = estado.receitaFator;
  let investimentos = estado.investimentos;
  let retiradas = estado.retiradasCentavos;

  // Destino do caixa do semestre.
  if (decisoes.caixa === 'investir') {
    const custo = Math.round(receita * 0.025);
    caixa -= custo;
    lucro -= custo;
    investimentos += 1;
    receitaFator *= 1.04;
    notas.push('Investimento em processo/sistema: custa agora, a receita-base sobe 4% daqui em diante.');
  } else if (decisoes.caixa === 'distribuir') {
    const retirada = Math.max(0, Math.round(lucro * 0.5));
    caixa -= retirada;
    retiradas += retirada;
    notas.push('Metade do lucro do semestre foi distribuída aos sócios.');
  } else {
    conformidade += 1;
    notas.push('Reserva de caixa reforçada: fôlego para o próximo semestre.');
  }

  // Evento do semestre.
  if (aplicarEvento) {
    const evento = EVENTOS[semestre];
    const opcao = evento?.opcoes[decisoes.eventoOpcao];
    if (opcao) {
      caixa += opcao.caixaCentavos;
      lucro += opcao.caixaCentavos;
      conformidade += opcao.conformidadeDelta;
      receitaFator *= 1 + opcao.receitaDelta;
      notas.push(opcao.explicacao);
    }
  }

  // Caixa negativo: juros e desgaste.
  if (caixa < 0) {
    const juros = Math.round(-caixa * 0.08);
    caixa -= juros;
    lucro -= juros;
    conformidade -= 5;
    notas.push('Caixa negativo: juros do semestre e desgaste com o banco.');
  }

  conformidade = clamp(Math.round(conformidade), 0, 100);
  const quebrou = caixa < LIMITE_CREDITO_CENTAVOS;
  const proximo = semestre + 1;
  const encerrado = quebrou || proximo >= TOTAL_SEMESTRES;
  if (quebrou) notas.push('O caixa estourou o limite de crédito: a empresa quebrou na travessia.');

  const resultado: ResultadoSemestre = {
    semestre,
    rotulo: rotuloSemestre(semestre),
    receitaCentavos: receita,
    insumosCentavos: insumos,
    folhaCentavos: folha,
    fixosCentavos: fixos,
    tributoCentavos: tributo,
    creditoCentavos: credito,
    lucroCentavos: lucro,
    margemPct: receita > 0 ? (lucro / receita) * 100 : 0,
    caixaAposCentavos: caixa,
    conformidadeApos: conformidade,
    notas,
  };

  const novoEstado: Estado = {
    ...estado,
    semestre: proximo,
    caixaCentavos: caixa,
    conformidade,
    receitaFator,
    investimentos,
    retiradasCentavos: retiradas,
    lucroAcumuladoCentavos: estado.lucroAcumuladoCentavos + lucro,
    receitaAcumuladaCentavos: estado.receitaAcumuladaCentavos + receita,
    historico: [...estado.historico, resultado],
    encerrado,
    quebrou,
  };
  return { estado: novoEstado, resultado };
}

export interface Pontuacao {
  total: number; // 0..1000
  margem: number; // 0..400
  caixa: number; // 0..350
  conformidade: number; // 0..250
  margemMediaPct: number;
  classificacao: string;
}

/** Pontuação final: margem (400) + caixa/retiradas (350) + conformidade (250). */
export function pontuar(estado: Estado): Pontuacao {
  const margemMediaPct =
    estado.receitaAcumuladaCentavos > 0
      ? (estado.lucroAcumuladoCentavos / estado.receitaAcumuladaCentavos) * 100
      : 0;
  const margem = Math.round(clamp((margemMediaPct + 5) / 20, 0, 1) * 400);
  const patrimonio = estado.caixaCentavos + estado.retiradasCentavos;
  const caixa = Math.round(clamp(patrimonio / 250_000_000, 0, 1) * 350);
  const conformidade = Math.round((clamp(estado.conformidade, 0, 100) / 100) * 250);
  const total = estado.quebrou ? Math.min(margem + caixa + conformidade, 199) : margem + caixa + conformidade;
  const classificacao = estado.quebrou
    ? 'Quebrou na travessia'
    : total >= 850
      ? 'Travessia exemplar'
      : total >= 700
        ? 'Chegou forte a 2033'
        : total >= 550
          ? 'Chegou a 2033'
          : total >= 400
            ? 'Chegou arranhado'
            : 'Sobreviveu por pouco';
  return { total, margem, caixa, conformidade, margemMediaPct, classificacao };
}
