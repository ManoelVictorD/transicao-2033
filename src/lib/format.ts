/** Formatação pt-BR de valores em centavos e percentuais. */

export function formatarReais(centavos: number): string {
  const sinal = centavos < 0 ? '-' : '';
  const abs = Math.abs(Math.round(centavos));
  const reais = Math.floor(abs / 100);
  const cents = abs % 100;
  const reaisFmt = reais.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sinal}R$ ${reaisFmt},${cents.toString().padStart(2, '0')}`;
}

export function formatarReaisCurto(centavos: number): string {
  const abs = Math.abs(centavos) / 100;
  const sinal = centavos < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sinal}R$ ${(abs / 1_000_000).toFixed(2).replace('.', ',')} mi`;
  if (abs >= 1_000) return `${sinal}R$ ${(abs / 1_000).toFixed(1).replace('.', ',')} mil`;
  return formatarReais(centavos);
}

export function formatarPct(pct: number, casas = 1): string {
  return `${pct.toFixed(casas).replace('.', ',')}%`;
}
