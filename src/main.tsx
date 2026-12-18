import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/inter';
import App from './App';

// Frame-buster (baseline A7/A39): o GitHub Pages não permite header de
// segurança, então a proteção contra framing é feita aqui, em JS. Se o
// jogo estiver dentro de um iframe de outra origem, ele sai do iframe.
// A falha é silenciosa de propósito: nada é escrito no console.
try {
  if (window.top && window.top !== window.self) {
    window.top.location.href = window.self.location.href;
  }
} catch {
  // Origem cruzada: não dá para sair do iframe nem ler o topo.
  // O jogo continua funcionando dentro do frame; o CSP via <meta>
  // continua valendo para scripts, estilos e conexões.
}

const root = document.getElementById('root');
if (!root) throw new Error('Elemento #root não encontrado.');
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// PWA (ESP-07): SW versionado, sem telemetria; API nunca cacheada.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
  });
}
