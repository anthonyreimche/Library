// A stand-in Safelight API over real React and zustand. The catalogue store
// selects the way core's does (a range runs from the last clicked photo along
// the order given), and records every action called. Core's components are
// small stand-ins with core's accessible names: each cell is a `data-photo-id`
// element wired to the handlers it was given, the grid renders every item, a
// slot renders a marker naming itself. The target photos follow core's rule:
// the selection, else the active photo, in catalogue order. Dialogues, the
// sidecar export and the culling shortcuts record their calls. Text comes from
// the locale files as core reads them, English by default.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as React from "react";
import { create } from "zustand";
import type {
  AlertDialogOptions,
  ButtonProps,
  CatalogPhoto,
  CatalogStoreState,
  ConfirmDialogOptions,
  ModuleContribution,
  PhotoListRowProps,
  KeybindingsState,
  ProgressBarProps,
  ProjectStoreState,
  RegistryState,
  SafelightAPI,
  SegmentedControlProps,
  SelectProps,
  SettingsState,
  SliderProps,
  StoreApi,
  StylesheetContribution,
  ThumbnailProps,
  UIState,
  UiTokens,
  VirtualGridProps,
} from "../../src/safelight";

export const TOKENS: UiTokens = {
  surface1: "var(--color-surface-1)",
  surface2: "var(--color-surface-2)",
  surface3: "var(--color-surface-3)",
  surface4: "var(--color-surface-4)",
  borderSubtle: "var(--color-border-subtle)",
  textPrimary: "var(--color-text-primary)",
  textSecondary: "var(--color-text-secondary)",
  textMuted: "var(--color-text-muted)",
  accent: "var(--color-accent)",
  labelRed: "var(--color-label-red)",
};

/** Core's default combos for the actions the toolbar names. */
export const KEY_DEFAULTS: Record<string, string> = {
  "photo.rotateCCW": "Alt+[",
  "photo.rotateCW": "Alt+]",
  "photo.remove": "Delete",
};

export const GRID_SIZE = { min: 100, max: 400, step: 20 } as const;

/** A locale file's message: text, or one text per plural category of `count`. */
export type Message = string | ({ other: string } & Partial<Record<string, string>>);
type Values = Readonly<Record<string, string | number>>;

const LOCALES = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "locales");
export const locale = (code: string): Record<string, Message> =>
  JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));

/** `message` as core shows it in `language`: the plural form `count` picks, then
 *  `{name}` placeholders filled. */
function format(message: Message, values: Values | undefined, language: string): string {
  const text =
    typeof message === "string"
      ? message
      : (message[new Intl.PluralRules(language).select(Number(values?.count))] ?? message.other);
  return text.replace(/\{(\w+)\}/g, (token, name: string) => (values?.[name] === undefined ? token : String(values[name])));
}

export type Call =
  | ["select", string]
  | ["toggleSelect", string]
  | ["selectRange", string, string[]]
  | ["deselectAll"]
  | ["setActivePhoto", string | null]
  | ["setRating", string, number]
  | ["removeFromCatalog", string[]]
  | ["rotatePhotos", string[], number]
  | ["setActiveModule", string]
  | ["clearFilters"]
  | ["stopImport"]
  | ["exportPhotoData", string[]]
  | ["contextMenu", string];

export interface Rig {
  api: SafelightAPI;
  catalog: StoreApi<CatalogStoreState>;
  ui: StoreApi<UIState>;
  project: StoreApi<ProjectStoreState>;
  settings: StoreApi<SettingsState>;
  registry: StoreApi<RegistryState>;
  keybindings: StoreApi<KeybindingsState>;
  calls: Call[];
  confirms: ConfirmDialogOptions[];
  alerts: AlertDialogOptions[];
  /** The groups each sort menu render was given, latest last. */
  sortMenus: NonNullable<SelectProps["groups"]>[];
  /** How many components have the culling shortcuts mounted now. */
  cullingMounted(): number;
  modules: ModuleContribution[];
  stylesheets: StylesheetContribution[];
  /** Every key the extension asked api.i18n for, in any language. */
  asked: Set<string>;
}

// jsdom has no File System Access API; core only passes the handle on.
const FOLDER = { kind: "directory", name: "photos" } as FileSystemDirectoryHandle;

export function photo(id: string, fields: Partial<CatalogPhoto> = {}): CatalogPhoto {
  return { id, filename: `${id}.jpg`, directoryHandle: FOLDER, ...fields };
}

// Core's markup with no label and the value hidden: the padded row around the
// track's wrap and its range input.
function Slider({ ariaLabel, value, min, max, step, onChange }: SliderProps) {
  return (
    <div className="flex items-center gap-2 py-0.5" data-testid="slider-row">
      <div className="sl-slider-wrap">
        <input
          type="range"
          aria-label={ariaLabel}
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </div>
    </div>
  );
}

