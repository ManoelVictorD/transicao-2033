// @vitest-environment node
// Regressao CodeQL #8 (js/file-system-race, 2026-12-19): o format-check
// nao pode checar por caminho (stat/exists) e depois ler por caminho;
// le pelo descritor aberto e o Dirent decide diretorio/arquivo.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('format-check sem race de caminho', () => {
  it('usa openSync+fstatSync+readFileSync(fd), sem stat/exists por caminho', () => {
    const codigo = readFileSync('scripts/format-check.mjs', 'utf8');
    expect(codigo).toContain('openSync');
    expect(codigo).toContain('fstatSync(fd)');
    expect(codigo).toContain('readFileSync(fd');
    expect(codigo).toContain('withFileTypes: true');
    expect(codigo).not.toMatch(/\bstatSync\s*\(/);
    expect(codigo).not.toMatch(/\bexistsSync\s*\(/);
    expect(codigo).not.toMatch(/readFileSync\(p/);
  });

  it('roda de verdade: aceita limpo, reprova espaco final e ignora symlink', () => {
    const dir = mkdtempSync(join(tmpdir(), 'format-check-'));
    writeFileSync(join(dir, 'limpo.md'), 'texto\n');
    const script = join(process.cwd(), 'scripts/format-check.mjs');
    const ok = execFileSync(process.execPath, [script], { cwd: dir, encoding: 'utf8' });
    expect(ok).toContain('format ok: 1 arquivos');
    // Symlink para fora nao e seguido (Dirent nao e arquivo regular).
    symlinkSync('/etc/hostname', join(dir, 'link.md'));
    const comLink = execFileSync(process.execPath, [script], { cwd: dir, encoding: 'utf8' });
    expect(comLink).toContain('format ok: 1 arquivos');
    writeFileSync(join(dir, 'sujo.md'), 'texto \n');
    expect(() => execFileSync(process.execPath, [script], { cwd: dir, encoding: 'utf8' })).toThrow();
  });
});
