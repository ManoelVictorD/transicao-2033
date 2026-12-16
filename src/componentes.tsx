// componentes.tsx — extraído de App.tsx na elevação 16/12/2026
// (monolito de UI >800 linhas). Sem mudança de comportamento.

export function AvisoContador() {
  return (
    <p className="rounded-md border-2 border-dashed border-coral-600 bg-coral-100 px-4 py-2 text-sm font-semibold text-tinta-900">
      Jogo de simulação, não consultoria tributária: as alíquotas são dados editáveis e podem mudar.
      Para decidir na sua empresa, <span className="underline">confirme com o seu contador</span>.
    </p>
  );
}

export function CartaoOpcao(props: {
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

