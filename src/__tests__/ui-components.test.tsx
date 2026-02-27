/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Alert from "@/components/ui/Alert";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";

describe("Button", () => {
  it("rendert mit Text", () => {
    render(<Button>Klick mich</Button>);
    expect(screen.getByText("Klick mich")).toBeInTheDocument();
  });

  it("hat primären Style als Default", () => {
    render(<Button>Test</Button>);
    const btn = screen.getByText("Test");
    expect(btn.className).toContain("bg-blue-600");
  });

  it("hat sekundären Style bei variant=secondary", () => {
    render(<Button variant="secondary">Test</Button>);
    const btn = screen.getByText("Test");
    expect(btn.className).toContain("bg-neutral-800");
  });

  it("ist disabled wenn disabled prop gesetzt", () => {
    render(<Button disabled>Test</Button>);
    expect(screen.getByText("Test")).toBeDisabled();
  });

  it("hat volle Breite bei fullWidth", () => {
    render(<Button fullWidth>Test</Button>);
    expect(screen.getByText("Test").className).toContain("w-full");
  });

  it("ruft onClick auf", () => {
    const fn = jest.fn();
    render(<Button onClick={fn}>Klick</Button>);
    fireEvent.click(screen.getByText("Klick"));
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe("Badge", () => {
  it("rendert mit Text", () => {
    render(<Badge>Status</Badge>);
    expect(screen.getByText("Status")).toBeInTheDocument();
  });

  it("zeigt Icon wenn übergeben", () => {
    render(<Badge icon="🔑">Login</Badge>);
    expect(screen.getByText("🔑")).toBeInTheDocument();
  });

  it("hat korrekte Farbe für Variante", () => {
    render(<Badge variant="green">Aktiv</Badge>);
    const badge = screen.getByText("Aktiv").closest("span");
    expect(badge?.className).toContain("bg-green-950");
  });
});

describe("Alert", () => {
  it("rendert Error-Alert", () => {
    render(<Alert variant="error">Fehler!</Alert>);
    expect(screen.getByText("Fehler!")).toBeInTheDocument();
  });

  it("zeigt Schließen-Button bei onDismiss", () => {
    const fn = jest.fn();
    render(<Alert onDismiss={fn}>Fehler!</Alert>);
    const closeBtn = screen.getByLabelText("Schließen");
    fireEvent.click(closeBtn);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("zeigt keinen Schließen-Button ohne onDismiss", () => {
    render(<Alert>Info</Alert>);
    expect(screen.queryByLabelText("Schließen")).not.toBeInTheDocument();
  });
});

describe("Card", () => {
  it("rendert Kinder", () => {
    render(<Card>Inhalt</Card>);
    expect(screen.getByText("Inhalt")).toBeInTheDocument();
  });

  it("hat korrekte Basis-Klassen", () => {
    const { container } = render(<Card>Test</Card>);
    const card = container.firstChild as HTMLElement;
    expect(card.className).toContain("bg-neutral-900");
    expect(card.className).toContain("rounded-2xl");
  });
});

describe("Input", () => {
  it("rendert mit Label", () => {
    render(<Input label="E-Mail" />);
    expect(screen.getByText("E-Mail")).toBeInTheDocument();
  });

  it("zeigt Fehler-Text", () => {
    render(<Input label="Name" error="Pflichtfeld" />);
    expect(screen.getByText("Pflichtfeld")).toBeInTheDocument();
  });

  it("hat Fehlerstil bei error", () => {
    render(<Input label="Test" error="Fehler" />);
    const input = screen.getByRole("textbox");
    expect(input.className).toContain("border-red-600");
  });
});
