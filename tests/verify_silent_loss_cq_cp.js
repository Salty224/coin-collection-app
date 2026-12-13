// Silent losses in Add Set and the receipt slots ((cq) + (cp), 3 Dec 2026,
// branch claude/silent-loss-cq-cp; plan docs/FIX_PLAN_CQ_CP_2026-12.md).
// AY-00761 lost its Whole set pair through Add Set's "Certificates & other
// documents" widget, and a receipt photo saved before its PDF wrap ended is
// dropped on every receipt slot.
//
//   SELF the shared check helper's must-fail self-check
//   Q1  the AY-00761 sequence through the real screen (Package and Whole set
//       through their slots, two COA through the widget): the widget lists
//       only the 2 COA, and Reserve saves the Whole set pair, the Package
//       pair and both COA (on main the widget listed all six and its ✕ took
//       the Whole set pair off)
//   Q2  the widget's picker offers only COA and Other
//   Q3  its ✕ asks; Cancel keeps; Remove takes off the TAPPED photo, even
//       after a change elsewhere (main removed by a stale position)
//   Q4  a change in the widget redraws the slots' count, and a slot change
//       redraws the widget
//   Q5  a pair slot's ✕ on Add Set says the photo was never saved (not
//       "Photos row detached")
//   Q6  a sub-group row's ✕ asks when it has photos (Cancel keeps both),
//       and not when it has none
//   R1  Add Set: Reserve while the receipt is being prepared waits ("Preparing
//       the receipt…") and saves it (set.json receiptPhoto, the file in Staging)
//   R2  Add Coin: Save to Staging while the receipt is being prepared waits
//       and the draft holds it
//   R3  Edit Coin: Save is live while the receipt is being prepared, waits,
//       and a Receipts row and the file land
//   R4  the leave guard counts a receipt being prepared
//   R5  a wrap that ends after its slot was reset attaches to nothing

const { defineSuite } = require("./harness");

const RECEIPT_HEADERS = ["ReceiptID", "CollectionID", "Filename", "DateAdded"];
const PHOTO_HEADERS = ["PhotoID", "CollectionID", "PhotoType", "SubGroupID", "Filename", "Label", "DateAdded", "", "OriginalFilename"];
const ALL_HEADERS = ["CollectionID", "Year", "MintMark", "Denomination", "Variety", "Description",
  "Value", "Cost", "Shipping", "Seller_Link", "PurchaseDate", "StorageLocation", "Container",
  "Grade", "GradeSource", "Designation", "SerNo", "CACBean", "Remarks", "Reviewed", "LastModified",
  "Finish", "CoinID", "Status", "SaleDate", "SalePrice", "Buyer", "Platform"];

