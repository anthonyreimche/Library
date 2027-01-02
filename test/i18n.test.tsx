// Safelight — founded and principally authored by Anthony Reimche.
// Copyright (C) 2026 Anthony Reimche. Licensed under the GNU GPL v3 with an
// attribution-preservation term (GPL v3 §7b) — see LICENSE. This notice must
// be preserved in derived versions.

// Library in the interface's language (Safelight 3.2.11, #326). Its text is
// keyed by the English: the module reads it through api.i18n, and what it
// registers (the module's label) Safelight translates under the same key. Every
// locale file translates every key the extension shows; en.json holds only the
// English plural forms.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { activate } from "../src/index";
import { LibraryStatusBar, LibraryView } from "../src/LibraryView";
import { LibraryToolbar } from "../src/LibraryToolbar";
import { fakeApi, locale, photo, type Message } from "./support/fake-api";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LOCALES = join(ROOT, "locales");
const manifest = JSON.parse(readFileSync(join(ROOT, "safelight.json"), "utf8")) as {
  name: string;
  minAppVersion: string;
  languages: { available: string[] };
};
const TRANSLATIONS = manifest.languages.available.filter((code) => code !== "en");

const placeholders = (message: Message) => {
  const texts = typeof message === "string" ? [message] : Object.values(message).filter((t) => t !== undefined);
  return [...new Set(texts.flatMap((text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1])))].sort();
};

const PHOTOS = [photo("a"), photo("b"), photo("c"), photo("d")];
const flush = () => act(async () => {});

afterEach(cleanup);

/** Every key Library shows: what it registers, and what its views ask for in
 *  every state they have, the Export data answers included. */
async function shownKeys(): Promise<Set<string>> {
  const keys = new Set<string>([manifest.name]);
  const empty = fakeApi();
  activate(empty.api);
  for (const m of empty.modules) keys.add(m.label);
  render(<LibraryView />);
  render(<LibraryStatusBar />);
  cleanup();

  const emptyFolder = fakeApi({ photos: PHOTOS, visible: [] });
  activate(emptyFolder.api);
  render(<LibraryView />);
  cleanup();

  const filtered = fakeApi({ photos: PHOTOS, visible: [], filterActive: true });
  activate(filtered.api);
  render(<LibraryView />);
  cleanup();

  const r = fakeApi({ photos: PHOTOS, selectedIds: ["a"] });
  activate(r.api);
  render(<LibraryView />);
  act(() => r.registry.setState({ librarySorts: { lens: { id: "lens", label: "Lens" } } }));
  fireEvent.click(screen.getByRole("button", { name: "Sort direction: descending" }));
  act(() => r.ui.setState({ viewMode: "list" }));
  act(() => r.project.setState({ importDone: 1, importTotal: 4 }));
  fireEvent.click(screen.getByRole("button", { name: "Stop" }));
  cleanup();

  const exports = [
    { selectedIds: ["a"], exported: 1 },
    { selectedIds: ["a"], exported: 0 },
    { selectedIds: ["a", "b"], exported: 2 },
    { selectedIds: ["a", "b"], exported: 0 },
    { selectedIds: ["a", "b", "c"], exported: 2 },
  ];
  const asked = [empty.asked, emptyFolder.asked, filtered.asked, r.asked];
  for (const options of exports) {
    const e = fakeApi({ photos: PHOTOS, ...options });
    activate(e.api);
    render(<LibraryToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Export data…" }));
    await flush();
    expect(e.alerts).toHaveLength(1);
    asked.push(e.asked);
    cleanup();
  }
  for (const set of asked) for (const k of set) keys.add(k);
  return keys;
}

describe("Library in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.3.1");
  });

  it("translates every key it shows, in every language, with the same placeholders", async () => {
    const keys = [...(await shownKeys())].sort();
    for (const code of TRANSLATIONS) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
    const en = locale("en");
    expect(Object.keys(en).filter((k) => !keys.includes(k)), "en has unused").toEqual([]);
    for (const [k, message] of Object.entries(en)) {
      expect(typeof message, `en ${k} is a plural message`).toBe("object");
      expect(placeholders(message), `en ${k}`).toEqual(placeholders(k));
    }
  });

  it("counts and labels the toolbar in the language in use", () => {
    const fr = locale("fr");
    const r = fakeApi({ photos: PHOTOS, selectedIds: ["a", "b"], language: "fr", messages: fr });
    activate(r.api);
    render(<LibraryToolbar />);
    expect(screen.getByRole("status").textContent).toBe("4 photos · 2 sélectionnées");
    expect(screen.getByRole("button", { name: "Retirer" }).title).toBe("Retirer du catalogue (Delete)");
    expect(screen.getByRole("button", { name: "Grille" })).toBeTruthy();
    expect(r.sortMenus.at(-1)?.[0].items.map((o) => o.label)).toContain("Note");
  });

  it.each(TRANSLATIONS)("names the photos' listbox in the language in use (%s)", (code) => {
    const messages = locale(code);
    const r = fakeApi({ photos: PHOTOS, language: code, messages });
    activate(r.api);
    render(<LibraryView />);
    expect(messages.Photos).toBeTruthy();
    expect(screen.getByRole("listbox", { name: String(messages.Photos) })).toBeTruthy();
  });

  it("counts the catalogue in Chinese, whose count has one form", () => {
    const r = fakeApi({ photos: [photo("a")], language: "zh-Hans", messages: locale("zh-Hans") });
    activate(r.api);
    render(<LibraryStatusBar />);
    expect(screen.getByText("目录中有 1 张照片")).toBeTruthy();
  });

  it("answers Export data in the language in use, the singular for one sidecar", async () => {
    const de = locale("de");
    const r = fakeApi({ photos: PHOTOS, selectedIds: ["a", "b", "c"], exported: 1, language: "de", messages: de });
    activate(r.api);
    render(<LibraryToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Daten exportieren…" }));
    await flush();
    expect(r.alerts[0].title).toBe("Daten exportieren");
    expect(r.alerts[0].message).toMatch(/^1 Sidecar-Datei \(„<Name>\.safelight\.json“\) wurde .* Bei 2 ist das Schreiben fehlgeschlagen\./);
  });
});
