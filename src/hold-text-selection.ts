// Safelight — founded and principally authored by Anthony Reimche.
// Copyright (C) 2026 Anthony Reimche. Licensed under the GNU GPL v3 with an
// attribution-preservation term (GPL v3 §7b) — see LICENSE. This notice must
// be preserved in derived versions.

import type { MouseEvent } from "react";
import { React } from "./rt";

// A press on a surface with no text of its own starts a browser text selection
// that the drag then spreads over the docks beside it. Cancelling `selectstart`
// until the button comes up stops that without making any text unselectable,
// the way core holds selection during its own drags.

/** Hold off text selection in `doc` until the mouse button is released or the
 *  window loses focus. Returns the release, which is safe to call again. */
export function holdTextSelectionUntilRelease(doc: Document): () => void {
  const view = doc.defaultView;
  const block = (e: Event) => e.preventDefault();
  const release = () => {
    doc.removeEventListener("selectstart", block, true);
    doc.removeEventListener("mouseup", release, true);
    view?.removeEventListener("blur", release);
  };
  doc.addEventListener("selectstart", block, true);
  doc.addEventListener("mouseup", release, true);
  view?.addEventListener("blur", release);
  return release;
}

/** A mouse-down handler for `surface` that holds text selection while a
 *  primary-button drag that began on its bare parts (`isBare`) is in progress. */
export function useBareSurfacePress(
  isBare: (target: Element, surface: HTMLElement) => boolean,
): (e: MouseEvent<HTMLElement>) => void {
  const release = React.useRef<(() => void) | null>(null);
  React.useEffect(() => () => release.current?.(), []);
  return React.useCallback(
    (e: MouseEvent<HTMLElement>) => {
      // A mouse event's target is always an element: a press on text is
      // dispatched to the element holding it. A press in a portal bubbles here
      // through React without being inside the surface.
      const target = e.target as Element;
      if (e.button !== 0 || !e.currentTarget.contains(target) || !isBare(target, e.currentTarget)) return;
      release.current?.();
      release.current = holdTextSelectionUntilRelease(e.currentTarget.ownerDocument);
    },
    [isBare],
  );
}
