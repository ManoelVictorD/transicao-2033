import { describe, expect, it } from 'vitest';
import { DADOS_PADRAO, FORNECEDORES, MAX_IMPORTACAO_CARACTERES, PERFIS, validarDados } from '../src/lib/dados';
import { EVENTOS } from '../src/lib/eventos';

describe('dados versionados da reforma', () => {
  it('cobre 2027–2033 com o cronograma da transição', () => {
    expect(DADOS_PADRAO.anos.map((a) => a.ano)).toEqual([2027, 2028, 2029, 2030, 2031, 2032, 2033]);
    expect(DADOS_PADRAO.anos[0]?.cbsPct).toBe(11.2);
    expect(DADOS_PADRAO.anos[0]?.ibsPct).toBe(0.1);
    expect(DADOS_PADRAO.anos.map((a) => a.legadoFator)).toEqual([1, 1, 0.9, 0.8, 0.7, 0.6, 0]);
  });

  it('teto de importação cobre o JSON exportado com folga', () => {
    const exportado = JSON.stringify(DADOS_PADRAO, null, 2);
    expect(exportado.length).toBeLessThan(MAX_IMPORTACAO_CARACTERES);
  });

  it('tem versão, data e fonte declaradas', () => {
    expect(DADOS_PADRAO.versao.length).toBeGreaterThan(0);
    expect(DADOS_PADRAO.fonte).toContain('LC 214/2025');
  });

  it('valida o próprio padrão e rejeita adulterações', () => {
    expect(validarDados(DADOS_PADRAO)).toEqual(DADOS_PADRAO);
    expect(validarDados(null)).toBeNull();
    expect(validarDados({ ...DADOS_PADRAO, anos: [] })).toBeNull();
    expect(
      validarDados({
        ...DADOS_PADRAO,
        anos: DADOS_PADRAO.anos.map((a) => ({ ...a, cbsPct: -1 })),
      }),
    ).toBeNull();
    expect(
      validarDados({
        ...DADOS_PADRAO,
        anos: DADOS_PADRAO.anos.map((a) => ({ ...a, cbsPct: Number.POSITIVE_INFINITY })),
      }),
    ).toBeNull();
    expect(validarDados({ ...DADOS_PADRAO, splitDesdeSemestre: 99 })).toBeNull();
    expect(
      validarDados({
        ...DADOS_PADRAO,
        anos: DADOS_PADRAO.anos.map((a, i) => (i === 0 ? { ...a, ano: 2026 } : a)),
      }),
    ).toBeNull();
  });

  it('3 perfis com economia distinta', () => {
    expect(PERFIS.map((p) => p.id)).toEqual(['comercio', 'servicos', 'industria']);
    const servicos = PERFIS.find((p) => p.id === 'servicos');
    const industria = PERFIS.find((p) => p.id === 'industria');
    expect(servicos?.folhaPct).toBeGreaterThan(industria?.folhaPct ?? 0);
    expect(industria?.insumoPct).toBeGreaterThan(servicos?.insumoPct ?? 0);
  });

  it('fornecedores cobrem crédito integral, parcial e zero', () => {
    expect(FORNECEDORES.map((f) => f.creditoPct)).toEqual([1, 0.35, 0]);
  });

  it('14 eventos, um por semestre, cada um com 2 respostas explicadas', () => {
    expect(EVENTOS).toHaveLength(14);
    for (const evento of EVENTOS) {
      expect(evento.opcoes).toHaveLength(2);
      for (const opcao of evento.opcoes) {
        expect(opcao.explicacao.length).toBeGreaterThan(20);
      }
    }
  });
});
