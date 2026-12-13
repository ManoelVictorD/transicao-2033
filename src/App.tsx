import { useMemo, useState } from 'react';
import GraficoCaixa from './GraficoCaixa';
import {
  DADOS_PADRAO,
  FORNECEDORES,
  PERFIS,
  perfilPorId,
  validarDados,
  MAX_IMPORTACAO_CARACTERES,
  type DadosReforma,
  type PerfilId,
} from './lib/dados';
import {
  TOTAL_SEMESTRES,
  novoJogo,
  pontuar,
  rotuloSemestre,
  simularSemestre,
  type Decisoes,
  type Estado,
  type ResultadoSemestre,
} from './lib/engine';
import { EVENTOS } from './lib/eventos';
import { formatarPct, formatarReais, formatarReaisCurto } from './lib/format';
import { armazenamentoLocal, carregarRecordes, salvarRecorde, type Recorde } from './lib/storage';

type Aba = 'jogar' | 'linha-do-tempo' | 'dados' | 'recordes';

const DECISOES_INICIAIS: Decisoes = {
  regime: 'das',
  reprecoPct: 0,
  fornecedorId: 'regular',
  split: 'esperar',
  caixa: 'reserva',
  eventoOpcao: 0,
};

function AvisoContador() {
  return (
    <p className="rounded-md border-2 border-dashed border-coral-600 bg-coral-100 px-4 py-2 text-sm font-semibold text-tinta-900">
      Jogo de simulação, não consultoria tributária: as alíquotas são dados editáveis e podem mudar.
      Para decidir na sua empresa, <span className="underline">confirme com o seu contador</span>.
    </p>
  );
}

function CartaoOpcao(props: {
  nome: string;
  titulo: string;
  descricao: string;
  selecionado: boolean;
  aoSelecionar: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={props.selecionado}
      onClick={props.aoSelecionar}
      className={`w-full rounded-lg border-2 p-3 text-left transition ${
        props.selecionado
          ? 'border-violeta-700 bg-violeta-100 shadow-[3px_3px_0_#4c2a85]'
          : 'border-papel-300 bg-papel-50 hover:border-violeta-600'
      }`}
    >
      <span className="block font-display font-bold text-tinta-900">{props.titulo}</span>
      <span className="mt-1 block text-sm text-tinta-900/80">{props.descricao}</span>
      <span className="sr-only">{props.nome}</span>
    </button>
  );
}

