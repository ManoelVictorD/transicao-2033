/**
 * Teste adversário (baseline A21/A46): fuzz de partidas inteiras com
 * decisões aleatórias e dados extremos. Invariantes: nenhum NaN/Infinity,
 * conformidade sempre em 0–100, histórico coerente, pontuação em 0–1000.
 */

import { describe, expect, it } from 'vitest';
import { DADOS_PADRAO, FORNECEDORES, PERFIS, validarDados, type DadosReforma } from '../src/lib/dados';
import { novoJogo, pontuar, simularSemestre, type Decisoes } from '../src/lib/engine';

/** Gerador pseudoaleatório determinístico (mulberry32) — fuzz reproduzível. */
function rng(semente: number) {
  let estado = semente >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function decisoesAleatorias(aleatorio: () => number): Decisoes {
  const regimes = ['das', 'regular'] as const;
  const splits = ['aderir', 'esperar'] as const;
  const caixas = ['reserva', 'investir', 'distribuir'] as const;
  return {
    regime: regimes[Math.floor(aleatorio() * 2)] ?? 'das',
    reprecoPct: Math.floor(aleatorio() * 26) - 5,
    fornecedorId: FORNECEDORES[Math.floor(aleatorio() * FORNECEDORES.length)]?.id ?? 'regular',
    split: splits[Math.floor(aleatorio() * 2)] ?? 'esperar',
    caixa: caixas[Math.floor(aleatorio() * 3)] ?? 'reserva',
    eventoOpcao: aleatorio() < 0.5 ? 0 : 1,
  };
}

describe('adversário: fuzz de 300 partidas', () => {
  it('nenhuma partida quebra as invariantes', () => {
    const aleatorio = rng(2033);
    for (let partida = 0; partida < 300; partida += 1) {
      const perfil = PERFIS[Math.floor(aleatorio() * PERFIS.length)];
      if (!perfil) throw new Error('perfil');
      let estado = novoJogo(perfil.id);
      while (!estado.encerrado) {
        estado = simularSemestre(estado, DADOS_PADRAO, decisoesAleatorias(aleatorio), true).estado;
        expect(Number.isFinite(estado.caixaCentavos)).toBe(true);
        expect(Number.isInteger(estado.caixaCentavos)).toBe(true);
        expect(estado.conformidade).toBeGreaterThanOrEqual(0);
        expect(estado.conformidade).toBeLessThanOrEqual(100);
        expect(estado.historico.length).toBe(estado.semestre);
      }
      const pontos = pontuar(estado);
      expect(pontos.total).toBeGreaterThanOrEqual(0);
      expect(pontos.total).toBeLessThanOrEqual(1000);
    }
  });

  it('dados extremos validados não geram NaN', () => {
    const extremos: DadosReforma = {
      ...DADOS_PADRAO,
      anos: DADOS_PADRAO.anos.map((a) => ({ ...a, cbsPct: 60, ibsPct: 60, legadoFator: 1 })),
    };
    expect(validarDados(extremos)).not.toBeNull();
    let estado = novoJogo('servicos');
    const decisoes: Decisoes = {
      regime: 'regular',
      reprecoPct: 20,
      fornecedorId: 'sem-nota',
      split: 'esperar',
      caixa: 'distribuir',
      eventoOpcao: 1,
    };
    while (!estado.encerrado) {
      estado = simularSemestre(estado, extremos, decisoes, true).estado;
      expect(Number.isFinite(estado.caixaCentavos)).toBe(true);
    }
    expect(estado.quebrou).toBe(true);
  });

  it('alíquotas zeradas também são estáveis', () => {
    const zerados: DadosReforma = {
      ...DADOS_PADRAO,
      anos: DADOS_PADRAO.anos.map((a) => ({ ...a, cbsPct: 0, ibsPct: 0, legadoFator: 0 })),
    };
    let estado = novoJogo('industria');
    while (!estado.encerrado) {
      estado = simularSemestre(
        estado,
        zerados,
        {
          regime: 'regular',
          reprecoPct: 0,
          fornecedorId: 'regular',
          split: 'aderir',
          caixa: 'reserva',
          eventoOpcao: 0,
        },
        true,
      ).estado;
    }
    expect(estado.historico).toHaveLength(14);
    expect(estado.caixaCentavos).toBeGreaterThan(0);
  });
});
