// Set build, Stage 2: the screens around Finish set (docs/SET_BUILD_PLAN_2026-11.md
// Revision 4, 4.3-4.9). Mock workbook and Staging; the real screens.
//
//   SELF  the shared check helper's must-fail self-check
//   N1    (S2-3) new names: Package {id}_ogp_front / _ogp_back, Whole set
//         {id}_set_front / _set_back, a subset {id}_sg1_front / _sg1_back; a
//         coin's Package photo too; an old _ogp_obverse name still reads
//   L1    (S2-6) labels: "Whole set — front", "{subset name} — front"; a
//         Label equal to the subset's name is not shown twice
//   U1    (S2-7) Subsets shown when not tracked, with no counts; set.json keeps
//         them (count 0); a subset with photos and no name refuses Reserve
//   U2    (S2-9) the Whole set note
//   R1    (S2-8) the receipt's Staging name: this Set {id}_receipt.pdf; an
//         order with Seller and date Seller_date_receipt.pdf; an order
//         without them (Q4) {id}_receipt.pdf, receiptFor kept
//   M1    (S2-1a) Manage Photos on a Set DRAFT: the draft's photos shown; a
//         pick waits for Save; Save puts it in Staging and set.json; a label
//         change is saved; ✕ asks, and Save takes it off set.json and
//         deletes its file; leaving with a pick unsaved asks
//   M2    (R1-b) its "Coins in this Set" lists the draft's coins by id
//   K1    (S2-1b) the Docket's "No Set photos yet" row: shown with no photos,
//         gone with one; an old wholeSetPhoto dismissal still hides it
//   P1    (S2-5) the Set's Details photo: contain, a tap opens the viewer
//   D5    the Ledger counts an intact Set once (its coins left out); a coin of
//         a Set no longer owned counts again
//   F2    Done is the main button, first, once the count is met; below it the
//         add button is
//   F4    Add Set's leave guard before Reserve: a typed field asks on Back,
//         device Back, Close Drawer and another drawer; Keep editing keeps it;
//         Discard loses it; a picked photo and a receipt count; a clean Step 1
//         and a prefill leave at once; a drill-down's own Back never asks

const { defineSuite } = require("./harness");