export default function App() {
  const [aba, setAba] = useState<Aba>('jogar');
  const [dados, setDados] = useState<DadosReforma>(DADOS_PADRAO);
  const [estado, setEstado] = useState<Estado | null>(null);
  const [decisoes, setDecisoes] = useState<Decisoes>(DECISOES_INICIAIS);
  const [ultimo, setUltimo] = useState<ResultadoSemestre | null>(null);
  const [recordes, setRecordes] = useState<Recorde[]>(() => carregarRecordes(armazenamentoLocal()));
  const [nomeRecorde, setNomeRecorde] = useState('');
  const [recordeSalvo, setRecordeSalvo] = useState(false);
  const [recordeNaoPersistiu, setRecordeNaoPersistiu] = useState(false);
  const [importacao, setImportacao] = useState('');
  const [mensagemDados, setMensagemDados] = useState('');

  const perfil = estado ? perfilPorId(estado.perfilId) : null;
  const evento = estado && !estado.encerrado ? EVENTOS[estado.semestre] : null;
  const pontuacao = estado?.encerrado ? pontuar(estado) : null;

  const previa = useMemo(() => {
    if (!estado || estado.encerrado) return null;
    try {
      return simularSemestre(estado, dados, decisoes, false).resultado;
    } catch {
      return null;
    }
  }, [estado, dados, decisoes]);

  function comecar(perfilId: PerfilId) {
    setEstado(novoJogo(perfilId));
    setDecisoes(DECISOES_INICIAIS);
    setUltimo(null);
    setRecordeSalvo(false);
    setRecordeNaoPersistiu(false);
    setNomeRecorde('');
    setAba('jogar');
  }

  function fecharSemestre() {
    if (!estado || estado.encerrado) return;
    const { estado: novoEstado, resultado } = simularSemestre(estado, dados, decisoes, true);
    setEstado(novoEstado);
    setUltimo(resultado);
  }

  function salvarMeuRecorde() {
    if (!estado || !pontuacao) return;
    const nome = nomeRecorde.trim() || 'Empresa sem nome';
    const resultado = salvarRecorde(armazenamentoLocal(), {
      nome,
      perfilId: estado.perfilId,
      pontos: pontuacao.total,
      classificacao: pontuacao.classificacao,
      dataIso: new Date().toISOString(),
    });
    setRecordes(resultado.recordes);
    // Só marca "salvo" se persistiu de verdade; senão avisa na tela.
    setRecordeSalvo(resultado.persistido);
    setRecordeNaoPersistiu(!resultado.persistido);
  }

  function editarAliquota(ano: number, campo: 'cbsPct' | 'ibsPct', valor: string) {
    const numero = Number(valor.replace(',', '.'));
    if (!Number.isFinite(numero)) return;
    const candidato: DadosReforma = {
      ...dados,
      versao: 'editado-no-jogo',
      anos: dados.anos.map((a) => (a.ano === ano ? { ...a, [campo]: numero } : a)),
    };
    const validado = validarDados(candidato);
    if (validado) {
      setDados(validado);
      setMensagemDados('Alíquota atualizada — a simulação já usa o novo dado.');
    } else {
      setMensagemDados('Valor fora da faixa aceita (0 a 60%). Nada foi alterado.');
    }
  }

  function importarDados() {
    // Teto ANTES do parse: colar dezenas de MB não congela a aba.
    if (importacao.length > MAX_IMPORTACAO_CARACTERES) {
      setMensagemDados('Texto grande demais para importar (máximo de 100 mil caracteres). Nada foi alterado.');
      return;
    }
    try {
      const parsed: unknown = JSON.parse(importacao);
      const validado = validarDados(parsed);
      if (!validado) {
        setMensagemDados('JSON inválido ou fora do formato esperado. Nada foi alterado.');
        return;
      }
      setDados(validado);
      setMensagemDados(`Dados importados (versão ${validado.versao}).`);
    } catch {
      setMensagemDados('Não consegui ler esse JSON. Nada foi alterado.');
    }
  }

  const abas: { id: Aba; rotulo: string }[] = [
    { id: 'jogar', rotulo: 'Jogar' },
    { id: 'linha-do-tempo', rotulo: 'Linha do tempo' },
    { id: 'dados', rotulo: 'Dados & fontes' },
    { id: 'recordes', rotulo: 'Recordes' },
  ];

  return (
    <div className="min-h-screen bg-papel-100 text-tinta-900">
      <header className="pautado bg-tinta-800 text-papel-50">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono text-xs tracking-[0.3em] text-papel-200 uppercase">
                Reforma tributária · 2027 → 2033 · 14 semestres
              </p>
              <h1 className="mt-2 font-display text-4xl font-black tracking-tight sm:text-5xl">
                Transição <span className="text-coral-600">2033</span>
              </h1>
              <p className="mt-3 max-w-2xl text-papel-100">
                Sete anos de decisões caras, um semestre de cada vez: Simples ou regime regular,
                preço, fornecedor pelo crédito, split payment e caixa. Chegue a 2033 com margem,
                caixa e conformidade — ou quebre no caminho.
              </p>
            </div>
            <span className="carimbo px-3 py-2 font-mono text-sm font-semibold text-verde-100">
              100% local · sem conta
            </span>
          </div>
          <nav aria-label="Seções do jogo" className="mt-6 flex flex-wrap gap-2">
            {abas.map((a) => (
              <button
                key={a.id}
                type="button"
                role="tab"
                aria-selected={aba === a.id}
                onClick={() => setAba(a.id)}
                className={`rounded-full px-4 py-2 font-display font-bold ${
                  aba === a.id
                    ? 'bg-papel-50 text-tinta-900'
                    : 'bg-tinta-900/60 text-papel-100 hover:bg-tinta-900'
                }`}
              >
                {a.rotulo}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <AvisoContador />

        {aba === 'jogar' && !estado && (
          <section aria-label="Escolha o perfil da empresa" className="mt-6">
            <h2 className="font-display text-2xl font-black">Quem você vai atravessar?</h2>
            <p className="mt-1 text-tinta-900/80">
              Três empresas, três travessias diferentes. A reforma não aperta todo mundo igual:
              quem compra muito insumo ganha crédito; quem vende serviço com gente, não.
            </p>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {PERFIS.map((p) => (
                <article
                  key={p.id}
                  className="flex flex-col rounded-xl border-2 border-tinta-800 bg-papel-50 p-5 shadow-[5px_5px_0_#2a1454]"
                >
                  <h3 className="font-display text-xl font-black">{p.nome}</h3>
                  <p className="mt-2 flex-1 text-sm text-tinta-900/85">{p.descricao}</p>
                  <dl className="mt-4 space-y-1 font-mono text-sm">
                    <div className="flex justify-between"><dt>Receita/semestre</dt><dd>{formatarReaisCurto(p.receitaSemestreCentavos)}</dd></div>
                    <div className="flex justify-between"><dt>Insumo (crédito)</dt><dd>{formatarPct(p.insumoPct, 0)}</dd></div>
                    <div className="flex justify-between"><dt>Folha (sem crédito)</dt><dd>{formatarPct(p.folhaPct, 0)}</dd></div>
                    <div className="flex justify-between"><dt>Clientes empresa</dt><dd>{formatarPct(p.mixPj * 100, 0)}</dd></div>
                    <div className="flex justify-between"><dt>DAS efetivo</dt><dd>{formatarPct(p.dasPct)}</dd></div>
                  </dl>
                  <button
                    type="button"
                    onClick={() => comecar(p.id)}
                    className="mt-5 rounded-lg bg-violeta-700 px-4 py-3 font-display font-bold text-papel-50 hover:bg-violeta-600"
                  >
                    Começar com {p.nome.toLowerCase()}
                  </button>
                </article>
              ))}
            </div>
          </section>
        )}

        {aba === 'jogar' && estado && perfil && (
          <section aria-label="Partida" className="mt-6 space-y-6">
            <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
              <div className="rounded-xl border-2 border-tinta-800 bg-papel-50 p-5 shadow-[5px_5px_0_#2a1454]">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-display text-2xl font-black">
                    {perfil.nome} ·{' '}
                    {estado.encerrado
                      ? 'fim da travessia'
                      : `semestre ${rotuloSemestre(estado.semestre)}`}
                  </h2>
                  <p className="font-mono text-sm">
                    {Math.min(estado.semestre, TOTAL_SEMESTRES)} de {TOTAL_SEMESTRES} semestres
                  </p>
                </div>
                <div
                  className="mt-3 h-3 overflow-hidden rounded-full bg-papel-200"
                  role="progressbar"
                  aria-valuenow={estado.semestre}
                  aria-valuemin={0}
                  aria-valuemax={TOTAL_SEMESTRES}
                  aria-label="Progresso da transição"
                >
                  <div
                    className="h-full bg-violeta-700 transition-all"
                    style={{ width: `${(estado.semestre / TOTAL_SEMESTRES) * 100}%` }}
                  />
                </div>
                <GraficoCaixa
                  historico={estado.historico}
                  caixaInicialCentavos={perfil.caixaInicialCentavos}
                />
                <div className="grid grid-cols-2 gap-3 font-mono text-sm sm:grid-cols-4">
                  <div className="rounded-lg bg-papel-100 p-3">
                    <p className="text-xs tracking-wide uppercase">Caixa</p>
                    <p className={`text-lg font-semibold ${estado.caixaCentavos < 0 ? 'text-coral-700' : ''}`}>
                      {formatarReaisCurto(estado.caixaCentavos)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-papel-100 p-3">
                    <p className="text-xs tracking-wide uppercase">Conformidade</p>
                    <p className="text-lg font-semibold">{estado.conformidade}/100</p>
                  </div>
                  <div className="rounded-lg bg-papel-100 p-3">
                    <p className="text-xs tracking-wide uppercase">Lucro acumulado</p>
                    <p className="text-lg font-semibold">{formatarReaisCurto(estado.lucroAcumuladoCentavos)}</p>
                  </div>
                  <div className="rounded-lg bg-papel-100 p-3">
                    <p className="text-xs tracking-wide uppercase">Retiradas</p>
                    <p className="text-lg font-semibold">{formatarReaisCurto(estado.retiradasCentavos)}</p>
                  </div>
                </div>
              </div>

              <aside className="rounded-xl border-2 border-papel-300 bg-papel-50 p-5">
                <h3 className="font-display text-lg font-black">O ano em vigor</h3>
                {(() => {
                  const ano = dados.anos[Math.min(Math.floor(estado.semestre / 2), 6)];
                  return ano ? (
                    <div className="mt-2 space-y-2 text-sm">
                      <p className="font-mono text-base">
                        {ano.ano}: CBS {formatarPct(ano.cbsPct)} · IBS {formatarPct(ano.ibsPct)} ·
                        ICMS/ISS {formatarPct(ano.legadoFator * 100, 0)}
                      </p>
                      <p>{ano.marco}</p>
                      <p className="text-tinta-900/70">
                        Split payment {estado.semestre >= dados.splitDesdeSemestre ? 'disponível' : `a partir de ${rotuloSemestre(dados.splitDesdeSemestre)}`} (dado editável).
                      </p>
                    </div>
                  ) : null;
                })()}
                {ultimo && (
                  <div className="mt-4 border-t-2 border-dashed border-papel-300 pt-4">
                    <h3 className="font-display text-lg font-black">Fechamento {ultimo.rotulo}</h3>
                    <dl className="mt-2 space-y-1 font-mono text-sm">
                      <div className="flex justify-between"><dt>Receita</dt><dd>{formatarReais(ultimo.receitaCentavos)}</dd></div>
                      <div className="flex justify-between"><dt>Insumos</dt><dd>-{formatarReais(ultimo.insumosCentavos)}</dd></div>
                      <div className="flex justify-between"><dt>Folha + fixos</dt><dd>-{formatarReais(ultimo.folhaCentavos + ultimo.fixosCentavos)}</dd></div>
                      <div className="flex justify-between"><dt>Tributo líquido</dt><dd>-{formatarReais(ultimo.tributoCentavos)}</dd></div>
                      {ultimo.creditoCentavos > 0 && (
                        <div className="flex justify-between text-verde-700"><dt>Crédito usado</dt><dd>{formatarReais(ultimo.creditoCentavos)}</dd></div>
                      )}
                      <div className="flex justify-between border-t border-papel-300 pt-1 font-semibold">
                        <dt>Lucro ({formatarPct(ultimo.margemPct)})</dt>
                        <dd>{formatarReais(ultimo.lucroCentavos)}</dd>
                      </div>
                    </dl>
                    <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-tinta-900/85">
                      {ultimo.notas.map((nota) => (
                        <li key={nota}>{nota}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </aside>
            </div>

            {!estado.encerrado && evento && (
              <div className="space-y-6">
                <section aria-label="Evento do semestre" className="rounded-xl border-2 border-coral-600 bg-coral-100/60 p-5">
                  <p className="font-mono text-xs tracking-[0.25em] uppercase">Aconteceu no semestre</p>
                  <h3 className="mt-1 font-display text-xl font-black">{evento.titulo}</h3>
                  <p className="mt-2 max-w-3xl">{evento.texto}</p>
                  <div className="mt-4 grid gap-3 md:grid-cols-2" role="group" aria-label="Como você responde?">
                    {evento.opcoes.map((opcao, i) => (
                      <CartaoOpcao
                        key={opcao.rotulo}
                        nome={`Resposta ${i + 1}`}
                        titulo={opcao.rotulo}
                        descricao={
                          opcao.caixaCentavos === 0
                            ? 'Sem custo imediato de caixa.'
                            : opcao.caixaCentavos < 0
                              ? `Custa ${formatarReaisCurto(-opcao.caixaCentavos)} de caixa.`
                              : `Entra ${formatarReaisCurto(opcao.caixaCentavos)} no caixa.`
                        }
                        selecionado={decisoes.eventoOpcao === i}
                        aoSelecionar={() =>
                          setDecisoes({ ...decisoes, eventoOpcao: i as 0 | 1 })
                        }
                      />
                    ))}
                  </div>
                </section>

                <div className="grid gap-6 lg:grid-cols-2">
                  <section aria-label="Escolha do Simples" className="space-y-3">
                    <h3 className="font-display text-lg font-black">1 · IBS e CBS: dentro ou fora do DAS?</h3>
                    <div className="grid gap-3" role="group" aria-label="Regime do semestre">
                      <CartaoOpcao
                        nome="Regime DAS"
                        titulo="Dentro do DAS (Simples)"
                        descricao={`Guia única de ${formatarPct(perfil.dasPct)} da receita, sem crédito nas compras — e o cliente empresa credita pouco.`}
                        selecionado={decisoes.regime === 'das'}
                        aoSelecionar={() => setDecisoes({ ...decisoes, regime: 'das' })}
                      />
                      <CartaoOpcao
                        nome="Regime regular"
                        titulo="Regime regular (fora do DAS)"
                        descricao="Débito de IBS/CBS menos crédito das compras, crédito integral para o cliente empresa. Apuração mais trabalhosa."
                        selecionado={decisoes.regime === 'regular'}
                        aoSelecionar={() => setDecisoes({ ...decisoes, regime: 'regular' })}
                      />
                    </div>
                  </section>

                  <section aria-label="Reprecificação" className="space-y-3">
                    <h3 className="font-display text-lg font-black">2 · Reprecificação</h3>
                    <div className="rounded-lg border-2 border-papel-300 bg-papel-50 p-4">
                      <label htmlFor="repreco" className="font-semibold">
                        Reajuste de preço do semestre: {formatarPct(decisoes.reprecoPct, 0)}
                      </label>
                      <input
                        id="repreco"
                        type="range"
                        min={-5}
                        max={20}
                        step={1}
                        value={decisoes.reprecoPct}
                        onChange={(e) =>
                          setDecisoes({ ...decisoes, reprecoPct: Number(e.target.value) })
                        }
                        className="mt-3 w-full"
                      />
                      <p className="mt-2 text-sm text-tinta-900/80">
                        IBS/CBS são calculados por fora do preço. Subir protege a margem e custa
                        volume (elasticidade do perfil: {perfil.elasticidade.toString().replace('.', ',')}).
                      </p>
                    </div>
                  </section>

                  <section aria-label="Fornecedor" className="space-y-3">
                    <h3 className="font-display text-lg font-black">3 · Fornecedor pelo crédito</h3>
                    <div className="grid gap-3" role="group" aria-label="Fornecedor do semestre">
                      {FORNECEDORES.map((f) => (
                        <CartaoOpcao
                          key={f.id}
                          nome={f.nome}
                          titulo={f.nome}
                          descricao={f.descricao}
                          selecionado={decisoes.fornecedorId === f.id}
                          aoSelecionar={() => setDecisoes({ ...decisoes, fornecedorId: f.id })}
                        />
                      ))}
                    </div>
                  </section>

                  <div className="space-y-6">
                    <section aria-label="Split payment" className="space-y-3">
                      <h3 className="font-display text-lg font-black">4 · Split payment</h3>
                      <div className="grid gap-3" role="group" aria-label="Adesão ao split">
                        <CartaoOpcao
                          nome="Aderir ao split"
                          titulo="Aderir ao split"
                          descricao="O imposto sai na liquidação: caixa previsível e conformidade maior, sem o float até a guia."
                          selecionado={decisoes.split === 'aderir'}
                          aoSelecionar={() => setDecisoes({ ...decisoes, split: 'aderir' })}
                        />
                        <CartaoOpcao
                          nome="Esperar o split"
                          titulo="Esperar"
                          descricao="O imposto fica no caixa até o vencimento e rende o float — enquanto der."
                          selecionado={decisoes.split === 'esperar'}
                          aoSelecionar={() => setDecisoes({ ...decisoes, split: 'esperar' })}
                        />
                      </div>
                    </section>

                    <section aria-label="Destino do caixa" className="space-y-3">
                      <h3 className="font-display text-lg font-black">5 · Destino do caixa</h3>
                      <div className="grid gap-3" role="group" aria-label="Destino do caixa">
                        <CartaoOpcao
                          nome="Reserva"
                          titulo="Reserva"
                          descricao="Segurar o caixa para o próximo semestre. Conformidade agradece."
                          selecionado={decisoes.caixa === 'reserva'}
                          aoSelecionar={() => setDecisoes({ ...decisoes, caixa: 'reserva' })}
                        />
                        <CartaoOpcao
                          nome="Investir"
                          titulo="Investir em processo e sistema"
                          descricao="Custa 2,5% da receita do semestre e sobe a receita-base em 4% para sempre."
                          selecionado={decisoes.caixa === 'investir'}
                          aoSelecionar={() => setDecisoes({ ...decisoes, caixa: 'investir' })}
                        />
                        <CartaoOpcao
                          nome="Distribuir"
                          titulo="Distribuir aos sócios"
                          descricao="Metade do lucro do semestre sai do caixa — e conta no seu patrimônio final."
                          selecionado={decisoes.caixa === 'distribuir'}
                          aoSelecionar={() => setDecisoes({ ...decisoes, caixa: 'distribuir' })}
                        />
                      </div>
                    </section>
                  </div>
                </div>

                {previa && (
                  <section
                    aria-label="Prévia do semestre"
                    className="rounded-xl border-2 border-dashed border-violeta-700 bg-violeta-100/50 p-5"
                  >
                    <h3 className="font-display text-lg font-black">
                      Prévia de {previa.rotulo} (sem o evento)
                    </h3>
                    <div className="mt-3 grid grid-cols-2 gap-3 font-mono text-sm md:grid-cols-4">
                      <p>Receita<br /><strong>{formatarReaisCurto(previa.receitaCentavos)}</strong></p>
                      <p>Tributo líquido<br /><strong>{formatarReaisCurto(previa.tributoCentavos)}</strong></p>
                      <p>Lucro ({formatarPct(previa.margemPct)})<br /><strong>{formatarReaisCurto(previa.lucroCentavos)}</strong></p>
                      <p>Caixa ao fechar<br /><strong>{formatarReaisCurto(previa.caixaAposCentavos)}</strong></p>
                    </div>
                    <button
                      type="button"
                      onClick={fecharSemestre}
                      className="mt-4 rounded-lg bg-coral-600 px-6 py-3 font-display text-lg font-bold text-papel-50 hover:bg-coral-700"
                    >
                      Fechar o semestre {rotuloSemestre(estado.semestre)}
                    </button>
                  </section>
                )}
              </div>
            )}

            {estado.encerrado && pontuacao && (
              <section aria-label="Resultado final" className="rounded-xl border-2 border-tinta-800 bg-papel-50 p-6 shadow-[5px_5px_0_#2a1454]">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display text-3xl font-black">{pontuacao.classificacao}</h3>
                    <p className="mt-1">
                      {estado.quebrou
                        ? 'O caixa estourou o limite de crédito antes de 2033.'
                        : `A ${perfil.nome.toLowerCase()} atravessou os 14 semestres da transição.`}
                    </p>
                  </div>
                  <p className="carimbo px-4 py-3 font-mono text-2xl font-semibold text-violeta-700">
                    {pontuacao.total} pts
                  </p>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg bg-papel-100 p-4">
                    <p className="text-sm font-semibold">Margem média {formatarPct(pontuacao.margemMediaPct)}</p>
                    <p className="font-mono text-2xl">{pontuacao.margem}/400</p>
                  </div>
                  <div className="rounded-lg bg-papel-100 p-4">
                    <p className="text-sm font-semibold">
                      Caixa + retiradas {formatarReaisCurto(estado.caixaCentavos + estado.retiradasCentavos)}
                    </p>
                    <p className="font-mono text-2xl">{pontuacao.caixa}/350</p>
                  </div>
                  <div className="rounded-lg bg-papel-100 p-4">
                    <p className="text-sm font-semibold">Conformidade {estado.conformidade}/100</p>
                    <p className="font-mono text-2xl">{pontuacao.conformidade}/250</p>
                  </div>
                </div>
                {!recordeSalvo ? (
                  <div className="mt-5 flex flex-wrap items-end gap-3">
                    <div>
                      <label htmlFor="nome-recorde" className="text-sm font-semibold">
                        Nome da empresa no recorde (fica só neste aparelho)
                      </label>
                      <input
                        id="nome-recorde"
                        type="text"
                        maxLength={40}
                        value={nomeRecorde}
                        onChange={(e) => setNomeRecorde(e.target.value)}
                        placeholder="Ex.: Loja da esquina"
                        className="mt-1 block w-64 rounded-lg border-2 border-papel-300 bg-papel-50 px-3 py-2"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={salvarMeuRecorde}
                      className="rounded-lg bg-verde-600 px-5 py-2.5 font-display font-bold text-papel-50 hover:bg-verde-700"
                    >
                      Salvar recorde
                    </button>
                  </div>
                ) : (
                  <p className="mt-5 font-semibold text-verde-700">
                    Recorde salvo neste aparelho — veja na aba Recordes.
                  </p>
                )}
                {recordeNaoPersistiu && (
                  <p className="mt-3 font-semibold text-coral-600" role="alert">
                    Não foi possível gravar o recorde neste aparelho (armazenamento
                    indisponível, modo privado ou cheio). Ele aparece agora, mas some
                    ao recarregar a página.
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => setEstado(null)}
                  className="mt-5 rounded-lg bg-violeta-700 px-6 py-3 font-display font-bold text-papel-50 hover:bg-violeta-600"
                >
                  Jogar de novo
                </button>
              </section>
            )}
          </section>
        )}

        {aba === 'linha-do-tempo' && (
          <section aria-label="Linha do tempo da transição" className="mt-6">
            <h2 className="font-display text-2xl font-black">A travessia, ano a ano</h2>
            <p className="mt-1 max-w-3xl text-tinta-900/80">
              O Brasil troca cinco tributos sobre o consumo (PIS, Cofins, IPI, ICMS e ISS) por um
              IVA dual — CBS federal e IBS de estados e municípios — cobrado no destino, com
              crédito amplo na cadeia. A transição vai de 2027 a 2033.
            </p>
            <ol className="mt-5 space-y-3">
              {dados.anos.map((ano) => (
                <li
                  key={ano.ano}
                  className="grid gap-2 rounded-xl border-2 border-papel-300 bg-papel-50 p-4 sm:grid-cols-[110px_1fr]"
                >
                  <p className="font-display text-2xl font-black text-violeta-700">{ano.ano}</p>
                  <div>
                    <p className="font-mono text-sm">
                      CBS {formatarPct(ano.cbsPct)} · IBS {formatarPct(ano.ibsPct)} · ICMS/ISS{' '}
                      {formatarPct(ano.legadoFator * 100, 0)} do caminho antigo
                    </p>
                    <div
                      className="mt-2 flex h-4 overflow-hidden rounded-full bg-papel-200"
                      aria-hidden="true"
                    >
                      <div className="bg-violeta-700" style={{ width: `${ano.cbsPct * 2.4}%` }} />
                      <div className="bg-coral-600" style={{ width: `${ano.ibsPct * 2.4}%` }} />
                      <div className="bg-papel-300" style={{ width: `${ano.legadoFator * 30}%` }} />
                    </div>
                    <p className="mt-2">{ano.marco}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              <article className="rounded-xl bg-papel-50 p-4">
                <h3 className="font-display font-black">Crédito amplo</h3>
                <p className="mt-1 text-sm">
                  O imposto pago na compra vira crédito para quem compra. Folha de pagamento não
                  gera crédito — por isso serviços sentem mais.
                </p>
              </article>
              <article className="rounded-xl bg-papel-50 p-4">
                <h3 className="font-display font-black">Split payment</h3>
                <p className="mt-1 text-sm">
                  Na liquidação, o banco separa a parte do IBS/CBS e manda direto ao fisco. O
                  imposto deixa de passar pelo seu caixa.
                </p>
              </article>
              <article className="rounded-xl bg-papel-50 p-4">
                <h3 className="font-display font-black">A escolha do Simples</h3>
                <p className="mt-1 text-sm">
                  A cada semestre, a empresa do Simples escolhe: IBS/CBS dentro do DAS ou pelo
                  regime regular, com crédito cheio para o cliente empresa.
                </p>
              </article>
            </div>
          </section>
        )}

        {aba === 'dados' && (
          <section aria-label="Dados e fontes" className="mt-6 space-y-6">
            <div>
              <h2 className="font-display text-2xl font-black">Dados versionados e editáveis</h2>
              <p className="mt-1 max-w-3xl text-tinta-900/80">
                Nenhuma alíquota é fixa no código: o motor recebe este conjunto como parâmetro.
                Edite os valores, exporte ou importe o JSON — quando a regra oficial mudar, o
                jogo muda junto. Versão atual: <strong>{dados.versao}</strong> ({dados.atualizadoEm}).
              </p>
              <p className="mt-2 max-w-3xl text-sm text-tinta-900/75">Fonte: {dados.fonte}</p>
            </div>
            <div className="overflow-x-auto rounded-xl border-2 border-papel-300 bg-papel-50">
              <table className="w-full min-w-[560px] text-left">
                <thead>
                  <tr className="border-b-2 border-papel-300 font-display">
                    <th className="p-3">Ano</th>
                    <th className="p-3">CBS %</th>
                    <th className="p-3">IBS %</th>
                    <th className="p-3">ICMS/ISS restante</th>
                  </tr>
                </thead>
                <tbody>
                  {dados.anos.map((ano) => (
                    <tr key={ano.ano} className="border-b border-papel-200">
                      <td className="p-3 font-mono font-semibold">{ano.ano}</td>
                      <td className="p-3">
                        <input
                          aria-label={`CBS de ${ano.ano} em por cento`}
                          type="number"
                          min={0}
                          max={60}
                          step={0.1}
                          defaultValue={ano.cbsPct}
                          key={`cbs-${ano.ano}-${ano.cbsPct}`}
                          onBlur={(e) => editarAliquota(ano.ano, 'cbsPct', e.target.value)}
                          className="w-24 rounded-md border-2 border-papel-300 px-2 py-1 font-mono"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          aria-label={`IBS de ${ano.ano} em por cento`}
                          type="number"
                          min={0}
                          max={60}
                          step={0.1}
                          defaultValue={ano.ibsPct}
                          key={`ibs-${ano.ano}-${ano.ibsPct}`}
                          onBlur={(e) => editarAliquota(ano.ano, 'ibsPct', e.target.value)}
                          className="w-24 rounded-md border-2 border-papel-300 px-2 py-1 font-mono"
                        />
                      </td>
                      <td className="p-3 font-mono">{formatarPct(ano.legadoFator * 100, 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {mensagemDados && (
              <p role="status" className="rounded-lg bg-verde-100 px-4 py-2 font-semibold text-verde-700">
                {mensagemDados}
              </p>
            )}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border-2 border-papel-300 bg-papel-50 p-4">
                <h3 className="font-display font-black">Exportar os dados atuais</h3>
                <textarea
                  aria-label="JSON dos dados atuais"
                  readOnly
                  value={JSON.stringify(dados, null, 2)}
                  rows={10}
                  className="mt-2 w-full rounded-lg border-2 border-papel-300 bg-papel-100 p-3 font-mono text-xs"
                />
              </div>
              <div className="rounded-xl border-2 border-papel-300 bg-papel-50 p-4">
                <h3 className="font-display font-black">Importar outro conjunto</h3>
                <textarea
                  aria-label="Cole o JSON dos dados para importar"
                  value={importacao}
                  maxLength={MAX_IMPORTACAO_CARACTERES}
                  onChange={(e) => setImportacao(e.target.value)}
                  rows={10}
                  placeholder='Cole aqui um JSON no mesmo formato (anos 2027–2033, alíquotas de 0 a 60%, até 100 mil caracteres).'
                  className="mt-2 w-full rounded-lg border-2 border-papel-300 p-3 font-mono text-xs"
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={importarDados}
                    className="rounded-lg bg-violeta-700 px-4 py-2 font-display font-bold text-papel-50 hover:bg-violeta-600"
                  >
                    Importar dados
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDados(DADOS_PADRAO);
                      setMensagemDados('Dados restaurados para o padrão versionado.');
                    }}
                    className="rounded-lg border-2 border-violeta-700 px-4 py-2 font-display font-bold text-violeta-700 hover:bg-violeta-100"
                  >
                    Restaurar padrão
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {aba === 'recordes' && (
          <section aria-label="Recordes locais" className="mt-6">
            <h2 className="font-display text-2xl font-black">Recordes neste aparelho</h2>
            <p className="mt-1 text-tinta-900/80">
              Sem conta e sem servidor: os recordes vivem no armazenamento local do seu navegador.
            </p>
            {recordes.length === 0 ? (
              <p className="mt-4 rounded-xl border-2 border-dashed border-papel-300 bg-papel-50 p-6 text-center">
                Nenhuma travessia registrada ainda. Jogue os 14 semestres e salve o primeiro recorde.
              </p>
            ) : (
              <ol className="mt-4 space-y-2">
                {recordes.map((r, i) => (
                  <li
                    key={`${r.nome}-${r.dataIso}-${i}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-papel-300 bg-papel-50 p-4"
                  >
                    <p>
                      <strong className="font-display">
                        {i + 1}. {r.nome}
                      </strong>{' '}
                      · {perfilPorId(r.perfilId).nome} · {r.classificacao}
                    </p>
                    <p className="font-mono font-semibold">
                      {r.pontos} pts · {new Date(r.dataIso).toLocaleDateString('pt-BR')}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}
      </main>

      <footer className="border-t-2 border-papel-300 py-6">
        <div className="mx-auto max-w-6xl space-y-2 px-4 text-sm text-tinta-900/75">
          <p>
            Transição 2033 — jogo de gestão da reforma tributária brasileira, em pt-BR. Código
            aberto (MIT), 100% local: nenhum dado sai do seu aparelho.
          </p>
          <p>
            Segurança da informação e Cybersecurity fazem parte do projeto: CSP restritiva, sem
            rastreadores, sem requisições a terceiros. Simulador informativo — confirme com o seu
            contador antes de qualquer decisão fiscal.
          </p>
        </div>
      </footer>
    </div>
  );
}
