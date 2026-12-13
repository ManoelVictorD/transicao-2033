// Auditoria de profundidade 13/12/2026 — limiares exatos de formatação,
// validação de dados importados, caminhos do motor que a suíte original
// não exercitava (split indisponível, caixa negativo/juros, quebra,
// distribuição com prejuízo, partida encerrada) e bordas dos recordes.
import { describe, expect, it } from 'vitest';
import {
  DADOS_PADRAO, fornecedorPorId, perfilPorId, validarDados,
} from '../src/lib/dados';
import {
  novoJogo, pontuar, simularSemestre, validarDecisoes,
  type Decisoes, type Estado,
} from '../src/lib/engine';
import { formatarPct, formatarReais, formatarReaisCurto } from '../src/lib/format';
import { carregarRecordes, salvarRecorde, type Recorde } from '../src/lib/storage';

const BASE: Decisoes = {
  regime: 'regular', reprecoPct: 3, fornecedorId: 'regular',
  split: 'aderir', caixa: 'reserva', eventoOpcao: 0,
};

describe('formatação nos limiares', () => {
  it('reais: zero, centavos, milhar, negativo e arredondamento', () => {
    expect(formatarReais(0)).toBe('R$ 0,00');
    expect(formatarReais(5)).toBe('R$ 0,05');
    expect(formatarReais(123456789)).toBe('R$ 1.234.567,89');
    expect(formatarReais(-150)).toBe('-R$ 1,50');
    expect(formatarReais(149.6)).toBe('R$ 1,50'); // arredonda centavo fracionário
  });

  it('reais curtos: fronteira mil/milhão e negativo', () => {
    expect(formatarReaisCurto(99_999)).toBe('R$ 999,99');
    expect(formatarReaisCurto(100_000)).toBe('R$ 1,0 mil');
    expect(formatarReaisCurto(99_999_999)).toBe('R$ 1000,0 mil');
    expect(formatarReaisCurto(100_000_000)).toBe('R$ 1,00 mi');
    expect(formatarReaisCurto(-250_000)).toBe('-R$ 2,5 mil');
  });

  it('percentual: casas, sinal e zero', () => {
    expect(formatarPct(0)).toBe('0,0%');
    expect(formatarPct(-3.25, 2)).toBe('-3,25%');
    expect(formatarPct(26.5, 0)).toBe('27%');
  });
});

describe('dados importados: cada fronteira da validação', () => {
  const copia = () => JSON.parse(JSON.stringify(DADOS_PADRAO)) as Record<string, unknown>;

  it('aceita o padrão e devolve cópia normalizada (sem campos extras)', () => {
    const bruto = { ...copia(), campoInventado: 'x' };
    const validado = validarDados(bruto);
    expect(validado).not.toBeNull();
    expect(validado).not.toHaveProperty('campoInventado');
    expect(validado?.anos).toHaveLength(7);
  });

  it('recusa ano fora de ordem, alíquota fora da faixa e legado fora de 0..1', () => {
    const anoTrocado = copia();
    (anoTrocado.anos as { ano: number }[])[3].ano = 2099;
    expect(validarDados(anoTrocado)).toBeNull();

    const aliquotaAlta = copia();
    (aliquotaAlta.anos as { cbsPct: number }[])[0].cbsPct = 60.01;
    expect(validarDados(aliquotaAlta)).toBeNull();
    const aliquotaTeto = copia();
    (aliquotaTeto.anos as { cbsPct: number }[])[0].cbsPct = 60;
    expect(validarDados(aliquotaTeto)).not.toBeNull();

    const legado = copia();
    (legado.anos as { legadoFator: number }[])[0].legadoFator = 1.01;
    expect(validarDados(legado)).toBeNull();
  });

  it('recusa split fora de 0..13, versão vazia e tipos errados', () => {
    expect(validarDados({ ...copia(), splitDesdeSemestre: 14 })).toBeNull();
    expect(validarDados({ ...copia(), splitDesdeSemestre: 13 })).not.toBeNull();
    expect(validarDados({ ...copia(), splitDesdeSemestre: 1.5 })).toBeNull();
    expect(validarDados({ ...copia(), versao: '' })).toBeNull();
    expect(validarDados({ ...copia(), anos: 'não-lista' })).toBeNull();
    expect(validarDados(null)).toBeNull();
    expect(validarDados([1, 2])).toBeNull();
  });

  it('perfil/fornecedor desconhecido lança erro nomeado (nunca undefined)', () => {
    expect(perfilPorId('comercio').id).toBe('comercio');
    expect(() => perfilPorId('agro' as never)).toThrow('Perfil desconhecido');
    expect(fornecedorPorId('sem-nota').creditoPct).toBe(0);
    expect(() => fornecedorPorId('__proto__')).toThrow('Fornecedor desconhecido');
  });
});

