# Library for Safelight

The **Library** module: where you browse, sort and cull a project's photos.

- **Grid and list:** thumbnails or rows, with the size slider and the sort
  menu (imported, captured, edited, name, rating, plus any sort an extension
  adds). Edited puts the photo you changed last first, with photos never
  edited after them.
- **Selecting:** click, Ctrl/⌘-click and Shift-click; click the empty space
  to clear. Double-click a photo to open it in Develop. Drag photos onto a
  folder in the Folders panel to move them.
- **Culling:** ratings, flags, colour labels, rotate, remove and the other
  Library shortcuts (Preferences ▸ Shortcuts), and the photo right-click
  menu.
- **Screen readers:** each photo is read with its file name, its marks and
  whether it is selected. Focus follows the active photo. Needs Safelight
  3.3.1.
- **Toolbar:** import progress with Stop, rotate, Export data (sidecars that
  carry ratings, labels and edits to another project) and Remove, which asks
  as the Delete key does.

![Three photos get stars in the grid, and sorting by rating puts the best one first.](media/clip-stars.webp)

Folders, Library Filters, Keywords, Info and Export are their own
extensions, docked around the grid.

Until Safelight 3.2.0 this module was built in. It keeps the module id
(`library`), so layouts, pop-out windows and shortcuts saved before then
still find it.

## Languages

From 1.2.0, on Safelight 3.2.11 or newer, the grid, its toolbar and the status bar follow Safelight's language: English, French, German, Simplified Chinese and Traditional Chinese. The translations are in `locales/`, keyed by the English text; `en.json` holds only the English plural forms.

## Development

```bash
npm install
npm run typecheck
npm run build    # dist/index.js, the file Safelight loads
npm test         # vitest; the bundle checks read dist/, so build first
npm run check    # all three, in that order
```

Safelight hands the extension its own React through `api.react`, so the
bundle never includes React. `src/safelight.d.ts` mirrors the part of the
app's extension API the extension uses.

## Licence

GPL-3.0-only with an attribution term (GPL v3 §7b), the same licence as Safelight; see LICENSE. Copyright (C) 2026 Anthony Reimche.