module.exports = defineSuite("set-stage2-screens", async ({ check, selfCheck, openApp, PHONE }) => {
  const ok = check; selfCheck(ok);
  const page = await openApp(PHONE);
  const J = (x) => JSON.stringify(x);

  await page.evaluate(() => {
    const sp = document.getElementById("splashScreen"); if (sp) sp.style.display = "none"; // real clicks below (F4)
    const T = window.__s2 = {};
    T.tagged = (tag, size, type) => {
      const a = new Uint8Array(size); for (let i = 0; i < size; i++) a[i] = (tag.charCodeAt(i % tag.length) * 11 + i) & 255;
      return new Blob([a], { type: type || "image/jpeg" });
    };
    T.toasts = [];
    const orig = window.showToast;
    window.showToast = function (m, ...rest) { T.toasts.push(String(m)); return orig.call(this, m, ...rest); };
    // (TEST 2 F-15) A not-tracked Reserve says "Reserved …" in its offer
    // dialog (Add set to collection now / Later), not in a toast.
    const origWG = window.showWriteGuard;
    window.showWriteGuard = function (o, ...rest) { if (o && /^Saved AY-/.test(o.title || "")) T.toasts.push(String(o.bodyHtml || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()); return origWG.call(this, o, ...rest); };
    T.setup = () => {
      const mock = createMockGraphClient({ workbookColumns: { "All::CollectionID": ["AY-00500"] },
        sheets: { All: [["CollectionID", "Description"], ["AY-00500", "A coin"]] } });
      __setGraphClientForTest(mock); __setAddCoinWriteEnabledForTest(true); __setDocketWriteEnabledForTest(false);
      __resetAllHeaderMapForTest(); __resetSheetHeaderMapsForTest();
      T.toasts.length = 0;
      T.mock = mock;
      return mock;
    };
    T.files = (id) => [...T.mock._store.keys()].filter(k => k.indexOf(writePaths().stagingBase + "/" + id + "/") === 0)
      .map(k => k.split("/").pop()).sort();
    T.draft = (id) => JSON.parse(JSON.stringify(T.mock._store.get(writePaths().stagingBase + "/" + id + "/set.json").value));
    T.guardOpen = () => !document.getElementById("writeGuardOverlay").classList.contains("hidden");
    T.guardTitle = () => document.getElementById("writeGuardTitle").textContent;
    T.btn = (text) => [...document.querySelectorAll("#writeGuardBtns button")].find(b => b.textContent === text) || { click() {} };
    T.closeGuard = () => { document.getElementById("writeGuardOverlay").classList.add("hidden"); document.getElementById("writeGuardBtns").innerHTML = ""; };
    T.wait = async (fn, ms) => { const end = Date.now() + (ms || 5000); while (Date.now() < end) { if (fn()) return true; await new Promise(r => setTimeout(r, 20)); } return !!fn(); };
    T.view = () => document.querySelector(".view.active").id;
    T.putDraft = (id, d) => T.mock._store.set(setDraftFolder(id) + "/set.json", { kind: "json", value: d });
    T.putFile = (id, name, tag) => T.mock._store.set(setDraftFolder(id) + "/" + name, { kind: "bytes", value: T.tagged(tag, 300) });
  });

  // ---------- N1, L1: names and labels ----------
  const N = await page.evaluate(() => {
    const f = (type, i, sg) => (galleryFilenameFor("AY-00800", type, i || 0, sg) || {}).cropped;
    noteSetSubsetNames("AY-00800", [{ id: "sg1", name: "Philadelphia" }]);
    return {
      names: [f("ogp_obverse"), f("ogp_reverse"), f("subgroup_obverse", 0, DEFAULT_SUBGROUP_ID), f("subgroup_reverse", 0, DEFAULT_SUBGROUP_ID),
        f("subgroup_obverse", 0, "sg1"), f("subgroup_reverse", 0, "sg1"), (galleryFilenameFor("AY-00099", "ogp_obverse", 0) || {}).cropped],
      legacy: stagingPhotoTypeFromFilename("AY-00800", "AY-00800_ogp_obverse.jpg"),
      fresh: stagingPhotoTypeFromFilename("AY-00800", "AY-00800_ogp_front.jpg"),
      labels: [galleryEntryTypeLabel({ type: "subgroup_obverse", subGroupId: DEFAULT_SUBGROUP_ID }, "AY-00800"),
        galleryEntryTypeLabel({ type: "subgroup_reverse", subGroupId: "" }, "AY-00800"),
        galleryEntryTypeLabel({ type: "subgroup_obverse", subGroupId: "sg1" }, "AY-00800"),
        galleryEntryLabelWithCaption({ type: "subgroup_reverse", subGroupId: "sg1", caption: "Philadelphia" }, "AY-00800"),
        galleryEntryLabelWithCaption({ type: "subgroup_reverse", subGroupId: "sg1", caption: "mint seal" }, "AY-00800")]
    };
  });
  ok("N1 new names: Package front/back, Whole set front/back, a subset's pair, a coin's Package photo: " + J(N.names),
    J(N.names) === J(["AY-00800_ogp_front.jpg", "AY-00800_ogp_back.jpg", "AY-00800_set_front.jpg", "AY-00800_set_back.jpg",
      "AY-00800_sg1_front.jpg", "AY-00800_sg1_back.jpg", "AY-00099_ogp_front.jpg"]));
  ok("N2 an old _ogp_obverse file in Staging still reads as the Package front, as does the new name: " + J([N.legacy, N.fresh]),
    J(N.legacy) === J(N.fresh) && !!N.fresh);
  ok("L1 labels by subset: Whole set — front / back; the subset's name — front; its name as Label not shown twice: " + J(N.labels),
    J(N.labels.slice(0, 3)) === J(["Whole set — front", "Whole set — back", "Philadelphia — front"]) &&
    N.labels[3] === "Philadelphia — back" && /Philadelphia — back/.test(N.labels[4]) && /mint seal/.test(N.labels[4]));

  // ---------- U1, U2, R1: Add Set Step 1 ----------
  const U = await page.evaluate(async () => {
    const T = window.__s2; T.setup();
    navigateNow("addset");
    document.getElementById("addSetName").value = "Mint Set";
    document.getElementById("addSetYear").value = "2001";
    document.getElementById("addSetTrackIndividually").checked = false;
    updateAddSetTrackIndividuallyVisibility();
    const sec = document.getElementById("addSetSubGroups");
    const out = { shownNotTracked: !!sec.offsetParent };
    document.getElementById("addSetAddSubGroupBtn").click();
    const row = sec.querySelector(".subgroup-row");
    out.countHidden = getComputedStyle(row.querySelector(".sg-count")).display === "none";
    const b = T.tagged("sgf", 400);
    addGalleryEntry(ADDSET_GALLERY_ID, { type: "subgroup_obverse", subGroupId: row.dataset.sgId, blob: b, url: URL.createObjectURL(b), caption: "" });
    T.toasts.length = 0;
    await startSetCapture();
    out.refused = T.toasts.join(" / ");
    out.reserved = [...T.mock._store.keys()].filter(k => /set\.json$/.test(k)).length;
    row.querySelector(".sg-name").value = "Philadelphia";
    // The receipt: an order, with Seller and date.
    document.getElementById("addSetVendor").value = "ACME Coins";
    document.getElementById("addSetPurchaseDate").value = "2026-12-02";
    document.getElementById("addSetReceiptForOrder").checked = true;
    addSetPhotoFiles.receipt = T.tagged("rcpt", 300, "application/pdf");
    addSetPhotoFilenames.receipt = "invoice.pdf";
    T.toasts.length = 0;
    await startSetCapture();
    const id = (T.toasts.join(" ").match(/Reserved (AY-\d+)/) || [])[1];
    out.id = id;
    out.files = id ? T.files(id) : [];
    const d = id ? T.draft(id) : {};
    out.subGroups = d.subGroups; out.receiptFor = d.receiptFor; out.receiptPhoto = d.receiptPhoto;
    out.photos = (d.photos || []).map(p => p.type + ":" + p.subGroupId + ":" + p.filename);
    out.wish = receiptSellerDateName("ACME Coins", "2026-12-02");
    // An order without a Seller (Q4): {id}_receipt.pdf, receiptFor kept.
    navigateNow("addset");
    document.getElementById("addSetName").value = "Proof Set";
    document.getElementById("addSetYear").value = "2002";
    document.getElementById("addSetTrackIndividually").checked = false;
    updateAddSetTrackIndividuallyVisibility();
    document.getElementById("addSetReceiptForOrder").checked = true;
    addSetPhotoFiles.receipt = T.tagged("rcpt2", 310, "application/pdf");
    addSetPhotoFilenames.receipt = "invoice.pdf";
    T.toasts.length = 0;
    await startSetCapture();
    const id2 = (T.toasts.join(" ").match(/Reserved (AY-\d+)/) || [])[1];
    out.q4 = id2 ? { file: T.draft(id2).receiptPhoto, receiptFor: T.draft(id2).receiptFor, id: id2 } : null;
    // This Set only.
    navigateNow("addset");
    out.defaultSetOnly = document.getElementById("addSetReceiptForSet").checked;
    document.getElementById("addSetName").value = "Silver Set";
    document.getElementById("addSetYear").value = "2003";
    document.getElementById("addSetTrackIndividually").checked = false;
    updateAddSetTrackIndividuallyVisibility();
    addSetPhotoFiles.receipt = T.tagged("rcpt3", 320, "application/pdf");
    addSetPhotoFilenames.receipt = "scan.pdf";
    T.toasts.length = 0;
    await startSetCapture();
    const id3 = (T.toasts.join(" ").match(/Reserved (AY-\d+)/) || [])[1];
    out.setOnly = id3 ? { file: T.draft(id3).receiptPhoto, receiptFor: T.draft(id3).receiptFor, id: id3 } : null;
    // U2: the Whole set note.
    navigateNow("addset");
    document.getElementById("addSetDocsHeader").click();
    out.note = document.getElementById("addSetDocsBody").textContent;
    navigateNow("dashboard");
    return out;
  });
  ok("U1a Subsets are shown when not tracked, with no count box: " + J({ s: U.shownNotTracked, c: U.countHidden }), U.shownNotTracked && U.countHidden);
  ok("U1b a subset with photos and no name refuses Reserve, naming it; nothing reserved: " + J({ t: U.refused, n: U.reserved }),
    /Name subset 1: it has photos\./.test(U.refused) && U.reserved === 0);
  ok("U1c named, the subset and its photo are saved with the draft (count 0, not tracked): " + J({ sg: U.subGroups, p: U.photos }),
    U.id && J((U.subGroups || []).map(s => [s.name, s.expectedCount])) === J([["Philadelphia", 0]]) &&
    U.photos.some(p => new RegExp("^subgroup_obverse:" + U.subGroups[0].id + ":" + U.id + "_" + U.subGroups[0].id + "_front\\.jpg$").test(p)));
  ok("R1a an order's receipt with Seller and date is saved in Staging under Seller_date_receipt.pdf: " + J({ f: U.files, rp: U.receiptPhoto, w: U.wish }),
    U.receiptPhoto === U.wish && U.files.includes(U.wish) && U.receiptFor === "order");
  ok("R1b an order with no Seller (Q4) saves {id}_receipt.pdf and keeps receiptFor order: " + J(U.q4),
    U.q4 && U.q4.file === U.q4.id + "_receipt.pdf" && U.q4.receiptFor === "order");
  ok("R1c \"This Set only\" is the default and saves {id}_receipt.pdf: " + J({ d: U.defaultSetOnly, s: U.setOnly }),
    U.defaultSetOnly && U.setOnly && U.setOnly.file === U.setOnly.id + "_receipt.pdf" && U.setOnly.receiptFor === "set");
  ok("U2 the Whole set note says each subset has its own pair: " + J(U.note.slice(0, 200)),
    /The whole Set together\. Optional\. Each subset has its own pair on its row under Subsets\./.test(U.note));

  // ---------- M1, M2: Manage Photos on a Set draft ----------
  const M = await page.evaluate(async () => {
    const T = window.__s2; T.setup();
    const id = "AY-00810";
    T.putFile(id, id + "_set_front.jpg", "wsf");
    T.putFile(id, id + "-A_obverse_cropped.jpg", "aobv");
    T.putDraft(id, { type: "set", version: 1, collectionID: id, setName: "2010 Mint Set", status: SET_STATUS.DRAFT, trackIndividually: true,
      expectedChildCount: 2, subGroups: [], dismissedGaps: [],
      photos: [{ type: "subgroup_obverse", subGroupId: DEFAULT_SUBGROUP_ID, filename: id + "_set_front.jpg", caption: "" }],
      children: [{ collectionID: id + "-A", originSetId: id, denom: "1C", year: "2010", mint: "P", photos: [{ type: "obverse", filename: id + "-A_obverse_cropped.jpg", caption: "" }] }] });
    const draft = T.draft(id);
    openManagePhotos({ id, name: draft.setName, meta: id + " · Draft", kind: "set", draft, backTo: () => navigate("inprogresssets") });
    await T.wait(() => galleryFor(id).some(e => e.setDraftStored && e.url));
    const out = { shown: galleryFor(id).filter(e => e.setDraftStored).map(e => e.storedFilename) };
    const coinsHdr = [...document.querySelectorAll("#view-managephotos .accordion-header")].find(h => /Coins in this Set/.test(h.textContent));
    if (coinsHdr) coinsHdr.click();
    out.coins = [...document.querySelectorAll("#view-managephotos .album-card .roll-card-meta")].map(x => x.textContent);
    // A pick waits for Save.
    const b = T.tagged("oth", 500);
    addGalleryEntryAndCommit(id, { type: "other", blob: b, url: URL.createObjectURL(b), caption: "loose" }, null);
    out.pending = pendingPhotoCount(id);
    out.saveShown = document.getElementById("managePhotosSaveLabelsBtn").style.display !== "none";
    out.filesBeforeSave = T.files(id);
    // Leaving with it unsaved asks.
    navBackHandler();
    out.leaveAsks = T.guardOpen() && T.guardTitle() === "Discard unsaved edits?";
    T.btn("Keep editing").click();
    // A label change on the stored photo.
    const stored = galleryFor(id).find(e => e.setDraftStored);
    stored.caption = "front view";
    await saveManagePhotos();
    out.afterSave = { files: T.files(id), photos: T.draft(id).photos.map(p => p.type + ":" + p.filename + ":" + p.caption), pending: pendingPhotoCount(id) };
    // ✕ on the saved Other photo asks; Save takes it off and deletes its file.
    const other = galleryFor(id).find(e => e.type === "other");
    confirmRemoveGalleryPhoto(id, other, () => renderManagePhotos(), () => renderManagePhotos());
    out.rmTitle = T.guardTitle();
    out.rmBody = document.getElementById("writeGuardBody").textContent;
    T.btn("Remove").click();
    out.stillThere = T.files(id).some(f => /_other_/.test(f));
    await saveManagePhotos();
    out.afterRemove = { files: T.files(id), photos: T.draft(id).photos.map(p => p.filename) };
    navigateNow("dashboard");
    return out;
  });
  ok("M1a the draft's own photos are shown on Manage Photos: " + J(M.shown), J(M.shown) === J(["AY-00810_set_front.jpg"]));
  ok("M1b a pick waits for Save (counted, Save shown, nothing in Staging yet); leaving asks: " + J(M),
    M.pending === 1 && M.saveShown && !M.filesBeforeSave.some(f => /_other_/.test(f)) && M.leaveAsks);
  ok("M1c Save puts the pick in Staging and set.json (with its label) and saves the label change: " + J(M.afterSave),
    M.afterSave.files.includes("AY-00810_other_01.jpg") && M.afterSave.pending === 0 &&
    M.afterSave.photos.includes("other:AY-00810_other_01.jpg:loose") && M.afterSave.photos.includes("subgroup_obverse:AY-00810_set_front.jpg:front view"));
  ok("M1d ✕ asks (saying the file is deleted from Staging at Save); Save takes it off set.json and deletes it: " + J({ t: M.rmTitle, b: M.rmBody, s: M.stillThere, a: M.afterRemove }),
    M.rmTitle === "Remove photo?" && /deleted from Staging/.test(M.rmBody) && M.stillThere &&
    !M.afterRemove.files.some(f => /_other_/.test(f)) && J(M.afterRemove.photos) === J(["AY-00810_set_front.jpg"]));
  ok("M2 (R1-b) Coins in this Set on a draft lists its coin by id: " + J(M.coins), M.coins.some(t => /AY-00810-A/.test(t)));

  // ---------- K1: the Docket's gap row ----------
  const K = await page.evaluate(async () => {
    const T = window.__s2; T.setup();
    const mk = (id, extra) => T.putDraft(id, Object.assign({ type: "set", version: 1, collectionID: id, setName: "Set " + id, status: SET_STATUS.DRAFT,
      children: [], dismissedGaps: [], photos: [], wholeSetPhoto: "" }, extra));
    mk("AY-00820", {});
    mk("AY-00821", { photos: [{ type: "coa", filename: "AY-00821_coa_01.jpg" }] });
    mk("AY-00822", { dismissedGaps: ["wholeSetPhoto"] });
    await renderNeedsAttentionHub();
    const rows = [...document.querySelectorAll("#docketOtherContainer .wish-item")].map(r => r.textContent);
    return { a: rows.some(t => /No Set photos yet — AY-00820/.test(t)), b: rows.some(t => /AY-00821/.test(t)), c: rows.some(t => /AY-00822/.test(t)),
      old: rows.some(t => /Missing whole-set photo/.test(t)) };
  });
  ok("K1 \"No Set photos yet\": shown with no photos, not with one, hidden by an old dismissal; the old wording gone: " + J(K),
    K.a && !K.b && !K.c && !K.old);

  // ---------- P1: the Set's Details photo ----------
  const P = await page.evaluate(async () => {
    const coin = { id: "AY-00830", denom: "Multiple", name: "Test Set" };
    const b = window.__s2.tagged("pf", 300);
    galleryStore["AY-00830"] = [{ type: "ogp_obverse", url: URL.createObjectURL(b), blob: b, caption: "", stored: true }];
    const el = document.getElementById("browseDetailSetPhoto");
    renderSetStaticPhoto(el, coin);
    el.classList.remove("hidden");
    const size = getComputedStyle(el).backgroundSize;
    el.click();
    const opened = await window.__s2.wait(() => mediaViewerIsOpen(), 3000);
    if (mediaViewerIsOpen()) document.getElementById("galleryViewerCloseBtn") && closeMediaViewer && closeMediaViewer();
    return { size, opened };
  });
  ok("P1 the Set's Details photo is shown whole (contain) and a tap opens the viewer: " + J(P), P.size === "contain" && P.opened);

  // ---------- D5: the Ledger ----------
  const D5 = await page.evaluate(() => {
    const owned = [
      { id: "AY-00840", denom: "Multiple", value: 100, cost: 80 },
      { id: "AY-00840-A", denom: "1C", value: 30, originSetId: "AY-00840" },
      { id: "AY-00840-B", denom: "1C", value: 20, originSetId: "AY-00840" },
      { id: "AY-00841-A", denom: "1C", value: 5, originSetId: "AY-00841" } // its Set is not owned
    ];
    const t = ledgerValueTotals(owned);
    return { amount: t.valued.amount, n: t.valued.n, inSet: t.inSet };
  });
  ok("D5 an intact Set counts once (its coins left out); a coin of a Set no longer owned counts: " + J(D5),
    D5.amount === 105 && D5.n === 2 && D5.inSet === 2);

  // ---------- F2: Done at the count ----------
  const F2 = await page.evaluate(() => {
    const id = "AY-00850";
    const kids = (n) => Array.from({ length: n }, (_, i) => ({ collectionID: childCollectionId(id, i), originSetId: id, denom: "1C", photos: [] }));
    const look = () => {
      const add = document.getElementById("addSetChildSaveBtn"), done = document.getElementById("addSetChildDoneBtn");
      return { doneFirst: !!(add.compareDocumentPosition(done) & Node.DOCUMENT_POSITION_PRECEDING), doneMain: !done.classList.contains("set-step-secondary"),
        addMain: !add.classList.contains("set-step-secondary"), addText: add.textContent,
        addShown: add.style.display !== "none" && !!add.offsetParent, progress: document.getElementById("addSetChildProgress").textContent };
    };
    currentSetDraft = { collectionID: id, setName: "S", trackIndividually: true, expectedChildCount: 2, subGroups: [], children: kids(1), status: SET_STATUS.DRAFT };
    renderChildStep();
    const below = look();
    currentSetDraft = Object.assign({}, currentSetDraft, { children: kids(2) });
    renderChildStep();
    const at = look();
    // (TEST 2 F-8) Update raising the expected count ends in renderChildStep
    // with the higher count: "Add coin" is back.
    currentSetDraft = Object.assign({}, currentSetDraft, { expectedChildCount: 3 });
    renderChildStep();
    const raised = look();
    navigateNow("dashboard");
    return { below, at, raised };
  });
  ok("F2a below the count the add button is the main one and comes first: " + J(F2.below),
    !F2.below.doneFirst && !F2.below.doneMain && F2.below.addMain && /^Add coin AY-00850-B$/.test(F2.below.addText));
  ok("F2b at the count Done is the main button and comes first, and \"Add coin\" is hidden (TEST 2 F-8); the line says to raise the count: " + J(F2.at),
    F2.at.doneFirst && F2.at.doneMain && !F2.at.addShown && /All 2 coins are saved — tap Done\. To add another, raise the expected count and tap Update\./.test(F2.at.progress));
  ok("F2c a raised expected count brings \"Add coin\" back as the main button (TEST 2 F-8): " + J(F2.raised),
    F2.raised.addShown && F2.raised.addMain && !F2.raised.doneFirst && /^Add coin AY-00850-C$/.test(F2.raised.addText));

  // ---------- T2: TEST 2 round 1 fixes (F-7, F-14, F-15, F-16, F-17) ----------
  const T2 = await page.evaluate(async () => {
    const T = window.__s2; T.setup();
    const out = {};
    // F-7: "Subset" on screen everywhere; no "Sub-group" left in any text the page holds.
    const lbl = document.querySelector('label[for="addSetChildSubGroup"]');
    out.label = lbl ? lbl.textContent : "";
    out.sgTitle = document.getElementById("subGroupPhotoTitle").textContent;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.parentElement && /^(SCRIPT|STYLE)$/.test(n.parentElement.tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const left = []; let n; while ((n = walker.nextNode())) if (/sub-?group/i.test(n.nodeValue)) left.push(n.nodeValue.trim().slice(0, 60));
    out.leftovers = left;
    // F-14: a coin of the Set shows its own Obverse (its Photos row), a coin without one the icon.
    const blob = T.tagged("obvA", 300);
    coinPhotoCache["AY-00870-A_obverse_cropped.jpg"] = URL.createObjectURL(blob);
    __setStoredPhotosForTest({ "AY-00870-A": [{ photoId: "PH-1", photoType: "Obverse", galleryType: "obverse", subGroupId: "", filename: "AY-00870-A_obverse_cropped.jpg", label: "" }] });
    const rowA = buildSetChildRow({ id: "AY-00870-A", denom: "1C", year: "2020" }, { id: "AY-00870" });
    const rowB = buildSetChildRow({ id: "AY-00870-B", denom: "5C", year: "2020" }, { id: "AY-00870" });
    const ic = (r) => r.querySelector(".album-card-icon");
    out.coinPhoto = { a: ic(rowA).classList.contains("has-cover"), aBg: /^url\("blob:/.test(ic(rowA).style.backgroundImage), aLabel: ic(rowA).getAttribute("aria-label"),
      b: ic(rowB).classList.contains("has-cover"), bText: ic(rowB).textContent.trim() };
    __setStoredPhotosForTest(null);
    // F-15: a not-tracked Reserve offers "Add set to collection now" / "Later"; now opens that screen.
    navigateNow("addset");
    document.getElementById("addSetName").value = "Silver Proof Set";
    document.getElementById("addSetYear").value = "2024";
    document.getElementById("addSetTrackIndividually").checked = false;
    updateAddSetTrackIndividuallyVisibility();
    await startSetCapture();
    out.offer = { open: T.guardOpen(), title: T.guardTitle(), btns: [...document.querySelectorAll("#writeGuardBtns button")].map(b => b.textContent),
      body: document.getElementById("writeGuardBody").textContent, view: T.view() };
    const reservedId = (out.offer.title.match(/AY-\d+/) || [])[0];
    T.btn("Add set to collection now").click();
    out.offer.opened = await T.wait(() => T.view() === "view-setfinish" && setFinishCtx && setFinishCtx.id === reservedId);
    out.offer.guardClosed = !T.guardOpen();
    navigateNow("dashboard");
    // F-17: the draft takes its GSID from the DB_Sets match; "GSID pending" only without one.
    const withG = buildSetDraft("AY-00871", { setName: "S", trackIndividually: false, dbSetsMatch: { setId: "S-2024-SD-01", gsid: "376918" }, subGroups: [] });
    const noG = buildSetDraft("AY-00872", { setName: "S", trackIndividually: false, dbSetsMatch: { setId: "S-2024-SD-02", gsid: "" }, subGroups: [] });
    const old = { gsid: "", researchNote: SET_GSID_PENDING_LINE + "\nother line", dbSetsMatch: { gsid: "376918" } };
    const changed = refreshSetDraftGsid(old, null);
    const keep = { gsid: "111", researchNote: "", dbSetsMatch: { gsid: "" } };
    refreshSetDraftGsid(keep, { gsid: "" });
    out.gsid = { withG: [withG.gsid, withG.researchNote.indexOf(SET_GSID_PENDING_LINE)], noG: [noG.gsid, noG.researchNote.indexOf(SET_GSID_PENDING_LINE)],
      old: [old.gsid, old.researchNote, changed], keep: keep.gsid };
    return out;
  });
  ok("T2-F7 \"Subset for this coin\" and \"Subset photos\"; no \"Sub-group\" left in the page's text: " + J({ l: T2.label, t: T2.sgTitle, left: T2.leftovers }),
    T2.label === "Subset for this coin" && T2.sgTitle === "Subset photos" && T2.leftovers.length === 0);
  ok("T2-F14 Coins in this Set shows a coin's own Obverse (its Photos row); a coin with none keeps the icon: " + J(T2.coinPhoto),
    T2.coinPhoto.a && T2.coinPhoto.aBg && T2.coinPhoto.aLabel === "Obverse of AY-00870-A" && !T2.coinPhoto.b && T2.coinPhoto.bText === "🪙");
  ok("T2-F15 a not-tracked Reserve offers \"Add set to collection now\" / \"Later\" (not the home screen); now opens that screen for the reserved id: " + J(T2.offer),
    T2.offer.open && /^Saved AY-\d+$/.test(T2.offer.title) && J(T2.offer.btns) === J(["Add set to collection now", "Later"]) &&
    /Reserved AY-\d+ — set saved \(not tracked coin-by-coin\)/.test(T2.offer.body) && T2.offer.view === "view-addset" && T2.offer.opened && T2.offer.guardClosed);
  ok("T2-F17 a draft takes its GSID from the DB_Sets match (no pending line); none: pending; an old draft is filled and its pending line dropped; a GSID is never blanked: " + J(T2.gsid),
    J(T2.gsid.withG) === J(["376918", -1]) && T2.gsid.noG[0] === "" && T2.gsid.noG[1] !== -1 &&
    J(T2.gsid.old) === J(["376918", "other line", true]) && T2.gsid.keep === "111");

  // ---------- T2-F16: Edit on a not-tracked Set draft shows its photos ----------
  const R16 = await page.evaluate(async () => {
    const T = window.__s2; T.setup();
    const id = "AY-00875";
    T.putFile(id, id + "_ogp_front.jpg", "of"); T.putFile(id, id + "_ogp_back.jpg", "ob");
    T.putDraft(id, { type: "set", version: 1, collectionID: id, setName: "2024 Silver Proof Set", year: "2024", status: SET_STATUS.COMPLETE, trackIndividually: false,
      expectedChildCount: 0, subGroups: [], children: [], dismissedGaps: [], wholeSetPhoto: "", receiptPhoto: "",
      photos: [{ type: "ogp_obverse", subGroupId: "", filename: id + "_ogp_front.jpg", caption: "" }, { type: "ogp_reverse", subGroupId: "", filename: id + "_ogp_back.jpg", caption: "" }] });
    const out = {};
    const open = async () => {
      resumeSetDraftAtStep1(T.draft(id));
      await T.wait(() => document.querySelectorAll("#addSetDocsSlots .sg-photo-img").length === 2);
    };
    await open();
    out.note = document.getElementById("addSetStep1Note").textContent;
    out.imgs = document.querySelectorAll("#addSetDocsSlots .sg-photo-img").length;
    out.unsaved = unsavedEditsForView(); // just opened: nothing unsaved (null)
    const u0 = out.unsaved; out.unsaved = u0 ? u0.counts : null;
    // Save changes with nothing changed keeps both photos.
    await startSetCapture();
    out.keep = { photos: T.draft(id).photos.map(p => p.filename), files: T.files(id) };
    // ✕ on the back asks; Save changes takes it off set.json and Staging.
    await open();
    const back = galleryFor(id).find(e => e.type === "ogp_reverse" && e.setDraftStored);
    confirmRemoveGalleryPhoto(id, back, () => renderAddSetDocs(), () => renderAddSetDocs());
    out.rmTitle = T.guardTitle();
    T.btn("Remove").click();
    out.before = T.files(id);
    await startSetCapture();
    out.removed = { photos: T.draft(id).photos.map(p => p.filename), files: T.files(id) };
    navigateNow("dashboard");
    return out;
  });
  ok("T2-F16a Edit on a not-tracked Set draft shows its stored Package photos in their slots, with the new wording: " + J({ n: R16.note, i: R16.imgs, u: R16.unsaved }),
    R16.imgs === 2 && R16.unsaved === null && R16.note === "Editing AY-00875 — its photos are below. Change what you need, then tap Save changes." && !/attach the missing/.test(R16.note));
  ok("T2-F16b Save changes with nothing changed keeps both photos in set.json and Staging: " + J(R16.keep),
    J(R16.keep.photos) === J(["AY-00875_ogp_front.jpg", "AY-00875_ogp_back.jpg"]) && R16.keep.files.includes("AY-00875_ogp_back.jpg"));
  ok("T2-F16c ✕ on a stored photo asks and waits for Save changes, which takes it off set.json and deletes it from Staging: " + J({ t: R16.rmTitle, b: R16.before, r: R16.removed }),
    R16.rmTitle === "Remove photo?" && R16.before.includes("AY-00875_ogp_back.jpg") &&
    J(R16.removed.photos) === J(["AY-00875_ogp_front.jpg"]) && !R16.removed.files.includes("AY-00875_ogp_back.jpg"));

  // ---------- F4: Add Set's leave guard (trusted typing through Playwright) ----------
  const prepAddSet = () => page.evaluate(() => { window.__s2.setup(); navigateNow("acquisitions"); navigate("addset"); });
  const typeName = async () => { await page.click("#addSetName"); await page.keyboard.type("Typed Set"); };
  const ways = {
    "Back": () => page.evaluate(() => document.getElementById("navBackBtn").click()),
    "device Back": () => page.evaluate(() => handleDeviceBack()),
    "Close Drawer": () => page.evaluate(() => document.getElementById("navHomeBtn").click()),
    "another drawer": () => page.evaluate(() => navigate("stats"))
  };
  for (const [way, act] of Object.entries(ways)) {
    await prepAddSet(); await typeName();
    await act();
    const R = await page.evaluate(() => {
      const T = window.__s2;
      const r = { asks: T.guardOpen() && T.guardTitle() === "Discard unsaved edits?", text: document.getElementById("writeGuardBody").textContent };
      T.btn("Keep editing").click();
      r.stayed = T.view(); r.kept = document.getElementById("addSetName").value;
      return r;
    });
    ok("F4 " + way + " with a typed name asks; Keep editing keeps it: " + J(R), R.asks && /1 field/.test(R.text) && R.stayed === "view-addset" && R.kept === "Typed Set");
  }
  await prepAddSet(); await typeName();
  const DC = await page.evaluate(async () => {
    const T = window.__s2;
    navigate("dashboard");
    T.btn("Discard").click();
    const left = T.view();
    navigate("addset");
    return { left, after: document.getElementById("addSetName").value };
  });
  ok("F4 Discard leaves and loses the typing: " + J(DC), DC.left === "view-dashboard" && DC.after === "");
  const CL = await page.evaluate(() => {
    const T = window.__s2; T.setup();
    navigateNow("acquisitions"); navigate("addset");
    const clean = navigate("dashboard");
    navigate("addset");
    // A prefill (not the user's typing): a product code fill / deep-link.
    const n = document.getElementById("addSetName"); n.value = "Prefilled"; n.dispatchEvent(new Event("input", { bubbles: true }));
    const prefill = navigate("dashboard");
    navigate("addset");
    const b = T.tagged("pick", 200);
    addGalleryEntry(ADDSET_GALLERY_ID, { type: "coa", blob: b, url: URL.createObjectURL(b), caption: "" });
    navigate("dashboard");
    const photo = { asks: T.guardOpen(), text: document.getElementById("writeGuardBody").textContent };
    T.btn("Discard").click();
    navigate("addset");
    addSetPhotoFiles.receipt = T.tagged("r", 100, "application/pdf");
    navigate("dashboard");
    const receipt = { asks: T.guardOpen(), text: document.getElementById("writeGuardBody").textContent };
    T.btn("Discard").click();
    navigate("addset");
    const afterDiscard = { gallery: galleryFor(ADDSET_GALLERY_ID).length, receipt: !!addSetPhotoFiles.receipt };
    // A drill-down's own Back stays on Add Set and never asks.
    document.getElementById("addSetName").value = "";
    showAddSetSubview("purchase");
    handleDeviceBack();
    const drill = { asks: T.guardOpen(), main: document.getElementById("addSetStep1Main").style.display };
    navigateNow("dashboard");
    return { clean, prefill, photo, receipt, afterDiscard, drill };
  });
  ok("F4 a clean Step 1 and a prefill leave at once: " + J({ c: CL.clean, p: CL.prefill }), CL.clean === true && CL.prefill === true);
  ok("F4 a picked photo and a receipt each count; Discard drops them: " + J({ p: CL.photo, r: CL.receipt, d: CL.afterDiscard }),
    CL.photo.asks && /1 photo/.test(CL.photo.text) && CL.receipt.asks && /1 receipt/.test(CL.receipt.text) &&
    CL.afterDiscard.gallery === 0 && !CL.afterDiscard.receipt);
  ok("F4 a drill-down's own Back (Purchase Details) returns to Step 1 without asking: " + J(CL.drill), !CL.drill.asks && CL.drill.main === "block");
}, module);
