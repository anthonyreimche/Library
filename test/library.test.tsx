// The Library module as it was built in: the module it registers, the toolbar's
// actions and controls, the grid's selection, opening and dragging, and the
// empty states.

import { afterEach, describe, expect, it } from "vitest";
import * as React from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { activate, MODULE_ID, STYLESHEET_ID } from "../src/index";
import { LibraryStatusBar, LibraryView } from "../src/LibraryView";
import { LibraryToolbar } from "../src/LibraryToolbar";
import { LibraryGrid, PHOTOS_DRAG_TYPE } from "../src/LibraryGrid";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fakeApi, GRID_SIZE, photo, TOKENS, type Rig } from "./support/fake-api";
import { toolbarCss } from "../src/LibraryToolbar";

afterEach(cleanup);

const PHOTOS = [photo("a"), photo("b"), photo("c"), photo("d")];

function rig(options: Parameters<typeof fakeApi>[0] = {}): Rig {
  const r = fakeApi({ photos: PHOTOS, ...options });
  activate(r.api);
  return r;
}

const cell = (id: string) => document.querySelector<HTMLElement>(`[data-photo-id="${id}"]`)!;
const grid = () => screen.getByRole("listbox", { name: "Photos" });
const selected = (r: Rig) => [...r.catalog.getState().selectedIds].sort();
const flush = () => act(async () => {});

/** Whether a text selection starting now would go ahead, as the browser asks
 *  the page with a cancellable `selectstart` before it selects. */
function selectionStarts(): boolean {
  const e = new Event("selectstart", { bubbles: true, cancelable: true });
  document.body.dispatchEvent(e);
  return !e.defaultPrevented;
}

