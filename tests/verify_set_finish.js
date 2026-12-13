// Set build, Stage 2: Finish set (docs/SET_BUILD_PLAN_2026-11.md Revision 4,
// 4.2 and 4.10). The app writes a ready Set to the All sheet itself: the
// Set's row, then each coin's (-A, -B ...), one write step per row through
// Promote's own core (promoteValuesToAllSheetInStep), each coin linked by
// OriginSetID, set.json recording every row as it lands, then the files and
// Photos / Receipts rows, then one Docket research entry when something is
// still open. Fixture: tests/set_finish_flow.js (a ready 2-coin Set).
//
//   SELF  the shared check helper's must-fail self-check
//   FS-1  the Finish screen: parent + each coin, the parent Finish starting at
//         the coins' common Finish (else Various), files / rows counted; a gap
//         blocks (button off, the coin named), a warning does not; each coin's
//         storage editable (Ray's Q3, 6 Dec); the step line while it runs;
//         the button off and the screen locked while it runs; the result list
//   FS-2  the parent's row values (Multiple, Name, Year, Category, Finish,
//         FaceValue from DB_Sets, Cost / Shipping / date / Seller, storage, Owned)
//   FS-3  SetID only in the key write of a NEW row (with CollectionID), never
//         in a values write; never a product code; a blank SetID on an
//         existing row is not filled (and listed for Copilot)
//   FS-4  each coin: CoinID (blank + one Re-check flag when none), SetID, no
//         Cost / Shipping / date / Seller, storage from the parent unless
//         changed on the screen, FaceValue from its Denomination
//   FS-5  OriginSetID = the parent on every coin
//   FS-6  Reviewed blank and LastModified in the last edit of every row
//   FS-7  rows claimed blank, in order: parent, -A, -B
//   FS-8  set.json records each row and link as it lands; allRowWritten +
//         Promoted only in a write that already holds every row and link
//   FS-9  files move only after every row and link; new names; old-shape
//         renames; Photos rows on each id with the crop / original rule;
//         a subset's name as Label when blank, a typed Label kept
//   FS-10 the receipt: this Set / an order / a shared file (same bytes:
//         adopted, its ReceiptID reused) / different bytes (_02); Receipts
//         row on the parent only; Binder; an order with no Seller (Q4)
//   FS-11 an existing row: equal = nothing written; blank filled; different
//         = refused naming the field, nothing after it written
//   FS-12 Finish again after a stop writes nothing twice and ends complete
//   FS-13 a double tap writes one set of rows (setFinishInFlight)
//   FS-14 a key write no read shows yet: "not showing yet", never a second claim
//   FS-15 a not-tracked Set writes the parent only, with its subset photos
//   FS-16 the launch rule: a half-written Set is never touched at launch; a
//         Promoted Set whose files are not moved is (and launch never writes All)
//   FS-17 Reject: refused for each A4 case; otherwise the folder is deleted
//   FS-18 the research entry: no SetID / GSID blank / unmatched product code;
//         none when nothing is open; never twice
//   FS-19 the Docket card: Staging, Finish set / Edit / Reject; none in Research;
//         a half-finished Set says how far it got and offers Finish set only;
//         Done on the coins screen opens the Finish screen

const { defineSuite } = require("./harness");
const { ALL_HEADERS, SET_FINISH_FIXTURE } = require("./set_finish_flow");

