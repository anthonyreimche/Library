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
	let { useUIStore: n, useCatalogStore: r, useProjectStore: d, useSettings: f } = t.stores, { Slider: _ } = t.components, { Button: v, Select: y, SegmentedControl: b, ProgressBar: x } = t.ui, S = n((e) => e.viewMode), C = n((e) => e.setViewMode), w = n((e) => e.gridSize), T = n((e) => e.setGridSize), E = n((e) => e.sortField), D = n((e) => e.sortDirection), O = n((e) => e.setSort), k = r((e) => e.removePhotos), A = r((e) => e.rotatePhotos), j = r((e) => e.selectedIds), M = d((e) => e.stopImport), N = d((e) => e.importDone), P = d((e) => e.importTotal), F = P > 0 && N < P, [I, L] = e.useState(!1);
	I && !F && L(!1);
	let R = i(p), z = t.registry.use((e) => e.librarySorts), B = e.useMemo(() => Object.values(z), [z]), V = t.catalog.useVisiblePhotos(), H = t.catalog.useTargetPhotos(), U = e.useMemo(() => H.map((e) => e.id), [H]), W = h("Rotate counter-clockwise", c), G = h("Rotate clockwise", l), K = h("Remove from catalogue", u), q = async () => {
		let e = U;
		if (e.length !== 0) {
			if (f.getState().confirmRemovePhotos) {
				let n = e.length, r = n === 1 ? "" : "s";
				if (!await t.ui.confirmDialog({
					title: "Remove from catalogue",
					message: `Remove ${n} photo${r} from the catalogue? ${n === 1 ? "Its" : "Their"} edits, ratings and labels are discarded. The original file${r} on disk won't be deleted.`,
					confirmLabel: "Remove",
					variant: "danger"
				})) return;
			}
			k(e);
		}
	}, J = async () => {
		if (H.length === 0) return;
		let e = `photo${H.length === 1 ? "" : "s"}`, { written: n, failed: r } = await g(H), i = `Wrote ${n} sidecar file${n === 1 ? "" : "s"} (“<name>.safelight.json”) next to the selected ${e}.`, a = "Move the photos with their sidecars and the next project to scan them will pick up the ratings, labels and edits.";
		await t.ui.alertDialog({
			title: "Export data",
			message: r === 0 ? `${i} ${a}` : n === 0 ? `Couldn't write the sidecar file${r === 1 ? "" : "s"} next to the selected ${e}. Check that the folder isn't read-only or full, then try again.` : `${i} Couldn't write ${r}. ${a}`
		});
	};
	return /* @__PURE__ */ e.createElement("div", {
		className: s,
		onMouseDown: R
	}, F && /* @__PURE__ */ e.createElement("div", {
		className: `${s}-progress`,
		title: `Importing ${N} / ${P}`
	}, /* @__PURE__ */ e.createElement(x, {
		value: N / P,
		label: "Importing"
	})), /* @__PURE__ */ e.createElement("div", { className: `${s}-group` }, /* @__PURE__ */ e.createElement("div", { className: `${s}-slot` }, /* @__PURE__ */ e.createElement(t.components.Slot, { name: "library-toolbar" })), /* @__PURE__ */ e.createElement("span", {
		className: `${s}-status`,
		role: "status",
		"aria-live": "polite"
	}, F ? I ? `Stopping… ${N}/${P}` : `Importing ${N}/${P}…` : `${m(V.length, "photo")}${j.size > 0 ? ` · ${j.size} selected` : ""}`), F && /* @__PURE__ */ e.createElement(v, {
		variant: "secondary",
		size: "sm",
		disabled: I,
		onClick: () => {
			L(!0), M();
		},
		title: I ? "Stopping: the photos already being read finish first" : "Stop importing new photos (already-imported photos are kept)"
	}, "Stop"), U.length > 0 && /* @__PURE__ */ e.createElement(e.Fragment, null, /* @__PURE__ */ e.createElement(v, {
		variant: "secondary",
		size: "sm",
		onClick: () => void A(U, -90),
		title: W,
		"aria-label": "Rotate counter-clockwise"
	}, /* @__PURE__ */ e.createElement("span", { "aria-hidden": "true" }, "⟲")), /* @__PURE__ */ e.createElement(v, {
		variant: "secondary",
		size: "sm",
		onClick: () => void A(U, 90),
		title: G,
		"aria-label": "Rotate clockwise"
	}, /* @__PURE__ */ e.createElement("span", { "aria-hidden": "true" }, "⟳")), /* @__PURE__ */ e.createElement(v, {
		variant: "secondary",
		size: "sm",
		onClick: () => void J(),
		title: "Write .safelight.json sidecars (ratings, labels, edits) next to the selected files so the data follows them to another project"
	}, "Export data…"), /* @__PURE__ */ e.createElement(v, {
		variant: "secondary",
		size: "sm",
		onClick: () => void q(),
		title: K
	}, "Remove"))), /* @__PURE__ */ e.createElement("div", { className: `${s}-group` }, /* @__PURE__ */ e.createElement("div", { className: `${s}-controls` }, /* @__PURE__ */ e.createElement("div", { className: `${s}-sort` }, /* @__PURE__ */ e.createElement(y, {
		value: E,
		onChange: (e) => O(e, D),
		ariaLabel: "Sort photos by",
		style: { width: "auto" },
		groups: [{ items: a }, ...B.length > 0 ? [{
			title: "Metadata",
			items: B.map((e) => ({
				value: e.id,
				label: e.label
			}))
		}] : []]
	}), /* @__PURE__ */ e.createElement(v, {
		variant: "secondary",
		size: "sm",
		onClick: () => O(E, D === "asc" ? "desc" : "asc"),
		title: D === "asc" ? "Ascending" : "Descending",
		"aria-label": `Sort direction: ${D === "asc" ? "ascending" : "descending"}`
	}, /* @__PURE__ */ e.createElement("span", { "aria-hidden": "true" }, D === "asc" ? "↑" : "↓"))), /* @__PURE__ */ e.createElement("div", {
		className: `${s}-view`,
		role: "group",
		"aria-label": "View mode"
	}, /* @__PURE__ */ e.createElement(b, {
		size: "sm",
		value: S,
		onChange: (e) => C(e === "list" ? "list" : "grid"),
		options: o
	}))), S === "grid" && /* @__PURE__ */ e.createElement("div", { className: `${s}-size` }, /* @__PURE__ */ e.createElement(_, {
		label: "",
		ariaLabel: "Thumbnail size",
		hideValue: !0,
		value: w,
		min: t.catalog.gridSize.min,
		max: t.catalog.gridSize.max,
		step: t.catalog.gridSize.step,
		defaultValue: 200,
		onChange: T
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