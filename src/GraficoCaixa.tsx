/**
 * GraficoCaixa.tsx — gráfico em Canvas da travessia: barras de lucro do
 * semestre (verde/coral) e linha do caixa acumulado (violeta), com o
 * rótulo de cada semestre. Redesenha em resize com devicePixelRatio.
 */

import { useEffect, useRef } from 'react';
import type { ResultadoSemestre } from './lib/engine';
import { formatarReaisCurto } from './lib/format';

interface Props {
  historico: ResultadoSemestre[];
  caixaInicialCentavos: number;
}

export default function GraficoCaixa({ historico, caixaInicialCentavos }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const desenhar = () => {
      const larguraCss = canvas.clientWidth;
      const alturaCss = 260;
      if (larguraCss === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(larguraCss * dpr);
      canvas.height = Math.round(alturaCss * dpr);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, larguraCss, alturaCss);

      const margem = { topo: 26, baixo: 34, esquerda: 14, direita: 14 };
      const areaL = larguraCss - margem.esquerda - margem.direita;
      const areaA = alturaCss - margem.topo - margem.baixo;
      const caixas = [caixaInicialCentavos, ...historico.map((h) => h.caixaAposCentavos)];
      const lucros = historico.map((h) => h.lucroCentavos);
      const maximo = Math.max(...caixas, ...lucros, 1);
      const minimo = Math.min(...caixas, ...lucros, 0);
      const amplitude = maximo - minimo || 1;
      const y = (valor: number) => margem.topo + ((maximo - valor) / amplitude) * areaA;
      const passo = areaL / 14;

      // Grade pautada + linha do zero.
      ctx.strokeStyle = 'rgba(76,42,133,0.16)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i += 1) {
        const gy = margem.topo + (areaA / 4) * i;
        ctx.beginPath();
        ctx.moveTo(margem.esquerda, gy);
        ctx.lineTo(larguraCss - margem.direita, gy);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(36,18,67,0.55)';
      ctx.beginPath();
      ctx.moveTo(margem.esquerda, y(0));
      ctx.lineTo(larguraCss - margem.direita, y(0));
      ctx.stroke();

      // Barras de lucro do semestre.
      historico.forEach((h, i) => {
        const x = margem.esquerda + passo * i + passo * 0.18;
        const larguraBarra = passo * 0.64;
        const topo = y(Math.max(h.lucroCentavos, 0));
        const base = y(Math.min(h.lucroCentavos, 0));
        ctx.fillStyle = h.lucroCentavos >= 0 ? 'rgba(47,125,79,0.75)' : 'rgba(217,72,28,0.8)';
        ctx.fillRect(x, topo, larguraBarra, Math.max(base - topo, 2));
        ctx.fillStyle = '#241243';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(h.rotulo, margem.esquerda + passo * i + passo / 2, alturaCss - 18);
      });

      // Linha do caixa.
      ctx.strokeStyle = '#4c2a85';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      caixas.forEach((caixa, i) => {
        const x = margem.esquerda + passo * Math.max(i - 0.5, 0) + (i === 0 ? passo * 0.18 : passo / 2);
        const yy = y(caixa);
        if (i === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      });
      ctx.stroke();
      ctx.fillStyle = '#4c2a85';
      caixas.forEach((caixa, i) => {
        const x = margem.esquerda + passo * Math.max(i - 0.5, 0) + (i === 0 ? passo * 0.18 : passo / 2);
        ctx.beginPath();
        ctx.arc(x, y(caixa), 3.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Rótulos dos extremos.
      ctx.fillStyle = '#241243';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`caixa ${formatarReaisCurto(caixas[caixas.length - 1] ?? 0)}`, margem.esquerda, 16);
      ctx.textAlign = 'right';
      ctx.fillText('barras: lucro do semestre', larguraCss - margem.direita, 16);
    };
    desenhar();
    if (typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(desenhar);
    observador.observe(canvas);
    return () => observador.disconnect();
  }, [historico, caixaInicialCentavos]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={
        historico.length === 0
          ? 'Gráfico da travessia: ainda sem semestres fechados.'
          : `Gráfico da travessia com ${historico.length} semestres fechados. Caixa atual: ${formatarReaisCurto(historico[historico.length - 1]?.caixaAposCentavos ?? 0)}.`
      }
      className="h-[260px] w-full"
    />
  );
}
