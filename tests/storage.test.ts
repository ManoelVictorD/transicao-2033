import { describe, expect, it } from 'vitest';
import { carregarRecordes, salvarRecorde, type Recorde } from '../src/lib/storage';

function storageFalso(inicial: Record<string, string> = {}) {
  const mapa = new Map(Object.entries(inicial));
  return {
    getItem: (chave: string) => mapa.get(chave) ?? null,
    setItem: (chave: string, valor: string) => {
      mapa.set(chave, valor);
    },
    mapa,
  };
}

const RECORDE: Recorde = {
  nome: 'Loja da esquina',
  perfilId: 'comercio',
  pontos: 720,
  classificacao: 'Chegou forte a 2033',
  dataIso: '2026-12-12T00:00:00.000Z',
};

describe('recordes locais', () => {
  it('salva, carrega e ordena por pontos', () => {
    const storage = storageFalso();
    salvarRecorde(storage, RECORDE);
    salvarRecorde(storage, { ...RECORDE, nome: 'Outra', pontos: 900 });
    const recordes = carregarRecordes(storage);
    expect(recordes.map((r) => r.pontos)).toEqual([900, 720]);
  });

  it('limita a 10 recordes', () => {
    const storage = storageFalso();
    for (let i = 0; i < 15; i += 1) {
      salvarRecorde(storage, { ...RECORDE, nome: `Empresa ${i}`, pontos: 100 + i });
    }
    expect(carregarRecordes(storage)).toHaveLength(10);
  });

  it('descarta armazenamento corrompido ou adulterado', () => {
    expect(carregarRecordes(storageFalso({ 'transicao-2033:recordes:v1': 'não é json' }))).toEqual([]);
    expect(carregarRecordes(storageFalso({ 'transicao-2033:recordes:v1': '{"x":1}' }))).toEqual([]);
    const adulterado = JSON.stringify([
      { nome: '<script>alert(1)</script>', perfilId: 'comercio', pontos: 99999, classificacao: 'x', dataIso: RECORDE.dataIso },
      { nome: 'Válida', perfilId: 'servicos', pontos: 500, classificacao: 'Chegou a 2033', dataIso: RECORDE.dataIso },
      { nome: 'Sem data', perfilId: 'servicos', pontos: 500, classificacao: 'x', dataIso: 'ontem' },
    ]);
    const recordes = carregarRecordes(storageFalso({ 'transicao-2033:recordes:v1': adulterado }));
    expect(recordes).toHaveLength(1);
    expect(recordes[0]?.nome).toBe('Válida');
  });

  it('sem armazenamento, devolve lista vazia e avisa que não persistiu', () => {
    expect(carregarRecordes(null)).toEqual([]);
    const resultado = salvarRecorde(null, RECORDE);
    expect(resultado.recordes).toEqual([RECORDE]);
    expect(resultado.persistido).toBe(false);
  });

  it('rejeita recorde inválido ao salvar', () => {
    const storage = storageFalso();
    const resultado = salvarRecorde(storage, { ...RECORDE, pontos: -5 });
    expect(resultado.recordes).toEqual([]);
    expect(resultado.persistido).toBe(false);
  });

  it('falha de escrita (cota/modo privado) avisa persistido=false', () => {
    const storage = {
      getItem: () => null,
      setItem: () => { throw new Error('QuotaExceededError'); },
    };
    const resultado = salvarRecorde(storage, RECORDE);
    expect(resultado.persistido).toBe(false);
    expect(resultado.recordes).toEqual([RECORDE]);
  });

  it('escrita que funciona confirma persistido=true', () => {
    const storage = storageFalso();
    expect(salvarRecorde(storage, RECORDE).persistido).toBe(true);
  });
});
