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

// Violations the sweep finds today, each tagged with its review finding.
// The list only shrinks: a build that fixes one deletes its line.
const KNOWN = [];

module.exports = defineSuite("fi-set-child", async ({ check, selfCheck, openApp, appReady, PHONE }) => {
  const ok = check; selfCheck(ok);
  const page = await openApp(PHONE);
  const r = await sweepFlow(page, appReady, FLOW, {});
  ok("clean run: saved, no violations, the retry changes nothing", r.cleanProblems.length === 0, r.cleanProblems);
  ok("the flow makes write requests to sweep (" + r.K + ": " + r.calls.join(" | ") + ")", r.K >= 3, r.calls);
  assertKnown(ok, "fi-set-child", r, KNOWN);
}, module);
