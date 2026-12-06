// Set build, Stage 1 (backlog (cf); docs/SET_BUILD_PLAN_2026-11.md and its
// Revision 1): a coin of a Set is captured on Add Coin's own form, started
// from the Set's DB_SetComposition coin, and Done never marks a Set ready
// with a coin on screen, a paused coin or fewer coins than expected. Nothing
// here writes the workbook.
//
//   SELF the shared check helper's must-fail self-check
//   N1  composeSetName never doubles a year already in the name (AY-00760)
//   N2  ...and still puts the year in front of a year-less name
//   K1  (R6) Add Set's Category list is Lookup_Categories where AppliesTo
//       includes Set or is blank, sheet order, no "Other"
//   K2  ...and before that sheet is read, the old list without "Other"
//   K3  Purchase Date sits in the Purchase Details drill-down (Stage 2; Stage 1 had it on the main view)
//   S1  (Q2) a product code is never stored as SetID; a real DB_Sets SetID is
//   C1  (R2) a Qty 2 slot is two coins sharing the slot; order by SlotPosition
//   C2  (R1) the slot's CoinID column wins; else exactly one DB_Coins row
//       tagged with the SetID; else a Notes CoinID that agrees; a CoinID
//       DB_Coins lacks is never used
//   T1  Step 1 with a matched Set: the note lists the catalog's coins,
//       Expected count = their number, set.json keeps them and the SetID
//   F1  "Add coin" opens Add Coin's form in the coin-of-a-Set mode: banner,
//       Save coin / Pause / Done, no Purchase / Storage / Save to Staging
//   F2  ...started from the slot's DB_Coins row (CoinID known)
//   F3  ...or, with no CoinID, from the slot (Denomination, MintMark,
//       CoinType as Description) and the Set's Year; an odd slot value
//       starts blank (R3)
//   P1  Save coin: the circle crop AND its kept original go to
//       Staging/{parent}/ under the coin's own names; set.json's child holds
//       both (the original as caption "original"), the CoinID, no purchase
//       or storage fields; nothing is written to the workbook
//   P2  ...the Step 2 screen lists it with Edit, and ✕ only on the last coin
//   P3  a photo that fails to upload: nothing written to set.json, the
//       photo stays on the form, the toast names it
//   Z1  Pause keeps the coin (details and photos) in set.json partialChild
//   Z2  ...Continue brings it back (fields, photos as stored entries);
//       Save coin then clears partialChild and sends no photo twice
//   E1  Edit a saved coin: a changed field saves in place; its photos are
//       not uploaded again; a clean Save writes nothing
//   E2  remove the last coin (only the last is offered)
//   D1  Done from the form with an unsaved coin asks (Save it / Discard it
//       / Keep editing) and marks nothing
//   D2  Done with a paused coin asks first
//   D3  Done with fewer coins than expected asks; Keep adding marks nothing;
//       Finish with N marks it ready with the count changed to N
//   D4  Done with the count met marks it ready directly
//   G1  Back from the coin form with a typed field asks first (leave guard)

const { defineSuite } = require("./harness");

