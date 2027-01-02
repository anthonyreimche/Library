// Safelight — founded and principally authored by Anthony Reimche.
// Copyright (C) 2026 Anthony Reimche. Licensed under the GNU GPL v3 with an
// attribution-preservation term (GPL v3 §7b) — see LICENSE. This notice must
// be preserved in derived versions.

// The slice of Safelight's extension API this extension touches, mirrored from
// the app's src/extensions/types.ts, src/extensions/ui-kit.tsx,
// src/state/catalog-store.ts, src/state/ui-store.ts,
// src/project/project-store.ts, src/state/settings-store.ts and
// src/catalog/types.ts. Extensions are standalone bundles, so the host's source
// is not on the type path; React types come from @types/react (dev only).

import type {
  ButtonHTMLAttributes,
  ComponentType,
  CSSProperties,
  DragEvent as ReactDragEvent,
  MouseEvent as ReactMouseEvent,
  ReactNode,
} from "react";

export interface StoreApi<T> {
  (): T;
  <U>(selector: (state: T) => U): U;
  getState(): T;
  setState(partial: Partial<T> | ((s: T) => Partial<T>)): void;
  subscribe(listener: (state: T, prev: T) => void): () => void;
}

/** A catalogue photo. The Library hands it to core's cells whole; it reads the
 *  id, and the folder and copy fields that decide whether a sidecar is written. */
export interface CatalogPhoto {
  id: string;
  filename: string;
  /** Null when the photo's folder isn't open in this project. */
  directoryHandle: FileSystemDirectoryHandle | null;
  /** The master's id, on a virtual copy. */
  copyOf?: string;
  /** The stack this photo belongs to, shown as its cover alone until expanded. */
  stackId?: string;
  /** Marks this photo as its stack's cover. */
  stackCover?: true;
}

export interface CatalogStoreState {
  photos: CatalogPhoto[];
  selectedIds: Set<string>;
  activePhotoId: string | null;
  select(id: string): void;
  toggleSelect(id: string): void;
  /** Select from the anchor to `id` along `order`, the ids as shown. */
  selectRange(id: string, order: string[]): void;
  deselectAll(): void;
  setActivePhoto(id: string | null): void;
  setRating(id: string, rating: number): Promise<void>;
  rotatePhotos(ids: string[], degrees: number): Promise<void>;
}

/** What the Library filters by. The grid only hands it back to core. */
export type LibraryFilter = Readonly<Record<string, unknown>>;

export type SortDirection = "asc" | "desc";
export type ViewMode = "grid" | "list";

export interface UIState {
  activeModule: string;
  setActiveModule(module: string): void;
  viewMode: ViewMode;
  setViewMode(mode: ViewMode): void;
  /** A built-in sort field or an extension-contributed sort id. */
  sortField: string;
  sortDirection: SortDirection;
  setSort(field: string, direction: SortDirection): void;
  filter: LibraryFilter;
  clearFilters(): void;
  /** The grid's cell size in pixels. */
  gridSize: number;
  setGridSize(size: number): void;
  setGridColumns(n: number): void;
}

export interface ProjectStoreState {
  importDone: number;
  importTotal: number;
  stopImport(): void;
}

export interface SettingsState {
  confirmRemovePhotos: boolean;
}

/** The person's rebinds, action id to combo; an action left out keeps its
 *  default. */
export interface KeybindingsState {
  overrides: Record<string, string>;
}

export interface ThumbnailProps {
  photo: CatalogPhoto;
  selected: boolean;
  active: boolean;
  size: number;
  onClick: (id: string, e: ReactMouseEvent) => void;
  onDoubleClick?: (id: string) => void;
  onContextMenu?: (id: string, e: ReactMouseEvent) => void;
  onRatingChange?: (id: string, rating: number) => void;
  onDragStart?: (id: string, e: ReactDragEvent) => void;
}

export interface PhotoListRowProps {
  photo: CatalogPhoto;
  selected: boolean;
  active: boolean;
  compact?: boolean;
  onClick: (id: string, e: ReactMouseEvent) => void;
  onDoubleClick: (id: string) => void;
  onContextMenu?: (id: string, e: ReactMouseEvent) => void;
  onDragStart?: (id: string, e: ReactDragEvent) => void;
}

export interface VirtualGridProps<T> {
  items: T[];
  cellWidth?: number;
  cellHeight: number;
  gap?: number;
  padding?: number;
  columns?: number;
  overscan?: number;
  renderCell: (item: T, index: number) => ReactNode;
  getKey: (item: T) => string;
  scrollToIndex?: number;
  onColumnsChange?: (columns: number) => void;
  onClick?: (e: ReactMouseEvent) => void;
  className?: string;
  /** Makes the grid a multi-select listbox, with each photo in it an option. */
  role?: "listbox";
  "aria-label"?: string;
}

export interface SliderProps {
  label: string;
  ariaLabel?: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: number;
  hideValue?: boolean;
  onChange: (value: number) => void;
}

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectGroup {
  title?: string;
  items: SelectOption[];
}

export interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options?: SelectOption[];
  groups?: SelectGroup[];
  className?: string;
  style?: CSSProperties;
  ariaLabel?: string;
}

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md";
  /** Render as the selected/active state (accent fill), overriding the variant. */
  active?: boolean;
  /** Stretch to the container width. */
  full?: boolean;
}

export interface SegmentedOption {
  value: string;
  label: ReactNode;
  title?: string;
}

export interface SegmentedControlProps {
  value: string;
  onChange: (value: string) => void;
  options: SegmentedOption[];
  size?: "sm" | "md";
}

