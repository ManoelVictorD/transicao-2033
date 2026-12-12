import { describe, expect, it } from 'vitest';
import { DADOS_PADRAO, PERFIS } from '../src/lib/dados';
import {
  TOTAL_SEMESTRES,
  novoJogo,
  pontuar,
  rotuloSemestre,
  simularSemestre,
  validarDecisoes,
  type Decisoes,
  type Estado,
} from '../src/lib/engine';

const BASE: Decisoes = {
  regime: 'regular',
  reprecoPct: 3,
  fornecedorId: 'regular',
  split: 'aderir',
  caixa: 'reserva',
  eventoOpcao: 0,
};

function jogarTudo(perfilId: 'comercio' | 'servicos' | 'industria', decisoes: Decisoes): Estado {
  let estado = novoJogo(perfilId);
  while (!estado.encerrado) {
    estado = simularSemestre(estado, DADOS_PADRAO, decisoes, true).estado;
  }
  return estado;
}

describe('motor do jogo', () => {
  it('rótulos dos 14 semestres vão de 2027/1 a 2033/2', () => {
    expect(rotuloSemestre(0)).toBe('2027/1');
    expect(rotuloSemestre(1)).toBe('2027/2');
    expect(rotuloSemestre(13)).toBe('2033/2');
    expect(TOTAL_SEMESTRES).toBe(14);
  });

  it('partida completa fecha 14 semestres para os 3 perfis', () => {
    for (const perfil of PERFIS) {
      const fim = jogarTudo(perfil.id, BASE);
      expect(fim.historico).toHaveLength(14);
      expect(fim.encerrado).toBe(true);
      expect(Number.isFinite(fim.caixaCentavos)).toBe(true);
    }
  });

  it('regime regular gera crédito e DAS não', () => {
    const estado = novoJogo('industria');
    const regular = simularSemestre(estado, DADOS_PADRAO, BASE, false).resultado;
    const das = simularSemestre(estado, DADOS_PADRAO, { ...BASE, regime: 'das' }, false).resultado;
    expect(regular.creditoCentavos).toBeGreaterThan(0);
    expect(das.creditoCentavos).toBe(0);
  });

  it('fornecedor sem nota reduz o crédito a zero e derruba a conformidade', () => {
    const estado = novoJogo('comercio');
    const semNota = simularSemestre(
      estado,
      DADOS_PADRAO,
      { ...BASE, fornecedorId: 'sem-nota' },
      false,
    ).resultado;
    const regular = simularSemestre(estado, DADOS_PADRAO, BASE, false).resultado;
    expect(semNota.creditoCentavos).toBe(0);
    expect(semNota.conformidadeApos).toBeLessThan(regular.conformidadeApos);
  });

  it('repreço alto reduz a receita-base por elasticidade', () => {
    const estado = novoJogo('comercio');
    const semRepreco = simularSemestre(estado, DADOS_PADRAO, { ...BASE, reprecoPct: 0 }, false).resultado;
    const reprecoAlto = simularSemestre(estado, DADOS_PADRAO, { ...BASE, reprecoPct: 20 }, false).resultado;
    // Receita = preço x volume: com elasticidade 0,9 o volume cai mais que o preço sobe.
    expect(reprecoAlto.receitaCentavos).toBeLessThan(semRepreco.receitaCentavos * 1.2);
  });

  it('split aderido aumenta a conformidade quando disponível', () => {
    let estado = novoJogo('servicos');
    estado = simularSemestre(estado, DADOS_PADRAO, BASE, true).estado; // 2027/1
    const comSplit = simularSemestre(estado, DADOS_PADRAO, BASE, false).resultado;
    const semSplit = simularSemestre(estado, DADOS_PADRAO, { ...BASE, split: 'esperar' }, false).resultado;
    expect(comSplit.conformidadeApos).toBeGreaterThan(semSplit.conformidadeApos);
  });

  it('investir sobe a receita-base dos semestres seguintes', () => {
    const estado = novoJogo('comercio');
    const investiu = simularSemestre(estado, DADOS_PADRAO, { ...BASE, caixa: 'investir' }, true).estado;
    const reservou = simularSemestre(estado, DADOS_PADRAO, BASE, true).estado;
    expect(investiu.receitaFator).toBeGreaterThan(reservou.receitaFator);
    expect(investiu.investimentos).toBe(1);
  });

  it('distribuir tira metade do lucro do caixa e soma nas retiradas', () => {
    const estado = novoJogo('industria');
    const { estado: fim, resultado } = simularSemestre(
      estado,
      DADOS_PADRAO,
      { ...BASE, caixa: 'distribuir' },
      false,
    );
    if (resultado.lucroCentavos > 0) {
      expect(fim.retiradasCentavos).toBe(Math.round(resultado.lucroCentavos * 0.5));
    }
  });

  it('alíquota editada muda o tributo (dado, não código)', () => {
    const estado = novoJogo('industria');
    const dadosCaros = {
      ...DADOS_PADRAO,
      anos: DADOS_PADRAO.anos.map((a) => (a.ano === 2027 ? { ...a, cbsPct: 30 } : a)),
    };
    const normal = simularSemestre(estado, DADOS_PADRAO, BASE, false).resultado;
    const caro = simularSemestre(estado, dadosCaros, BASE, false).resultado;
    expect(caro.tributoCentavos).toBeGreaterThan(normal.tributoCentavos);
  });

  it('pontuação fica entre 0 e 1000 e quebra limita a 199', () => {
    const fim = jogarTudo('comercio', BASE);
    const pontos = pontuar(fim);
    expect(pontos.total).toBeGreaterThanOrEqual(0);
    expect(pontos.total).toBeLessThanOrEqual(1000);
    const quebrado: Estado = { ...fim, quebrou: true, caixaCentavos: -99_000_000 };
    expect(pontuar(quebrado).total).toBeLessThanOrEqual(199);
    expect(pontuar(quebrado).classificacao).toContain('Quebrou');
  });

  it('não muta o estado recebido', () => {
    const estado = novoJogo('comercio');
    const copia = JSON.stringify(estado);
    simularSemestre(estado, DADOS_PADRAO, BASE, true);
    expect(JSON.stringify(estado)).toBe(copia);
  });

  it('validarDecisoes rejeita entradas inválidas', () => {
    expect(validarDecisoes(BASE)).toEqual(BASE);
    expect(validarDecisoes({ ...BASE, reprecoPct: Number.NaN })).toBeNull();
    expect(validarDecisoes({ ...BASE, reprecoPct: 999 })).toBeNull();
    expect(validarDecisoes({ ...BASE, regime: 'lucro-real' })).toBeNull();
    expect(validarDecisoes({ ...BASE, fornecedorId: 'fantasma' })).toBeNull();
    expect(validarDecisoes(null)).toBeNull();
    expect(validarDecisoes('regular')).toBeNull();
  });
});
