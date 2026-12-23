import { describe, expect, it } from "vitest";
import {
  costToBase,
  findInputUnit,
  formatQuantity,
  fromBase,
  inputUnitsFor,
  parseDecimal,
  round3,
  toBase,
} from "./units";

describe("parseDecimal", () => {
  it("entiende coma decimal y punto de miles", () => {
    expect(parseDecimal("1,5")).toBe(1.5);
    expect(parseDecimal("1.500")).toBe(1500);
    expect(parseDecimal("2.500,75")).toBe(2500.75);
    expect(parseDecimal("0.5")).toBe(0.5);
    expect(parseDecimal(" 60000 ")).toBe(60000);
    expect(parseDecimal("")).toBeNaN();
    expect(parseDecimal("abc")).toBeNaN();
  });
});

describe("conversiones de unidades", () => {
  it("convierte kilos, libras, litros y galones a la unidad base", () => {
    expect(toBase(2.5, findInputUnit("GRAM", "kg")!.factor)).toBe(2500);
    expect(toBase(3, findInputUnit("GRAM", "lb")!.factor)).toBe(1500);
    expect(toBase(1.5, findInputUnit("MILLILITER", "l")!.factor)).toBe(1500);
    expect(toBase(2, findInputUnit("MILLILITER", "gal")!.factor)).toBe(7570);
  });

  it("incluye la presentación de compra del insumo", () => {
    const presentation = { name: "Paquete x 50", size: 50 };
    const units = inputUnitsFor("UNIT", presentation).map((u) => u.label);
    expect(units).toEqual(["und", "Paquete x 50"]);
    expect(toBase(3, findInputUnit("UNIT", "presentacion", presentation)!.factor)).toBe(150);
  });

  it("no ofrece unidades de otra magnitud", () => {
    expect(findInputUnit("UNIT", "kg")).toBeNull();
    expect(findInputUnit("GRAM", "l")).toBeNull();
    expect(findInputUnit("GRAM", "presentacion")).toBeNull();
  });

  it("admite fracciones y redondea a 3 decimales", () => {
    expect(toBase(0.5, 1)).toBe(0.5);
    expect(round3(0.1 + 0.2)).toBe(0.3);
    expect(fromBase(1234, 1000)).toBe(1.234);
  });

  it("pasa el costo por kilo a costo por gramo", () => {
    expect(costToBase(60000, 1000)).toBe(60);
  });
});

describe("formatQuantity", () => {
  it("muestra kilos y litros desde 1.000 g o ml", () => {
    expect(formatQuantity(20000, "GRAM")).toBe("20 kg");
    expect(formatQuantity(1500, "MILLILITER")).toBe("1,5 L");
    expect(formatQuantity(850, "GRAM")).toBe("850 g");
  });

  it("muestra fracciones de unidad", () => {
    expect(formatQuantity(0.5, "UNIT")).toBe("0,5 und");
    expect(formatQuantity(1500, "UNIT")).toBe("1.500 und");
  });
});