module.exports = defineSuite("set-child-form", async ({ check, selfCheck, openApp, PHONE }) => {
  const ok = check; selfCheck(ok);
  const page = await openApp(PHONE);
  const SET_STATUS = await page.evaluate(() => SET_STATUS); // the code's own values (working rule 4)

  await page.evaluate(() => {
    const T = window.__sc = {};
    T.tagged = (tag, size) => {
      const a = new Uint8Array(size); for (let i = 0; i < size; i++) a[i] = (tag.charCodeAt(i % tag.length) * 7 + i) & 255;
      return new Blob([a], { type: "image/jpeg" });
    };
    T.toasts = [];
    if (!T.hooked) {
      T.hooked = true;
      const orig = window.showToast;
      window.showToast = function (m, ...rest) { T.toasts.push(String(m)); return orig.call(this, m, ...rest); };
    }
    T.writes = [];
    T.setup = () => {
      const mock = createMockGraphClient({ workbookColumns: { "All::CollectionID": ["AY-00500"] },
        sheets: { All: [["CollectionID", "Description"], ["AY-00500", "A coin"]] } });
      const origPatch = mock.patchWorkbookRanges ? mock.patchWorkbookRanges.bind(mock) : null;
      if (origPatch) mock.patchWorkbookRanges = (...a) => { T.writes.push("patch"); return origPatch(...a); };
      const origAdd = mock.addTableRow ? mock.addTableRow.bind(mock) : null;
      if (origAdd) mock.addTableRow = (...a) => { T.writes.push("addRow"); return origAdd(...a); };
      __setGraphClientForTest(mock);
      __setAddCoinWriteEnabledForTest(true);
      __setDocketWriteEnabledForTest(false);
      __resetAllHeaderMapForTest(); __resetSheetHeaderMapsForTest();
      __setLiveDbSetsForTest([{ year: 2015, lineage: "Commemorative", setScope: "Commemorative", setId: "S-2015-CM-01",
        name: "March of Dimes 3-Coin Set", category: "Commemorative", itemNumber: "DM5", productOption: "15C3", mfgProductId: "", containerName: "", coinsCount: 3, history: "" }]);
      __setLiveDbCoinsForTest([
        { coinId: "C-2015-W-$1-01", year: 2015, mint: "W", denom: "$1", variety: "", description: "March of Dimes Silver Dollar", finish: "Proof", designation: "", setId: "", gsid: "", pcgs: "" },
        { coinId: "C-2015-P-10C-02", year: 2015, mint: "P", denom: "10C", variety: "", description: "Roosevelt Dime", finish: "Reverse Proof", designation: "", setId: "S-2015-CM-01", gsid: "", pcgs: "" },
        { coinId: "C-2015-W-10C-01", year: 2015, mint: "W", denom: "10C", variety: "", description: "Roosevelt Dime", finish: "Proof", designation: "", setId: "S-2015-CM-01", gsid: "", pcgs: "" }
      ]);
      __setSetCompositionForTest([
        { SetID: "S-2015-CM-01", SlotPosition: 3, Denomination: "10C", CoinType: "Roosevelt Dime", MintMark: "W", Qty: 1, Notes: "Proof", Status: "x", CoinID: "" },
        { SetID: "S-2015-CM-01", SlotPosition: 1, Denomination: "$1", CoinType: "March of Dimes Silver Dollar", MintMark: "W", Qty: 1, Notes: "", Status: "x", CoinID: "C-2015-W-$1-01" },
        { SetID: "S-2015-CM-01", SlotPosition: 2, Denomination: "10C", CoinType: "Roosevelt Dime", MintMark: "P", Qty: 1, Notes: "Reverse Proof", Status: "x", CoinID: "" }
      ]);
      T.toasts.length = 0; T.writes.length = 0;
      return mock;
    };
    T.mock = null;
    T.store = () => T.mock._store;
    T.files = (id) => [...T.store().keys()].filter(k => k.indexOf(writePaths().stagingBase + "/" + id + "/") === 0)
      .map(k => k.slice((writePaths().stagingBase + "/" + id + "/").length)).sort();
    T.draft = (id) => JSON.parse(JSON.stringify(T.store().get(writePaths().stagingBase + "/" + id + "/set.json").value));
    // A button of the open dialog; a stand-in that does nothing when it is not
    // there, so a missing dialog fails its check instead of stopping the suite.
    T.btn = (text) => [...document.querySelectorAll("#writeGuardBtns button")].find(b => b.textContent === text) || { click() {} };
    T.guardOpen = () => !document.getElementById("writeGuardOverlay").classList.contains("hidden");
    T.guardTitle = () => document.getElementById("writeGuardTitle").textContent;
    T.closeGuard = () => { const o = document.getElementById("writeGuardOverlay"); o.classList.add("hidden"); document.getElementById("writeGuardBtns").innerHTML = ""; };
    T.wait = async (fn, ms) => { const end = Date.now() + (ms || 5000); while (Date.now() < end) { if (fn()) return true; await new Promise(r => setTimeout(r, 20)); } return !!fn(); };
    T.save = () => Promise.resolve(saveSetChildCoin()).then(() => "done");
    T.addObverse = (tag) => {
      const crop = T.tagged(tag + "-crop", 600), raw = T.tagged(tag + "-raw", 900);
      addGalleryEntry(ADDCOIN_GALLERY_ID, { type: "obverse", blob: crop, url: URL.createObjectURL(crop), rawUrl: URL.createObjectURL(raw), caption: "" });
      renderAddCoinPhotos();
    };
    T.startSet = async () => {
      navigate("addset");
      document.getElementById("addSetProductCode").value = "15C3";
      document.getElementById("addSetProductCode").dispatchEvent(new Event("input"));
      document.getElementById("addSetTrackIndividually").checked = true;
      updateAddSetTrackIndividuallyVisibility();
      await refreshAddSetComposition();
      const note = document.getElementById("addSetCompositionNote").textContent;
      const expected = document.getElementById("addSetExpectedCount").value;
      await startSetCapture();
      return { note, expected, id: currentSetDraft && currentSetDraft.collectionID };
    };
  });

  // ---------- N, K, S, C: Step 1 pieces ----------
  const A = await page.evaluate(() => {
    const out = {};
    out.n1 = composeSetName("Morgan and Peace Dollar 2026 Diamond Field Two-Coin Set", 2026);
    out.n2 = composeSetName("United States Mint Proof Set", 2026);
    out.n2b = composeSetName("Set 12026", 2026);
    const prevCats = liveNavOptionalRows.Lookup_Categories;
    liveNavOptionalRows.Lookup_Categories = [
      { Category: "Proof Set", Description: "", AppliesTo: "Set" },
      { Category: "Coin", Description: "", AppliesTo: "Coin" },
      { Category: "Silver Eagle", Description: "", AppliesTo: "Coin, Set" },
      { Category: "Coin Roll", Description: "", AppliesTo: "Roll" },
      { Category: "Diamond Field Set", Description: "", AppliesTo: "" }
    ];
    populateAddSetCategoryOptions();
    out.k1 = [...document.getElementById("addSetCategory").options].map(o => o.value);
    liveNavOptionalRows.Lookup_Categories = null;
    populateAddSetCategoryOptions();
    out.k2 = [...document.getElementById("addSetCategory").options].map(o => o.value);
    liveNavOptionalRows.Lookup_Categories = prevCats;
    const pd = document.getElementById("addSetPurchaseDate");
    out.k3 = { main: !!pd.closest("#addSetStep1Main"), drill: !!pd.closest("#addSetPurchaseView") };
    out.s1 = {
      code: buildSetDraft("AY-1", { setName: "x", productCode: "26XS", trackIndividually: false, year: 2026 }).setId,
      real: buildSetDraft("AY-1", { setName: "x", productCode: "26XS", trackIndividually: false, year: 2026, dbSetsMatch: { setId: "S-2026-SD-01" } }).setId,
      fakeChecklist: buildSetDraft("AY-1", { setName: "x", trackIndividually: false, year: 2026, checklistSetId: "26XS" }).setId
    };
    const map = indexSetComposition([
      { SetID: "S-1", SlotPosition: 2, Denomination: "5C", CoinType: "Jefferson Nickel", MintMark: "P", Qty: 2 },
      { SetID: "S-1", SlotPosition: 1, Denomination: "1C", CoinType: "Lincoln Cent", MintMark: "P", Qty: 1 }
    ]);
    out.c1 = setCompositionCoins("S-1", map).map(c => c.slot + ":" + c.unit + ":" + c.denom);
    __setLiveDbCoinsForTest([
      { coinId: "C-A", denom: "$1", mint: "W", description: "Dollar", setId: "" },
      { coinId: "C-B", denom: "10C", mint: "P", description: "Roosevelt Dime", setId: "S-9" },
      { coinId: "C-C", denom: "10C", mint: "W", description: "Roosevelt Dime", setId: "" }
    ]);
    const row = (c) => { const r = setCompositionCoinRow("S-9", c); return r ? r.coinId : ""; };
    out.c2 = {
      column: row({ denom: "$1", mint: "W", coinType: "Dollar", coinId: "C-A", notesCoinId: "C-C" }),
      tagged: row({ denom: "10C", mint: "P", coinType: "Roosevelt Dime", coinId: "", notesCoinId: "" }),
      notes: row({ denom: "10C", mint: "W", coinType: "Roosevelt Dime", coinId: "", notesCoinId: "C-C" }),
      notesDisagree: row({ denom: "10C", mint: "D", coinType: "Roosevelt Dime", coinId: "", notesCoinId: "C-C" }),
      unknownColumn: row({ denom: "5C", mint: "P", coinType: "Nickel", coinId: "C-NOT-THERE", notesCoinId: "" })
    };
    return out;
  });
  ok("N1 composeSetName never doubles a year already in the name: " + A.n1, A.n1 === "Morgan and Peace Dollar 2026 Diamond Field Two-Coin Set");
  ok("N2 ...and still puts the year in front of a year-less name (a longer number is not the year): " + A.n2 + " / " + A.n2b,
    A.n2 === "2026 United States Mint Proof Set" && A.n2b === "2026 Set 12026");
  ok("K1 Add Set's Category list = Lookup_Categories AppliesTo Set or blank, sheet order, no Other: " + JSON.stringify(A.k1),
    JSON.stringify(A.k1) === JSON.stringify(["", "Proof Set", "Silver Eagle", "Diamond Field Set"]));
  ok("K2 ...before that sheet is read, the old list without Other: " + JSON.stringify(A.k2),
    A.k2.length === 11 && A.k2.includes("Mint Set") && A.k2.includes("Best of the Mint Set") && !A.k2.includes("Other"));
  // (Set build Stage 2, Ray 6 Dec) Purchase Date is back under Purchase Details.
  ok("K3 Purchase Date is in the Purchase Details drill-down, not on Step 1's main view: " + JSON.stringify(A.k3), !A.k3.main && A.k3.drill);
  ok("S1 a product code is never stored as SetID; a real DB_Sets SetID is: " + JSON.stringify(A.s1),
    A.s1.code === "" && A.s1.real === "S-2026-SD-01" && A.s1.fakeChecklist === "");
  ok("C1 a Qty 2 slot is two coins, in SlotPosition order: " + JSON.stringify(A.c1), JSON.stringify(A.c1) === JSON.stringify(["1:1:1C", "2:1:5C", "2:2:5C"]));
  ok("C2 the CoinID column wins, then one SetID-tagged DB_Coins row, then a Notes CoinID that agrees; an unknown CoinID is never used: " + JSON.stringify(A.c2),
    A.c2.column === "C-A" && A.c2.tagged === "C-B" && A.c2.notes === "C-C" && A.c2.notesDisagree === "" && A.c2.unknownColumn === "");

  // ---------- T, F: start a Set, open the coin form ----------
  const T1 = await page.evaluate(async () => {
    const T = window.__sc; T.mock = T.setup();
    const r = await T.startSet();
    const d = T.draft(r.id);
    return Object.assign(r, { setId: d.setId, composition: (d.composition || []).map(c => c.slot + ":" + c.denom + ":" + c.mint + ":" + c.coinId), toasts: T.toasts.slice() });
  });
  ok("T1 a matched Set: the note lists the catalog's coins, Expected count 3, set.json keeps them and the SetID: " + JSON.stringify(T1),
    /Coins in S-2015-CM-01 \(from the catalog\): 1\. \$1 March of Dimes Silver Dollar W · 2\. 10C Roosevelt Dime P · 3\. 10C Roosevelt Dime W/.test(T1.note) &&
    T1.expected === "3" && T1.setId === "S-2015-CM-01" &&
    JSON.stringify(T1.composition) === JSON.stringify(["1:$1:W:C-2015-W-$1-01", "2:10C:P:", "3:10C:W:"]));

  const F = await page.evaluate(async () => {
    const T = window.__sc;
    const hub = document.getElementById("view-addset-children").classList.contains("active");
    const btnText = document.getElementById("addSetChildSaveBtn").textContent;
    await openNextSetChild();
    const view = document.getElementById("view-addcoin");
    const shown = (el) => !!el && el.offsetParent !== null;
    const acc = (id) => document.getElementById(id).closest(".detail-accordion");
    return {
      hub, btnText,
      active: view.classList.contains("active"), mode: view.classList.contains("set-child-mode"),
      banner: document.getElementById("setChildMsg").textContent,
      save: shown(document.getElementById("setChildSaveBtn")), pause: shown(document.getElementById("setChildPauseBtn")),
      done: shown(document.getElementById("setChildDoneBtn")),
      purchase: shown(acc("addCoinPurchaseHeader")), storage: shown(acc("addCoinStorageHeader")),
      staging: shown(document.getElementById("saveToStagingBtn")), database: shown(document.getElementById("saveToDatabaseBtn")),
      denom: document.getElementById("denomination").value, year: document.getElementById("year").value,
      mint: document.getElementById("mintMark").value, desc: document.getElementById("description").value,
      coinId: (currentAddCoinMatchState().candidates[0] || {}).coinId || "", resolved: !!addCoinResolvedPick,
      unsaved: !!unsavedEditsForView()
    };
  });
  ok("F1 Add coin opens Add Coin's form in the coin-of-a-Set mode (banner, Save coin / Pause / Done; no Purchase, Storage, Save to Staging / Database): " + JSON.stringify(F),
    F.hub && F.btnText === "Add coin " + T1.id + "-A" && F.active && F.mode &&
    F.banner.indexOf("Coin 1 · " + T1.id + "-A in ") === 0 && /From the catalog: 1\. \$1 March of Dimes Silver Dollar W/.test(F.banner) &&
    F.save && F.pause && F.done && !F.purchase && !F.storage && !F.staging && !F.database);
  ok("F2 ...started from the slot's DB_Coins row (CoinID column), a remembered pick, nothing counted as unsaved: " + JSON.stringify(F),
    F.denom === "$1" && F.year === "2015" && F.mint === "W" && F.desc === "March of Dimes Silver Dollar" && F.coinId === "C-2015-W-$1-01" && F.resolved && !F.unsaved);

  // ---------- P: Save coin ----------
  const P = await page.evaluate(async () => {
    const T = window.__sc;
    document.getElementById("finish").value = "Proof";
    T.addObverse("obv1");
    T.writes.length = 0;
    const r = await T.save();
    const id = currentSetDraft.collectionID, d = T.draft(id), ch = d.children[0] || {};
    const hubRows = [...document.querySelectorAll("#addSetChildList .set-child-saved")].map(row => ({
      name: row.querySelector(".album-card-name").textContent, edit: !!row.querySelector(".set-child-edit"), rm: !!row.querySelector(".set-child-remove") }));
    return { r, files: T.files(id), photos: ch.photos, coinId: ch.coinId, kind: ch.kind, origin: ch.originSetId,
      keys: Object.keys(ch), writes: T.writes.slice(), hub: document.getElementById("view-addset-children").classList.contains("active"),
      mode: document.getElementById("view-addcoin").classList.contains("set-child-mode"), hubRows,
      next: document.getElementById("addSetChildSaveBtn").textContent, toast: T.toasts[T.toasts.length - 1],
      log: { label: recentSaveTimings[0].label, outcome: recentSaveTimings[0].outcome } };
  });
  const cid = T1.id + "-A";
  ok("P1 Save coin: the crop and its kept original go to Staging/{parent}/ under the coin's names; the child holds both, the CoinID, no purchase / storage; nothing written to the workbook: " + JSON.stringify(P),
    JSON.stringify(P.files) === JSON.stringify([cid + "_obverse_cropped.jpg", cid + "_obverse_original.jpg", "set.json"]) &&
    JSON.stringify(P.photos) === JSON.stringify([{ type: "obverse", filename: cid + "_obverse_cropped.jpg", caption: "" }, { type: "obverse", filename: cid + "_obverse_original.jpg", caption: "original" }]) &&
    P.coinId === "C-2015-W-$1-01" && P.kind === "setChild" && P.origin === T1.id &&
    !["cost", "shippingCost", "purchaseDate", "vendor", "storageLocation", "container", "assignAlbum", "status", "receiptPhoto"].some(k => P.keys.includes(k)) &&
    P.writes.length === 0 && P.log.label === "Add Set: save coin " + cid && /^saved .* with 1 photo$/.test(P.log.outcome));
  ok("P2 ...back on the Step 2 screen, listed with Edit, the ✕ only on the last coin, the next coin offered: " + JSON.stringify({ hub: P.hub, rows: P.hubRows, next: P.next }),
    P.hub && !P.mode && P.hubRows.length === 1 && P.hubRows[0].name === cid && P.hubRows[0].edit && P.hubRows[0].rm && P.next === "Add coin " + T1.id + "-B");

  const P3 = await page.evaluate(async () => {
    const T = window.__sc;
    await openNextSetChild();
    const before = JSON.stringify(T.draft(currentSetDraft.collectionID));
    T.addObverse("obv-fail");
    const real = T.mock.uploadFile.bind(T.mock);
    T.mock.uploadFile = (path, ...rest) => /_obverse_cropped/.test(path) ? Promise.reject(new Error("network down")) : real(path, ...rest);
    T.toasts.length = 0;
    await T.save();
    T.mock.uploadFile = real;
    const after = JSON.stringify(T.draft(currentSetDraft.collectionID));
    return { same: before === after, onForm: galleryFor(ADDCOIN_GALLERY_ID).filter(e => e.blob).length,
      mode: document.getElementById("view-addcoin").classList.contains("set-child-mode"), toast: T.toasts.join(" / ") };
  });
  ok("P3 a photo that fails to upload: set.json unchanged, the photo stays on the form, the toast names it: " + JSON.stringify(P3),
    P3.same && P3.onForm === 1 && P3.mode && /-B_obverse_cropped\.jpg \(uploading the photo: .*network down/.test(P3.toast) && /Nothing was written/.test(P3.toast));

  // ---------- F3 + Z: the next coin from its slot, Pause and Continue ----------
  const Z = await page.evaluate(async () => {
    const T = window.__sc;
    const f3 = { denom: document.getElementById("denomination").value, mint: document.getElementById("mintMark").value,
      desc: document.getElementById("description").value, year: document.getElementById("year").value };
    document.getElementById("variety").value = "Typed";
    await pauseSetChildCoin();
    const id = currentSetDraft.collectionID, d = T.draft(id);
    const z1 = { partial: d.partialChild && { id: d.partialChild.collectionID, variety: d.partialChild.variety, photos: d.partialChild.photos },
      children: d.children.length, view: document.querySelector(".view.active").id };
    // Continue it
    const fresh = await readSetDraft(id); currentSetDraft = fresh; renderChildStep();
    const btn = document.getElementById("addSetChildSaveBtn").textContent;
    await openNextSetChild();
    const stored = galleryFor(ADDCOIN_GALLERY_ID).filter(e => e.stagingStored && e.setChildFiles).map(e => e.storedFilename + "|" + (e.rawFilename || ""));
    const back = { variety: document.getElementById("variety").value, stored, btn };
    const filesBefore = T.files(id).length;
    await T.save();
    const d2 = T.draft(id);
    return { f3, z1, back, partialAfter: d2.partialChild, children: d2.children.length, filesBefore, filesAfter: T.files(id).length,
      photosB: (d2.children[1] || {}).photos };
  });
  const bid = T1.id + "-B";
  ok("F3 a coin with no CoinID starts from its slot (Denomination, MintMark, CoinType) and the Set's Year: " + JSON.stringify(Z.f3),
    Z.f3.denom === "10C" && Z.f3.mint === "P" && Z.f3.desc === "Roosevelt Dime" && Z.f3.year === "2015");
  ok("Z1 Pause keeps the coin (details and both photo files) in set.json partialChild, and leaves the form: " + JSON.stringify(Z.z1),
    Z.z1.partial && Z.z1.partial.id === bid && Z.z1.partial.variety === "Typed" && Z.z1.children === 1 &&
    JSON.stringify((Z.z1.partial.photos || []).map(p => p.filename)) === JSON.stringify([bid + "_obverse_cropped.jpg", bid + "_obverse_original.jpg"]) &&
    Z.z1.view === "view-inprogresssets");
  ok("Z2 Continue brings it back (fields, photos as stored entries); Save coin clears partialChild and sends no photo twice: " + JSON.stringify(Z),
    /Continue coin .*-B \(paused\)/.test(Z.back.btn) && Z.back.variety === "Typed" &&
    JSON.stringify(Z.back.stored) === JSON.stringify([bid + "_obverse_cropped.jpg|" + bid + "_obverse_original.jpg"]) &&
    Z.partialAfter === null && Z.children === 2 && Z.filesAfter === Z.filesBefore &&
    JSON.stringify((Z.photosB || []).map(p => p.filename)) === JSON.stringify([bid + "_obverse_cropped.jpg", bid + "_obverse_original.jpg"]));

  // ---------- E: edit a saved coin, remove the last ----------
  const E = await page.evaluate(async () => {
    const T = window.__sc; const id = currentSetDraft.collectionID;
    await openSetChildForm(currentSetDraft, { editIndex: 0 });
    await T.wait(() => galleryFor(ADDCOIN_GALLERY_ID).some(e => e.url));
    const banner = document.getElementById("setChildMsg").textContent;
    const pauseShown = document.getElementById("setChildPauseBtn").offsetParent !== null;
    // a clean Save writes nothing
    const before = JSON.stringify(T.draft(id));
    T.toasts.length = 0;
    saveSetChildCoin();
    const clean = { same: before === JSON.stringify(T.draft(id)), toast: T.toasts.join(" / ") };
    await openSetChildForm(currentSetDraft, { editIndex: 0 });
    const v = document.getElementById("notesField"); // not an identity field: the CoinID stays
    v.value = "Edited"; addCoinTouchedFields.add("notesField"); addCoinBaseline.notesField = "";
    const filesBefore = T.files(id).length;
    await T.save();
    const d = T.draft(id);
    const rmOffered = [...document.querySelectorAll("#addSetChildList .set-child-saved")].map(r => !!r.querySelector(".set-child-remove"));
    const filesAfter = T.files(id).length;
    const aFiles = T.files(id).filter(f => /-A_/.test(f)).length;
    await removeLastSetChild(id + "-B");
    const d2 = T.draft(id);
    return { banner, pauseShown, clean, variety: d.children[0].remarks, coinId: d.children[0].coinId, count: d.children.length,
      filesBefore, filesAfter, photos: d.children[0].photos.map(p => p.filename), rmOffered,
      afterRemove: d2.children.map(c => c.collectionID), filesStay: T.files(id).filter(f => /-B_/.test(f)).length,
      aFilesBefore: aFiles, aFilesAfter: T.files(id).filter(f => /-A_/.test(f)).length };
  });
  ok("E1 Edit a saved coin: a clean Save writes nothing; a changed field saves in place; no photo uploaded again: " + JSON.stringify(E),
    /^Editing .*-A in /.test(E.banner) && !E.pauseShown && E.clean.same && /No changes to save/.test(E.clean.toast) &&
    E.variety === "Edited" && E.coinId === "C-2015-W-$1-01" && E.count === 2 && E.filesAfter === E.filesBefore &&
    JSON.stringify(E.photos) === JSON.stringify([cid + "_obverse_cropped.jpg", cid + "_obverse_original.jpg"]));
  // R1-a (set build Stage 2): removing the last coin deletes ITS files from
  // Staging (after set.json no longer names them); the first coin's stay.
  ok("E2 only the last coin offers ✕; removing it keeps the first, deletes its own files from Staging and keeps the first's: " +
      JSON.stringify({ rm: E.rmOffered, after: E.afterRemove, files: E.filesStay, a: [E.aFilesBefore, E.aFilesAfter] }),
    JSON.stringify(E.rmOffered) === JSON.stringify([false, true]) && JSON.stringify(E.afterRemove) === JSON.stringify([cid]) && E.filesStay === 0 &&
    E.aFilesBefore === 2 && E.aFilesAfter === 2);

  // ---------- D: Done ----------
  const D = await page.evaluate(async () => {
    const T = window.__sc; const id = currentSetDraft.collectionID;
    const out = {};
    // D1: an unsaved coin on the form
    await openNextSetChild();
    document.getElementById("variety").value = "On screen"; addCoinTouchedFields.add("variety"); addCoinBaseline.variety = "";
    doneFromSetChildForm();
    out.d1 = { open: T.guardOpen(), title: T.guardTitle(), btns: [...document.querySelectorAll("#writeGuardBtns button")].map(b => b.textContent),
      status: T.draft(id).status };
    T.btn("Keep editing").click();
    out.d1.stillOnForm = document.getElementById("view-addcoin").classList.contains("set-child-mode");
    // D2: a paused coin
    await pauseSetChildCoin();
    currentSetDraft = await readSetDraft(id);
    await markCurrentSetComplete();
    out.d2 = { open: T.guardOpen(), title: T.guardTitle(), btns: [...document.querySelectorAll("#writeGuardBtns button")].map(b => b.textContent) };
    T.btn("Discard it").click();
    await T.wait(() => T.guardOpen() && /Fewer coins/.test(T.guardTitle()));
    // D3: 1 of 3 coins
    out.d3 = { partial: T.draft(id).partialChild, title: T.guardTitle(), body: document.getElementById("writeGuardBody").textContent,
      btns: [...document.querySelectorAll("#writeGuardBtns button")].map(b => b.textContent) };
    T.btn("Keep adding").click();
    out.d3.keepStatus = T.draft(id).status;
    await markCurrentSetComplete();
    await T.wait(() => T.guardOpen() && /Fewer coins/.test(T.guardTitle()));
    T.btn("Finish with 1").click();
    await T.wait(() => T.draft(id).status === SET_STATUS.COMPLETE);
    const d = T.draft(id);
    out.d3.after = { status: d.status, expected: d.expectedChildCount, confirmed: d.confirmedChildCount, view: document.querySelector(".view.active").id };
    // D4: count met -> ready directly
    T.mock = T.setup();
    const r = await T.startSet();
    const id2 = r.id;
    for (let k = 0; k < 3; k++) {
      await openNextSetChild();
      if (!document.getElementById("denomination").value) document.getElementById("denomination").value = "10C";
      await T.save();
    }
    T.closeGuard();
    await markCurrentSetComplete();
    await T.wait(() => T.draft(id2).status === SET_STATUS.COMPLETE);
    out.d4 = { guard: T.guardOpen(), status: T.draft(id2).status, count: T.draft(id2).children.length };
    return out;
  });
  ok("D1 Done from the form with an unsaved coin asks (Save it / Discard it / Keep editing) and marks nothing: " + JSON.stringify(D.d1),
    D.d1.open && D.d1.title === "This coin isn't saved" && JSON.stringify(D.d1.btns) === JSON.stringify(["Keep editing", "Discard it", "Save it"]) &&
    D.d1.status === SET_STATUS.DRAFT && D.d1.stillOnForm);
  ok("D2 Done with a paused coin asks first: " + JSON.stringify(D.d2),
    D.d2.open && D.d2.title === "A paused coin isn't saved" && JSON.stringify(D.d2.btns) === JSON.stringify(["Keep it for later", "Discard it", "Continue it"]));
  ok("D3 fewer coins than expected asks; Keep adding marks nothing; Finish with 1 marks it ready with the count 1: " + JSON.stringify(D.d3),
    D.d3.partial === null && D.d3.title === "Fewer coins than expected" && /You have 1 of 3 coins saved/.test(D.d3.body) &&
    JSON.stringify(D.d3.btns) === JSON.stringify(["Keep adding", "Finish with 1"]) && D.d3.keepStatus === SET_STATUS.DRAFT &&
    D.d3.after.status === SET_STATUS.COMPLETE && D.d3.after.expected === 1 && D.d3.after.confirmed === 1 && D.d3.after.view === "view-setfinish"); // Stage 2: Done opens the Finish screen
  ok("D4 Done with the count met marks it ready directly: " + JSON.stringify(D.d4),
    !D.d4.guard && D.d4.status === SET_STATUS.COMPLETE && D.d4.count === 3);

  // ---------- G: the leave guard ----------
  const G = await page.evaluate(async () => {
    const T = window.__sc;
    T.mock = T.setup();
    await T.startSet();
    await openNextSetChild();
    document.getElementById("variety").value = "Typed"; addCoinTouchedFields.add("variety"); addCoinBaseline.variety = "";
    leaveSetChildForm();
    const out = { open: T.guardOpen(), title: T.guardTitle() };
    T.btn("Discard").click();
    out.after = { view: document.querySelector(".view.active").id, mode: document.getElementById("view-addcoin").classList.contains("set-child-mode") };
    return out;
  });
  ok("G1 Back from the coin form with a typed field asks first; Discard goes back to the Set: " + JSON.stringify(G),
    G.open && G.title === "Discard unsaved edits?" && G.after.view === "view-addset-children" && !G.after.mode);
});
