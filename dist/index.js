//#region src/rt.ts
var e, t;
function n(n) {
	t = n, e = n.react;
}
//#endregion
//#region src/hold-text-selection.ts
function r(e) {
	let t = e.defaultView, n = (e) => e.preventDefault(), r = () => {
		e.removeEventListener("selectstart", n, !0), e.removeEventListener("mouseup", r, !0), t?.removeEventListener("blur", r);
	};
	return e.addEventListener("selectstart", n, !0), e.addEventListener("mouseup", r, !0), t?.addEventListener("blur", r), r;
}
function i(t) {
	let n = e.useRef(null);
	return e.useEffect(() => () => n.current?.(), []), e.useCallback((e) => {
		let i = e.target;
		e.button === 0 && e.currentTarget.contains(i) && t(i, e.currentTarget) && (n.current?.(), n.current = r(e.currentTarget.ownerDocument));
	}, [t]);
}
//#endregion
//#region src/LibraryToolbar.tsx
var a = [
	{
		value: "dateImported",
		label: "Imported"
	},
	{
		value: "dateCreated",
		label: "Captured"
	},
	{
		value: "dateEdited",
		label: "Edited"
	},
	{
		value: "filename",
		label: "Name"
	},
	{
		value: "rating",
		label: "Rating"
	}
], o = [{
	value: "grid",
	label: "Grid"
}, {
	value: "list",
	label: "List"
}], s = "sl-library-toolbar", c = "photo.rotateCCW", l = "photo.rotateCW", u = "photo.remove";
function d(e) {
	return `
:where(.${s}) { position: relative; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px; border-bottom: 1px solid ${e.borderSubtle}; background: ${e.surface1}; padding: 6px 12px; }
:where(.${s}-progress) { position: absolute; left: 0; right: 0; bottom: 0; }
:where(.${s}-group) { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; min-width: 0; }
:where(.${s}-group > *) { flex-shrink: 0; }
:where(.${s}-slot) { display: contents; }
:where(.${s}-controls) { display: flex; align-items: stretch; gap: 8px; }
:where(.${s}-sort) { display: flex; align-items: stretch; gap: 4px; }
:where(.${s}-view) { display: flex; }
:where(.${s}-status) { white-space: nowrap; font-size: var(--sl-text-xs, 10px); color: ${e.textMuted}; }
:where(html.sl-larger-text .${s}-status) { font-size: var(--sl-text-xs, 12px); }
:where(.${s}-size) { width: 96px; }
`;
}
var f = `.${s}, .${s}-group, .${s}-controls, .${s}-sort, .${s}-view, .${s}-size`, p = (e) => e.matches(f) || e.closest(`.${s}-size`) !== null && !e.closest("input"), m = (e, t) => `${e} ${t}${e === 1 ? "" : "s"}`;
function h(e, n) {
	t.stores.useKeybindings((e) => e.overrides[n]);
	let r = t.keybindings.getBinding(n);
	return r ? `${e} (${r})` : e;
}
async function g(e) {
	let n = e.filter((e) => e.directoryHandle && !e.copyOf).length;
	try {
		let r = await t.catalog.exportPhotoData(e.map((e) => e.id));
		return {
			written: r,
			failed: Math.max(0, n - r)
		};
	} catch (e) {
		return console.error("[library] export data failed:", e), {
			written: 0,
			failed: n
		};
	}
}
function _() {
	let { useUIStore: n, useCatalogStore: r, useProjectStore: d } = t.stores, { Slider: f } = t.components, { Button: _, Select: v, SegmentedControl: y, ProgressBar: b } = t.ui, x = n((e) => e.viewMode), S = n((e) => e.setViewMode), C = n((e) => e.gridSize), w = n((e) => e.setGridSize), T = n((e) => e.sortField), E = n((e) => e.sortDirection), D = n((e) => e.setSort), O = r((e) => e.rotatePhotos), k = r((e) => e.selectedIds), A = d((e) => e.stopImport), j = d((e) => e.importDone), M = d((e) => e.importTotal), N = M > 0 && j < M, [P, F] = e.useState(!1);
	P && !N && F(!1);
	let I = i(p), L = t.registry.use((e) => e.librarySorts), R = e.useMemo(() => Object.values(L), [L]), z = t.catalog.useVisiblePhotos(), B = t.catalog.useTargetPhotos(), V = e.useMemo(() => B.map((e) => e.id), [B]), H = h("Rotate counter-clockwise", c), U = h("Rotate clockwise", l), W = h("Remove from catalogue", u), G = () => {
		V.length > 0 && t.catalog.removeFromCatalog(V);
	}, K = async () => {
		if (B.length === 0) return;
		let e = `photo${B.length === 1 ? "" : "s"}`, { written: n, failed: r } = await g(B), i = `Wrote ${n} sidecar file${n === 1 ? "" : "s"} (“<name>.safelight.json”) next to the selected ${e}.`, a = "Move the photos with their sidecars and the next project to scan them will pick up the ratings, labels and edits.";
		await t.ui.alertDialog({
			title: "Export data",
			message: r === 0 ? `${i} ${a}` : n === 0 ? `Couldn't write the sidecar file${r === 1 ? "" : "s"} next to the selected ${e}. Check that the folder isn't read-only or full, then try again.` : `${i} Couldn't write ${r}. ${a}`
		});
	};
	return /* @__PURE__ */ e.createElement("div", {
		className: s,
		onMouseDown: I
	}, N && /* @__PURE__ */ e.createElement("div", {
		className: `${s}-progress`,
		title: `Importing ${j} / ${M}`
	}, /* @__PURE__ */ e.createElement(b, {
		value: j / M,
		label: "Importing"
	})), /* @__PURE__ */ e.createElement("div", { className: `${s}-group` }, /* @__PURE__ */ e.createElement("div", { className: `${s}-slot` }, /* @__PURE__ */ e.createElement(t.components.Slot, { name: "library-toolbar" })), /* @__PURE__ */ e.createElement("span", {
		className: `${s}-status`,
		role: "status",
		"aria-live": "polite"
	}, N ? P ? `Stopping… ${j}/${M}` : `Importing ${j}/${M}…` : `${m(z.length, "photo")}${k.size > 0 ? ` · ${k.size} selected` : ""}`), N && /* @__PURE__ */ e.createElement(_, {
		variant: "secondary",
		size: "sm",
		disabled: P,
		onClick: () => {
			F(!0), A();
		},
		title: P ? "Stopping: the photos already being read finish first" : "Stop importing new photos (already-imported photos are kept)"
	}, "Stop"), V.length > 0 && /* @__PURE__ */ e.createElement(e.Fragment, null, /* @__PURE__ */ e.createElement(_, {
		variant: "secondary",
		size: "sm",
		onClick: () => void O(V, -90),
		title: H,
		"aria-label": "Rotate counter-clockwise"
	}, /* @__PURE__ */ e.createElement("span", { "aria-hidden": "true" }, "⟲")), /* @__PURE__ */ e.createElement(_, {
		variant: "secondary",
		size: "sm",
		onClick: () => void O(V, 90),
		title: U,
		"aria-label": "Rotate clockwise"
	}, /* @__PURE__ */ e.createElement("span", { "aria-hidden": "true" }, "⟳")), /* @__PURE__ */ e.createElement(_, {
		variant: "secondary",
		size: "sm",
		onClick: () => void K(),
		title: "Write .safelight.json sidecars (ratings, labels, edits) next to the selected files so the data follows them to another project"
	}, "Export data…"), /* @__PURE__ */ e.createElement(_, {
		variant: "secondary",
		size: "sm",
		onClick: G,
		title: W
	}, "Remove"))), /* @__PURE__ */ e.createElement("div", { className: `${s}-group` }, /* @__PURE__ */ e.createElement("div", { className: `${s}-controls` }, /* @__PURE__ */ e.createElement("div", { className: `${s}-sort` }, /* @__PURE__ */ e.createElement(v, {
		value: T,
		onChange: (e) => D(e, E),
		ariaLabel: "Sort photos by",
		style: { width: "auto" },
		groups: [{ items: a }, ...R.length > 0 ? [{
			title: "Metadata",
			items: R.map((e) => ({
				value: e.id,
				label: e.label
			}))
		}] : []]
	}), /* @__PURE__ */ e.createElement(_, {
		variant: "secondary",
		size: "sm",
		onClick: () => D(T, E === "asc" ? "desc" : "asc"),
		title: E === "asc" ? "Ascending" : "Descending",
		"aria-label": `Sort direction: ${E === "asc" ? "ascending" : "descending"}`
	}, /* @__PURE__ */ e.createElement("span", { "aria-hidden": "true" }, E === "asc" ? "↑" : "↓"))), /* @__PURE__ */ e.createElement("div", {
		className: `${s}-view`,
		role: "group",
		"aria-label": "View mode"
	}, /* @__PURE__ */ e.createElement(y, {
		size: "sm",
		value: x,
		onChange: (e) => S(e === "list" ? "list" : "grid"),
		options: o
	}))), x === "grid" && /* @__PURE__ */ e.createElement("div", { className: `${s}-size` }, /* @__PURE__ */ e.createElement(f, {
		label: "",
		ariaLabel: "Thumbnail size",
		hideValue: !0,
		value: C,
		min: t.catalog.gridSize.min,
		max: t.catalog.gridSize.max,
		step: t.catalog.gridSize.step,
		defaultValue: 200,
		onChange: w
	}))));
}
//#endregion
//#region src/LibraryGrid.tsx
var v = "sl-library-grid", y = "application/x-safelight-photos";
function b(e) {
	return `
:where(.${v}) { flex: 1 1 0%; }
:where(.${v}-press) { display: contents; }
:where(.${v}-empty) { display: flex; flex: 1 1 0%; flex-direction: column; align-items: center; justify-content: center; gap: 12px; color: ${e.textMuted}; }
:where(.${v}-empty-title) { font-size: 0.875rem; line-height: 1.25rem; }
`;
}
var x = (e) => e.id, S = (e) => !e.closest("[data-photo-id]"), C = (e, t) => e === t;
function w() {
	let { useCatalogStore: n, useUIStore: r } = t.stores, { Thumbnail: a, PhotoListRow: o, VirtualGrid: s } = t.components, { Button: c } = t.ui, l = n((e) => e.photos), u = n((e) => e.selectedIds), d = n((e) => e.activePhotoId), f = n((e) => e.select), p = n((e) => e.toggleSelect), m = n((e) => e.selectRange), h = n((e) => e.setRating), g = n((e) => e.setActivePhoto), _ = n((e) => e.deselectAll), b = r((e) => e.setActiveModule), w = r((e) => e.setGridColumns), T = r((e) => e.gridSize), E = r((e) => e.viewMode), D = r((e) => e.clearFilters), O = t.catalog.useVisiblePhotos(), k = i(S), A = i(C), { onContextMenu: j, overlays: M } = t.catalog.usePhotoActions(), N = e.useMemo(() => d ? O.findIndex((e) => e.id === d) : -1, [d, O]), P = e.useRef(O);
	P.current = O;
	let F = e.useCallback((e, t) => {
		t.shiftKey ? m(e, P.current.map((e) => e.id)) : t.ctrlKey || t.metaKey ? p(e) : f(e);
	}, [
		f,
		p,
		m
	]), I = e.useCallback((e) => {
		g(e), b("develop");
	}, [g, b]), L = e.useCallback((e) => {
		e.target.closest("[data-photo-id]") || _();
	}, [_]), R = e.useCallback((e, t) => {
		let r = n.getState().selectedIds, i = r.has(e) ? [...r] : [e];
		t.dataTransfer.setData(y, JSON.stringify(i)), t.dataTransfer.effectAllowed = "move";
	}, [n]), z = e.useCallback((e, t) => void h(e, t), [h]);
	return l.length === 0 ? /* @__PURE__ */ e.createElement("div", {
		className: `${v}-empty`,
		onMouseDown: A
	}, /* @__PURE__ */ e.createElement("p", { className: `${v}-empty-title` }, "No photos imported")) : O.length === 0 ? /* @__PURE__ */ e.createElement("div", {
		className: `${v}-empty`,
		onMouseDown: A
	}, /* @__PURE__ */ e.createElement("p", { className: `${v}-empty-title` }, "No photos match the current filter"), /* @__PURE__ */ e.createElement(c, {
		variant: "secondary",
		size: "md",
		onClick: D
	}, "Clear filters")) : E === "list" ? /* @__PURE__ */ e.createElement(e.Fragment, null, /* @__PURE__ */ e.createElement("div", {
		className: `${v}-press`,
		onMouseDown: k
	}, /* @__PURE__ */ e.createElement(s, {
		items: O,
		cellHeight: 53,
		columns: 1,
		overscan: 6,
		getKey: x,
		scrollToIndex: N >= 0 ? N : void 0,
		onColumnsChange: w,
		onClick: L,
		className: v,
		renderCell: (t) => /* @__PURE__ */ e.createElement(o, {
			photo: t,
			selected: u.has(t.id),
			active: d === t.id,
			onClick: F,
			onDoubleClick: I,
			onContextMenu: j,
			onDragStart: R
		})
	})), M) : /* @__PURE__ */ e.createElement(e.Fragment, null, /* @__PURE__ */ e.createElement("div", {
		className: `${v}-press`,
		onMouseDown: k
	}, /* @__PURE__ */ e.createElement(s, {
		items: O,
		cellWidth: T,
		cellHeight: T,
		gap: 8,
		padding: 12,
		overscan: 3,
		getKey: x,
		scrollToIndex: N >= 0 ? N : void 0,
		onColumnsChange: w,
		onClick: L,
		className: v,
		renderCell: (t) => /* @__PURE__ */ e.createElement(a, {
			photo: t,
			selected: u.has(t.id),
			active: d === t.id,
			size: T,
			onClick: F,
			onDoubleClick: I,
			onContextMenu: j,
			onRatingChange: z,
			onDragStart: R
		})
	})), M);
}
//#endregion
//#region src/LibraryView.tsx
function T() {
	return t.catalog.useCullingShortcuts(), /* @__PURE__ */ e.createElement(e.Fragment, null, /* @__PURE__ */ e.createElement(_, null), /* @__PURE__ */ e.createElement(t.components.Slot, { name: "library-subbar" }), /* @__PURE__ */ e.createElement(w, null));
}
function E() {
	let n = t.stores.useCatalogStore((e) => e.photos.length);
	return /* @__PURE__ */ e.createElement("span", null, n, " photo", n !== 1 && "s", " in catalogue");
}
//#endregion
//#region src/index.tsx
var D = "library", O = "safelight.library.styles";
function k(e) {
	n(e), e.registerStylesheet({
		id: O,
		css: `${d(e.ui.tokens).trim()}\n${b(e.ui.tokens).trim()}\n`
	}), e.registerModule({
		id: D,
		label: "Library",
		component: T,
		statusBar: E
	});
}
//#endregion
export { D as MODULE_ID, O as STYLESHEET_ID, k as activate };

//# sourceMappingURL=index.js.map