function Button({ variant = "secondary", size = "md", active: _active, full: _full, children, ...rest }: ButtonProps) {
  return (
    <button type="button" data-variant={variant} data-size={size} {...rest}>
      {children}
    </button>
  );
}

function SegmentedControl({ value, onChange, options }: SegmentedControlProps) {
  return (
    <>
      {options.map((o) => (
        <button key={o.value} type="button" title={o.title} aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </>
  );
}

function ProgressBar({ value, label }: ProgressBarProps) {
  return <div role="progressbar" aria-label={label} aria-valuenow={Math.round((value ?? 0) * 100)} />;
}

function Slot({ name }: { name: string }) {
  return <div data-slot={name} />;
}

function VirtualGrid<T>({ items, renderCell, getKey, onClick, className, role, "aria-label": label }: VirtualGridProps<T>) {
  return (
    <div role={role} aria-label={label} aria-multiselectable={role === "listbox" || undefined} className={className} onClick={onClick}>
      {items.map((item, i) => (
        <div key={getKey(item)}>{renderCell(item, i)}</div>
      ))}
    </div>
  );
}

function Cell({
  kind,
  photo,
  selected,
  active,
  onClick,
  onDoubleClick,
  onContextMenu,
  onDragStart,
  size,
}: {
  kind: "thumbnail" | "row";
  photo: CatalogPhoto;
  selected: boolean;
  active: boolean;
  onClick: (id: string, e: React.MouseEvent) => void;
  onDoubleClick?: (id: string) => void;
  onContextMenu?: (id: string, e: React.MouseEvent) => void;
  onDragStart?: (id: string, e: React.DragEvent) => void;
  size?: number;
}) {
  return (
    <div
      role="option"
      data-photo-id={photo.id}
      data-kind={kind}
      data-size={size}
      aria-selected={selected}
      aria-current={active}
      draggable
      onClick={(e) => onClick(photo.id, e)}
      onDoubleClick={() => onDoubleClick?.(photo.id)}
      onContextMenu={(e) => onContextMenu?.(photo.id, e)}
      onDragStart={(e) => onDragStart?.(photo.id, e)}
    >
      {photo.filename}
    </div>
  );
}

export function fakeApi({
  photos = [],
  visible,
  filterActive = false,
  selectedIds = [],
  activePhotoId = null,
  confirmRemovePhotos = true,
  confirmAnswer = true,
  exported = 1,
  exportError,
  language = "en",
  messages = locale("en"),
}: {
  photos?: CatalogPhoto[];
  /** The grid's photos, when they differ from the catalogue's (a filter, a
   *  folder). */
  visible?: CatalogPhoto[];
  /** Whether the Library's own filter narrows the grid. */
  filterActive?: boolean;
  selectedIds?: string[];
  activePhotoId?: string | null;
  confirmRemovePhotos?: boolean;
  confirmAnswer?: boolean;
  /** How many sidecars the export says it wrote. */
  exported?: number;
  /** Makes the export reject with this instead. */
  exportError?: Error;
  language?: string;
  /** The locale file core would read for `language`. */
  messages?: Record<string, Message>;
} = {}): Rig {
  const asked = new Set<string>();
  const t = (key: string, values?: Values): string => {
    asked.add(key);
    return format(messages[key] ?? key, values, language);
  };
  const calls: Call[] = [];
  const confirms: ConfirmDialogOptions[] = [];
  const alerts: AlertDialogOptions[] = [];
  const sortMenus: NonNullable<SelectProps["groups"]>[] = [];
  const modules: ModuleContribution[] = [];
  const stylesheets: StylesheetContribution[] = [];
  let culling = 0;
  let anchor: string | null = null;

  const catalog = create<CatalogStoreState>()((set) => ({
    photos,
    selectedIds: new Set(selectedIds),
    activePhotoId,
    select: (id) => {
      calls.push(["select", id]);
      anchor = id;
      set({ selectedIds: new Set([id]) });
    },
    toggleSelect: (id) => {
      calls.push(["toggleSelect", id]);
      anchor = id;
      set((s) => {
        const next = new Set(s.selectedIds);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return { selectedIds: next };
      });
    },
    selectRange: (id, order) => {
      calls.push(["selectRange", id, order]);
      const from = order.indexOf(anchor ?? id);
      const to = order.indexOf(id);
      set({ selectedIds: new Set(order.slice(Math.min(from, to), Math.max(from, to) + 1)) });
    },
    deselectAll: () => {
      calls.push(["deselectAll"]);
      set({ selectedIds: new Set() });
    },
    setActivePhoto: (id) => {
      calls.push(["setActivePhoto", id]);
      set({ activePhotoId: id });
    },
    setRating: async (id, rating) => void calls.push(["setRating", id, rating]),
    rotatePhotos: async (ids, degrees) => void calls.push(["rotatePhotos", ids, degrees]),
  }));

  const ui = create<UIState>()((set) => ({
    activeModule: "library",
    setActiveModule: (module) => {
      calls.push(["setActiveModule", module]);
      set({ activeModule: module });
    },
    viewMode: "grid",
    setViewMode: (viewMode) => set({ viewMode }),
    sortField: "dateImported",
    sortDirection: "desc",
    setSort: (sortField, sortDirection) => set({ sortField, sortDirection }),
    filter: { active: filterActive },
    clearFilters: () => void calls.push(["clearFilters"]),
    gridSize: 200,
    setGridSize: (gridSize) => set({ gridSize }),
    setGridColumns: () => {},
  }));

  const project = create<ProjectStoreState>()(() => ({
    importDone: 0,
    importTotal: 0,
    stopImport: () => void calls.push(["stopImport"]),
  }));

  const settings = create<SettingsState>()(() => ({ confirmRemovePhotos }));
  const registry = create<RegistryState>()(() => ({ librarySorts: {}, gridFilters: {} }));
  const keybindings = create<KeybindingsState>()(() => ({ overrides: {} }));

  function Select({ value, onChange, groups, ariaLabel }: SelectProps) {
    sortMenus.push(groups ?? []);
    return (
      <select aria-label={ariaLabel} value={value} onChange={(e) => onChange(e.target.value)}>
        {(groups ?? []).flatMap((g) =>
          g.items.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          )),
        )}
      </select>
    );
  }

  const api: SafelightAPI = {
    version: 1,
    extensionId: "safelight.library",
    react: React,
    registerModule: (c) => void modules.push(c),
    registerStylesheet: (c) => void stylesheets.push(c),
    ui: {
      tokens: TOKENS,
      Button,
      Select,
      SegmentedControl,
      ProgressBar,
      confirmDialog: async (options) => {
        confirms.push(options);
        return confirmAnswer;
      },
      alertDialog: async (options) => void alerts.push(options),
    },
    i18n: {
      t,
      useT: () => t,
      language: () => language,
      useLanguage: () => language,
      onChange: () => () => {},
    },
    components: {
      Slider,
      Slot,
      VirtualGrid,
      Thumbnail: (props: ThumbnailProps) => <Cell kind="thumbnail" {...props} />,
      PhotoListRow: (props: PhotoListRowProps) => <Cell kind="row" {...props} />,
    },
    stores: {
      useCatalogStore: catalog,
      useUIStore: ui,
      useProjectStore: project,
      useSettings: settings,
      useKeybindings: keybindings,
    },
    keybindings: {
      getBinding: (actionId) => keybindings.getState().overrides[actionId] ?? KEY_DEFAULTS[actionId] ?? "",
    },
    registry: { use: (selector) => registry(selector) },
    library: {
      isFilterActive: (filter) =>
        filter.active === true ||
        Object.values(registry.getState().gridFilters).some((g) => g.onClear && catalog.getState().photos.some((p) => !g.test(p))),
    },
    catalog: {
      useVisiblePhotos: () => {
        const all = catalog((s) => s.photos);
        return visible ?? all;
      },
      useTargetPhotos: () => {
        const all = catalog((s) => s.photos);
        const selection = catalog((s) => s.selectedIds);
        const active = catalog((s) => s.activePhotoId);
        return React.useMemo(() => {
          const ids = selection.size > 0 ? selection : new Set(active ? [active] : []);
          return all.filter((p) => ids.has(p.id));
        }, [all, selection, active]);
      },
      usePhotoActions: () => ({
        onContextMenu: (id) => void calls.push(["contextMenu", id]),
        overlays: <div data-testid="photo-actions" />,
      }),
      useCullingShortcuts: () => {
        React.useEffect(() => {
          culling++;
          return () => void culling--;
        }, []);
      },
      removeFromCatalog: async (ids) => void calls.push(["removeFromCatalog", ids]),
      exportPhotoData: async (ids) => {
        calls.push(["exportPhotoData", ids]);
        if (exportError) throw exportError;
        return exported;
      },
      gridSize: GRID_SIZE,
    },
  };

  return {
    api,
    catalog,
    ui,
    project,
    settings,
    registry,
    keybindings,
    calls,
    confirms,
    alerts,
    sortMenus,
    cullingMounted: () => culling,
    modules,
    stylesheets,
    asked,
  };
}
