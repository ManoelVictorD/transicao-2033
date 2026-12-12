import { describe, expect, it } from 'vitest';
import { DADOS_PADRAO, type PerfilId } from '../src/lib/dados';
import { novoJogo, pontuar, simularSemestre, type Decisoes } from '../src/lib/engine';
import { formatarPct, formatarReais, formatarReaisCurto } from '../src/lib/format';

function jogar(perfil: PerfilId, decisoes: Decisoes): number {
  let estado = novoJogo(perfil);
  while (!estado.encerrado) {
    estado = simularSemestre(estado, DADOS_PADRAO, decisoes, true).estado;
  }
  return pontuar(estado).total;
}

const REGULAR: Decisoes = {
  regime: 'regular',
  reprecoPct: 3,
  fornecedorId: 'regular',
  split: 'aderir',
  caixa: 'reserva',
  eventoOpcao: 0,
};
const ATALHO: Decisoes = {
  regime: 'regular',
  reprecoPct: 0,
  fornecedorId: 'sem-nota',
  split: 'esperar',
  caixa: 'distribuir',
  eventoOpcao: 1,
};

describe('balanceamento (a lição do jogo tem que valer na conta)', () => {
  it('o atalho sem nota perde para a travessia organizada nos 3 perfis', () => {
    for (const perfil of ['comercio', 'servicos', 'industria'] as const) {
      expect(jogar(perfil, REGULAR)).toBeGreaterThan(jogar(perfil, ATALHO));
    }
  });

  it('em serviços e indústria, regime regular vence o DAS com o mesmo fornecedor', () => {
    const das: Decisoes = { ...REGULAR, regime: 'das' };
    expect(jogar('servicos', REGULAR)).toBeGreaterThan(jogar('servicos', das));
    expect(jogar('industria', REGULAR)).toBeGreaterThan(jogar('industria', das));
  });

  it('nenhuma estratégia fixa gabarita o jogo', () => {
    for (const perfil of ['comercio', 'servicos', 'industria'] as const) {
      expect(jogar(perfil, REGULAR)).toBeLessThan(900);
      expect(jogar(perfil, { ...REGULAR, regime: 'das', fornecedorId: 'simples' })).toBeLessThan(900);
    }
  });
});

describe('formatação pt-BR', () => {
  it('reais em centavos com milhar e sinal', () => {
    expect(formatarReais(123456)).toBe('R$ 1.234,56');
    expect(formatarReais(-500)).toBe('-R$ 5,00');
    expect(formatarReais(0)).toBe('R$ 0,00');
  });

  it('reais curtos e percentuais com vírgula', () => {
    expect(formatarReaisCurto(90_000_000)).toBe('R$ 900,0 mil');
    expect(formatarReaisCurto(140_000_000)).toBe('R$ 1,40 mi');
    expect(formatarPct(11.2)).toBe('11,2%');
  });
});
