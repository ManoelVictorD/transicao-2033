// Regressão A69 (auditoria 14/12): o job socket usa o mesmo pin de
// Node do resto do repo (24.24.0), nunca a faixa solta "24".
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("pin de Node no socket.yml", () => {
  it("node-version é 24.24.0", () => {
    const yml = readFileSync(".github/workflows/socket.yml", "utf8");
    expect(yml).toContain("node-version: 24.24.0");
    expect(yml).not.toMatch(/node-version:\s*24\s*$/m);
  });
});