describe('motor: caminhos de borda', () => {
  it('validarDecisoes aceita repreço exatamente -5 e +20, recusa fora', () => {
    expect(validarDecisoes({ ...BASE, reprecoPct: -5 })).not.toBeNull();
    expect(validarDecisoes({ ...BASE, reprecoPct: 20 })).not.toBeNull();
    expect(validarDecisoes({ ...BASE, reprecoPct: -5.01 })).toBeNull();
    expect(validarDecisoes({ ...BASE, reprecoPct: 20.01 })).toBeNull();
    expect(validarDecisoes({ ...BASE, reprecoPct: NaN })).toBeNull();
    expect(validarDecisoes({ ...BASE, eventoOpcao: 2 })).toBeNull();
    expect(validarDecisoes({ ...BASE, fornecedorId: 'fantasma' })).toBeNull();
  });

  it('partida encerrada e semestre fora da transição lançam, sem mutar', () => {
    const encerrado: Estado = { ...novoJogo('comercio'), encerrado: true };
    expect(() => simularSemestre(encerrado, DADOS_PADRAO, BASE, true)).toThrow('Partida encerrada');
    const fora: Estado = { ...novoJogo('comercio'), semestre: 99 };
    expect(() => simularSemestre(fora, DADOS_PADRAO, BASE, true)).toThrow('Semestre fora da transição');
  });

  it('split aderido antes de abrir não dá bônus nem float; depois dá +2', () => {
    // DADOS_PADRAO: splitDesdeSemestre = 1. Semestre 0 = ainda fechado.
    const cedo = simularSemestre(novoJogo('servicos'), DADOS_PADRAO, BASE, false);
    expect(cedo.resultado.notas.some((n) => n.includes('ainda não disponível'))).toBe(true);
    const depois = simularSemestre(cedo.estado, DADOS_PADRAO, BASE, false);
    expect(depois.resultado.notas.some((n) => n.includes('Split aderido'))).toBe(true);
    // Esperar (sem split) rende float e custa conformidade.
    const semSplit = simularSemestre(
      { ...novoJogo('servicos'), semestre: 2 }, DADOS_PADRAO,
      { ...BASE, split: 'esperar' }, false,
    );
    expect(semSplit.resultado.notas.some((n) => n.includes('float'))).toBe(true);
  });

  it('caixa negativo paga juros, derruba conformidade e pode quebrar', () => {
    const apertado: Estado = { ...novoJogo('comercio'), caixaCentavos: -14_000_000 };
    const { estado, resultado } = simularSemestre(apertado, DADOS_PADRAO, BASE, false);
    expect(resultado.notas.some((n) => n.includes('juros'))).toBe(true);
    expect(estado.conformidade).toBeLessThan(65);

    const quebrado: Estado = { ...novoJogo('comercio'), caixaCentavos: -100_000_000 };
    const fim = simularSemestre(quebrado, DADOS_PADRAO, BASE, false);
    expect(fim.estado.quebrou).toBe(true);
    expect(fim.estado.encerrado).toBe(true);
    expect(pontuar(fim.estado).total).toBeLessThanOrEqual(199);
    expect(pontuar(fim.estado).classificacao).toBe('Quebrou na travessia');
  });

  it('distribuir com prejuízo não retira nada (retirada nunca negativa)', () => {
    const estado: Estado = { ...novoJogo('servicos'), caixaCentavos: 0 };
    const { estado: depois } = simularSemestre(
      estado, DADOS_PADRAO,
      { ...BASE, regime: 'das', fornecedorId: 'sem-nota', reprecoPct: -5, caixa: 'distribuir' },
      false,
    );
    expect(depois.retiradasCentavos).toBeGreaterThanOrEqual(0);
  });

  it('conformidade fica presa entre 0 e 100 mesmo com extremos', () => {
    const alto: Estado = { ...novoJogo('industria'), conformidade: 100 };
    expect(simularSemestre(alto, DADOS_PADRAO, BASE, false).estado.conformidade).toBe(100);
    const baixo: Estado = { ...novoJogo('industria'), conformidade: 0, caixaCentavos: -1 };
    const resultado = simularSemestre(
      baixo, DADOS_PADRAO,
      { ...BASE, fornecedorId: 'sem-nota', split: 'esperar' }, false,
    );
    expect(resultado.estado.conformidade).toBeGreaterThanOrEqual(0);
  });

  it('pontuar: faixas de classificação e tetos por componente', () => {
    const perfeito: Estado = {
      ...novoJogo('industria'), conformidade: 100,
      caixaCentavos: 250_000_000, retiradasCentavos: 0,
      lucroAcumuladoCentavos: 15_000_000, receitaAcumuladaCentavos: 100_000_000,
    };
    const p = pontuar(perfeito);
    expect(p).toMatchObject({ margem: 400, caixa: 350, conformidade: 250, total: 1000 });
    expect(p.classificacao).toBe('Travessia exemplar');

    const zerado: Estado = {
      ...novoJogo('comercio'), conformidade: 0, caixaCentavos: 0,
      lucroAcumuladoCentavos: -10_000_000, receitaAcumuladaCentavos: 100_000_000,
    };
    expect(pontuar(zerado).total).toBe(0);
    expect(pontuar(zerado).classificacao).toBe('Sobreviveu por pouco');
    // Sem receita acumulada, margem média é 0 (não NaN).
    expect(pontuar(novoJogo('comercio')).margemMediaPct).toBe(0);
  });

  it('prévia sem evento não aplica efeito do evento; com evento aplica', () => {
    const inicio = novoJogo('comercio');
    const previa = simularSemestre(inicio, DADOS_PADRAO, BASE, false);
    const fechamento = simularSemestre(inicio, DADOS_PADRAO, BASE, true);
    expect(previa.resultado.notas.length).toBeLessThan(fechamento.resultado.notas.length);
    expect(fechamento.estado.historico).toHaveLength(1);
    expect(inicio.historico).toHaveLength(0); // entrada não mutada
  });
});