/** The declarations of the stylesheet rule whose selector is exactly `selector`. */
function rule(css: string, selector: string): string {
  const line = css.split("\n").find((l) => l.slice(0, l.indexOf("{")).trim() === selector);
  if (!line) throw new Error(`no rule for ${selector}`);
  return line.slice(line.indexOf("{") + 1, line.lastIndexOf("}"));
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = () => JSON.parse(readFileSync(join(ROOT, "safelight.json"), "utf8")) as { minAppVersion: string };
const versionParts = (v: string) => v.split(".").map(Number);

describe("activate", () => {
  it("registers the Library module under its built-in id, with its status bar", () => {
    const r = rig();
    expect(r.modules).toHaveLength(1);
    expect(r.modules[0]).toMatchObject({ id: MODULE_ID, label: "Library", component: LibraryView });
    expect(MODULE_ID).toBe("library");
    expect(r.modules[0].statusBar).toBe(LibraryStatusBar);
  });

  it("registers one stylesheet whose every rule has no specificity of its own", () => {
    const r = rig();
    expect(r.stylesheets.map((s) => s.id)).toEqual([STYLESHEET_ID]);
    const selectors = r.stylesheets[0].css
      .split("\n")
      .filter((line) => line.includes("{"))
      .map((line) => line.slice(0, line.indexOf("{")).trim());
    expect(selectors.length).toBeGreaterThan(0);
    for (const s of selectors) expect(s.startsWith(":where(")).toBe(true);
  });
});

describe("LibraryView", () => {
  it("holds the culling shortcuts while it is mounted", () => {
    const r = rig();
    const { unmount } = render(<LibraryView />);
    expect(r.cullingMounted()).toBe(1);
    unmount();
    expect(r.cullingMounted()).toBe(0);
  });

  it("lays out the toolbar, the sub-bar slot and the grid in that order", () => {
    rig();
    render(<LibraryView />);
    const toolbar = screen.getByRole("group", { name: "View mode" });
    const subbar = document.querySelector('[data-slot="library-subbar"]')!;
    expect(toolbar.compareDocumentPosition(subbar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(subbar.compareDocumentPosition(grid()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("counts the catalogue in the status bar", () => {
    const r = rig({ photos: [photo("a")] });
    render(<LibraryStatusBar />);
    expect(screen.getByText("1 photo in catalogue")).toBeTruthy();
    act(() => r.catalog.setState({ photos: PHOTOS }));
    expect(screen.getByText("4 photos in catalogue")).toBeTruthy();
  });
});

describe("LibraryToolbar", () => {
  it("counts the photos and the selection", () => {
    rig({ selectedIds: ["a", "b"] });
    render(<LibraryToolbar />);
    expect(screen.getByRole("status").textContent).toBe("4 photos · 2 selected");
  });

  it("shows the selection actions only while photos are selected", () => {
    const r = rig();
    render(<LibraryToolbar />);
    expect(screen.queryByRole("button", { name: "Remove" })).toBeNull();
    act(() => r.catalog.setState({ selectedIds: new Set(["a"]) }));
    expect(screen.getByRole("button", { name: "Remove" })).toBeTruthy();
  });

  it("rotates the selection either way", () => {
    const r = rig({ selectedIds: ["a", "c"] });
    render(<LibraryToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Rotate counter-clockwise" }));
    fireEvent.click(screen.getByRole("button", { name: "Rotate clockwise" }));
    expect(r.calls).toEqual([
      ["rotatePhotos", ["a", "c"], -90],
      ["rotatePhotos", ["a", "c"], 90],
    ]);
  });

  it("removes through core's Remove, which asks in core's words", async () => {
    const r = rig({ selectedIds: ["a", "b"] });
    render(<LibraryToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    await flush();
    expect(r.confirms).toEqual([]);
    expect(r.calls).toEqual([["removeFromCatalog", ["a", "b"]]]);
  });

  it("writes the sidecars and says how many", async () => {
    const r = rig({ selectedIds: ["a", "b"], exported: 2 });
    render(<LibraryToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Export data…" }));
    await flush();
    expect(r.calls).toEqual([["exportPhotoData", ["a", "b"]]]);
    expect(r.alerts).toEqual([
      {
        title: "Export data",
        message:
          "Wrote 2 sidecar files (“<name>.safelight.json”) next to the selected photos. Move the photos with their sidecars and the next project to scan them will pick up the ratings, labels and edits.",
      },
    ]);
  });

  it("says it couldn't write the sidecars when none were written, in core's words", async () => {
    const r = rig({ selectedIds: ["a", "b"], exported: 0 });
    render(<LibraryToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Export data…" }));
    await flush();
    expect(r.alerts).toEqual([
      {
        title: "Export data",
        message:
          "Couldn't write the sidecar files next to the selected photos. Check that the folder isn't read-only or full, then try again.",
      },
    ]);
  });

  it("names how many sidecars failed when only some were written", async () => {
    const r = rig({ selectedIds: ["a", "b", "c"], exported: 2 });
    render(<LibraryToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Export data…" }));
    await flush();
    expect(r.alerts.map((a) => a.message)).toEqual([
      "Wrote 2 sidecar files (“<name>.safelight.json”) next to the selected photos. Couldn't write 1. Move the photos with their sidecars and the next project to scan them will pick up the ratings, labels and edits.",
    ]);
  });

  it("still answers when the export throws, saying nothing was written", async () => {
    const logged: unknown[][] = [];
    const error = console.error;
    console.error = (...args: unknown[]) => void logged.push(args);
    try {
      const r = rig({ selectedIds: ["a"], exportError: new Error("EPERM") });
      render(<LibraryToolbar />);
      fireEvent.click(screen.getByRole("button", { name: "Export data…" }));
      await flush();
      expect(r.alerts.map((a) => a.message)).toEqual([
        "Couldn't write the sidecar file next to the selected photo. Check that the folder isn't read-only or full, then try again.",
      ]);
      expect(logged).toHaveLength(1);
    } finally {
      console.error = error;
    }
  });

  it("doesn't count a virtual copy or a photo with no open folder as a failure, as core doesn't write them", async () => {
    const r = rig({
      photos: [photo("a", { copyOf: "c" }), photo("b", { directoryHandle: null }), photo("c")],
      selectedIds: ["a", "b", "c"],
      exported: 1,
    });
    render(<LibraryToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Export data…" }));
    await flush();
    expect(r.alerts.map((a) => a.message)).toEqual([
      "Wrote 1 sidecar file (“<name>.safelight.json”) next to the selected photos. Move the photos with their sidecars and the next project to scan them will pick up the ratings, labels and edits.",
    ]);
  });

  it("sorts by the built-in fields, and lists an extension's sorts under Metadata", () => {
    const r = rig();
    render(<LibraryToolbar />);
    expect(r.sortMenus.at(-1)).toEqual([
      {
        items: [
          { value: "dateImported", label: "Imported" },
          { value: "dateCreated", label: "Captured" },
          { value: "dateEdited", label: "Edited" },
          { value: "filename", label: "Name" },
          { value: "rating", label: "Rating" },
        ],
      },
    ]);

    act(() => r.registry.setState({ librarySorts: { lens: { id: "lens", label: "Lens" } } }));
    expect(r.sortMenus.at(-1)?.[1]).toEqual({ title: "Metadata", items: [{ value: "lens", label: "Lens" }] });

    fireEvent.change(screen.getByRole("combobox", { name: "Sort photos by" }), { target: { value: "lens" } });
    expect(r.ui.getState()).toMatchObject({ sortField: "lens", sortDirection: "desc" });
  });

  it("flips the sort direction", () => {
    const r = rig();
    render(<LibraryToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Sort direction: descending" }));
    expect(r.ui.getState().sortDirection).toBe("asc");
    expect(screen.getByRole("button", { name: "Sort direction: ascending" }).title).toBe("Ascending");
  });

  it("switches between grid and list", () => {
    const r = rig();
    render(<LibraryToolbar />);
    const grid = screen.getByRole("button", { name: "Grid" });
    const list = screen.getByRole("button", { name: "List" });
    expect([grid.getAttribute("aria-pressed"), list.getAttribute("aria-pressed")]).toEqual(["true", "false"]);
    fireEvent.click(list);
    expect(r.ui.getState().viewMode).toBe("list");
    expect(list.getAttribute("aria-pressed")).toBe("true");
  });

  it("sizes the thumbnails over core's range", () => {
    const r = rig();
    render(<LibraryToolbar />);
    const size = screen.getByRole("slider", { name: "Thumbnail size" }) as HTMLInputElement;
    expect([size.min, size.max, size.step, size.value]).toEqual(
      [GRID_SIZE.min, GRID_SIZE.max, GRID_SIZE.step, 200].map(String),
    );
    fireEvent.change(size, { target: { value: "260" } });
    expect(r.ui.getState().gridSize).toBe(260);
  });

  it("shows the import's progress with Stop in place of the count", () => {
    const r = rig();
    act(() => r.project.setState({ importDone: 1, importTotal: 4 }));
    render(<LibraryToolbar />);
    expect(screen.getByRole("status").textContent).toBe("Importing 1/4…");
    expect(screen.getByRole("progressbar", { name: "Importing" }).getAttribute("aria-valuenow")).toBe("25");
    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(r.calls).toEqual([["stopImport"]]);

    act(() => r.project.setState({ importDone: 4 }));
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
  });

  it("names the live rotate and remove shortcuts in the tooltips, following a rebind", () => {
    const r = rig({ selectedIds: ["a"] });
    render(<LibraryToolbar />);
    const ccw = screen.getByRole("button", { name: "Rotate counter-clockwise" });
    const cw = screen.getByRole("button", { name: "Rotate clockwise" });
    const remove = screen.getByRole("button", { name: "Remove" });
    expect([ccw.title, cw.title, remove.title]).toEqual([
      "Rotate counter-clockwise (Alt+[)",
      "Rotate clockwise (Alt+])",
      "Remove from catalogue (Delete)",
    ]);

    act(() => r.keybindings.setState({ overrides: { "photo.rotateCW": "Ctrl+R", "photo.rotateCCW": "" } }));
    expect(cw.title).toBe("Rotate clockwise (Ctrl+R)");
    expect(ccw.title).toBe("Rotate counter-clockwise");
  });

  it("names the keys in the tooltips while the filter hides part of the selection, as both act on it all", () => {
    rig({ visible: [PHOTOS[0], PHOTOS[1]], selectedIds: ["a", "c"] });
    render(<LibraryToolbar />);
    const titles = ["Rotate counter-clockwise", "Rotate clockwise", "Remove"].map(
      (name) => screen.getByRole("button", { name }).title,
    );
    expect(titles).toEqual([
      "Rotate counter-clockwise (Alt+[)",
      "Rotate clockwise (Alt+])",
      "Remove from catalogue (Delete)",
    ]);
  });

  it("draws Remove and Stop as plain buttons, leaving the red to the confirmation", () => {
    const r = rig({ selectedIds: ["a"] });
    act(() => r.project.setState({ importDone: 1, importTotal: 4 }));
    render(<LibraryToolbar />);
    expect(screen.getByRole("button", { name: "Remove" }).dataset.variant).toBe("secondary");
    expect(screen.getByRole("button", { name: "Stop" }).dataset.variant).toBe("secondary");
  });

  it("draws the sort direction like the toolbar's other small buttons", () => {
    rig();
    render(<LibraryToolbar />);
    const dir = screen.getByRole("button", { name: "Sort direction: descending" });
    expect([dir.dataset.variant, dir.dataset.size]).toEqual(["secondary", "sm"]);
  });

  it("acts on the whole selection when the filter hides part of it, as core's keys and photo menu do", async () => {
    const r = rig({ visible: [PHOTOS[0], PHOTOS[1]], selectedIds: ["c", "a", "d"] });
    render(<LibraryToolbar />);
    expect(screen.getByRole("status").textContent).toBe("2 photos · 3 selected");
    fireEvent.click(screen.getByRole("button", { name: "Rotate clockwise" }));
    fireEvent.click(screen.getByRole("button", { name: "Export data…" }));
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    await flush();
    expect(r.calls).toEqual([
      ["rotatePhotos", ["a", "c", "d"], 90],
      ["exportPhotoData", ["a", "c", "d"]],
      ["removeFromCatalog", ["a", "c", "d"]],
    ]);
  });

  it("acts on every selected member of a collapsed stack, not only the cover shown", async () => {
    const stacked = [
      photo("a", { stackId: "s", stackCover: true }),
      photo("b", { stackId: "s" }),
      photo("c"),
      photo("d"),
      photo("e"),
    ];
    const r = rig({ photos: stacked, visible: [stacked[0], stacked[2], stacked[3], stacked[4]], selectedIds: ["a", "b"] });
    render(<LibraryToolbar />);
    expect(screen.getByRole("status").textContent).toBe("4 photos · 2 selected");
    fireEvent.click(screen.getByRole("button", { name: "Rotate clockwise" }));
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    await flush();
    expect(r.calls).toEqual([
      ["rotatePhotos", ["a", "b"], 90],
      ["removeFromCatalog", ["a", "b"]],
    ]);
  });

  it("offers the actions when the filter hides every selected photo, as the keys still act on them", () => {
    rig({ visible: [], selectedIds: ["a", "b"] });
    render(<LibraryToolbar />);
    expect(screen.getByRole("status").textContent).toBe("0 photos · 2 selected");
    for (const name of ["Rotate clockwise", "Rotate counter-clockwise", "Export data…", "Remove"]) {
      expect(screen.getByRole("button", { name })).toBeTruthy();
    }
  });

  it("acts on the active photo when nothing is selected, as core's keys do, without calling it selected", () => {
    const r = rig({ activePhotoId: "b" });
    render(<LibraryToolbar />);
    expect(screen.getByRole("status").textContent).toBe("4 photos");
    fireEvent.click(screen.getByRole("button", { name: "Rotate counter-clockwise" }));
    expect(r.calls).toEqual([["rotatePhotos", ["b"], -90]]);
  });

  it("counts one photo in the singular", () => {
    rig({ photos: [photo("a")] });
    render(<LibraryToolbar />);
    expect(screen.getByRole("status").textContent).toBe("1 photo");
  });

  it("hides the thumbnail size in list view, where rows have a fixed height", () => {
    const r = rig();
    render(<LibraryToolbar />);
    expect(screen.getByRole("slider", { name: "Thumbnail size" })).toBeTruthy();
    act(() => r.ui.setState({ viewMode: "list" }));
    expect(screen.queryByRole("slider", { name: "Thumbnail size" })).toBeNull();
  });

  it("needs a core whose SegmentedControl marks the pressed view mode (3.2.8)", () => {
    const [major, minor, patch] = versionParts(manifest().minAppVersion);
    expect(major * 10000 + minor * 100 + patch).toBeGreaterThanOrEqual(30208);
  });

  it("says it is stopping once Stop is pressed, while the photos already being read finish", () => {
    const r = rig();
    act(() => r.project.setState({ importDone: 1, importTotal: 4 }));
    render(<LibraryToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(r.calls).toEqual([["stopImport"]]);
    expect(screen.getByRole("status").textContent).toBe("Stopping… 1/4");
    const stop = screen.getByRole("button", { name: "Stop" }) as HTMLButtonElement;
    expect(stop.disabled).toBe(true);
    expect(stop.title).toBe("Stopping: the photos already being read finish first");

    act(() => r.project.setState({ importDone: 3 }));
    expect(screen.getByRole("status").textContent).toBe("Stopping… 3/4");
  });

  it("offers Stop again for the next import once a stopped one ends", () => {
    const r = rig();
    act(() => r.project.setState({ importDone: 1, importTotal: 4 }));
    render(<LibraryToolbar />);
    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    act(() => r.project.setState({ importDone: 0, importTotal: 0 }));
    expect(screen.getByRole("status").textContent).toBe("4 photos");

    act(() => r.project.setState({ importDone: 0, importTotal: 2 }));
    expect(screen.getByRole("status").textContent).toBe("Importing 0/2…");
    expect((screen.getByRole("button", { name: "Stop" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("keeps a drag from the toolbar's bare padding from selecting text across the window, until the button is up", () => {
    rig({ selectedIds: ["a"] });
    const { container } = render(<LibraryToolbar />);
    const bar = container.querySelector<HTMLElement>(".sl-library-toolbar")!;
    const groups = container.querySelectorAll<HTMLElement>(".sl-library-toolbar-group");
    for (const surface of [bar, groups[0], groups[1]]) {
      fireEvent.mouseDown(surface, { button: 0 });
      expect(selectionStarts()).toBe(false);
      fireEvent.mouseUp(document, { button: 0 });
      expect(selectionStarts()).toBe(true);
    }
  });

  it("holds text selection from the size slider's padded row around its track, and leaves the slider itself alone", () => {
    rig();
    render(<LibraryToolbar />);
    const input = screen.getByRole("slider", { name: "Thumbnail size" });
    for (const surface of [screen.getByTestId("slider-row"), input.parentElement!]) {
      fireEvent.mouseDown(surface, { button: 0 });
      expect(selectionStarts()).toBe(false);
      fireEvent.mouseUp(document, { button: 0 });
      expect(selectionStarts()).toBe(true);
    }
    fireEvent.mouseDown(input, { button: 0 });
    expect(selectionStarts()).toBe(true);
  });

  it("leaves the status text selectable, and a right press or a press on a control alone", () => {
    rig({ selectedIds: ["a"] });
    const { container } = render(<LibraryToolbar />);
    const bar = container.querySelector<HTMLElement>(".sl-library-toolbar")!;
    fireEvent.mouseDown(screen.getByRole("status"), { button: 0 });
    expect(selectionStarts()).toBe(true);
    fireEvent.mouseDown(screen.getByRole("button", { name: "Remove" }), { button: 0 });
    expect(selectionStarts()).toBe(true);
    fireEvent.mouseDown(bar, { button: 2 });
    expect(selectionStarts()).toBe(true);
  });

  it("mounts the library-toolbar slot", () => {
    rig();
    render(<LibraryToolbar />);
    expect(document.querySelector('[data-slot="library-toolbar"]')).not.toBeNull();
  });
});

describe("toolbar stylesheet", () => {
  const css = toolbarCss(TOKENS);

  it("wraps onto another row in a narrow centre instead of squeezing or clipping its controls", () => {
    expect(rule(css, ":where(.sl-library-toolbar)")).toMatch(/flex-wrap: wrap;/);
    expect(rule(css, ":where(.sl-library-toolbar)")).toMatch(/\bgap: \d+px \d+px;/);
    expect(rule(css, ":where(.sl-library-toolbar-group)")).toMatch(/flex-wrap: wrap;/);
    expect(rule(css, ":where(.sl-library-toolbar-group > *)")).toMatch(/flex-shrink: 0;/);
    expect(rule(css, ":where(.sl-library-toolbar-status)")).toMatch(/white-space: nowrap;/);
  });

  it("leaves other extensions' toolbar items free to shrink and wrap inside the row", () => {
    rig();
    render(<LibraryToolbar />);
    const holder = document.querySelector('[data-slot="library-toolbar"]')!.parentElement!;
    expect(holder.classList.contains("sl-library-toolbar-group")).toBe(false);
    expect(holder.className).toBe("sl-library-toolbar-slot");
    expect(holder.parentElement!.classList.contains("sl-library-toolbar-group")).toBe(true);
    expect(rule(css, ":where(.sl-library-toolbar-slot)")).toMatch(/display: contents;/);
  });

  it("draws the sort select, the direction button and Grid/List at one height, the select's", () => {
    rig();
    render(<LibraryToolbar />);
    const select = screen.getByRole("combobox", { name: "Sort photos by" });
    const direction = screen.getByRole("button", { name: /^Sort direction/ });
    const viewMode = screen.getByRole("group", { name: "View mode" });
    const sort = select.parentElement!;
    expect(sort.className).toBe("sl-library-toolbar-sort");
    expect(direction.parentElement).toBe(sort);
    expect(viewMode.className).toBe("sl-library-toolbar-view");
    expect(sort.parentElement!.className).toBe("sl-library-toolbar-controls");
    expect(viewMode.parentElement).toBe(sort.parentElement);

    expect(rule(css, ":where(.sl-library-toolbar-controls)")).toMatch(/display: flex;/);
    expect(rule(css, ":where(.sl-library-toolbar-controls)")).toMatch(/align-items: stretch;/);
    expect(rule(css, ":where(.sl-library-toolbar-sort)")).toMatch(/align-items: stretch;/);
    expect(rule(css, ":where(.sl-library-toolbar-view)")).toMatch(/display: flex;/);
  });

  it("holds text selection from the gap between the sort controls and Grid/List", () => {
    rig();
    const { container } = render(<LibraryToolbar />);
    const surfaces = container.querySelectorAll<HTMLElement>(
      ".sl-library-toolbar-controls, .sl-library-toolbar-view",
    );
    expect(surfaces).toHaveLength(2);
    for (const surface of surfaces) {
      fireEvent.mouseDown(surface, { button: 0 });
      expect(selectionStarts()).toBe(false);
      fireEvent.mouseUp(document, { button: 0 });
      expect(selectionStarts()).toBe(true);
    }
  });

  it("grows the photo count with Larger text, as the kit controls beside it do", () => {
    expect(rule(css, ":where(.sl-library-toolbar-status)")).toMatch(/font-size: var\(--sl-text-xs, 10px\);/);
    expect(rule(css, ":where(html.sl-larger-text .sl-library-toolbar-status)")).toMatch(
      /font-size: var\(--sl-text-xs, 12px\);/,
    );
  });
});

describe("LibraryGrid", () => {
  it("draws a thumbnail per visible photo at the grid size, with the photo actions' dialogues", () => {
    rig({ visible: [PHOTOS[1], PHOTOS[3]] });
    render(<LibraryGrid />);
    const cells = [...document.querySelectorAll<HTMLElement>("[data-photo-id]")];
    expect(cells.map((c) => [c.dataset.photoId, c.dataset.kind, c.dataset.size])).toEqual([
      ["b", "thumbnail", "200"],
      ["d", "thumbnail", "200"],
    ]);
    expect(screen.getByTestId("photo-actions")).toBeTruthy();
  });

  it("draws rows in list mode", () => {
    const r = rig();
    act(() => r.ui.setState({ viewMode: "list" }));
    render(<LibraryGrid />);
    expect(cell("a").dataset.kind).toBe("row");
    expect(screen.getByTestId("photo-actions")).toBeTruthy();
  });

  it.each(["grid", "list"] as const)("in the %s, holds its photos as the options of a multi-select listbox", (viewMode) => {
    const r = rig();
    act(() => r.ui.setState({ viewMode }));
    render(<LibraryGrid />);
    expect(grid().getAttribute("aria-multiselectable")).toBe("true");
    expect(within(grid()).getAllByRole("option").map((o) => o.dataset.photoId)).toEqual(["a", "b", "c", "d"]);
  });

  it("needs a core whose photo listbox leaves the arrow keys to the app (3.3.1)", () => {
    const [major, minor, patch] = versionParts(manifest().minAppVersion);
    expect(major * 10000 + minor * 100 + patch).toBeGreaterThanOrEqual(30301);
  });

  it("marks the selected and the active photo", () => {
    rig({ selectedIds: ["b"], activePhotoId: "c" });
    render(<LibraryGrid />);
    expect(cell("b").getAttribute("aria-selected")).toBe("true");
    expect(cell("a").getAttribute("aria-selected")).toBe("false");
    expect(cell("c").getAttribute("aria-current")).toBe("true");
  });

  it("selects on click, toggles on Ctrl/⌘-click and extends on Shift-click along the shown order", () => {
    const r = rig({ visible: [PHOTOS[3], PHOTOS[2], PHOTOS[1], PHOTOS[0]] });
    render(<LibraryGrid />);
    fireEvent.click(cell("c"));
    expect(selected(r)).toEqual(["c"]);
    fireEvent.click(cell("a"), { ctrlKey: true });
    expect(selected(r)).toEqual(["a", "c"]);
    fireEvent.click(cell("a"), { metaKey: true });
    expect(selected(r)).toEqual(["c"]);
    fireEvent.click(cell("c"));
    fireEvent.click(cell("a"), { shiftKey: true });
    expect(r.calls.at(-1)).toEqual(["selectRange", "a", ["d", "c", "b", "a"]]);
    expect(selected(r)).toEqual(["a", "b", "c"]);
  });

  it("clears the selection on a click in the grid's empty space only", () => {
    const r = rig({ selectedIds: ["a"] });
    render(<LibraryGrid />);
    fireEvent.click(cell("b"));
    expect(r.calls).not.toContainEqual(["deselectAll"]);
    fireEvent.click(grid());
    expect(r.calls.at(-1)).toEqual(["deselectAll"]);
  });

  it("keeps a drag from the grid's empty space from selecting text across the window, until the button is up", () => {
    const r = rig();
    render(<LibraryGrid />);
    fireEvent.mouseDown(grid(), { button: 0 });
    expect(selectionStarts()).toBe(false);
    fireEvent.mouseUp(document, { button: 0 });
    expect(selectionStarts()).toBe(true);

    act(() => r.ui.setState({ viewMode: "list" }));
    fireEvent.mouseDown(grid(), { button: 0 });
    expect(selectionStarts()).toBe(false);
    fireEvent.mouseUp(document, { button: 0 });
    expect(selectionStarts()).toBe(true);
  });

  it("leaves a press on a photo to the photo, and lets text select again if the grid goes mid-drag", () => {
    rig();
    const { unmount } = render(<LibraryGrid />);
    fireEvent.mouseDown(cell("b"), { button: 0 });
    expect(selectionStarts()).toBe(true);
    fireEvent.mouseDown(grid(), { button: 0 });
    expect(selectionStarts()).toBe(false);
    unmount();
    expect(selectionStarts()).toBe(true);
  });

  it("opens a double-clicked photo in Develop", () => {
    const r = rig();
    render(<LibraryGrid />);
    fireEvent.doubleClick(cell("b"));
    expect(r.calls.slice(-2)).toEqual([
      ["setActivePhoto", "b"],
      ["setActiveModule", "develop"],
    ]);
  });

  it("drags the whole selection from a selected photo, and only the photo from another", () => {
    rig({ selectedIds: ["a", "c"] });
    render(<LibraryGrid />);
    const drag = (id: string) => {
      const data = new Map<string, string>();
      const dataTransfer = {
        setData: (type: string, value: string) => void data.set(type, value),
        effectAllowed: "",
      };
      fireEvent.dragStart(cell(id), { dataTransfer });
      return { ids: JSON.parse(data.get(PHOTOS_DRAG_TYPE) ?? "null"), effect: dataTransfer.effectAllowed };
    };
    expect(PHOTOS_DRAG_TYPE).toBe("application/x-safelight-photos");
    expect(drag("c")).toEqual({ ids: ["a", "c"], effect: "move" });
    expect(drag("b")).toEqual({ ids: ["b"], effect: "move" });
  });

  it("hands the right-click to the photo actions", () => {
    const r = rig();
    render(<LibraryGrid />);
    fireEvent.contextMenu(cell("d"));
    expect(r.calls).toEqual([["contextMenu", "d"]]);
  });

  it("says the catalogue is empty, with no help line under it", () => {
    rig({ photos: [] });
    render(<LibraryGrid />);
    expect(screen.getByText("No photos imported")).toBeTruthy();
    expect(screen.queryByText(/to get started/)).toBeNull();
  });

  it("keeps a drag from every empty state's blank area from selecting text across the window, leaving its words and button alone", () => {
    const cases: [Parameters<typeof fakeApi>[0], string][] = [
      [{ photos: [] }, "No photos imported"],
      [{ visible: [] }, "No photos here"],
      [{ visible: [], filterActive: true }, "No photos match the current filter"],
    ];
    for (const [options, title] of cases) {
      rig(options);
      const { container, unmount } = render(<LibraryGrid />);
      const blank = container.querySelector<HTMLElement>(".sl-library-grid-empty")!;
      fireEvent.mouseDown(blank, { button: 0 });
      expect(selectionStarts()).toBe(false);
      fireEvent.mouseUp(document, { button: 0 });
      expect(selectionStarts()).toBe(true);

      fireEvent.mouseDown(screen.getByText(title), { button: 0 });
      expect(selectionStarts()).toBe(true);
      fireEvent.mouseDown(blank, { button: 2 });
      expect(selectionStarts()).toBe(true);
      const clear = screen.queryByRole("button", { name: "Clear filters" });
      if (clear) {
        fireEvent.mouseDown(clear, { button: 0 });
        expect(selectionStarts()).toBe(true);
      }
      unmount();
    }
  });

  it("says an empty folder has no photos, with no filters to clear", () => {
    rig({ visible: [] });
    render(<LibraryGrid />);
    expect(screen.getByText("No photos here")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("offers to clear a collection or a search the moment it hides the photos, and not once it lets go", () => {
    const r = rig({ visible: [] });
    render(<LibraryGrid />);
    const show = (test: () => boolean) =>
      act(() => r.registry.setState({ gridFilters: { "collections.active": { id: "collections.active", test, onClear: () => {} } } }));
    show(() => false);
    expect(screen.getByText("No photos match the current filter")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeTruthy();
    show(() => true);
    expect(screen.getByText("No photos here")).toBeTruthy();
  });

  it("offers to clear the filters when none of the photos match", () => {
    const r = rig({ visible: [], filterActive: true });
    render(<LibraryGrid />);
    expect(screen.getByText("No photos match the current filter")).toBeTruthy();
    const clear = screen.getByRole("button", { name: "Clear filters" });
    expect(clear.dataset.size).toBe("md");
    fireEvent.click(clear);
    expect(r.calls).toEqual([["clearFilters"]]);
  });
});

