import { describe, expect, it } from "vitest";
import { foldLines } from "../server/events";
import { csvCell } from "../server/exports";
import { readDimensions, readTags } from "../server/model";
import { categoryLabel } from "../server/reference";
import { formatDate, formatPrice, formatWeight, mondayOf, plural } from "../src/format";

const plain = (text: string) => text.replace(/[  ]/g, " ");

describe("fiches", () => {
  it("lit les dimensions quand il y en a", () => {
    expect(readDimensions("80x40x35")).toEqual({ width: 80, depth: 40, height: 35 });
    expect(readDimensions("")).toBeNull();
    expect(readDimensions("80 cm")).toBeNull();
  });

  it("lit les deux formats d'étiquettes", () => {
    expect(readTags('["lot","à tester"]')).toEqual(["lot", "à tester"]);
    expect(readTags("lot, à tester,")).toEqual(["lot", "à tester"]);
    expect(readTags("")).toEqual([]);
    expect(readTags("[]")).toEqual([]);
  });

  it("nomme les rayons", () => {
    expect(categoryLabel("velo")).toBe("Cycles");
    expect(categoryLabel("bateau")).toBe("Divers");
  });
});

describe("formats d'échange", () => {
  it("protège les cellules CSV", () => {
    expect(csvCell("Table")).toBe("Table");
    expect(csvCell('Écran 24"; noir')).toBe('"Écran 24""; noir"');
  });

  it("replie les lignes trop longues", () => {
    expect(foldLines("a".repeat(75))).toBe("a".repeat(75));
    const folded = foldLines(`${"b".repeat(160)}\r\nfin`).split("\r\n");
    expect(folded.map((line) => line.length)).toEqual([75, 75, 12, 3]);
  });
});

describe("affichage", () => {
  it("met en forme dates, prix et poids", () => {
    expect(formatDate("2026-12-03")).toBe("jeu. 3 déc. 2026");
    expect(plain(formatPrice(1234.5))).toBe("1 234,50 €");
    expect(plain(formatWeight(58.25))).toMatch(/^58,[23] kg$/);
    expect(plural(1, "don")).toBe("1 don");
    expect(plural(3, "don")).toBe("3 dons");
  });

  it("retrouve le lundi de la semaine", () => {
    expect(mondayOf(new Date(2026, 11, 3))).toBe("2026-11-30");
    expect(mondayOf(new Date(2026, 10, 1))).toBe("2026-10-26");
  });
});
