// Safelight — founded and principally authored by Anthony Reimche.
// Copyright (C) 2026 Anthony Reimche. Licensed under the GNU GPL v3 with an
// attribution-preservation term (GPL v3 §7b) — see LICENSE. This notice must
// be preserved in derived versions.

import { React, api } from "./rt";
import { useBareSurfacePress } from "./hold-text-selection";
import type { CatalogPhoto, UiTokens, ViewMode } from "./safelight";

const SORT_OPTIONS: { value: string; label: string }[] = [
  { value: "dateImported", label: "Imported" },
  { value: "dateCreated", label: "Captured" },
  { value: "dateEdited", label: "Edited" },
  { value: "filename", label: "Name" },
  { value: "rating", label: "Rating" },
];

const VIEW_MODES: { value: ViewMode; label: string }[] = [
  { value: "grid", label: "Grid" },
  { value: "list", label: "List" },
];

const C = "sl-library-toolbar";

// Core's ids for the actions the toolbar's buttons repeat, so their tooltips
// name the person's own keys.
const ROTATE_CCW = "photo.rotateCCW";
const ROTATE_CW = "photo.rotateCW";
const REMOVE = "photo.remove";

// Other extensions' slot items sit in the group through the display: contents
// holder, so they keep flex-shrink and wrap inside the row; only the toolbar's
// own controls refuse to shrink.
//
// The kit's sm Button and SegmentedControl are shorter than its Select, so the
// sort and view controls stretch to the Select's height, Larger text included.
//
// --sl-text-xs is core's small text size from 3.2.9; the fallbacks are the 10px
// and Larger text's 12px that the kit's own 10px text gets on earlier cores.
export function toolbarCss(t: UiTokens): string {
  return `
:where(.${C}) { position: relative; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px; border-bottom: 1px solid ${t.borderSubtle}; background: ${t.surface1}; padding: 6px 12px; }
:where(.${C}-progress) { position: absolute; left: 0; right: 0; bottom: 0; }
:where(.${C}-group) { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; min-width: 0; }
:where(.${C}-group > *) { flex-shrink: 0; }
:where(.${C}-slot) { display: contents; }
:where(.${C}-controls) { display: flex; align-items: stretch; gap: 8px; }
:where(.${C}-sort) { display: flex; align-items: stretch; gap: 4px; }
:where(.${C}-view) { display: flex; }
:where(.${C}-status) { white-space: nowrap; font-size: var(--sl-text-xs, 10px); color: ${t.textMuted}; }
:where(html.sl-larger-text .${C}-status) { font-size: var(--sl-text-xs, 12px); }
:where(.${C}-size) { width: 96px; }
`;
}

// The row's own layout boxes: a press on one lands between controls, on no text.
// The size slider has no label or value, so all of it but its range input is
// padding: core's Slider row leaves a band above and below the track.
const BARE = `.${C}, .${C}-group, .${C}-controls, .${C}-sort, .${C}-view, .${C}-size`;
const isBareToolbar = (target: Element) =>
  target.matches(BARE) || (target.closest(`.${C}-size`) !== null && !target.closest("input"));

/** `label` with action `actionId`'s live shortcut, as core's tooltips write it. */
function useShortcutTitle(label: string, actionId: string): string {
  api.stores.useKeybindings((s) => s.overrides[actionId]);
  const combo = api.keybindings.getBinding(actionId);
  return combo ? `${label} (${combo})` : label;
}

/** The Export data answer for `targets` photos, in core's words. One photo
 *  can't be partly written, so its messages name the photo in the singular. */
