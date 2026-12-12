import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../src/App';

describe('interface do jogo', () => {
  it('mostra o aviso do contador e os 3 perfis', () => {
    render(<App />);
    expect(screen.getAllByText(/confirme com o seu contador/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /começar com comércio/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /começar com serviços/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /começar com indústria/i })).toBeInTheDocument();
  });

  it('começa a partida e fecha o primeiro semestre', async () => {
    const usuario = userEvent.setup();
    render(<App />);
    await usuario.click(screen.getByRole('button', { name: /começar com comércio/i }));
    expect(screen.getByRole('heading', { name: /comércio · semestre 2027\/1/i })).toBeInTheDocument();
    expect(screen.getByText(/a primeira nota com cbs/i)).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: /fechar o semestre 2027\/1/i }));
    expect(screen.getByRole('heading', { name: /comércio · semestre 2027\/2/i })).toBeInTheDocument();
    expect(screen.getByText(/fechamento 2027\/1/i)).toBeInTheDocument();
  });

  it('navega pelas 4 abas', async () => {
    const usuario = userEvent.setup();
    render(<App />);
    await usuario.click(screen.getByRole('tab', { name: 'Linha do tempo' }));
    expect(screen.getByText(/a travessia, ano a ano/i)).toBeInTheDocument();
    await usuario.click(screen.getByRole('tab', { name: 'Dados & fontes' }));
    expect(screen.getByText(/dados versionados e editáveis/i)).toBeInTheDocument();
    await usuario.click(screen.getByRole('tab', { name: 'Recordes' }));
    expect(screen.getByText(/recordes neste aparelho/i)).toBeInTheDocument();
    await usuario.click(screen.getByRole('tab', { name: 'Jogar' }));
    expect(screen.getByText(/quem você vai atravessar/i)).toBeInTheDocument();
  });

  it('rejeita importação de dados inválida sem quebrar', async () => {
    const usuario = userEvent.setup();
    render(<App />);
    await usuario.click(screen.getByRole('tab', { name: 'Dados & fontes' }));
    await usuario.type(
      screen.getByLabelText(/cole o json dos dados para importar/i),
      '{{"anos": [[]]}',
    );
    await usuario.click(screen.getByRole('button', { name: /importar dados/i }));
    expect(screen.getByText(/nada foi alterado/i)).toBeInTheDocument();
  });
});