module.exports = defineSuite("silent-loss-cq-cp", async ({ check, selfCheck, openApp, PHONE }) => {
  const ok = check; selfCheck(ok);
  const page = await openApp(PHONE);

  const jpg = async (color, w, h) => Buffer.from((await page.evaluate(([c, w, h]) => {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const x = cv.getContext("2d"); x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = "#fff"; x.fillRect(w / 4, h / 4, w / 2, h / 2);
    return cv.toDataURL("image/jpeg", 0.9).split(",")[1];
  }, [color, w || 900, h || 600])), "base64");
  const useCrop = async () => {
    await page.waitForFunction(() => { const b = document.getElementById("bgCropUseBtn"); return b && b.offsetParent !== null; }, null, { timeout: 8000 });
    await page.click("#bgCropUseBtn");
    await page.waitForFunction(() => document.getElementById("bgCropUseBtn").offsetParent === null, null, { timeout: 8000 });
  };
  const slotInput = async (block, i) => (await page.evaluateHandle(([b, i]) =>
    document.querySelectorAll("#addSetDocsSlots .sg-photo-pair")[b].querySelectorAll(".sg-photo-slot")[i].querySelector('input[data-role="lib"]'), [block, i])).asElement();
  const pickSlot = async (block, i, color) => { await (await slotInput(block, i)).setInputFiles({ name: "p.jpg", mimeType: "image/jpeg", buffer: await jpg(color) }); await useCrop(); };
  const addCoa = async (color) => {
    await page.click('#addSetGallery [data-role="add-lib"]');
    await page.waitForFunction(() => !document.getElementById("galleryTypePickerOverlay").classList.contains("hidden"), null, { timeout: 5000 });
    await page.evaluate(() => [...document.querySelectorAll("#galleryTypePickerList button")].find(b => /COA/.test(b.textContent)).click());
    await page.setInputFiles('#addSetGallery input[data-role="lib"]', { name: "coa.jpg", mimeType: "image/jpeg", buffer: await jpg(color) });
    await useCrop();
  };

  await page.evaluate(({ RECEIPT_HEADERS, PHOTO_HEADERS, ALL_HEADERS }) => {
    const sp = document.getElementById("splashScreen"); if (sp) sp.style.display = "none";
    const T = window.__sl = {};
    T.sleep = (ms) => new Promise(r => setTimeout(r, ms));
    T.wait = async (fn, ms) => { const end = Date.now() + (ms || 8000); while (Date.now() < end) { if (fn()) return true; await T.sleep(20); } return !!fn(); };
    T.toasts = [];
    const orig = window.showToast;
    window.showToast = function (m, ...rest) { T.toasts.push(String(m)); return orig.call(this, m, ...rest); };
    // (TEST 2 F-15) A not-tracked Reserve says "Reserved …" in its offer
    // dialog (Add set to collection now / Later), not in a toast.
    const origWG = window.showWriteGuard;
    window.showWriteGuard = function (o, ...rest) { if (o && /^Saved AY-/.test(o.title || "")) T.toasts.push(String(o.bodyHtml || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()); return origWG.call(this, o, ...rest); };
    T.guardOpen = () => !document.getElementById("writeGuardOverlay").classList.contains("hidden");
    T.guard = () => ({ open: T.guardOpen(), title: document.getElementById("writeGuardTitle").textContent,
      body: document.getElementById("writeGuardBody").textContent,
      btns: [...document.querySelectorAll("#writeGuardBtns button")].map(b => b.textContent) });
    T.click = (label) => { const b = [...document.querySelectorAll("#writeGuardBtns button")].find(x => x.textContent === label); if (b) b.click(); return !!b; };
    T.addSet = (track) => {
      const mock = createMockGraphClient({ workbookColumns: { "All::CollectionID": ["AY-00500"] }, sheets: { All: [["CollectionID"], ["AY-00500"]] } });
      T.mock = mock; __setGraphClientForTest(mock); __setAddCoinWriteEnabledForTest(true); __setDocketWriteEnabledForTest(false);
      __resetAllHeaderMapForTest(); __resetSheetHeaderMapsForTest();
      navigate("addset");
      document.getElementById("addSetName").value = "Silver Proof Set";
      document.getElementById("addSetYear").value = "2018";
      document.getElementById("addSetTrackIndividually").checked = !!track;
      updateAddSetTrackIndividuallyVisibility();
      const h = document.getElementById("addSetDocsHeader"); if (h.getAttribute("aria-expanded") !== "true") h.click();
      T.toasts.length = 0;
    };
    T.setFile = (id) => {
      const base = writePaths().stagingBase + "/" + id + "/";
      return { keys: [...T.mock._store.keys()].filter(k => k.indexOf(base) === 0).map(k => k.slice(base.length)).sort(),
        draft: (T.mock._store.get(base + "set.json") || {}).value || null };
    };
    T.grid = () => [...document.querySelectorAll("#addSetGallery .gc-thumb .gc-type")].map(t => t.textContent);
    T.jpegFile = async (name, color) => {
      const c = document.createElement("canvas"); c.width = 600; c.height = 900;
      const x = c.getContext("2d"); x.fillStyle = color || "#c63"; x.fillRect(0, 0, 600, 900);
      const b = await new Promise(r => c.toBlob(r, "image/jpeg", 0.9));
      return new File([b], name || "receipt.jpg", { type: "image/jpeg" });
    };
    T.pickReceipt = async (inputId, name) => {
      const input = document.getElementById(inputId);
      const dt = new DataTransfer(); dt.items.add(await T.jpegFile(name)); input.files = dt.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    };
    T.editCoinSetup = async () => {
      const coin = { id: "AY-00099", name: "1916-D Mercury Dime", denom: "10C", year: 1916, mint: "D", description: "Mercury Dime" };
      const allRow = [coin.id, 1916, "D", "10C", "", "Mercury Dime", 40, 30, 0, "", null, "Safe", "", "VF-20", "Owner", "", "", "", "", "", null,
        "Business Strike", "C-1916-D-10C-01", "Owned", null, null, "", ""];
      const mock = createMockGraphClient({ sheets: {
        All: [ALL_HEADERS, allRow],
        Receipts: [RECEIPT_HEADERS, ["", "", "", ""], ["", "", "", ""], ["", "", "", ""]],
        Photos: [PHOTO_HEADERS, new Array(9).fill(""), new Array(9).fill("")]
      } });
      T.mock = mock; __setGraphClientForTest(mock);
      __resetSheetHeaderMapsForTest(); __resetAllHeaderMapForTest(); __resetMintedIdsForTest();
      __setAddCoinWriteEnabledForTest(true); __setBrowseEditWriteEnabledForTest(true); __setDocketWriteEnabledForTest(false);
      __setLiveCoinsForTest([coin]);
      __setStoredReceiptsForTest({}); __setStoredPhotosForTest({});
      navigate("browse"); showBrowseDetail(coin); showBrowseEditView(coin);
      await loadBrowseEditSnapshot(coin);
      await T.sleep(100);
      const h = document.getElementById("browseEditReceiptAccordionHeader"); if (h && h.getAttribute("aria-expanded") !== "true") h.click();
      return coin;
    };
  }, { RECEIPT_HEADERS, PHOTO_HEADERS, ALL_HEADERS });

  // ---------- Q1, Q4: the AY-00761 sequence ----------
  await page.evaluate(() => __sl.addSet(false));
  let renders = 0;
  await page.evaluate(() => { const g = document.getElementById("addSetGallery"); const r = g._galleryRender; window.__sl.widgetRenders = 0; g._galleryRender = () => { window.__sl.widgetRenders++; r(); }; });
  await pickSlot(0, 0, "#a33"); await pickSlot(0, 1, "#3a3"); await pickSlot(1, 0, "#33a"); await pickSlot(1, 1, "#aa3");
  const afterSlots = await page.evaluate(() => ({ renders: __sl.widgetRenders, count: document.getElementById("addSetDocsCount").textContent }));
  await addCoa("#999"); await addCoa("#777");
  const Q1 = await page.evaluate(() => ({ grid: __sl.grid(), count: document.getElementById("addSetDocsCount").textContent }));
  // Q2: the picker's offer
  await page.click('#addSetGallery [data-role="add-lib"]');
  const Q2 = await page.evaluate(() => {
    const items = [...document.querySelectorAll("#galleryTypePickerList button")].map(b => b.textContent.trim());
    document.getElementById("galleryTypePickerCancelBtn").click();
    return items;
  });
  // Q3: ✕ on the FIRST COA after a change elsewhere (the Package back taken off through its slot)
  const Q3 = await page.evaluate(async () => {
    const T = __sl;
    const coas = galleryFor(ADDSET_GALLERY_ID).filter(e => e.type === "coa");
    const first = coas[0], second = coas[1];
    // Q5 on the way: the Package back slot's ✕
    const s = document.querySelectorAll("#addSetDocsSlots .sg-photo-pair")[0].querySelectorAll(".sg-photo-slot")[1];
    s.querySelector('[data-act="remove"]').click();
    const q5 = T.guard();
    T.click("Remove");
    await T.sleep(50);
    const q5Toast = T.toasts[T.toasts.length - 1];
    const q5Gone = !galleryFor(ADDSET_GALLERY_ID).some(e => e.type === "ogp_reverse");
    // now ✕ on the first COA thumbnail
    const thumbs = () => [...document.querySelectorAll("#addSetGallery .gc-thumb")];
    thumbs()[0].querySelector(".gc-remove").click();
    const asked = T.guard();
    T.click("Cancel");
    const keptAfterCancel = galleryFor(ADDSET_GALLERY_ID).filter(e => e.type === "coa").length;
    thumbs()[0].querySelector(".gc-remove").click();
    T.click("Remove");
    await T.sleep(50);
    const left = galleryFor(ADDSET_GALLERY_ID);
    return { q5, q5Toast, q5Gone, asked, keptAfterCancel, firstGone: left.indexOf(first) === -1, secondKept: left.indexOf(second) !== -1,
      wholeKept: left.filter(e => e.type === "subgroup_obverse" || e.type === "subgroup_reverse").length, grid: T.grid() };
  });
  const S = await page.evaluate(async () => {
    await startSetCapture();
    const f = __sl.setFile("AY-00501");
    return { files: f.keys, photos: (f.draft.photos || []).map(p => p.type + ":" + p.filename), whole: f.draft.wholeSetPhoto };
  });
  ok("Q1 the widget lists only the 2 COA (not the Package or Whole set pairs): " + JSON.stringify(Q1.grid),
    JSON.stringify(Q1.grid) === JSON.stringify(["COA / certificate", "COA / certificate"]));
  ok("Q1 ...and Reserve saves the Whole set pair, the Package front and the COA left after Q3: " + JSON.stringify(S),
    // (Set build Stage 2, S2-3) the Package front is a gallery photo under its new name; the Whole set pair is _set_front / _set_back
    S.whole === "" && JSON.stringify(S.photos) === JSON.stringify(["ogp_obverse:AY-00501_ogp_front.jpg", "subgroup_obverse:AY-00501_set_front.jpg", "subgroup_reverse:AY-00501_set_back.jpg", "coa:AY-00501_coa_01.jpg"]));
  ok("Q2 the widget's picker offers only COA and Other: " + JSON.stringify(Q2),
    Q2.length === 2 && /COA/.test(Q2[0] + Q2[1]) && /Other/.test(Q2[0] + Q2[1]));
  ok("Q3 its ✕ asks; Cancel keeps; Remove takes off the tapped (first) COA, not another, after a change elsewhere; the Whole set pair stays: " + JSON.stringify(Q3),
    Q3.asked.open && Q3.asked.title === "Remove photo?" && /hasn't been saved yet/.test(Q3.asked.body) && Q3.keptAfterCancel === 2 &&
    Q3.firstGone && Q3.secondKept && Q3.wholeKept === 2 && Q3.grid.length === 1);
  ok("Q4 a slot change redraws the widget (" + afterSlots.renders + " redraws for 4 slot picks), and a widget change redraws the slots' count: " + JSON.stringify({ afterSlots, after: Q1.count }),
    afterSlots.renders >= 4 && afterSlots.count === "4 photos" && Q1.count === "6 photos");
  ok("Q5 a pair slot's ✕ on Add Set says it was never saved (not 'Photos row detached'), and 'Removed.': " + JSON.stringify({ g: Q3.q5, t: Q3.q5Toast }),
    Q3.q5.open && /hasn't been saved yet/.test(Q3.q5.body) && !/detach/i.test(Q3.q5.body) && Q3.q5Toast === "Removed." && Q3.q5Gone);

  // ---------- Q6: a sub-group row's ✕ ----------
  await page.evaluate(() => { __sl.addSet(true); addSubGroupRow("Philadelphia", 1); addSubGroupRow("Denver", 1); });
  await page.evaluate(() => document.querySelectorAll("#addSetSubGroups .sg-photos-btn")[0].click());
  await (await page.evaluateHandle(() => document.querySelectorAll("#subGroupPhotoPair .sg-photo-slot")[0].querySelector('input[data-role="lib"]'))).asElement()
    .setInputFiles({ name: "sg.jpg", mimeType: "image/jpeg", buffer: await jpg("#0a0") });
  await useCrop();
  const Q6 = await page.evaluate(async () => {
    const T = __sl;
    document.getElementById("subGroupPhotoDoneBtn").click();
    const rows = () => [...document.querySelectorAll("#addSetSubGroups .subgroup-row")];
    rows()[0].querySelector(".sg-remove").click();
    const asked = T.guard();
    T.click("Cancel");
    const first = rows()[0];
    const afterCancel = { rows: rows().length, photos: first ? galleryEntriesForSubGroup(addSetGalleryTargetId(), first.dataset.sgId).length : 0 };
    if (rows()[0]) rows()[0].querySelector(".sg-remove").click();
    T.click("Remove");
    const afterRemove = { rows: rows().length, photos: galleryFor(addSetGalleryTargetId()).filter(e => isSubGroupEntry(e) && e.subGroupId !== DEFAULT_SUBGROUP_ID).length };
    const before = T.guardOpen();
    if (rows()[0]) rows()[0].querySelector(".sg-remove").click(); // Denver, no photos
    const noPhotos = { asked: T.guardOpen() && !before, rows: rows().length };
    return { asked, afterCancel, afterRemove, noPhotos };
  });
  ok("Q6 a sub-group row's ✕ asks when it has photos (Cancel keeps row and photo; Remove takes both); with none it just goes: " + JSON.stringify(Q6),
    Q6.asked.open && Q6.asked.title === "Remove subset?" && /Philadelphia/.test(Q6.asked.body) && /1 photo/.test(Q6.asked.body) &&
    Q6.afterCancel.rows === 2 && Q6.afterCancel.photos === 1 && Q6.afterRemove.rows === 1 && Q6.afterRemove.photos === 0 &&
    !Q6.noPhotos.asked && Q6.noPhotos.rows === 0);

  // ---------- R1: Add Set, Reserve during the wrap ----------
  const R1 = await page.evaluate(async () => {
    const T = __sl;
    T.addSet(false);
    __setReceiptWrapDelayForTest(600);
    await T.pickReceipt("addSetReceiptLibraryInput");
    await T.wait(() => receiptWrapsPending());
    const preparing = (document.querySelector("#addSetReceiptPreview") .closest(".photo-box").querySelector(".receipt-upload-state") || {}).textContent || "";
    const p = startSetCapture();
    await T.sleep(30);
    const btn = document.getElementById("addSetStartBtn").textContent;
    await p;
    __setReceiptWrapDelayForTest(0);
    const f = T.setFile("AY-00501");
    return { preparing, btn, receipt: f.draft && f.draft.receiptPhoto, files: f.keys, toast: T.toasts.join(" / ") };
  });
  ok("R1 Add Set: Reserve during the wrap waits ('Preparing the receipt…') and saves the receipt: " + JSON.stringify(R1),
    R1.preparing === "Preparing the receipt…" && /Preparing the receipt/.test(R1.btn) && R1.receipt === "AY-00501_receipt.pdf" && R1.files.includes("AY-00501_receipt.pdf") && /with 1 file/.test(R1.toast));

  // ---------- R2: Add Coin, Save to Staging during the wrap ----------
  const R2 = await page.evaluate(async () => {
    const T = __sl;
    const mock = createMockGraphClient({ workbookColumns: { "All::CollectionID": ["AY-00500"] }, sheets: { All: [["CollectionID"], ["AY-00500"]] } });
    T.mock = mock; __setGraphClientForTest(mock); __setAddCoinWriteEnabledForTest(true); __setDocketWriteEnabledForTest(false);
    __setLiveDbCoinsForTest([]);
    navigate("addcoin");
    document.getElementById("denomination").value = "10C";
    document.getElementById("year").value = "1916";
    document.getElementById("description").value = "Mercury Dime";
    __setReceiptWrapDelayForTest(600);
    await T.pickReceipt("receiptLibraryInput");
    await T.wait(() => receiptWrapsPending());
    const unsaved = unsavedEditsForView();
    const p = saveAddCoinForm("staging");
    await T.sleep(30);
    const btn = document.getElementById("saveToStagingBtn").textContent;
    await p;
    await T.wait(() => [...mock._store.keys()].some(k => /coin\.json$/.test(k)) && !document.getElementById("saveToStagingBtn").disabled);
    __setReceiptWrapDelayForTest(0);
    const key = [...mock._store.keys()].find(k => /coin\.json$/.test(k));
    const d = key ? mock._store.get(key).value : {};
    return { btn, receipt: d.receiptPhoto, files: [...mock._store.keys()].map(k => k.split("/").pop()), unsavedReceipts: unsaved && unsaved.counts.receipts };
  });
  ok("R2 Add Coin: Save to Staging during the wrap waits and the draft holds the receipt: " + JSON.stringify(R2),
    /Preparing the receipt/.test(R2.btn) && /_receipt\.pdf$/.test(R2.receipt || "") && R2.files.some(f => /_receipt\.pdf$/.test(f)));
  ok("R4 the leave guard counts a receipt still being prepared: " + JSON.stringify(R2.unsavedReceipts), R2.unsavedReceipts === 1);

  // ---------- R3: Edit Coin, Save during the wrap ----------
  const R3 = await page.evaluate(async () => {
    const T = __sl;
    await T.editCoinSetup();
    __setReceiptWrapDelayForTest(600);
    // Nothing else changed: Save must still be live while the receipt is
    // being prepared (it counts as a pick not yet saved), and must wait.
    await T.pickReceipt("browseEditReceiptLibraryInput", "invoice.jpg");
    await T.wait(() => receiptWrapsPending());
    const liveDuringWrap = !document.getElementById("browseEditSaveBtn").disabled;
    document.getElementById("browseEditSaveBtn").click();
    await T.sleep(30);
    const btn = document.getElementById("browseEditSaveBtn").textContent;
    await T.wait(() => T.mock._grids.Receipts.slice(1).some(r => r[1] === "AY-00099"), 10000);
    __setReceiptWrapDelayForTest(0);
    const row = T.mock._grids.Receipts.slice(1).find(r => r[1] === "AY-00099") || [];
    const file = [...T.mock._store.keys()].find(k => k.indexOf(writePaths().coinReceipts + "/") === 0) || "";
    return { btn, row: row.slice(0, 3), file: file.split("/").pop(), liveDuringWrap };
  });
  ok("R3 Edit Coin: Save during the wrap waits; a Receipts row and the file land: " + JSON.stringify(R3),
    R3.liveDuringWrap && /Preparing the receipt/.test(R3.btn) && /^RC-\d+$/.test(R3.row[0] || "") && R3.row[2] && R3.file === R3.row[2]);

  // ---------- R5: a wrap that ends after its slot was reset ----------
  const R5 = await page.evaluate(async () => {
    const T = __sl;
    T.addSet(false);
    __setReceiptWrapDelayForTest(400);
    await T.pickReceipt("addSetReceiptLibraryInput");
    await T.wait(() => receiptWrapsPending());
    // A fresh Add Set resets the slot meanwhile. navigateNow: since F-4
    // (set build Stage 2) navigate() would first ask about the unsaved
    // receipt; this checks the reset itself, not the guard.
    navigateNow("addset");
    await T.wait(() => !receiptWrapsPending());
    await T.sleep(700);
    __setReceiptWrapDelayForTest(0);
    return { receipt: !!addSetPhotoFiles.receipt, pending: receiptWrapsPending() };
  });
  ok("R5 a wrap that ends after its slot was reset attaches to nothing: " + JSON.stringify(R5), R5.receipt === false && R5.pending === false);
});