function exportDataMessage(targets: number, written: number, failed: number): string {
  const { t } = api.i18n;
  const one = targets === 1;
  if (failed === 0)
    return one
      ? t(
          "Wrote {count} sidecar files (“<name>.safelight.json”) next to the selected photo. Move the photos with their sidecars and the next project to scan them will pick up the ratings, labels and edits.",
          { count: written },
        )
      : t(
          "Wrote {count} sidecar files (“<name>.safelight.json”) next to the selected photos. Move the photos with their sidecars and the next project to scan them will pick up the ratings, labels and edits.",
          { count: written },
        );
  if (written === 0)
    return one
      ? t(
          "Couldn't write the sidecar file next to the selected photo. Check that the folder isn't read-only or full, then try again.",
        )
      : t(
          "Couldn't write the sidecar files next to the selected photos. Check that the folder isn't read-only or full, then try again.",
          { count: failed },
        );
  return t(
    "Wrote {count} sidecar files (“<name>.safelight.json”) next to the selected photos. Couldn't write {failed}. Move the photos with their sidecars and the next project to scan them will pick up the ratings, labels and edits.",
    { count: written, failed },
  );
}

/** Core's Export data report for `photos`, from the written count the API returns:
 *  every photo core would write and didn't is a failure. Core skips virtual
 *  copies and photos with no open folder, counting them in neither. */
async function exportPhotoDataReport(
  photos: CatalogPhoto[],
): Promise<{ written: number; failed: number }> {
  const writable = photos.filter((p) => p.directoryHandle && !p.copyOf).length;
  try {
    const written = await api.catalog.exportPhotoData(photos.map((p) => p.id));
    return { written, failed: Math.max(0, writable - written) };
  } catch (e) {
    console.error("[library] export data failed:", e);
    return { written: 0, failed: writable };
  }
}

