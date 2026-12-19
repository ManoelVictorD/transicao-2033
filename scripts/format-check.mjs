// Format check (ESP-17): espaco no fim de linha e quebra final.
// Exclui dado gerado/snapshot/lockfile (nao e codigo-fonte).
// Sem race de caminho (CodeQL js/file-system-race #8): o tipo vem do
// Dirent da leitura do diretorio e o conteudo e lido pelo descritor
// aberto (openSync + fstatSync + readFileSync(fd)), nunca stat/exists
// por caminho seguido de leitura por caminho. O_NOFOLLOW recusa symlink
// trocado entre a listagem e a abertura.
import { closeSync, constants, fstatSync, openSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const pular = new Set(['node_modules','.git','coverage','dist','data','visual-baselines','visual-regression-snapshots','__snapshots__','target']);
let erros = 0, total = 0;
function lerArquivo(caminho) {
  const fd = openSync(caminho, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  try {
    if (!fstatSync(fd).isFile()) return null;
    return readFileSync(fd, 'utf8');
  } finally { closeSync(fd); }
}
(function andar(d){ for (const entrada of readdirSync(d, { withFileTypes: true })) {
  const n = entrada.name;
  if (pular.has(n)) continue;
  const p = join(d,n);
  if (entrada.isDirectory()) andar(p);
  else if (entrada.isFile() && /\.(mjs|js|cjs|json|md|html|css|yml|yaml)$/.test(n) && !/lock|sbom/i.test(n)) {
    const t = lerArquivo(p);
    if (t === null) continue;
    total++;
    if (/[ \t]+\n/.test(t)) { console.error('espaco no fim:', p); erros++; }
    if (t && !t.endsWith('\n')) { console.error('sem quebra final:', p); erros++; }
  } } })('.');
if (erros) process.exit(1);
console.log(`format ok: ${total} arquivos`);