export interface ProgressBarProps {
  /** 0..1. Ignored while `indeterminate`. */
  value?: number;
  /** A wait of unknown length: a segment slides along the track instead. */
  indeterminate?: boolean;
  /** Stay hidden until the bar has been shown this long, so a quick task never flashes it. */
  delayMs?: number;
  /** What is in progress, for screen readers, such as "Exporting". */
  label?: string;
}

export interface PhotoActions {
  onContextMenu: (id: string, e: ReactMouseEvent) => void;
  overlays: ReactNode;
}

export interface LibrarySortContribution {
  id: string;
  label: string;
}

export interface GridFilterContribution {
  id: string;
  test(photo: CatalogPhoto): boolean;
  onClear?(): void;
}

export interface RegistryState {
  librarySorts: Record<string, LibrarySortContribution>;
  gridFilters: Record<string, GridFilterContribution>;
}

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  /** "danger" paints the confirm button in the destructive red and opens with
   *  Cancel focused. */
  variant?: "default" | "danger";
}

export interface AlertDialogOptions {
  title: string;
  message: string;
}

export interface ModuleContribution {
  id: string;
  label: string;
  component: ComponentType;
  statusBar?: ComponentType;
}

/** A stylesheet applied to every app window after the core styles. Extension
 *  rules are unlayered, so they win over Tailwind utility classes; disabling
 *  the extension removes the sheet. */
export interface StylesheetContribution {
  id: string;
  css: string;
}

/** The theme's CSS variables as `var(--color-…)` strings. */
export interface UiTokens {
  readonly surface1: string;
  readonly surface2: string;
  readonly surface3: string;
  readonly surface4: string;
  readonly borderSubtle: string;
  readonly textPrimary: string;
  readonly textSecondary: string;
  readonly textMuted: string;
  readonly accent: string;
  readonly labelRed: string;
}

export interface SafelightAPI {
  version: 1;
  extensionId: string;
  react: typeof import("react");
  registerModule(c: ModuleContribution): void;
  registerStylesheet(c: StylesheetContribution): void;
  ui: {
    tokens: UiTokens;
    Button: ComponentType<ButtonProps>;
    Select: ComponentType<SelectProps>;
    SegmentedControl: ComponentType<SegmentedControlProps>;
    ProgressBar: ComponentType<ProgressBarProps>;
    /** Resolves true on confirm. */
    confirmDialog(options: ConfirmDialogOptions): Promise<boolean>;
    alertDialog(options: AlertDialogOptions): Promise<void>;
  };
  /** This extension's translations: locales/<code>.json, keyed by the English
   *  text, read before activate. A key no file has shows as English, its
   *  placeholders filled. Registered text (titles, settings) is translated by
   *  Safelight under the same English keys. Needs Safelight 3.2.11. */
  i18n: {
    t(key: string, values?: Readonly<Record<string, string | number>>): string;
    useT(): (key: string, values?: Readonly<Record<string, string | number>>) => string;
    language(): string;
    useLanguage(): string;
    onChange(listener: (language: string) => void): () => void;
  };
  components: {
    Slider: ComponentType<SliderProps>;
    Thumbnail: ComponentType<ThumbnailProps>;
    PhotoListRow: ComponentType<PhotoListRowProps>;
    VirtualGrid: <T>(props: VirtualGridProps<T>) => ReactNode;
    /** Every component registered into the named core slot. */
    Slot: ComponentType<{ name: string }>;
  };
  stores: {
    useCatalogStore: StoreApi<CatalogStoreState>;
    useUIStore: StoreApi<UIState>;
    useProjectStore: StoreApi<ProjectStoreState>;
    useSettings: StoreApi<SettingsState>;
    useKeybindings: StoreApi<KeybindingsState>;
  };
  keybindings: {
    /** An action's live combo, the person's rebind applied; "" when unbound. */
    getBinding(actionId: string): string;
  };
  registry: {
    use<T>(selector: (s: RegistryState) => T): T;
  };
  library: {
    /** Whether the Library filter, or a grid filter "Clear filters" resets,
     *  hides any photo. It reads the catalogue and the grid filters as they are
     *  now, so subscribe to both where you call it while rendering. Needs
     *  Safelight 3.2.9. */
    isFilterActive(filter: LibraryFilter): boolean;
  };
  catalog: {
    /** The photos the grid shows, in display order, every filter and sort
     *  applied. React hook. */
    useVisiblePhotos(): CatalogPhoto[];
    /** The target photos in the catalogue's order: the selection, else the
     *  active photo, else none. Core's keys and photo menu act on the same
     *  photos, shown or not. React hook. Needs Safelight 3.2.8. */
    useTargetPhotos(): CatalogPhoto[];
    /** The photo right-click menu and its dialogues. React hook. */
    usePhotoActions(): PhotoActions;
    /** Mounts the Library's culling shortcuts while the caller is mounted. */
    useCullingShortcuts(): void;
    /** Remove photos from the catalogue as core's Remove does: after its
     *  confirmation, in its words, when Preferences asks for one. The files are
     *  never touched. Needs Safelight 3.2.10. */
    removeFromCatalog(ids: string[]): Promise<void>;
    /** Writes `.safelight.json` sidecars next to the photos' files; resolves
     *  with how many were written. Virtual copies and photos with no open folder
     *  are skipped, and a sidecar that fails is logged and left out of the count. */
    exportPhotoData(ids: string[]): Promise<number>;
    gridSize: { readonly min: number; readonly max: number; readonly step: number };
  };
}

export interface ExtensionModule {
  activate(api: SafelightAPI): void;
  deactivate?(): void;
}
