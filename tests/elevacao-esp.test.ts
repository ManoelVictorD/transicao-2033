import { describe, expect, it } from 'vitest';
import { DADOS_PADRAO } from '../src/lib/dados';
import { novoJogo, pontuar, rotuloSemestre, simularSemestre, validarDecisoes,
  type Decisoes, type Estado } from '../src/lib/engine';

// Elevação ESP-14: fronteiras exatas de validação/pontuação/semestre
// (break de mutação elevado nesta passada).
const BASE: Decisoes = { regime: 'regular', reprecoPct: 3, fornecedorId: 'regular',
  split: 'aderir', caixa: 'reserva', eventoOpcao: 0 };
describe('fronteiras do motor', () => {
  it('validarDecisoes aceita bordas -5/+20 e recusa fora', () => {
    expect(validarDecisoes({ ...BASE, reprecoPct: -5 })).not.toBeNull();
    expect(validarDecisoes({ ...BASE, reprecoPct: 20 })).not.toBeNull();
    expect(validarDecisoes({ ...BASE, reprecoPct: -5.01 })).toBeNull();
    expect(validarDecisoes({ ...BASE, reprecoPct: 20.01 })).toBeNull();
    expect(validarDecisoes({ ...BASE, reprecoPct: Number.NaN })).toBeNull();
    expect(validarDecisoes({ ...BASE, eventoOpcao: 2 })).toBeNull();
    expect(validarDecisoes({ ...BASE, regime: 'outro' })).toBeNull();
    expect(validarDecisoes(null)).toBeNull();
    expect(validarDecisoes('x')).toBeNull();
  });
  it('rótulos nas bordas e estado inicial exato', () => {
    expect(rotuloSemestre(0)).toBe('2027/1');
    expect(rotuloSemestre(13)).toBe('2033/2');
    const e = novoJogo('comercio');
    expect(e.semestre).toBe(0); expect(e.conformidade).toBe(65);
    expect(e.receitaFator).toBe(1); expect(e.encerrado).toBe(false);
    expect(e.historico).toEqual([]);
  });
  it('simular não muta o estado recebido e avança 1 semestre', () => {
    const e = novoJogo('servicos');
    const { estado, resultado } = simularSemestre(e, DADOS_PADRAO, BASE, false);
    expect(e.semestre).toBe(0); expect(e.historico).toHaveLength(0);
    expect(estado.semestre).toBe(1); expect(resultado.semestre).toBe(0);
    expect(resultado.rotulo).toBe('2027/1');
    expect(estado.historico).toHaveLength(1);
  });
  it('partida encerrada recusa simulação (fail-closed)', () => {
    const e: Estado = { ...novoJogo('comercio'), encerrado: true };
    expect(() => simularSemestre(e, DADOS_PADRAO, BASE, false)).toThrow();
  });
  it('pontuar: quebrou limita a 199 e conformidade pesa 250', () => {
    const base = novoJogo('industria');
    const quebrou = pontuar({ ...base, quebrou: true, conformidade: 100,
      caixaCentavos: 999_000_000, lucroAcumuladoCentavos: 50_000_000,
      receitaAcumuladaCentavos: 100_000_000 });
    expect(quebrou.total).toBeLessThanOrEqual(199);
    expect(quebrou.classificacao).toContain('Quebrou');
    const zerado = pontuar({ ...base, conformidade: 0, caixaCentavos: 0,
      retiradasCentavos: 0, lucroAcumuladoCentavos: -5_000_000,
      receitaAcumuladaCentavos: 100_000_000 });
    expect(zerado.conformidade).toBe(0); expect(zerado.caixa).toBe(0);
    expect(zerado.margem).toBe(0); expect(zerado.total).toBe(0);
  });
  it('DAS não gera crédito e regular gera crédito positivo', () => {
    const e = novoJogo('industria');
    const das = simularSemestre(e, DADOS_PADRAO, { ...BASE, regime: 'das' }, false).resultado;
    const reg = simularSemestre(e, DADOS_PADRAO, BASE, false).resultado;
    expect(das.creditoCentavos).toBe(0);
    expect(reg.creditoCentavos).toBeGreaterThan(0);
  });
});
