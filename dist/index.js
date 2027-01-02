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
var f = `.${s}, .${s}-group, .${s}-controls, .${s}-sort, .${s}-view, .${s}-size`, p = (e) => e.matches(f) || e.closest(`.${s}-size`) !== null && !e.closest("input");
function m(e, n) {
	t.stores.useKeybindings((e) => e.overrides[n]);
	let r = t.keybindings.getBinding(n);
	return r ? `${e} (${r})` : e;
}
function h(e, n, r) {
	let { t: i } = t.i18n, a = e === 1;
	return r === 0 ? i(a ? "Wrote {count} sidecar files (“<name>.safelight.json”) next to the selected photo. Move the photos with their sidecars and the next project to scan them will pick up the ratings, labels and edits." : "Wrote {count} sidecar files (“<name>.safelight.json”) next to the selected photos. Move the photos with their sidecars and the next project to scan them will pick up the ratings, labels and edits.", { count: n }) : n === 0 ? a ? i("Couldn't write the sidecar file next to the selected photo. Check that the folder isn't read-only or full, then try again.") : i("Couldn't write the sidecar files next to the selected photos. Check that the folder isn't read-only or full, then try again.", { count: r }) : i("Wrote {count} sidecar files (“<name>.safelight.json”) next to the selected photos. Couldn't write {failed}. Move the photos with their sidecars and the next project to scan them will pick up the ratings, labels and edits.", {
		count: n,
		failed: r
	});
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
	let I = i(p), L = t.i18n.useT(), R = t.registry.use((e) => e.librarySorts), z = e.useMemo(() => Object.values(R), [R]), B = t.catalog.useVisiblePhotos(), V = t.catalog.useTargetPhotos(), H = e.useMemo(() => V.map((e) => e.id), [V]), U = m(L("Rotate counter-clockwise"), c), W = m(L("Rotate clockwise"), l), G = m(L("Remove from catalogue"), u), K = () => {
		H.length > 0 && t.catalog.removeFromCatalog(H);
	}, q = async () => {
		if (V.length === 0) return;
		let { written: e, failed: n } = await g(V);
		await t.ui.alertDialog({
			title: t.i18n.t("Export data"),
			message: h(V.length, e, n)
		});
	};
	return /* @__PURE__ */ e.createElement("div", {
		className: s,
		onMouseDown: I
	}, N && /* @__PURE__ */ e.createElement("div", {
		className: `${s}-progress`,
		title: L("Importing {done} / {total}", {
			done: j,
			total: M
		})
	}, /* @__PURE__ */ e.createElement(b, {
		value: j / M,
		label: L("Importing")
	})), /* @__PURE__ */ e.createElement("div", { className: `${s}-group` }, /* @__PURE__ */ e.createElement("div", { className: `${s}-slot` }, /* @__PURE__ */ e.createElement(t.components.Slot, { name: "library-toolbar" })), /* @__PURE__ */ e.createElement("span", {
		className: `${s}-status`,
		role: "status",
		"aria-live": "polite"
	}, N ? L(P ? "Stopping… {done}/{total}" : "Importing {done}/{total}…", {
		done: j,
		total: M
	}) : k.size > 0 ? L("{photos} · {count} selected", {
		photos: L("{count} photos", { count: B.length }),
		count: k.size
	}) : L("{count} photos", { count: B.length })), N && /* @__PURE__ */ e.createElement(_, {
		variant: "secondary",
		size: "sm",
		disabled: P,
		onClick: () => {
			F(!0), A();
		},
		title: L(P ? "Stopping: the photos already being read finish first" : "Stop importing new photos (already-imported photos are kept)")
	}, L("Stop")), H.length > 0 && /* @__PURE__ */ e.createElement(e.Fragment, null, /* @__PURE__ */ e.createElement(_, {
		variant: "secondary",
		size: "sm",
		onClick: () => void O(H, -90),
		title: U,
		"aria-label": L("Rotate counter-clockwise")
	}, /* @__PURE__ */ e.createElement("span", { "aria-hidden": "true" }, "⟲")), /* @__PURE__ */ e.createElement(_, {
		variant: "secondary",
		size: "sm",
		onClick: () => void O(H, 90),
		title: W,
		"aria-label": L("Rotate clockwise")
	}, /* @__PURE__ */ e.createElement("span", { "aria-hidden": "true" }, "⟳")), /* @__PURE__ */ e.createElement(_, {
		variant: "secondary",
		size: "sm",
		onClick: () => void q(),
		title: L("Write .safelight.json sidecars (ratings, labels, edits) next to the selected files so the data follows them to another project")
	}, L("Export data…")), /* @__PURE__ */ e.createElement(_, {
		variant: "secondary",
		size: "sm",
		onClick: K,
		title: G
	}, L("Remove")))), /* @__PURE__ */ e.createElement("div", { className: `${s}-group` }, /* @__PURE__ */ e.createElement("div", { className: `${s}-controls` }, /* @__PURE__ */ e.createElement("div", { className: `${s}-sort` }, /* @__PURE__ */ e.createElement(v, {
		value: T,
		onChange: (e) => D(e, E),
		ariaLabel: L("Sort photos by"),
		style: { width: "auto" },
		groups: [{ items: a.map((e) => ({
			value: e.value,
			label: L(e.label)
		})) }, ...z.length > 0 ? [{
			title: L("Metadata"),
			items: z.map((e) => ({
				value: e.id,
				label: e.label
			}))
		}] : []]
	}), /* @__PURE__ */ e.createElement(_, {
		variant: "secondary",
		size: "sm",
		onClick: () => D(T, E === "asc" ? "desc" : "asc"),
		title: L(E === "asc" ? "Ascending" : "Descending"),
		"aria-label": L(E === "asc" ? "Sort direction: ascending" : "Sort direction: descending")
	}, /* @__PURE__ */ e.createElement("span", { "aria-hidden": "true" }, E === "asc" ? "↑" : "↓"))), /* @__PURE__ */ e.createElement("div", {
		className: `${s}-view`,
		role: "group",
		"aria-label": L("View mode")
	}, /* @__PURE__ */ e.createElement(y, {
		size: "sm",
		value: x,
		onChange: (e) => S(e === "list" ? "list" : "grid"),
		options: o.map((e) => ({
			value: e.value,
			label: L(e.label)
		}))
	}))), x === "grid" && /* @__PURE__ */ e.createElement("div", { className: `${s}-size` }, /* @__PURE__ */ e.createElement(f, {
		label: "",
		ariaLabel: L("Thumbnail size"),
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
	let { useCatalogStore: n, useUIStore: r } = t.stores, { Thumbnail: a, PhotoListRow: o, VirtualGrid: s } = t.components, { Button: c } = t.ui, l = t.i18n.useT(), u = n((e) => e.photos), d = n((e) => e.selectedIds), f = n((e) => e.activePhotoId), p = n((e) => e.select), m = n((e) => e.toggleSelect), h = n((e) => e.selectRange), g = n((e) => e.setRating), _ = n((e) => e.setActivePhoto), b = n((e) => e.deselectAll), w = r((e) => e.setActiveModule), T = r((e) => e.setGridColumns), E = r((e) => e.gridSize), D = r((e) => e.viewMode), O = r((e) => e.filter), k = r((e) => e.clearFilters);
	t.registry.use((e) => e.gridFilters);
	let A = t.catalog.useVisiblePhotos(), j = i(S), M = i(C), { onContextMenu: N, overlays: P } = t.catalog.usePhotoActions(), F = e.useMemo(() => f ? A.findIndex((e) => e.id === f) : -1, [f, A]), I = e.useRef(A);
	I.current = A;
	let L = e.useCallback((e, t) => {
		t.shiftKey ? h(e, I.current.map((e) => e.id)) : t.ctrlKey || t.metaKey ? m(e) : p(e);
	}, [
		p,
		m,
		h
	]), R = e.useCallback((e) => {
		_(e), w("develop");
	}, [_, w]), z = e.useCallback((e) => {
		e.target.closest("[data-photo-id]") || b();
	}, [b]), B = e.useCallback((e, t) => {
		let r = n.getState().selectedIds, i = r.has(e) ? [...r] : [e];
		t.dataTransfer.setData(y, JSON.stringify(i)), t.dataTransfer.effectAllowed = "move";
	}, [n]), V = e.useCallback((e, t) => void g(e, t), [g]);
	return u.length === 0 ? /* @__PURE__ */ e.createElement("div", {
		className: `${v}-empty`,
		onMouseDown: M
	}, /* @__PURE__ */ e.createElement("p", { className: `${v}-empty-title` }, l("No photos imported"))) : A.length === 0 && !t.library.isFilterActive(O) ? /* @__PURE__ */ e.createElement("div", {
		className: `${v}-empty`,
		onMouseDown: M
	}, /* @__PURE__ */ e.createElement("p", { className: `${v}-empty-title` }, l("No photos here"))) : A.length === 0 ? /* @__PURE__ */ e.createElement("div", {
		className: `${v}-empty`,
		onMouseDown: M
	}, /* @__PURE__ */ e.createElement("p", { className: `${v}-empty-title` }, l("No photos match the current filter")), /* @__PURE__ */ e.createElement(c, {
		variant: "secondary",
		size: "md",
		onClick: k
	}, l("Clear filters"))) : D === "list" ? /* @__PURE__ */ e.createElement(e.Fragment, null, /* @__PURE__ */ e.createElement("div", {
		className: `${v}-press`,
		onMouseDown: j
	}, /* @__PURE__ */ e.createElement(s, {
		items: A,
		cellHeight: 53,
		columns: 1,
		overscan: 6,
		getKey: x,
		scrollToIndex: F >= 0 ? F : void 0,
		onColumnsChange: T,
		onClick: z,
		className: v,
		role: "listbox",
		"aria-label": l("Photos"),
		renderCell: (t) => /* @__PURE__ */ e.createElement(o, {
			photo: t,
			selected: d.has(t.id),
			active: f === t.id,
			onClick: L,
			onDoubleClick: R,
			onContextMenu: N,
			onDragStart: B
		})
	})), P) : /* @__PURE__ */ e.createElement(e.Fragment, null, /* @__PURE__ */ e.createElement("div", {
		className: `${v}-press`,
		onMouseDown: j
	}, /* @__PURE__ */ e.createElement(s, {
		items: A,
		cellWidth: E,
		cellHeight: E,
		gap: 8,
		padding: 12,
		overscan: 3,
		getKey: x,
		scrollToIndex: F >= 0 ? F : void 0,
		onColumnsChange: T,
		onClick: z,
		className: v,
		role: "listbox",
		"aria-label": l("Photos"),
		renderCell: (t) => /* @__PURE__ */ e.createElement(a, {
			photo: t,
			selected: d.has(t.id),
			active: f === t.id,
			size: E,
			onClick: L,
			onDoubleClick: R,
			onContextMenu: N,
			onRatingChange: V,
			onDragStart: B
		})
	})), P);
}
//#endregion
//#region src/LibraryView.tsx
function T() {
	return t.catalog.useCullingShortcuts(), /* @__PURE__ */ e.createElement(e.Fragment, null, /* @__PURE__ */ e.createElement(_, null), /* @__PURE__ */ e.createElement(t.components.Slot, { name: "library-subbar" }), /* @__PURE__ */ e.createElement(w, null));
}
function E() {
	let n = t.stores.useCatalogStore((e) => e.photos.length), r = t.i18n.useT();
	return /* @__PURE__ */ e.createElement("span", null, r("{count} photos in catalogue", { count: n }));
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