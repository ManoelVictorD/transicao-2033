/**
 * storage.ts — recordes locais (localStorage), sem dado pessoal.
 * Tudo que volta do armazenamento é validado item a item (fail-closed):
 * registro adulterado ou corrompido é descartado, nunca quebra o jogo.
 */

import type { PerfilId } from './dados';

export interface Recorde {
  nome: string;
  perfilId: PerfilId;
  pontos: number;
  classificacao: string;
  dataIso: string;
}

const CHAVE = 'transicao-2033:recordes:v1';
const MAX_RECORDES = 10;

function validarRecorde(valor: unknown): Recorde | null {
  if (typeof valor !== 'object' || valor === null) return null;
  const r = valor as Record<string, unknown>;
  if (typeof r.nome !== 'string' || r.nome.length === 0 || r.nome.length > 40) return null;
  if (r.perfilId !== 'comercio' && r.perfilId !== 'servicos' && r.perfilId !== 'industria') return null;
  if (typeof r.pontos !== 'number' || !Number.isInteger(r.pontos) || r.pontos < 0 || r.pontos > 1000) return null;
  if (typeof r.classificacao !== 'string' || r.classificacao.length > 60) return null;
  if (typeof r.dataIso !== 'string' || Number.isNaN(Date.parse(r.dataIso))) return null;
  return {
    nome: r.nome,
    perfilId: r.perfilId,
    pontos: r.pontos,
    classificacao: r.classificacao,
    dataIso: r.dataIso,
  };
}

export function carregarRecordes(storage: Pick<Storage, 'getItem'> | null): Recorde[] {
  if (!storage) return [];
  try {
    const bruto = storage.getItem(CHAVE);
    if (!bruto || bruto.length > 20_000) return [];
    const parsed: unknown = JSON.parse(bruto);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(validarRecorde)
      .filter((r): r is Recorde => r !== null)
      .sort((a, b) => b.pontos - a.pontos)
      .slice(0, MAX_RECORDES);
  } catch {
    return [];
  }
}

export interface ResultadoSalvarRecorde {
  recordes: Recorde[];
  /** false = NÃO persistiu (sem armazenamento, modo privado, cota cheia
   * ou recorde inválido): a interface avisa em vez de marcar "salvo". */
  persistido: boolean;
}

export function salvarRecorde(
  storage: Pick<Storage, 'getItem' | 'setItem'> | null,
  recorde: Recorde,
): ResultadoSalvarRecorde {
  const atuais = carregarRecordes(storage);
  const validado = validarRecorde(recorde);
  if (!validado) return { recordes: atuais, persistido: false };
  const proximos = [...atuais, validado]
    .sort((a, b) => b.pontos - a.pontos)
    .slice(0, MAX_RECORDES);
  if (!storage) return { recordes: proximos, persistido: false };
  try {
    storage.setItem(CHAVE, JSON.stringify(proximos));
  } catch {
    // Armazenamento indisponível (modo privado, cota): avisa quem chamou.
    return { recordes: proximos, persistido: false };
  }
  return { recordes: proximos, persistido: true };
}

export function armazenamentoLocal(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
