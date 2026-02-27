import { calcNetMinutes, formatMinutes } from "@/lib/utils";

describe("calcNetMinutes", () => {
  it("berechnet korrekte Arbeitsminuten", () => {
    expect(calcNetMinutes("08:00", "17:00", 30)).toBe(510); // 8.5h = 510min
  });

  it("berechnet ohne Pause", () => {
    expect(calcNetMinutes("09:00", "17:00", 0)).toBe(480); // 8h
  });

  it("gibt 0 zurück bei fehlender Startzeit (Urlaub/Krank)", () => {
    expect(calcNetMinutes(null, "17:00", 0)).toBe(0);
  });

  it("gibt 0 zurück bei fehlender Endzeit", () => {
    expect(calcNetMinutes("08:00", null, 0)).toBe(0);
  });

  it("gibt 0 zurück bei leeren Strings", () => {
    expect(calcNetMinutes("", "", 0)).toBe(0);
  });

  it("gibt 0 zurück bei undefined", () => {
    expect(calcNetMinutes(undefined, undefined, 0)).toBe(0);
  });

  it("gibt 0 zurück bei ungültigen Zeitwerten", () => {
    expect(calcNetMinutes("abc", "def", 0)).toBe(0);
  });

  it("behandelt fehlende Pause als 0", () => {
    // breakMinutes als NaN/undefined → || 0 greift
    expect(calcNetMinutes("08:00", "09:00", NaN)).toBe(60);
  });
});

describe("formatMinutes", () => {
  it("formatiert Stunden und Minuten korrekt", () => {
    expect(formatMinutes(510)).toBe("8h 30m");
  });

  it("formatiert 0 Minuten", () => {
    expect(formatMinutes(0)).toBe("0h 00m");
  });

  it("formatiert volle Stunden", () => {
    expect(formatMinutes(480)).toBe("8h 00m");
  });

  it("formatiert nur Minuten", () => {
    expect(formatMinutes(45)).toBe("0h 45m");
  });

  it("paddet einstellige Minuten mit 0", () => {
    expect(formatMinutes(65)).toBe("1h 05m");
  });
});
