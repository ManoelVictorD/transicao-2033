import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { validarDecisoes } from "../src/lib/engine";

// Cobertura de ramificacoes (A204, ESP-14): cada saida de validarDecisoes
// exercitada dos dois lados. Ramificacao e transferencia de controle;
// exercitar nao prova correcao, so mede o que o teste alcanca.
const boa = { regime: "regular", reprecoPct: 3, fornecedorId: "regular", split: "aderir", caixa: "reserva", eventoOpcao: 0 };
describe("ramificacoes de validarDecisoes", () => {
  it("recusa ausencia e tipo errado antes de olhar campo", () => {
    expect(validarDecisoes(null)).toBeNull();
    expect(validarDecisoes("regular")).toBeNull();
    expect(validarDecisoes(42)).toBeNull();
  });
  it("regime fora do par das e regular nao passa", () => {
    expect(validarDecisoes({ ...boa, regime: "lucro" })).toBeNull();
    expect(validarDecisoes({ ...boa, regime: "das" })?.regime).toBe("das");
  });
  it("repreco exige numero finito dentro da faixa de menos 5 a 20", () => {
    expect(validarDecisoes({ ...boa, reprecoPct: "3" })).toBeNull();
    expect(validarDecisoes({ ...boa, reprecoPct: Number.NaN })).toBeNull();
    expect(validarDecisoes({ ...boa, reprecoPct: -6 })).toBeNull();
    expect(validarDecisoes({ ...boa, reprecoPct: 21 })).toBeNull();
    expect(validarDecisoes({ ...boa, reprecoPct: -5 })?.reprecoPct).toBe(-5);
    expect(validarDecisoes({ ...boa, reprecoPct: 20 })?.reprecoPct).toBe(20);
  });
  it("fornecedor precisa ser texto de catalogo conhecido", () => {
    expect(validarDecisoes({ ...boa, fornecedorId: 7 })).toBeNull();
    expect(validarDecisoes({ ...boa, fornecedorId: "inventado" })).toBeNull();
    expect(validarDecisoes({ ...boa, fornecedorId: "simples" })?.fornecedorId).toBe("simples");
  });
  it("split, caixa e evento fecham o funil", () => {
    expect(validarDecisoes({ ...boa, split: "talvez" })).toBeNull();
    expect(validarDecisoes({ ...boa, split: "esperar" })?.split).toBe("esperar");
    expect(validarDecisoes({ ...boa, caixa: "gastar" })).toBeNull();
    expect(validarDecisoes({ ...boa, caixa: "investir" })?.caixa).toBe("investir");
    expect(validarDecisoes({ ...boa, caixa: "distribuir" })?.caixa).toBe("distribuir");
    expect(validarDecisoes({ ...boa, eventoOpcao: 2 })).toBeNull();
    expect(validarDecisoes({ ...boa, eventoOpcao: 1 })?.eventoOpcao).toBe(1);
    expect(validarDecisoes(boa)).toEqual(boa);
  });
  it("artefatos da passada A204 presentes e nomeados", () => {
    expect(readFileSync("docs/REVISAO-DESENHO-SEGURANCA.md", "utf8")).toContain("PW.2");
    expect(readFileSync("docs/SLO.md", "utf8")).toContain("DiRT");
    expect(readFileSync("docs/ESPECIALISTAS.md", "utf8")).toContain("2027-01-01");
  });
});
