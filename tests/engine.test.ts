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

describe('valores exatos (mutação 21/12: 69,55 contra break 70)', () => {
  it('rótulos dos 14 semestres, um a um', () => {
    expect(Array.from({ length: 14 }, (_, i) => rotuloSemestre(i))).toEqual([
      '2027/1','2027/2','2028/1','2028/2','2029/1','2029/2','2030/1',
      '2030/2','2031/1','2031/2','2032/1','2032/2','2033/1','2033/2',
    ]);
  });

  it('novoJogo exato dos três perfis', () => {
    expect(novoJogo('comercio')).toEqual({
      perfilId: 'comercio', semestre: 0, caixaCentavos: 12_000_000, conformidade: 65,
      receitaFator: 1, investimentos: 0, retiradasCentavos: 0, lucroAcumuladoCentavos: 0,
      receitaAcumuladaCentavos: 0, historico: [], encerrado: false, quebrou: false,
    });
    expect(novoJogo('servicos').caixaCentavos).toBe(9_000_000);
    expect(novoJogo('industria').caixaCentavos).toBe(20_000_000);
  });

  it('primeiro semestre exato, ao centavo, nos três perfis', () => {
    const casos = {
      comercio: [90_197_100, 52_314_318, 12_627_594, 10_823_652, 9_692_580, 5_911_518, 4_738_956, 16_738_956, 68],
      servicos: [60_687_600, 7_282_512, 31_557_552, 6_068_760, 7_855_403, 822_924, 7_923_373, 16_923_373, 68],
      industria: [141_171_800, 73_409_336, 28_234_360, 15_528_898, 16_127_466, 8_295_255, 7_871_740, 27_871_740, 68],
    } as const;
    for (const [perfil, esperado] of Object.entries(casos)) {
      const r = simularSemestre(novoJogo(perfil as 'comercio'), DADOS_PADRAO, BASE, false).resultado;
      expect([r.receitaCentavos, r.insumosCentavos, r.folhaCentavos, r.fixosCentavos,
        r.tributoCentavos, r.creditoCentavos, r.lucroCentavos, r.caixaAposCentavos,
        r.conformidadeApos]).toEqual([...esperado]);
      expect(r.semestre).toBe(0);
      expect(r.rotulo).toBe('2027/1');
      expect(r.notas).toEqual([
        'Regime regular: débito de IBS/CBS menos crédito das compras, mais o legado ICMS/ISS (100% do caminho).',
        'Split ainda não disponível neste semestre: a adesão vale quando ele abrir.',
        'Reserva de caixa reforçada: fôlego para o próximo semestre.',
      ]);
    }
  });

  it('cada decisão isolada muda o semestre exatamente assim (comércio)', () => {
    const s = novoJogo('comercio');
    const um = (patch: Partial<Decisoes>) => simularSemestre(s, DADOS_PADRAO, { ...BASE, ...patch }, false);
    expect(um({ regime: 'das' }).resultado).toMatchObject({
      receitaCentavos: 83_062_509, insumosCentavos: 48_176_255, folhaCentavos: 11_628_751,
      fixosCentavos: 9_967_501, tributoCentavos: 9_967_501, creditoCentavos: 0,
      lucroCentavos: 3_322_501, caixaAposCentavos: 15_322_501, conformidadeApos: 67,
    });
    expect(um({ regime: 'das' }).resultado.notas[0]).toContain('migra (-7,9%)');
    expect(um({ split: 'esperar' }).resultado).toMatchObject({
      lucroCentavos: 4_932_808, caixaAposCentavos: 16_932_808, conformidadeApos: 67,
    });
    const inv = um({ caixa: 'investir' });
    expect(inv.resultado).toMatchObject({ lucroCentavos: 2_484_028, caixaAposCentavos: 14_484_028, conformidadeApos: 67 });
    expect(inv.estado.receitaFator).toBe(1.04);
    expect(inv.estado.investimentos).toBe(1);
    const dist = um({ caixa: 'distribuir' });
    expect(dist.resultado).toMatchObject({ lucroCentavos: 4_738_956, caixaAposCentavos: 14_369_478, conformidadeApos: 67 });
    expect(dist.estado.retiradasCentavos).toBe(2_369_478);
    expect(um({ fornecedorId: 'simples' }).resultado).toMatchObject({
      insumosCentavos: 50_744_888, tributoCentavos: 13_597_138, creditoCentavos: 2_006_960,
      lucroCentavos: 2_403_828, conformidadeApos: 67,
    });
    expect(um({ fornecedorId: 'sem-nota' }).resultado).toMatchObject({
      insumosCentavos: 44_990_313, tributoCentavos: 15_604_098, creditoCentavos: 0,
      lucroCentavos: 6_151_443, conformidadeApos: 58,
    });
    expect(um({ reprecoPct: -5 }).resultado.receitaCentavos).toBe(89_347_500);
    expect(um({ reprecoPct: 0 }).resultado.receitaCentavos).toBe(90_000_000);
    expect(um({ reprecoPct: 20 }).resultado.receitaCentavos).toBe(88_560_000);
  });

  it('partida completa exata: histórico, acumulados e pontuação', () => {
    const fim = jogarTudo('comercio', BASE);
    expect(fim.historico.map((h) => h.receitaCentavos)).toEqual([
      90_197_100, 90_197_100, 92_001_042, 92_001_042, 92_001_042, 92_001_042,
      92_921_052, 94_779_473, 94_779_473, 96_675_063, 97_641_814, 97_641_814,
      97_641_814, 98_618_232,
    ]);
    expect(fim.historico.map((h) => h.caixaAposCentavos)).toEqual([
      16_288_956, 20_827_912, 25_361_647, 29_945_382, 35_022_000, 39_298_618,
      44_165_207, 49_086_127, 54_158_228, 59_387_769, 64_651_805, 69_765_841,
      74_220_997, 78_623_705,
    ]);
    expect(fim).toMatchObject({
      semestre: 14, caixaCentavos: 78_623_705, conformidade: 100, investimentos: 0,
      retiradasCentavos: 0, lucroAcumuladoCentavos: 66_623_705,
      receitaAcumuladaCentavos: 1_319_097_103, encerrado: true, quebrou: false,
    });
    expect(pontuar(fim)).toMatchObject({
      total: 561, margem: 201, caixa: 110, conformidade: 250, classificacao: 'Chegou a 2033',
    });
    const serv = jogarTudo('servicos', BASE);
    expect(serv.caixaCentavos).toBe(97_989_089);
    expect(pontuar(serv).total).toBe(688);
    const ind = jogarTudo('industria', BASE);
    expect(ind.caixaCentavos).toBe(128_711_186);
    expect(pontuar(ind).total).toBe(635);
  });

  it('caixa negativo paga 8% de juros, perde 5 de conformidade e quebra no limite', () => {
    const s = novoJogo('comercio');
    const quebrado = simularSemestre({ ...s, caixaCentavos: -20_000_000 }, DADOS_PADRAO, BASE, false);
    expect(quebrado.resultado).toMatchObject({
      lucroCentavos: 3_518_072, caixaAposCentavos: -16_481_928, conformidadeApos: 63,
    });
    expect(quebrado.estado.quebrou).toBe(true);
    expect(quebrado.estado.encerrado).toBe(true);
    expect(quebrado.resultado.notas).toContain('Caixa negativo: juros do semestre e desgaste com o banco.');
    expect(quebrado.resultado.notas).toContain('O caixa estourou o limite de crédito: a empresa quebrou na travessia.');
    // caixa exatamente 0 após o semestre: sem juros
    const zero = simularSemestre({ ...s, caixaCentavos: -4_738_956 }, DADOS_PADRAO, BASE, false);
    expect(zero.resultado.caixaAposCentavos).toBe(0);
    expect(zero.resultado.conformidadeApos).toBe(68);
    expect(zero.estado.quebrou).toBe(false);
  });

  it('conformidade topa em 100 e no piso 0; evento soma deltas exatos', () => {
    const s = novoJogo('comercio');
    expect(simularSemestre({ ...s, conformidade: 99 }, DADOS_PADRAO, BASE, false)
      .resultado.conformidadeApos).toBe(100);
    expect(simularSemestre({ ...s, conformidade: 2 }, DADOS_PADRAO,
      { ...BASE, fornecedorId: 'sem-nota', split: 'esperar', caixa: 'investir' }, false)
      .resultado.conformidadeApos).toBe(0);
    const ev1 = simularSemestre(s, DADOS_PADRAO, { ...BASE, eventoOpcao: 1 }, true);
    expect(ev1.resultado.conformidadeApos).toBe(60);
    expect(ev1.resultado.caixaAposCentavos).toBe(16_738_956);
    const sem1 = simularSemestre(simularSemestre(s, DADOS_PADRAO, BASE, false).estado,
      DADOS_PADRAO, BASE, true);
    expect(sem1.resultado).toMatchObject({
      semestre: 1, rotulo: '2027/2', lucroCentavos: 4_538_956,
      caixaAposCentavos: 21_277_912, conformidadeApos: 76,
    });
    const ultimo = simularSemestre({ ...s, semestre: 13 }, DADOS_PADRAO, BASE, true);
    expect(ultimo.resultado).toMatchObject({
      semestre: 13, rotulo: '2033/2', tributoCentavos: 10_038_938,
      creditoCentavos: 13_863_294, lucroCentavos: 3_992_598, conformidadeApos: 78,
    });
    expect(ultimo.estado.semestre).toBe(14);
    expect(ultimo.estado.encerrado).toBe(true);
  });

  it('erros e fronteiras de validarDecisoes', () => {
    const s = novoJogo('comercio');
    expect(() => simularSemestre({ ...s, encerrado: true }, DADOS_PADRAO, BASE, false))
      .toThrow('Partida encerrada.');
    expect(() => simularSemestre({ ...s, semestre: 14 }, DADOS_PADRAO, BASE, false))
      .toThrow('Semestre fora da transição: 14');
    expect(validarDecisoes({ ...BASE, reprecoPct: -5 })).toEqual({ ...BASE, reprecoPct: -5 });
    expect(validarDecisoes({ ...BASE, reprecoPct: 20 })).toEqual({ ...BASE, reprecoPct: 20 });
    expect(validarDecisoes({ ...BASE, reprecoPct: -5.01 })).toBeNull();
    expect(validarDecisoes({ ...BASE, reprecoPct: 20.01 })).toBeNull();
    expect(validarDecisoes({ ...BASE, reprecoPct: Number.POSITIVE_INFINITY })).toBeNull();
    expect(validarDecisoes({ ...BASE, reprecoPct: '3' })).toBeNull();
    expect(validarDecisoes({ ...BASE, split: 'talvez' })).toBeNull();
    expect(validarDecisoes({ ...BASE, caixa: 'guardar' })).toBeNull();
    expect(validarDecisoes({ ...BASE, eventoOpcao: 2 })).toBeNull();
    expect(validarDecisoes({ ...BASE, eventoOpcao: 1 })).toEqual({ ...BASE, eventoOpcao: 1 });
    expect(validarDecisoes({ ...BASE, fornecedorId: 42 })).toBeNull();
    expect(validarDecisoes(undefined)).toBeNull();
    expect(validarDecisoes([])).toBeNull();
  });

  it('pontuar: cada componente e cada classificação nas fronteiras', () => {
    const mk = (patch: Partial<Estado>): Estado => ({
      ...novoJogo('comercio'), semestre: 14, caixaCentavos: 0, conformidade: 0,
      encerrado: true, ...patch,
    });
    expect(pontuar(mk({}))).toEqual({
      total: 100, margem: 100, caixa: 0, conformidade: 0,
      margemMediaPct: 0, classificacao: 'Sobreviveu por pouco',
    });
    expect(pontuar(mk({ conformidade: 100 })).total).toBe(350);
    expect(pontuar(mk({ conformidade: 150 })).conformidade).toBe(250);
    expect(pontuar(mk({ conformidade: -10 })).conformidade).toBe(0);
    expect(pontuar(mk({ caixaCentavos: 250_000_000 })).caixa).toBe(350);
    expect(pontuar(mk({ caixaCentavos: 125_000_000, retiradasCentavos: 125_000_000 })).caixa).toBe(350);
    expect(pontuar(mk({ caixaCentavos: -1 })).caixa).toBe(0);
    expect(pontuar(mk({ lucroAcumuladoCentavos: 15_000_000, receitaAcumuladaCentavos: 100_000_000 })).margem).toBe(400);
    expect(pontuar(mk({ lucroAcumuladoCentavos: -5_000_000, receitaAcumuladaCentavos: 100_000_000 })).margem).toBe(0);
    expect(pontuar(mk({ lucroAcumuladoCentavos: -6_000_000, receitaAcumuladaCentavos: 100_000_000 })).total).toBe(0);
    expect(pontuar(mk({
      quebrou: true, conformidade: 100, caixaCentavos: 250_000_000,
      lucroAcumuladoCentavos: 15_000_000, receitaAcumuladaCentavos: 100_000_000,
    }))).toMatchObject({ total: 199, margem: 400, caixa: 350, conformidade: 250, classificacao: 'Quebrou na travessia' });
    const comMargem = { lucroAcumuladoCentavos: 5_000_000, receitaAcumuladaCentavos: 100_000_000 };
    const cls: Array<[number, number, number, string]> = [
      [0, 0, 200, 'Sobreviveu por pouco'], [0, 100_000_000, 340, 'Sobreviveu por pouco'],
      [80, 0, 400, 'Chegou arranhado'], [0, 200_000_000, 480, 'Chegou arranhado'],
      [0, 250_000_000, 550, 'Chegou a 2033'], [60, 200_000_000, 630, 'Chegou a 2033'],
      [60, 250_000_000, 700, 'Chegou forte a 2033'], [100, 200_000_000, 730, 'Chegou forte a 2033'],
    ];
    for (const [conf, caixa, total, nome] of cls) {
      const p = pontuar(mk({ ...comMargem, conformidade: conf, caixaCentavos: caixa }));
      expect(p.total).toBe(total);
      expect(p.classificacao).toBe(nome);
    }
    // travessia exemplar: tudo no teto
    expect(pontuar(mk({
      conformidade: 100, caixaCentavos: 250_000_000,
      lucroAcumuladoCentavos: 15_000_000, receitaAcumuladaCentavos: 100_000_000,
    }))).toMatchObject({ total: 1000, classificacao: 'Travessia exemplar' });
  });
});
