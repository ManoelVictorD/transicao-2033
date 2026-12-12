/**
 * console-check.mjs — verificação A39 (console totalmente silencioso).
 *
 * Abre o site construído no Chromium headless com o Playwright
 * (playwright-core, devDependency — sem baixar navegador: o binário vem de
 * CHROMIUM_EXECUTABLE ou do chromium_headless_shell já instalado em
 * ~/.cache/ms-playwright; no CI usa o Chrome pré-instalado no runner).
 *
 * Captura TODAS as mensagens do console (log, info, warning, error),
 * exceções não tratadas (pageerror) e requisições falhadas durante o
 * carregamento + o jogo de verdade (começar, resolver o evento do turno 1,
 * fechar o dia, navegar pelas 4 abas), e sai com código diferente de zero
 * se houver qualquer mensagem — imprimindo a lista completa.
 *
 * Uso:
 *   CHROMIUM_EXECUTABLE=/caminho/do/chrome node scripts/console-check.mjs <url> [timeoutMs]
 */
import { chromium } from 'playwright-core';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const url = process.argv[2];
const timeoutMs = Number(process.argv[3] || 30000);

if (!url) {
  console.error('Uso: node scripts/console-check.mjs <url> [timeoutMs]');
  process.exit(2);
}

const TABS = ['Jogar', 'Linha do tempo', 'Dados & fontes', 'Recordes'];

function findChromium() {
  const candidates = [];
  if (process.env.CHROMIUM_EXECUTABLE) candidates.push(process.env.CHROMIUM_EXECUTABLE);
  if (process.env.CHROME_PATH) candidates.push(process.env.CHROME_PATH);
  // chromium_headless_shell instalado no ambiente (Playwright).
  const cache = join(homedir(), '.cache', 'ms-playwright');
  try {
    for (const entry of readdirSync(cache)) {
      if (entry.startsWith('chromium_headless_shell-')) {
        candidates.push(join(cache, entry, 'chrome-headless-shell-linux64', 'chrome-headless-shell'));
      }
    }
  } catch {
    // sem cache — tenta os binários do sistema
  }
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    candidates.push(p);
  }
  return candidates.find((p) => p && existsSync(p)) ?? null;
}

const executablePath = findChromium();
if (!executablePath) {
  console.error(
    'FALHOU: nenhum binário Chromium/Chrome encontrado.\n' +
      'Defina CHROMIUM_EXECUTABLE com o caminho do binário (ex.: o chromium_headless_shell em ~/.cache/ms-playwright).',
  );
  process.exit(2);
}

const findings = [];
const seen = new Set();
function addFinding(source, type, text) {
  const key = `${source}|${type}|${text}`;
  if (seen.has(key)) return;
  seen.add(key);
  findings.push({ source, type, text });
}

let browser;
try {
  browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  page.on('console', (msg) => {
    addFinding('console', msg.type(), msg.text());
  });
  page.on('pageerror', (error) => {
    addFinding('exception', 'error', String(error));
  });
  page.on('requestfailed', (request) => {
    addFinding('request', 'error', `Failed to load resource: ${request.url()} (${request.failure()?.errorText ?? 'sem detalhe'})`);
  });

  await page.goto(url, { waitUntil: 'load', timeout: timeoutMs });
  await page.waitForTimeout(3000);

  // O app montou? Sem isso o check poderia passar com a página em branco.
  const rootLength = await page.evaluate(() => document.getElementById('root')?.innerHTML.length ?? 0);
  if (!rootLength) {
    console.error('FALHOU: o app não montou (div#root vazia) — o check não vale.');
    process.exitCode = 2;
  } else {
    // Jogo de verdade: começar com comércio, decidir e fechar o semestre.
    await page.getByRole('button', { name: 'Começar com comércio' }).click({ timeout: timeoutMs });
    await page.waitForTimeout(800);
    const turno1 = await page.getByText(/semestre 2027\/1/).count();
    if (turno1 === 0) {
      console.error('FALHOU: o jogo não começou (2027/1 não apareceu) — o check não vale.');
      process.exitCode = 2;
    } else {
      const grupo = page.getByRole('group', { name: 'Regime do semestre' });
      await grupo.getByRole('button').nth(1).click({ timeout: timeoutMs });
      await page.waitForTimeout(600);
      await page.getByRole('button', { name: 'Fechar o semestre 2027/1' }).click({ timeout: timeoutMs });
      await page.waitForTimeout(800);
      const turno2 = await page.getByText(/semestre 2027\/2/).count();
      if (turno2 === 0) {
        console.error('FALHOU: fechar o semestre não avançou para 2027/2 — o check não vale.');
        process.exitCode = 2;
      }
      // Navegar pelas 4 abas do app.
      for (const label of TABS) {
        await page.getByRole('tab', { name: label, exact: true }).click({ timeout: timeoutMs });
        await page.waitForTimeout(600);
      }
    }
  }
} catch (error) {
  console.error(`FALHOU: ${error.message}`);
  process.exitCode = process.exitCode ?? 1;
} finally {
  await browser?.close();
}

if (findings.length > 0) {
  console.error(`FALHOU: ${findings.length} mensagem(ns) no console:`);
  for (const f of findings) console.error(`  [${f.source}/${f.type}] ${f.text}`);
  process.exitCode = 1;
} else if (!process.exitCode) {
  console.log('OK: console totalmente silencioso (0 mensagens) durante carregamento + jogo + navegação.');
}
