// Failure injection (B6, Build 2) for the set build, Stage 1 (backlog (cf)):
// Save coin on Add Coin's form in its "coin of a Set" mode. The coin's
// photo (the circle crop and its kept original) goes to Staging/{parent}/,
// then the Set's set.json is read and written with the coin in `children`.
// Every write request in turn fails, or lands with its answer lost; then
// Save coin again while the form still holds the coin. See tests/fi_lib.js.
// (verify_fi_add_set covers Add Set's start; Finish set, Stage 2, gets its
// own sweep.)

const { defineSuite } = require("./harness");
const { sweepFlow, assertKnown } = require("./fi_lib");

const FLOW = () => {
  const tagged = (tag, size) => {
    const a = new Uint8Array(size); for (let i = 0; i < size; i++) a[i] = (tag.charCodeAt(i % tag.length) * 5 + i) & 255;
    const b = new Blob([a], { type: "image/jpeg" }); b.__fiTag = tag; return b;
  };
  window.__flow = {
    sheets: ["All"],
    jsonDropKeys: ["createdDate", "updatedDate", "lastSaved", "savedAt", "updatedAt", "modifiedDate", "startedDate", "dateStarted", "firstWriteToken", "valueDate"],
    async setup() {
      const mock = createMockGraphClient({
        workbookColumns: { "All::CollectionID": ["AY-00500"] },
        sheets: { All: [["CollectionID", "Description"], ["AY-00500", "A coin"]] }
      });
      __setGraphClientForTest(mock);
      __setAddCoinWriteEnabledForTest(true);
      __setDocketWriteEnabledForTest(false);
      __resetAllHeaderMapForTest(); __resetSheetHeaderMapsForTest();
      __setSetCompositionForTest([]);
      __setLiveDbCoinsForTest([]);
      if (!window.__fiToastHooked) {
        window.__fiToastHooked = true;
        const orig = window.showToast;
        window.showToast = function (msg, ...rest) { window.__fiToasts = (window.__fiToasts || []).concat([String(msg)]); return orig.call(this, msg, ...rest); };
      }
      window.__fiToasts = [];
      // A Set draft already in Staging (Step 1 done), nothing captured yet.
      const draft = buildSetDraft("AY-00501", { setName: "2015 Test Set", trackIndividually: true, year: 2015, expectedChildCount: 2, subGroups: [] });
      mock._store.set(setDraftPath("AY-00501"), { kind: "json", value: JSON.parse(JSON.stringify(draft)) });
      currentSetDraft = JSON.parse(JSON.stringify(draft));
      await openSetChildForm(currentSetDraft, {});
      document.getElementById("denomination").value = "10C";
      document.getElementById("year").value = "2015";
      document.getElementById("description").value = "Roosevelt Dime";
      document.getElementById("finish").value = "Proof";
      const crop = tagged("obvcrop", 700), raw = tagged("obvraw", 900);
      addGalleryEntry(ADDCOIN_GALLERY_ID, { type: "obverse", blob: crop, url: URL.createObjectURL(crop), rawUrl: URL.createObjectURL(raw), caption: "" });
      return mock;
    },
    async run() {
      window.__fiToasts = [];
      await saveSetChildCoin();
      const text = (window.__fiToasts || []).join(" / ");
      window.__fiLastSaid = /^Saved AY-00501-A /.test(text) ? "saved" : "failed";
      return { said: window.__fiLastSaid, text };
    },
    // Save coin again, while the form still holds the coin (a save that
    // failed keeps it there).
    async retry() {
      if (window.__fiLastSaid === "failed" && setChildCtx) await this.run();
    },
    // C1: the obverse crop is still on the form, or landed.
    async picksLost(mock) {
      const held = new Set(galleryFor(ADDCOIN_GALLERY_ID).map(e => e.blob).filter(Boolean).map(b => b.__fiTag));
      const landed = new Set();
      for (const [, e] of mock._store.entries()) if (e && e.value && e.value.__fiTag) landed.add(e.value.__fiTag);
      return ["obvcrop"].filter(t => !held.has(t) && !landed.has(t)).map(t => "the " + t + " pick is neither on the form nor saved");
    }
  };
};