module.exports = defineSuite("set-finish", async ({ check, selfCheck, openApp, PHONE }) => {
  const ok = check; selfCheck(ok);
  const page = await openApp(PHONE);
  const SET_STATUS = await page.evaluate(() => SET_STATUS); // the code's own values (working rule 4)
  const fixture = (opts) => page.evaluate(SET_FINISH_FIXTURE, { ALL_HEADERS, opts: opts || {} });
  const J = (x) => JSON.stringify(x);

  // ---------- FS-1: the Finish screen ----------
  await fixture({});
  const S = await page.evaluate(async () => {
    const mock = __sf.setup();
    const id = __sf.ID;
    await openSetFinishScreen(id);
    const q = (sel) => document.querySelector(sel);
    const out = {
      view: q(".view.active").id,
      coins: [...document.querySelectorAll("#setFinishCoins .set-finish-coin")].map(r => r.dataset.id),
      finish: q("#setFinishParentFinish").value,
      options: [...q("#setFinishParentFinish").options].map(o => o.value),
      files: q("#setFinishFilesLine").textContent,
      gaps: q("#setFinishGaps").textContent,
      btnOff: q("#setFinishBtn").disabled,
      metaB: q('.set-finish-coin[data-id="' + id + '-B"]').textContent,
      loc: q('.set-finish-coin[data-id="' + id + '-A"] .sf-loc').value
    };
    // Leaving with a changed storage asks (leave guard), Keep editing stays.
    const inp = q('.set-finish-coin[data-id="' + id + '-B"] .sf-loc');
    inp.value = "Drawer 2"; inp.dispatchEvent(new Event("input"));
    navigate("needsdbcoins");
    out.guard = document.getElementById("writeGuardTitle").textContent;
    [...document.querySelectorAll("#writeGuardBtns button")].find(b => b.textContent === "Keep editing").click();
    out.stayed = q(".view.active").id;
    // Run it from the button; watch the step line and the lock.
    const steps = [];
    const obs = new MutationObserver(() => { const t = q("#setFinishStepLine").textContent; if (t && steps[steps.length - 1] !== t) steps.push(t); });
    obs.observe(q("#setFinishStepLine"), { childList: true, characterData: true, subtree: true });
    let during = null;
    const origMove = mock.moveItem;
    // (TEST 2 F-9) The button's look before the run, and during it: greyed,
    // "Adding…", the spinning coin and the keep-open line shown.
    const shown = (sel) => q(sel).style.display !== "none" && !!q(sel).offsetParent;
    out.before = { bg: getComputedStyle(q("#setFinishBtn")).backgroundColor, text: q("#setFinishBtn").textContent, disc: shown("#setFinishDisc"), keep: shown("#setFinishKeepOpen") };
    mock.moveItem = (...a) => { if (!during) during = { btnOff: q("#setFinishBtn").disabled, locked: editSaveInFlight,
      bg: getComputedStyle(q("#setFinishBtn")).backgroundColor, text: q("#setFinishBtn").textContent,
      disc: shown("#setFinishDisc"), spin: getComputedStyle(q("#setFinishDisc")).animationName, keep: shown("#setFinishKeepOpen"), keepText: q("#setFinishKeepOpen").textContent }; return origMove(...a); };
    q("#setFinishBtn").click();
    const end = Date.now() + 20000;
    while (Date.now() < end && !/Done\.|Stopped\./.test(q("#setFinishStepLine").textContent)) await new Promise(r => setTimeout(r, 30));
    obs.disconnect();
    out.steps = steps; out.during = during;
    out.result = q("#setFinishResult").textContent;
    out.btnHidden = q("#setFinishBtn").style.display === "none";
    out.after = { text: q("#setFinishBtn").textContent, disc: shown("#setFinishDisc"), keep: shown("#setFinishKeepOpen") };
    out.locked = editSaveInFlight;
    out.bStorage = __sf.rows(mock, id + "-B")[0].o.StorageLocation;
    out.aStorage = __sf.rows(mock, id + "-A")[0].o.StorageLocation;
    out.leaveAfter = navigate("needsdbcoins");
    return out;
  });
  ok("FS-1a the Finish screen lists the parent and each coin, starts the Set's Finish at Various (the coins differ) and counts files and rows: " + J(S),
    S.view === "view-setfinish" && J(S.coins) === J(["AY-00770-A", "AY-00770-B"]) && S.finish === "Various" &&
    S.options.includes("Various") && /7 files to move; 3 rows to write on All/.test(S.files) && !S.btnOff && /no CoinID: Re-check later/.test(S.metaB) && S.loc === "Safe");
  ok("FS-1b a warning-free Set shows no gap (only the GSID research is for later): " + J(S.gaps), S.gaps === "");
  ok("FS-1c a changed coin storage is unsaved: leaving asks, Keep editing stays: " + J({ g: S.guard, s: S.stayed }),
    S.guard === "Discard unsaved edits?" && S.stayed === "view-setfinish");
  ok("FS-1d the step line shows each step in order: " + J(S.steps),
    J(S.steps) === J(["Writing the Set's row (AY-00770)…", "Writing coin 1 of 2 (AY-00770-A)…", "Linking coin 1 of 2 (AY-00770-A)…",
      "Writing coin 2 of 2 (AY-00770-B)…", "Linking coin 2 of 2 (AY-00770-B)…", "Moving files…", "Writing Photos rows…",
      "Filing the research note…", "Done."]));
  ok("FS-1e while Finish runs the button is off and the screen is locked; after, unlocked and the button gone: " + J({ d: S.during, h: S.btnHidden, l: S.locked }),
    S.during && S.during.btnOff && S.during.locked && S.btnHidden && !S.locked);
  ok("FS-1i (TEST 2 F-9) while it runs the button reads \"Adding…\" and is greyed (not the gold of before), with the spinning coin and \"Keep this screen open until it's done.\"; after, all three are gone: " + J({ b: S.before, d: S.during, a: S.after }),
    S.before.text === "Add set to collection" && !S.before.disc && !S.before.keep &&
    S.during && S.during.text === "Adding…" && S.during.bg !== S.before.bg && S.during.disc && S.during.spin === "splashSpin" &&
    S.during.keep && S.during.keepText === "Keep this screen open until it's done." &&
    S.after.text === "Add set to collection" && !S.after.disc && !S.after.keep);
  ok("FS-1f the coin storage changed on the screen is what -B's row holds; -A keeps the parent's: " + J([S.aStorage, S.bStorage]),
    S.aStorage === "Safe" && S.bStorage === "Drawer 2");
  // (TEST 2 F-10) One short line, the full list behind "Show details".
  ok("FS-1g the result is one short line (rows, files moved, photos, receipt) and the details list every row with its sheet row, the links, the moves and the research note: " + J(S.result),
    /^AY-00770 is in your collection: 3 rows on All, \d+ files moved, \d+ photos, 1 receipt\.Show details/.test(S.result) && /AY-00770: All row 3/.test(S.result) && /AY-00770-A: All row 4/.test(S.result) &&
    /AY-00770-B: All row 5/.test(S.result) && /AY-00770-B linked to AY-00770/.test(S.result) && /Moved AY-00770_set_front\.jpg/.test(S.result) &&
    /Receipts row for AY-00770/.test(S.result) && /GSID missing on DB_Sets S-2015-CM-01/.test(S.result));
  ok("FS-1h after Finish the screen leaves at once (nothing unsaved): " + J(S.leaveAfter), S.leaveAfter === true);

  // Gaps and warnings.
  await fixture({ draftPatch: { purchaseDate: "", vendor: "" } });
  const G = await page.evaluate(async () => {
    __sf.setup();
    const out = {};
    await openSetFinishScreen(__sf.ID);
    out.warn = document.getElementById("setFinishGaps").textContent;
    out.warnBtnOff = document.getElementById("setFinishBtn").disabled;
    const sel = document.getElementById("setFinishParentFinish");
    sel.value = ""; sel.dispatchEvent(new Event("change"));
    out.noFinish = document.getElementById("setFinishGaps").textContent;
    out.noFinishOff = document.getElementById("setFinishBtn").disabled;
    navigateNow("needsdbcoins");
    return out;
  });
  ok("FS-1i a blank Purchase Date and Seller only warn; the button stays on: " + J(G),
    /No Purchase Date/.test(G.warn) && /No Seller/.test(G.warn) && !G.warnBtnOff);
  ok("FS-1j no Finish picked for the Set blocks: " + J(G.noFinish), /Pick the Set's Finish/.test(G.noFinish) && G.noFinishOff);

  const blocked = async (patch, label, re) => {
    await fixture({ draftPatch: patch });
    const B = await page.evaluate(async () => {
      const mock = __sf.setup();
      const plan = setFinishPlan(Object.assign(__sf.draft(mock), { finish: "Various" }));
      const res = await finishSetDraft(__sf.ID, { finish: "Various" });
      return { blocks: plan.blocks, res: { ok: res.ok, reason: res.reason, message: res.message }, writes: window.__sfLog.filter(x => x.kind !== "setjson").length,
        rows: __sf.sheetRows(mock, "All").length };
    });
    ok(label + ": " + J(B), B.blocks.some(b => re.test(b)) && !B.res.ok && B.res.reason === "gaps" && B.writes === 0 && B.rows === 1);
  };
  await blocked({ children: [{ collectionID: "AY-00770-A", originSetId: "AY-00770", denom: "$1", year: "2015", finish: "", category: "Commemorative", coinId: "", photos: [] }] },
    "FS-1k a coin with no Finish blocks, naming it; nothing is written", /AY-00770-A needs Finish/);
  await blocked({ children: [{ collectionID: "AY-00770-A", originSetId: "AY-00770", denom: "$1", year: "2015", finish: "Various", category: "Commemorative", coinId: "", photos: [] }] },
    "FS-1l \"Various\" on a coin blocks", /Various.*Set's own row only/);
  await blocked({ status: SET_STATUS.DRAFT }, "FS-1m a Draft Set blocks (Done first)", /still a Draft/);
  await blocked({ category: "" }, "FS-1n a Set with no Category blocks", /needs a Category/);
  await blocked({ children: [{ collectionID: "AY-00770-B", originSetId: "AY-00770", denom: "$1", year: "2015", finish: "Proof", category: "C", coinId: "", photos: [] }] },
    "FS-1o coins out of -A, -B order block", /Coin 1 is AY-00770-B, expected AY-00770-A/);
  await blocked({ partialChild: { collectionID: "AY-00770-C", denom: "1C" } }, "FS-1p a paused next coin blocks", /AY-00770-C was paused/);

  // ---------- FS-2 .. FS-10: one clean Finish, then its rows / files / records ----------
  await fixture({});
  const C = await page.evaluate(async () => {
    const mock = __sf.setup();
    const id = __sf.ID;
    FAKE_NEEDS_QUEUE.length = 0; // the Docket's memory queue (docket.json off in this suite)
    const res = await finishSetDraft(id, { finish: "Various" });
    const log = window.__sfLog;
    return {
      ok: res.ok, finished: res.finished,
      p: __sf.rows(mock, id), a: __sf.rows(mock, id + "-A"), b: __sf.rows(mock, id + "-B"),
      log, photos: __sf.sheetRows(mock, "Photos"), receipts: __sf.sheetRows(mock, "Receipts"),
      files: [...mock._store.keys()].map(k => k.replace(/^CoinCollection\/_Testing\//, "")).sort(),
      draft: __sf.draft(mock),
      flags: FAKE_NEEDS_QUEUE.filter(e => e.collectionId === id + "-B" && e.kind === "no-db-coins-match").length,
      research: FAKE_NEEDS_QUEUE.filter(e => e.collectionId === id && e.kind === "set-research").map(e => e.desc),
      faceA: faceValueForDenomCode("$1"), faceB: faceValueForDenomCode("10C"),
      dateSerial: toWorkbookDate("2026-12-01")
    };
  });
  ok("FS-2a Finish succeeds and finishes the files: " + J({ ok: C.ok, f: C.finished }), C.ok && C.finished);
  const P = (C.p[0] || {}).o || {};
  ok("FS-2b one parent row: Multiple, the Set's name, Year, Category, Finish Various, FaceValue from DB_Sets, Owned: " + J(P),
    C.p.length === 1 && P.Denomination === "Multiple" && P.Description === "2015 March of Dimes 3-Coin Set" && P.Year === 2015 &&
    P.Category === "Commemorative" && P.Finish === "Various" && P.FaceValue === 1.2 && P.Status === "Owned" && P.CoinID === "");
  ok("FS-2c the purchase is on the parent: Cost, Shipping, PurchaseDate (a date serial), Seller, storage: " + J(P),
    P.Cost === 45 && P.Shipping === 5 && P.PurchaseDate === C.dateSerial && P.Seller_Link === "eBay/coinseller" && P.StorageLocation === "Safe" && P.Container === "Box 1");
  const setIdWrites = C.log.filter(x => x.kind === "patch" && x.sheet === "All" && x.edits.some(e => e.cols.includes("SetID")));
  ok("FS-3a SetID went out in exactly 3 requests, each the key write of a new row (CollectionID with it, no other value column): " +
      J(setIdWrites.map(w => w.edits.map(e => e.cols.join("+") + "@" + e.row))),
    setIdWrites.length === 3 && setIdWrites.every(w => w.edits.every(e => e.cols.every(c => ["CollectionID", "CoinID", "SetID"].includes(c))) &&
      w.edits.some(e => e.cols.includes("CollectionID"))));
  ok("FS-3b every row carries the real SetID: " + J([P.SetID, C.a[0] && C.a[0].o.SetID, C.b[0] && C.b[0].o.SetID]),
    P.SetID === "S-2015-CM-01" && C.a[0].o.SetID === "S-2015-CM-01" && C.b[0].o.SetID === "S-2015-CM-01");
  const A = (C.a[0] || {}).o || {}, B = (C.b[0] || {}).o || {};
  ok("FS-4a coin -A: its CoinID and form values; no Cost / Shipping / date / Seller; the parent's storage; FaceValue from $1: " + J(A),
    C.a.length === 1 && A.CoinID === "C-2015-W-$1-01" && A.Denomination === "$1" && A.Finish === "Proof" && A.Grade === "PR-70" &&
    A.Category === "Commemorative" && A.Cost === "" && A.Shipping === "" && A.PurchaseDate === "" && A.Seller_Link === "" &&
    A.StorageLocation === "Safe" && A.Container === "Box 1" && A.FaceValue === C.faceA && A.Status === "Owned");
  ok("FS-4b coin -B: no CoinID (blank), FaceValue from 10C, and exactly one Re-check flag: " + J({ B, flags: C.flags }),
    C.b.length === 1 && B.CoinID === "" && B.FaceValue === C.faceB && C.flags === 1);
  ok("FS-5 OriginSetID is the parent on every coin, blank on the parent: " + J([P.OriginSetID, A.OriginSetID, B.OriginSetID]),
    P.OriginSetID === "" && A.OriginSetID === "AY-00770" && B.OriginSetID === "AY-00770");
  const lastEditFor = (row) => { let last = null; C.log.forEach(x => { if (x.kind === "patch" && x.sheet === "All") x.edits.forEach(e => { if (e.row === row) last = e; }); }); return last; };
  ok("FS-6 Reviewed blank and LastModified in the last edit of every row: " + J([3, 4, 5].map(r => (lastEditFor(r) || {}).cols)),
    [P, A, B].every(o => o.Reviewed === "" && typeof o.LastModified === "number") && [3, 4, 5].every(r => J((lastEditFor(r) || {}).cols) === J(["LastModified"])));
  ok("FS-7 the rows are the first blank rows, parent first: " + J([C.p[0].sheetRow, C.a[0].sheetRow, C.b[0].sheetRow]),
    C.p[0].sheetRow === 3 && C.a[0].sheetRow === 4 && C.b[0].sheetRow === 5);
  const snaps = C.log.filter(x => x.kind === "setjson").map(x => x.value);
  const rowsAt = snaps.map(s => Object.keys((s.finishProgress && s.finishProgress.rows) || {}).length);
  const firstDone = snaps.findIndex(s => s.allRowWritten === true);
  ok("FS-8a set.json records each row as it lands (1, 2, 3 rows), each coin linked after its row: " + J(rowsAt),
    J(rowsAt.filter((n, i) => i === 0 || n !== rowsAt[i - 1])) === J([0, 1, 2, 3]) &&
    snaps.some(s => s.finishProgress && s.finishProgress.rows["AY-00770-A"] && !s.finishProgress.linked["AY-00770-A"]));
  ok("FS-8b allRowWritten and Promoted first appear together, in a write that holds every row and link: " + J(snaps[firstDone] && snaps[firstDone].finishProgress),
    firstDone > 0 && snaps[firstDone].status === SET_STATUS.PROMOTED && Object.keys(snaps[firstDone].finishProgress.rows).length === 3 &&
    Object.keys(snaps[firstDone].finishProgress.linked).length === 2 && snaps.slice(0, firstDone).every(s => s.status !== SET_STATUS.PROMOTED));
  ok("FS-8c the final set.json: Promoted, finishedByApp, files moved, research filed once: " + J({ s: C.draft.status, f: C.draft.filesMovedOnPromotion, r: C.draft.researchEntryId }),
    C.draft.status === SET_STATUS.PROMOTED && C.draft.finishedByApp === true && C.draft.filesMovedOnPromotion === true && /^DQ-/.test(C.draft.researchEntryId || ""));
  const firstMove = C.log.findIndex(x => x.kind === "move");
  const lastAll = C.log.map((x, i) => x.kind === "patch" && x.sheet === "All" ? i : -1).reduce((m, i) => Math.max(m, i), -1);
  ok("FS-9a no file moves before the last All write: " + J({ firstMove, lastAll }), firstMove > lastAll && lastAll > 0);
  ok("FS-9b CoinPhotos / CoinReceipts hold every file under its name; Staging holds only set.json: " + J(C.files),
    J(C.files) === J(["CoinPhotos/AY-00770-A_obverse_cropped.jpg", "CoinPhotos/AY-00770-A_obverse_original.jpg", "CoinPhotos/AY-00770-B_obverse_cropped.jpg",
      "CoinPhotos/AY-00770_coa_01.jpg", "CoinPhotos/AY-00770_ogp_front.jpg", "CoinPhotos/AY-00770_set_front.jpg",
      "CoinReceipts/AY-00770_receipt.pdf", "Staging/AY-00770/set.json"]));
  ok("FS-9c Photos rows: the Set's on the parent, each coin's on its own id, the crop's row carrying its original: " +
      J(C.photos.map(r => [r.CollectionID, r.PhotoType, r.SubGroupID, r.Filename, r.Label, r.OriginalFilename])),
    J(C.photos.map(r => [r.CollectionID, r.PhotoType, r.SubGroupID, r.Filename, r.Label, r.OriginalFilename])) === J([
      ["AY-00770", "SubGroup_Obverse", "", "AY-00770_set_front.jpg", "", ""],
      ["AY-00770", "OGP_Obverse", "", "AY-00770_ogp_front.jpg", "", ""],
      ["AY-00770", "COA", "", "AY-00770_coa_01.jpg", "page 1", ""],
      ["AY-00770-A", "Obverse", "", "AY-00770-A_obverse_cropped.jpg", "", "AY-00770-A_obverse_original.jpg"],
      ["AY-00770-B", "Obverse", "", "AY-00770-B_obverse_cropped.jpg", "", ""]]));
  ok("FS-10a the receipt (this Set only): one Receipts row, on the parent, under {id}_receipt.pdf: " + J(C.receipts),
    C.receipts.length === 1 && C.receipts[0].CollectionID === "AY-00770" && C.receipts[0].Filename === "AY-00770_receipt.pdf");

  // Subsets (D6, S-Q6) and old-shape names (Q10).
  await fixture({ extraFiles: [["AY-00770_sg1_front.jpg", "sg1f"], ["AY-00770_sg1_back.jpg", "sg1b"]],
    draftPatch: { subGroups: [{ id: "sg1", name: "Philadelphia", expectedCount: 0 }] } });
  const SG = await page.evaluate(async () => {
    const mock = __sf.setup();
    const d = __sf.draft(mock);
    d.photos.push({ type: "subgroup_obverse", subGroupId: "sg1", filename: "AY-00770_sg1_front.jpg", caption: "" },
      { type: "subgroup_reverse", subGroupId: "sg1", filename: "AY-00770_sg1_back.jpg", caption: "Mine" });
    mock._store.set(setDraftFolder(__sf.ID) + "/set.json", { kind: "json", value: d });
    await finishSetDraft(__sf.ID, { finish: "Various" });
    return __sf.sheetRows(mock, "Photos").filter(r => r.SubGroupID === "sg1").map(r => [r.Filename, r.Label]);
  });
  ok("FS-9d a subset photo's Label is the subset's name when blank; a typed Label is kept: " + J(SG),
    J(SG) === J([["AY-00770_sg1_front.jpg", "Philadelphia"], ["AY-00770_sg1_back.jpg", "Mine"]]));
  await fixture({ oldShape: true });
  const OS = await page.evaluate(async () => {
    const mock = __sf.setup();
    const res = await finishSetDraft(__sf.ID, { finish: "Proof" });
    return { ok: res.ok, files: [...mock._store.keys()].filter(k => /CoinPhotos|CoinReceipts/.test(k)).map(k => k.split("/").pop()).sort(),
      photos: __sf.sheetRows(mock, "Photos").map(r => [r.CollectionID, r.PhotoType, r.Filename]) };
  });
  ok("FS-9e an old-shape draft: set.jpg -> _ogp_front, the whole-set _obverse -> _set_front, _ogp_reverse -> _ogp_back; the coin's own name kept: " + J(OS),
    OS.ok && J(OS.files) === J(["AY-00770-A_obverse.jpg", "AY-00770_ogp_back.jpg", "AY-00770_ogp_front.jpg", "AY-00770_receipt.pdf", "AY-00770_set_front.jpg"]) &&
    OS.photos.some(p => p[1] === "OGP_Obverse" && p[2] === "AY-00770_ogp_front.jpg") && OS.photos.some(p => p[0] === "AY-00770-A" && p[2] === "AY-00770-A_obverse.jpg"));

  // FS-10: receipt names.
  const receiptCase = async (patch, pre, label, pred) => {
    await fixture({ draftPatch: patch });
    const R = await page.evaluate(async (pre) => {
      const mock = __sf.setup();
      const d = __sf.draft(mock);
      const order = receiptSellerDateName(d.vendor, d.purchaseDate);
      if (pre) {
        const src = mock._store.get(setDraftFolder(__sf.ID) + "/" + d.receiptPhoto).value;
        const bytes = pre === "same" ? src : __sf.tagged("other", 333, "application/pdf");
        mock._store.set(writePaths().coinReceipts + "/" + order, { kind: "bytes", value: bytes });
        mock._grids.Receipts[1] = ["RC-00009", "AY-00500", order, 46000];
      }
      const res = await finishSetDraft(__sf.ID, { finish: "Various" });
      return { ok: res.ok, finished: res.finished, warns: res.warns, order,
        receipts: __sf.sheetRows(mock, "Receipts").map(r => [r.ReceiptID, r.CollectionID, r.Filename]),
        files: [...mock._store.keys()].filter(k => /CoinReceipts/.test(k)).map(k => k.split("/").pop()).sort(),
        staging: [...mock._store.keys()].filter(k => k.indexOf(setDraftFolder(__sf.ID) + "/") === 0).map(k => k.split("/").pop()) };
    }, pre);
    ok(label + ": " + J(R), pred(R));
  };
  await receiptCase({ receiptFor: "order" }, null, "FS-10b an order's receipt goes to CoinReceipts under Seller_date_receipt.pdf, its row on the parent",
    R => R.ok && R.finished && J(R.files) === J([R.order]) && J(R.receipts) === J([["RC-00001", "AY-00770", R.order]]));
  await receiptCase({ receiptFor: "order" }, "same", "FS-10c the same document already in CoinReceipts (same bytes): adopted, its ReceiptID reused, no _02",
    R => R.ok && R.finished && J(R.files) === J([R.order]) && R.receipts.some(x => x[0] === "RC-00009" && x[1] === "AY-00770" && x[2] === R.order) &&
      !R.staging.some(f => /receipt/.test(f)));
  await receiptCase({ receiptFor: "order" }, "different", "FS-10d a different file under that name: the receipt becomes _02",
    R => R.ok && R.finished && R.files.length === 2 && R.files.includes(R.order.replace(/\.pdf$/, "_02.pdf")) &&
      R.receipts.some(x => x[1] === "AY-00770" && x[2] === R.order.replace(/\.pdf$/, "_02.pdf")));
  await receiptCase({ receiptFor: "order", vendor: "" }, null, "FS-10e an order with no Seller (Q4): a warning, and the receipt keeps {id}_receipt.pdf",
    R => R.ok && R.finished && J(R.files) === J(["AY-00770_receipt.pdf"]) && R.warns.some(w => /receipt is for an order/.test(w)));
  await receiptCase({ receiptPhoto: "", receiptBinder: true }, null, "FS-10f Binder: a Binder Receipts row on the parent, no file",
    R => R.ok && R.finished && R.files.length === 0 && R.receipts.length === 1 && R.receipts[0][1] === "AY-00770" && /binder/i.test(R.receipts[0][2]));

  // ---------- FS-11: existing rows ----------
  const existing = async (rows, label, pred) => {
    await fixture({ existingRows: rows });
    const E = await page.evaluate(async () => {
      const mock = __sf.setup();
      const res = await finishSetDraft(__sf.ID, { finish: "Various" });
      return { ok: res.ok, reason: res.reason, message: res.message, rows: res.rows, setIdBlankOnRow: res.setIdBlankOnRow,
        p: __sf.rows(mock, "AY-00770").map(x => x.o), a: __sf.rows(mock, "AY-00770-A").map(x => x.o), b: __sf.rows(mock, "AY-00770-B").map(x => x.o),
        research: FAKE_NEEDS_QUEUE.filter(e => e.kind === "set-research" && e.collectionId === "AY-00770").map(e => e.desc).slice(-1)[0] || "" };
    });
    ok(label + ": " + J(E), pred(E));
  };
  const parentRow = { CollectionID: "AY-00770", Denomination: "Multiple", Description: "2015 March of Dimes 3-Coin Set", Year: 2015,
    Category: "Commemorative", Finish: "Various", Status: "Owned" };
  await existing([parentRow], "FS-11a the parent already on All with blank cells: adopted, blanks filled, its blank SetID NOT filled and listed for Copilot",
    E => E.ok && E.p.length === 1 && E.p[0].Cost === 45 && E.p[0].SetID === "" && E.setIdBlankOnRow === 3 && E.rows[0].adopted &&
      /SetID S-2015-CM-01 is blank on All row 3/.test(E.research) && E.a.length === 1 && E.a[0].SetID === "S-2015-CM-01");
  await existing([Object.assign({}, parentRow, { Cost: 99 })], "FS-11b the parent on All with a different Cost: refused naming Cost; no coin row written",
    E => !E.ok && /Cost/.test(E.message || "") && E.p.length === 1 && E.p[0].Cost === 99 && E.a.length === 0 && E.b.length === 0);
  await existing([{ CollectionID: "AY-00770-A", Denomination: "$1", Description: "Something else", Year: 1999 }],
    "FS-11c a stranger's row under a coin's id: refused naming the field; the parent kept, nothing after it",
    E => !E.ok && /Description|Year/.test(E.message || "") && E.p.length === 1 && E.a.length === 1 && E.a[0].Description === "Something else" && E.b.length === 0);
  await existing([Object.assign({}, parentRow, { SetID: "S-1999-XX-01" })], "FS-11d a different SetID on the parent's existing row: refused",
    E => !E.ok && /SetID/.test(E.message || "") && E.a.length === 0);

  // ---------- FS-12: a stop, then Finish again ----------
  await fixture({});
  const F12 = await page.evaluate(async () => {
    const mock = __sf.setup();
    const id = __sf.ID;
    // The 5th All PATCH fails once (mid coin -A).
    let n = 0;
    const orig = mock.patchWorkbookRanges;
    mock.patchWorkbookRanges = (wb, sheet, edits) => (sheet === "All" && ++n === 5) ? Promise.reject(new Error("injected")) : orig(wb, sheet, edits);
    const first = await finishSetDraft(id, { finish: "Various" });
    const card = __sf.draft(mock);
    const second = await finishSetDraft(id, { finish: "Various" });
    const third = await finishSetDraft(id, { finish: "Various" });
    return { first: { ok: first.ok, stoppedAt: first.stoppedAt }, progress: card.finishProgress, second: second.ok, third: third.ok,
      counts: [id, id + "-A", id + "-B"].map(x => __sf.rows(mock, x).length), links: [id + "-A", id + "-B"].map(x => __sf.rows(mock, x)[0].o.OriginSetID),
      photos: __sf.sheetRows(mock, "Photos").length, receipts: __sf.sheetRows(mock, "Receipts").length, final: __sf.draft(mock).filesMovedOnPromotion };
  });
  ok("FS-12 a stop mid-Finish keeps what landed recorded; Finish again ends complete with one row per id; a third writes nothing twice: " + J(F12),
    !F12.first.ok && F12.first.stoppedAt && F12.progress && F12.progress.rows["AY-00770"] === 3 && F12.second && F12.third &&
    J(F12.counts) === J([1, 1, 1]) && J(F12.links) === J(["AY-00770", "AY-00770"]) && F12.photos === 5 && F12.receipts === 1 && F12.final === true);

  // ---------- FS-13: double tap ----------
  await fixture({});
  const F13 = await page.evaluate(async () => {
    const mock = __sf.setup();
    const [a, b] = await Promise.all([finishSetDraft(__sf.ID, { finish: "Various" }), finishSetDraft(__sf.ID, { finish: "Various" })]);
    return { a: a.ok, b: b.ok, coalesced: !!b.coalesced, counts: ["AY-00770", "AY-00770-A", "AY-00770-B"].map(x => __sf.rows(mock, x).length),
      photos: __sf.sheetRows(mock, "Photos").length };
  });
  ok("FS-13 a double tap joins the first Finish: one row per id, one set of Photos rows: " + J(F13),
    F13.a && F13.b && F13.coalesced && J(F13.counts) === J([1, 1, 1]) && F13.photos === 5);

  // ---------- FS-14: keys written, no read shows them yet ----------
  await fixture({});
  const F14 = await page.evaluate(async () => {
    const mock = __sf.setup();
    // Reads of All see the sheet as it was before Finish (Graph's lag).
    const stale = mock._grids.All.map(r => (r || []).slice());
    let lag = true;
    const wrapped = new Proxy(mock, { get(t, k) {
      const v = t[k];
      if (typeof v !== "function" || !/^read/.test(String(k))) return typeof v === "function" ? v.bind(t) : v;
      return (...a) => {
        if (!lag) return v.apply(t, a);
        const live = t._grids.All.map(r => r);
        t._grids.All.length = 0; stale.forEach(r => t._grids.All.push(r.slice()));
        try { return v.apply(t, a); } finally { t._grids.All.length = 0; live.forEach(r => t._grids.All.push(r)); }
      };
    } });
    __setGraphClientForTest(wrapped);
    const first = await finishSetDraft(__sf.ID, { finish: "Various" });
    const again = await finishSetDraft(__sf.ID, { finish: "Various" });
    const whileLag = __sf.rows(mock, "AY-00770").length;
    lag = false;
    const after = await finishSetDraft(__sf.ID, { finish: "Various" });
    return { first: { ok: first.ok, msg: first.message }, again: { ok: again.ok, msg: again.message }, whileLag, after: after.ok,
      counts: ["AY-00770", "AY-00770-A", "AY-00770-B"].map(x => __sf.rows(mock, x).length) };
  });
  ok("FS-14 a key write no read shows yet stops with \"not showing yet\"; Finish again while it lags claims no second row; later it completes: " + J(F14),
    !F14.first.ok && /isn't showing them yet/i.test(F14.first.msg || "") && /Tap Add set to collection again/.test(F14.first.msg || "") && !F14.again.ok && F14.whileLag === 1 && F14.after && J(F14.counts) === J([1, 1, 1]));

  // ---------- FS-15: not tracked ----------
  await fixture({ notTracked: true, extraFiles: [["AY-00770_sg1_front.jpg", "sg1f"]],
    draftPatch: { subGroups: [{ id: "sg1", name: "Denver", expectedCount: 0 }] } });
  const F15 = await page.evaluate(async () => {
    const mock = __sf.setup();
    const d = __sf.draft(mock);
    d.photos.push({ type: "subgroup_obverse", subGroupId: "sg1", filename: "AY-00770_sg1_front.jpg", caption: "" });
    mock._store.set(setDraftFolder(__sf.ID) + "/set.json", { kind: "json", value: d });
    const res = await finishSetDraft(__sf.ID, { finish: "Proof" });
    return { ok: res.ok, all: __sf.sheetRows(mock, "All").map(r => r.CollectionID), finish: __sf.rows(mock, "AY-00770")[0].o.Finish,
      sg: __sf.sheetRows(mock, "Photos").filter(r => r.SubGroupID === "sg1").map(r => [r.CollectionID, r.Label]) };
  });
  ok("FS-15 a not-tracked Set writes the parent only, with its subset photo's row: " + J(F15),
    F15.ok && J(F15.all) === J(["AY-00001", "AY-00770"]) && F15.finish === "Proof" && J(F15.sg) === J([["AY-00770", "Denver"]]));

  // ---------- FS-16: the launch rule ----------
  await fixture({});
  const F16 = await page.evaluate(async () => {
    const S = SET_STATUS;
    const pure = [
      setPromotionUnfinished({ status: S.COMPLETE, finishProgress: { rows: { a: 3 } }, allRowWritten: false }),
      setPromotionUnfinished({ status: S.PROMOTED, allRowWritten: true, filesMovedOnPromotion: false }),
      setPromotionUnfinished({ status: S.PROMOTED, filesMovedOnPromotion: false }),
      setPromotionUnfinished({ status: S.COMPLETE, allRowWritten: true }),
      setPromotionUnfinished({ status: S.PROMOTED, allRowWritten: true, filesMovedOnPromotion: true })
    ];
    // A half-written Set at launch: untouched.
    const mock = __sf.setup();
    const d = __sf.draft(mock);
    d.finishProgress = { rows: { "AY-00770": 3 }, linked: {}, flagged: {} };
    mock._store.set(setDraftFolder(__sf.ID) + "/set.json", { kind: "json", value: d });
    window.__sfLog.length = 0;
    await processPromotedSetDrafts();
    const half = window.__sfLog.length;
    // A Promoted Set (finished by the app) whose files did not move: moved at launch, no All write.
    d.allRowWritten = true; d.status = S.PROMOTED; d.finishedByApp = true; d.finish = "Various";
    mock._store.set(setDraftFolder(__sf.ID) + "/set.json", { kind: "json", value: d });
    await processPromotedSetDrafts();
    return { pure, half, moves: window.__sfLog.filter(x => x.kind === "move").length,
      allWrites: window.__sfLog.filter(x => x.kind === "patch" && x.sheet === "All").length, done: __sf.draft(mock).filesMovedOnPromotion };
  });
  ok("FS-16a the rule: half-written no; Promoted with files not moved (app-finished or old) yes; finished no: " + J(F16.pure),
    J(F16.pure) === J([false, true, true, true, false]));
  ok("FS-16b at launch a half-written Set is not touched; a Promoted one has its files moved and All is never written: " + J(F16),
    F16.half === 0 && F16.moves === 7 && F16.allWrites === 0 && F16.done === true);

  // ---------- FS-17: Reject ----------
  const reject = async (fx, prep, label, pred) => {
    await fixture(fx);
    const R = await page.evaluate(async (prep) => {
      const mock = __sf.setup();
      const id = __sf.ID;
      if (prep === "progress") { const d = __sf.draft(mock); d.finishProgress = { rows: { [id]: 3 } }; mock._store.set(setDraftFolder(id) + "/set.json", { kind: "json", value: d }); }
      if (prep === "keys") allRowKeysSentThisSession.add(id + "-B");
      if (prep === "readfail") { const o = mock.readTableColumn; mock.readTableColumn = () => Promise.reject(new Error("offline")); mock.readWorkbookColumn = mock.readTableColumn; }
      const res = await rejectStagedSetNow(id);
      if (prep === "keys") allRowKeysSentThisSession.delete(id + "-B");
      return { ok: res.ok, message: res.message || "", left: [...mock._store.keys()].filter(k => k.indexOf(setDraftFolder(id) + "/") === 0).length };
    }, prep);
    ok(label + ": " + J(R), pred(R));
  };
  await reject({}, "progress", "FS-17a Reject refused when set.json names a Finish row; nothing deleted", R => !R.ok && /from Add set to collection/.test(R.message) && R.left === 8);
  await reject({ existingRows: [{ CollectionID: "AY-00770-A", Denomination: "$1" }] }, null, "FS-17b Reject refused when a coin is on All; nothing deleted",
    R => !R.ok && /AY-00770-A is on the All sheet/.test(R.message) && R.left === 8);
  await reject({}, "keys", "FS-17c Reject refused when this session sent a coin's keys", R => !R.ok && /AY-00770-B's row was written/.test(R.message) && R.left === 8);
  await reject({}, "readfail", "FS-17d Reject refused when All cannot be read", R => !R.ok && /Couldn't check the All sheet/.test(R.message) && R.left === 8);
  await reject({}, null, "FS-17e Reject on a Set not on All deletes its Staging folder", R => R.ok && R.left === 0);
  await fixture({});
  const RJ = await page.evaluate(async () => {
    __sf.setup();
    rejectStagedSet(__sf.ID);
    return { title: document.getElementById("writeGuardTitle").textContent,
      btns: [...document.querySelectorAll("#writeGuardBtns button")].map(b => b.textContent) };
  });
  ok("FS-17f Reject asks first (Cancel / Reject): " + J(RJ), /Reject AY-00770\?/.test(RJ.title) && J(RJ.btns) === J(["Cancel", "Reject"]));
  await page.evaluate(() => { document.getElementById("writeGuardOverlay").classList.add("hidden"); });

  // ---------- FS-18: the research entry ----------
  const research = async (fx, label, pred) => {
    await fixture(fx);
    const R = await page.evaluate(async () => {
      const mock = __sf.setup();
      const before = FAKE_NEEDS_QUEUE.length;
      const res = await finishSetDraft(__sf.ID, { finish: "Various" });
      const again = await finishSetDraft(__sf.ID, { finish: "Various" });
      const mine = FAKE_NEEDS_QUEUE.slice(before).filter(e => e.kind === "set-research");
      return { ok: res.ok && again.ok, n: mine.length, desc: mine.map(e => e.desc).join(" | "), research: res.research || [] };
    });
    ok(label + ": " + J(R), pred(R));
  };
  await research({}, "FS-18a a blank GSID on the matched DB_Sets row: one entry, never twice", R => R.ok && R.n === 1 && /GSID missing on DB_Sets S-2015-CM-01/.test(R.desc));
  await research({ gsid: "G-123" }, "FS-18b nothing open: no entry", R => R.ok && R.n === 0);
  await research({ gsid: "G-123", draftPatch: { setId: "15C3", dbSetsMatch: null } },
    "FS-18c no SetID (a product code is never a SetID) and an unmatched product code: one entry naming both",
    R => R.ok && R.n === 1 && /no SetID written/.test(R.desc) && /product code 15C3 is on no DB_Sets row/.test(R.desc));
  // (TEST 2 F-17) A draft saved with no GSID and the "pending" line takes the
  // DB_Sets row's GSID at Add set to collection; no research entry.
  const PENDING = await page.evaluate(() => SET_GSID_PENDING_LINE);
  await fixture({ gsid: "G-123", draftPatch: { gsid: "", researchNote: PENDING } });
  const GS = await page.evaluate(async () => {
    const mock = __sf.setup();
    const before = FAKE_NEEDS_QUEUE.length;
    const res = await finishSetDraft(__sf.ID, { finish: "Various" });
    const d = mock._store.get(setDraftFolder(__sf.ID) + "/set.json").value;
    return { ok: res.ok, gsid: d.gsid, note: d.researchNote, n: FAKE_NEEDS_QUEUE.slice(before).filter(e => e.kind === "set-research").length };
  });
  ok("FS-18d (TEST 2 F-17) a draft with no GSID takes the DB_Sets row's GSID into set.json and drops the pending line; no research entry: " + J(GS),
    GS.ok && GS.gsid === "G-123" && GS.note.indexOf(PENDING) === -1 && GS.n === 0);
  await fixture({ gsid: "G-123", draftPatch: { setId: "15C3", dbSetsMatch: null } });
  const NS = await page.evaluate(async () => {
    const mock = __sf.setup();
    await finishSetDraft(__sf.ID, { finish: "Various" });
    return ["AY-00770", "AY-00770-A", "AY-00770-B"].map(x => __sf.rows(mock, x)[0].o.SetID);
  });
  ok("FS-3c a product code is never written as SetID: " + J(NS), J(NS) === J(["", "", ""]));

  // ---------- FS-19: the Docket card; Done opens the Finish screen ----------
  await fixture({});
  const D = await page.evaluate(async () => {
    const mock = __sf.setup();
    const id = __sf.ID;
    FAKE_NEEDS_QUEUE.length = 0; // earlier Finishes' research notes name this Set too
    await renderNeedsAttentionHub();
    const find = (sel) => [...document.querySelectorAll(sel + " .wish-item")].find(r => r.textContent.indexOf("2015 March of Dimes") !== -1);
    const row = find("#docketStagingContainer");
    const out = { inStaging: !!row, inResearch: !!find("#docketResearchContainer"),
      btns: row ? [...row.querySelectorAll("button")].map(b => b.textContent) : [], note: row ? row.textContent : "" };
    // Half-finished.
    const d = __sf.draft(mock);
    d.finishProgress = { rows: { [id]: 3 }, linked: {}, flagged: {} };
    mock._store.set(setDraftFolder(id) + "/set.json", { kind: "json", value: d });
    await renderNeedsAttentionHub();
    const row2 = find("#docketStagingContainer");
    out.half = row2 ? row2.textContent : ""; out.halfBtns = row2 ? [...row2.querySelectorAll("button")].map(b => b.textContent) : [];
    // Finish set opens the screen.
    [...row2.querySelectorAll("button")].find(b => b.textContent === "Add set to collection").click();
    const end = Date.now() + 5000;
    while (Date.now() < end && document.querySelector(".view.active").id !== "view-setfinish") await new Promise(r => setTimeout(r, 20));
    out.opened = document.querySelector(".view.active").id;
    navigateNow("dashboard");
    return out;
  });
  // (TEST 2 F-18) The action is "Add set to collection".
  ok("FS-19a a ready Set is in Staging with Add set to collection, Edit and Reject, and not in Research: " + J(D),
    D.inStaging && !D.inResearch && J(D.btns) === J(["Add set to collection", "Edit", "Reject"]) && /Ready to add to the collection · 2 coins/.test(D.note));
  ok("FS-19b a half-added Set says how far it got and offers Add set to collection only, which opens its screen: " + J({ h: D.half, b: D.halfBtns, o: D.opened }),
    /Stopped after 1 of 3 rows — Add set to collection carries on/.test(D.half) && J(D.halfBtns) === J(["Add set to collection"]) && D.opened === "view-setfinish");
}, module);
