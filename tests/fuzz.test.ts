// fuzz.test.ts — fuzzing das funções puras (baseline A46).
// 2000 iterações com seed fixo (reprodutível): entradas aleatórias e
// hostis contra validação de decisões, simulação, pontuação e recordes
// (a importação de dados e o localStorage são entrada não confiável).
// Qualquer exceção ou invariante quebrada reprova o CI (job Fuzzing).
import { describe, expect, it } from 'vitest';
import { DADOS_PADRAO } from '../src/lib/dados';
import { novoJogo, pontuar, simularSemestre, validarDecisoes } from '../src/lib/engine';
import { carregarRecordes, salvarRecorde } from '../src/lib/storage';

let seed = 20261212;
function rand(): number {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
}
const ALFABETO = 'abcXYZ019 .-/()@<>"\'\u0000áéç';
function lixo(max = 80): string {
  const n = Math.floor(rand() * max);
  let s = '';
  for (let i = 0; i < n; i += 1) s += ALFABETO[Math.floor(rand() * ALFABETO.length)];
  return s;
}
function valorAleatorio(): unknown {
  const r = rand();
  if (r < 0.4) return lixo();
  if (r < 0.55) return Math.floor(rand() * 1e9) - 5e8;
  if (r < 0.65) return null;
  if (r < 0.8) {
    return {
      regime: lixo(10), reprecoPct: rand() * 40 - 10, fornecedorId: lixo(10),
      split: lixo(10), caixa: lixo(10), eventoOpcao: Math.floor(rand() * 3),
    };
  }
  return [lixo(10), lixo(10)];
}

describe('fuzzing (A46) — 2000 iterações, seed fixo', () => {
  it('validarDecisoes nunca quebra e só aceita decisão válida', () => {
    for (let i = 0; i < 2000; i += 1) {
      const d = validarDecisoes(valorAleatorio());
      if (d !== null) {
        expect(d.reprecoPct).toBeGreaterThanOrEqual(-5);
        expect(d.reprecoPct).toBeLessThanOrEqual(20);
      }
    }
  });

  it('simulação completa sempre termina com pontuação finita 0..1000', () => {
    const perfis = ['comercio', 'servicos', 'industria'] as const;
    for (let i = 0; i < 200; i += 1) {
      let estado = novoJogo(perfis[i % 3]);
      const d = validarDecisoes({
        regime: rand() < 0.5 ? 'das' : 'regular',
        reprecoPct: rand() * 25 - 5,
        fornecedorId: 'regular',
        split: rand() < 0.5 ? 'aderir' : 'esperar',
        caixa: ['reserva', 'investir', 'distribuir'][Math.floor(rand() * 3)],
        eventoOpcao: Math.floor(rand() * 2),
      });
      expect(d).not.toBeNull();
      while (!estado.encerrado) {
        estado = simularSemestre(estado, DADOS_PADRAO, d!, true).estado;
      }
      const p = pontuar(estado);
      expect(Number.isFinite(p.total)).toBe(true);
      expect(p.total).toBeGreaterThanOrEqual(0);
      expect(p.total).toBeLessThanOrEqual(1000);
    }
  });

  it('recordes adulterados são descartados sem quebrar', () => {
    for (let i = 0; i < 500; i += 1) {
      const fake = { getItem: () => lixo(500), setItem: () => undefined };
      const lista = carregarRecordes(fake);
      expect(Array.isArray(lista)).toBe(true);
      expect(lista.length).toBeLessThanOrEqual(10);
      expect(() => salvarRecorde(fake, valorAleatorio() as never)).not.toThrow();
    }
  });
});