// (Set build Stage 2, R1-a) A second flow: Remove the last coin of a Set
// draft. set.json is written first (the coin taken off), THEN that coin's
// files are deleted from Staging/{parent}/ (only files set.json no longer
// names). Every write request in turn fails, or lands with its answer lost;
// then Ray's next step: Remove again while the coin is still in the draft.
// A delete that fails leaves its file (plan 4.7: harmless, nothing retried)
// and the toast must name it; the retry then stands for Ray deleting that
// named file by hand, so a leftover the toast did NOT name stays a C5
// violation.
const REMOVE_FLOW = () => {
  const P = "AY-00501";
  const tagged = (tag, size) => {
    const a = new Uint8Array(size); for (let i = 0; i < size; i++) a[i] = (tag.charCodeAt(i % tag.length) * 7 + i) & 255;
    const b = new Blob([a], { type: "image/jpeg" }); b.__fiTag = tag; return b;
  };
  const FILES = [[P + "-A_obverse_cropped.jpg", "acrop"], [P + "-B_obverse_cropped.jpg", "bcrop"], [P + "-B_obverse_original.jpg", "braw"]];
  window.__flow = {
    sheets: ["All"],
    jsonDropKeys: ["createdDate", "updatedDate", "lastSaved", "savedAt", "updatedAt", "modifiedDate", "startedDate", "dateStarted", "firstWriteToken", "valueDate"],
    async setup() {
      const mock = createMockGraphClient({ workbookColumns: { "All::CollectionID": ["AY-00500"] },
        sheets: { All: [["CollectionID", "Description"], ["AY-00500", "A coin"]] } });
      __setGraphClientForTest(mock);
      __setAddCoinWriteEnabledForTest(true); __setDocketWriteEnabledForTest(false);
      __resetAllHeaderMapForTest(); __resetSheetHeaderMapsForTest();
      if (!window.__fiToastHooked) {
        window.__fiToastHooked = true;
        const orig = window.showToast;
        window.showToast = function (msg, ...rest) { window.__fiToasts = (window.__fiToasts || []).concat([String(msg)]); return orig.call(this, msg, ...rest); };
      }
      window.__fiToasts = [];
      const draft = buildSetDraft(P, { setName: "2015 Test Set", trackIndividually: true, year: 2015, expectedChildCount: 2, subGroups: [] });
      draft.children = [
        { collectionID: P + "-A", originSetId: P, denom: "10C", year: "2015", photos: [{ type: "obverse", filename: P + "-A_obverse_cropped.jpg", caption: "" }] },
        { collectionID: P + "-B", originSetId: P, denom: "10C", year: "2015", photos: [
          { type: "obverse", filename: P + "-B_obverse_cropped.jpg", caption: "" }, { type: "obverse", filename: P + "-B_obverse_original.jpg", caption: "original" }] }
      ];
      mock._store.set(setDraftPath(P), { kind: "json", value: JSON.parse(JSON.stringify(draft)) });
      FILES.forEach(([n, t]) => mock._store.set(setDraftFolder(P) + "/" + n, { kind: "bytes", value: tagged(t, 300 + n.length) }));
      currentSetDraft = JSON.parse(JSON.stringify(draft));
      return mock;
    },
    async run() {
      window.__fiToasts = [];
      await removeLastSetChild(P + "-B");
      const text = (window.__fiToasts || []).join(" / ");
      window.__fiLastText = text;
      return { said: /^Removed AY-00501-B from the draft\. Its photos were deleted from Staging\.$/.test(text) ? "saved" : "failed", text };
    },
    async retry() {
      // Ray's next step: the screen still shows -B, so he taps Remove again.
      if (currentSetDraft && currentSetDraft.children.some(c => c.collectionID === P + "-B")) await this.run();
      // A file the toast said it could not delete: Ray deletes it by hand.
      const text = window.__fiLastText || "";
      for (const [n] of FILES.slice(1)) {
        if (text.indexOf("could not be deleted") !== -1 && text.indexOf(n) !== -1) {
          await graph().deleteItem(setDraftFolder(P) + "/" + n).catch(() => {});
        }
      }
    },
    async picksLost(mock) {
      const lost = [];
      const d = mock._store.get(setDraftPath(P)).value;
      const has = (n) => mock._store.has(setDraftFolder(P) + "/" + n);
      if (!has(P + "-A_obverse_cropped.jpg")) lost.push("coin -A's photo was deleted");
      if (d.children.some(c => c.collectionID === P + "-B")) {
        FILES.slice(1).forEach(([n]) => { if (!has(n)) lost.push(n + " was deleted while -B is still in the draft"); });
      } else {
        const text = window.__fiLastText || "";
        // Still shown on the screen: Remove again finishes it (C5 checks that).
        const stillShown = currentSetDraft && currentSetDraft.children.some(c => c.collectionID === P + "-B");
        FILES.slice(1).forEach(([n]) => { if (has(n) && !stillShown && !(text.indexOf("could not be deleted") !== -1 && text.indexOf(n) !== -1)) lost.push(n + " was left in Staging and the toast did not say so"); });
      }
      return lost;
    }
  };
};

// Violations the sweep finds today, each tagged with its review finding.
// The list only shrinks: a build that fixes one deletes its line.
const KNOWN = [];
const KNOWN_REMOVE = [];

module.exports = defineSuite("fi-set-child", async ({ check, selfCheck, openApp, appReady, PHONE }) => {
  const ok = check; selfCheck(ok);
  const page = await openApp(PHONE);
  const r = await sweepFlow(page, appReady, FLOW, {});
  ok("clean run: saved, no violations, the retry changes nothing", r.cleanProblems.length === 0, r.cleanProblems);
  ok("the flow makes write requests to sweep (" + r.K + ": " + r.calls.join(" | ") + ")", r.K >= 3, r.calls);
  assertKnown(ok, "fi-set-child", r, KNOWN);
  const r2 = await sweepFlow(page, appReady, REMOVE_FLOW, {});
  ok("Remove last coin: clean run removed, no violations, the retry changes nothing", r2.cleanProblems.length === 0, r2.cleanProblems);
  ok("Remove last coin: the flow makes write requests to sweep (" + r2.K + ": " + r2.calls.join(" | ") + ")", r2.K >= 3, r2.calls);
  assertKnown(ok, "fi-set-child (Remove last coin)", r2, KNOWN_REMOVE);
}, module);