describe('recordes: bordas de validação e ordenação', () => {
  const recorde = (nome: string, pontos: number): Recorde => ({
    nome, perfilId: 'comercio', pontos,
    classificacao: 'Chegou a 2033', dataIso: '2026-12-13',
  });
  const memoria = (inicial: string | null = null) => {
    let valor = inicial;
    return {
      getItem: () => valor,
      setItem: (_k: string, v: string) => { valor = v; },
      ler: () => valor,
    };
  };

  it('pontos 0 e 1000 valem; 1001, fracionário e nome de 41 não', () => {
    const storage = memoria();
    expect(salvarRecorde(storage, recorde('Zero', 0)).persistido).toBe(true);
    expect(salvarRecorde(storage, recorde('Mil', 1000)).persistido).toBe(true);
    expect(salvarRecorde(storage, recorde('Mil e um', 1001)).persistido).toBe(false);
    expect(salvarRecorde(storage, recorde('Fração', 500.5)).persistido).toBe(false);
    expect(salvarRecorde(storage, recorde('x'.repeat(41), 500)).persistido).toBe(false);
    expect(salvarRecorde(storage, recorde('x'.repeat(40), 500)).persistido).toBe(true);
    expect(carregarRecordes(storage).map((r) => r.pontos)).toEqual([1000, 500, 0]);
  });

  it('armazenamento gigante (>20 mil caracteres) é descartado inteiro', () => {
    const gigante = memoria(JSON.stringify([recorde('x'.repeat(20_100), 10)]));
    expect(carregarRecordes(gigante)).toEqual([]);
    const naoLista = memoria('{"nome":"x"}');
    expect(carregarRecordes(naoLista)).toEqual([]);
  });

  it('recorde novo abaixo do top-10 não entra, mas a escrita confirma', () => {
    const storage = memoria();
    for (let i = 0; i < 10; i += 1) salvarRecorde(storage, recorde(`Jogador ${i}`, 900 - i));
    const resultado = salvarRecorde(storage, recorde('Último', 10));
    expect(resultado.persistido).toBe(true);
    expect(resultado.recordes).toHaveLength(10);
    expect(resultado.recordes.some((r) => r.nome === 'Último')).toBe(false);
    // Empate mantém quem já estava (ordenação estável).
    const empate = salvarRecorde(storage, recorde('Empatado', 900));
    expect(empate.recordes[0].nome).toBe('Jogador 0');
  });

  it('data inválida e perfil desconhecido no armazenamento são descartados', () => {
    const storage = memoria(JSON.stringify([
      { ...recorde('Bom', 100) },
      { ...recorde('Data ruim', 200), dataIso: 'não-é-data' },
      { ...recorde('Perfil ruim', 300), perfilId: 'agro' },
      null, 'lixo', 42,
    ]));
    expect(carregarRecordes(storage).map((r) => r.nome)).toEqual(['Bom']);
  });
});