export function LibraryToolbar() {
  const { useUIStore, useCatalogStore, useProjectStore } = api.stores;
  const { Slider } = api.components;
  const { Button, Select, SegmentedControl, ProgressBar } = api.ui;
  const viewMode = useUIStore((s) => s.viewMode);
  const setViewMode = useUIStore((s) => s.setViewMode);
  const gridSize = useUIStore((s) => s.gridSize);
  const setGridSize = useUIStore((s) => s.setGridSize);
  const sortField = useUIStore((s) => s.sortField);
  const sortDirection = useUIStore((s) => s.sortDirection);
  const setSort = useUIStore((s) => s.setSort);
  const rotatePhotos = useCatalogStore((s) => s.rotatePhotos);
  const selectedIds = useCatalogStore((s) => s.selectedIds);
  const stopImport = useProjectStore((s) => s.stopImport);
  const importDone = useProjectStore((s) => s.importDone);
  const importTotal = useProjectStore((s) => s.importTotal);
  const importing = importTotal > 0 && importDone < importTotal;
  // Core stops only the photos it has yet to start; those already being read
  // still finish and count, so the row says the Stop was heard.
  const [stopping, setStopping] = React.useState(false);
  if (stopping && !importing) setStopping(false);
  const onSurfaceMouseDown = useBareSurfacePress(isBareToolbar);
  const t = api.i18n.useT();
  const sortRecord = api.registry.use((s) => s.librarySorts);
  const librarySorts = React.useMemo(() => Object.values(sortRecord), [sortRecord]);

  // The buttons act on core's targets, so they agree with the keys and the photo
  // menu: every selected photo, including those a filter or a collapsed stack
  // keeps out of sight.
  const visible = api.catalog.useVisiblePhotos();
  const targetPhotos = api.catalog.useTargetPhotos();
  const targets = React.useMemo(() => targetPhotos.map((p) => p.id), [targetPhotos]);
  const rotateCcwTitle = useShortcutTitle(t("Rotate counter-clockwise"), ROTATE_CCW);
  const rotateCwTitle = useShortcutTitle(t("Rotate clockwise"), ROTATE_CW);
  const removeTitle = useShortcutTitle(t("Remove from catalogue"), REMOVE);

  // Core's Remove, as the Delete key and the photo menu: its question and words.
  const handleRemove = () => {
    if (targets.length > 0) void api.catalog.removeFromCatalog(targets);
  };

  // Core's Export data (the photo menu) answers in these words.
  const handleExportData = async () => {
    if (targetPhotos.length === 0) return;
    const { written, failed } = await exportPhotoDataReport(targetPhotos);
    await api.ui.alertDialog({
      title: api.i18n.t("Export data"),
      message: exportDataMessage(targetPhotos.length, written, failed),
    });
  };

  return (
    <div className={C} onMouseDown={onSurfaceMouseDown}>
      {importing && (
        <div className={`${C}-progress`} title={t("Importing {done} / {total}", { done: importDone, total: importTotal })}>
          <ProgressBar value={importDone / importTotal} label={t("Importing")} />
        </div>
      )}
      <div className={`${C}-group`}>
        <div className={`${C}-slot`}>
          <api.components.Slot name="library-toolbar" />
        </div>
        <span className={`${C}-status`} role="status" aria-live="polite">
          {importing
            ? stopping
              ? t("Stopping… {done}/{total}", { done: importDone, total: importTotal })
              : t("Importing {done}/{total}…", { done: importDone, total: importTotal })
            : selectedIds.size > 0
              ? t("{photos} · {count} selected", {
                  photos: t("{count} photos", { count: visible.length }),
                  count: selectedIds.size,
                })
              : t("{count} photos", { count: visible.length })}
        </span>
        {importing && (
          <Button
            variant="secondary"
            size="sm"
            disabled={stopping}
            onClick={() => {
              setStopping(true);
              stopImport();
            }}
            title={
              stopping
                ? t("Stopping: the photos already being read finish first")
                : t("Stop importing new photos (already-imported photos are kept)")
            }
          >
            {t("Stop")}
          </Button>
        )}
        {targets.length > 0 && (
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void rotatePhotos(targets, -90)}
              title={rotateCcwTitle}
              aria-label={t("Rotate counter-clockwise")}
            >
              <span aria-hidden="true">{"⟲"}</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void rotatePhotos(targets, 90)}
              title={rotateCwTitle}
              aria-label={t("Rotate clockwise")}
            >
              <span aria-hidden="true">{"⟳"}</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void handleExportData()}
              title={t(
                "Write .safelight.json sidecars (ratings, labels, edits) next to the selected files so the data follows them to another project",
              )}
            >
              {t("Export data…")}
            </Button>
            <Button variant="secondary" size="sm" onClick={handleRemove} title={removeTitle}>
              {t("Remove")}
            </Button>
          </>
        )}
      </div>

      <div className={`${C}-group`}>
        <div className={`${C}-controls`}>
          <div className={`${C}-sort`}>
            <Select
              value={sortField}
              onChange={(v) => setSort(v, sortDirection)}
              ariaLabel={t("Sort photos by")}
              style={{ width: "auto" }}
              groups={[
                { items: SORT_OPTIONS.map((o) => ({ value: o.value, label: t(o.label) })) },
                ...(librarySorts.length > 0
                  ? [{ title: t("Metadata"), items: librarySorts.map((o) => ({ value: o.id, label: o.label })) }]
                  : []),
              ]}
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSort(sortField, sortDirection === "asc" ? "desc" : "asc")}
              title={sortDirection === "asc" ? t("Ascending") : t("Descending")}
              aria-label={sortDirection === "asc" ? t("Sort direction: ascending") : t("Sort direction: descending")}
            >
              <span aria-hidden="true">{sortDirection === "asc" ? "↑" : "↓"}</span>
            </Button>
          </div>

          <div className={`${C}-view`} role="group" aria-label={t("View mode")}>
            <SegmentedControl
              size="sm"
              value={viewMode}
              onChange={(v) => setViewMode(v === "list" ? "list" : "grid")}
              options={VIEW_MODES.map((o) => ({ value: o.value, label: t(o.label) }))}
            />
          </div>
        </div>

        {viewMode === "grid" && (
          <div className={`${C}-size`}>
            <Slider
              label=""
              ariaLabel={t("Thumbnail size")}
              hideValue
              value={gridSize}
              min={api.catalog.gridSize.min}
              max={api.catalog.gridSize.max}
              step={api.catalog.gridSize.step}
              defaultValue={200}
              onChange={setGridSize}
            />
          </div>
        )}
      </div>
    </div>
  );
}
