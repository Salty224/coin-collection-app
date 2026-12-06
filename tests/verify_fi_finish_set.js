// Failure injection (B6, Build 2) for Finish set (set build, Stage 2;
// docs/SET_BUILD_PLAN_2026-11.md Revision 4, 4.2 and 4.10). Two flows, each
// swept: every write request in turn fails, or lands with its answer lost;
// then Finish set again and a relaunch (the launch retry). See tests/fi_lib.js.
//   1. a tracked Set with 2 coins (-A with a CoinID, -B without), its Set
//      photos, the coins' photos (a crop with its kept original) and a receipt;
//   2. a not-tracked Set (the parent only) with its photos and the receipt.
// Fixture: tests/set_finish_flow.js. The violations the sweep looks for (on
// top of fi_lib's C1-C5): a coin on All linked to nothing or to another
// parent, and Promoted / filesMovedOnPromotion set while a row or file is
// still missing.

const { defineSuite } = require("./harness");
const { sweepFlow, assertKnown } = require("./fi_lib");
const { ALL_HEADERS, SET_FINISH_FIXTURE } = require("./set_finish_flow");

const FLOW = ({ ALL_HEADERS, opts, fixtureSrc }) => {
  (0, eval)("(" + fixtureSrc + ")")({ ALL_HEADERS, opts });
  const id = window.__sf.ID;
  window.__flow = {
    sheets: ["All", "Photos", "Receipts"],
    // Time stamps, the Docket entry's random id, and finishProgress (sheet row
    // numbers: a request that failed leaves its claimed row unused in this
    // session, so the retry's rows can sit lower; verify_set_finish FS-8
    // checks the record itself).
    jsonDropKeys: ["promotedDate", "createdDate", "updatedDate", "lastSaved", "savedAt", "updatedAt", "modifiedDate", "researchEntryId", "finishProgress"],
    async setup() { return window.__sf.setup(); },
    async run() {
      const res = await finishSetDraft(id, { finish: "Various" });
      const text = (window.__fiToasts || []).join(" / ") + " " + (res.message || "");
      return { said: res.ok && res.finished ? "saved" : "failed", text };
    },
    // Ray's next step: Finish set again while the Set is not finished, then a
    // relaunch (the launch retry of a Promoted Set's files).
    async retry() {
      const d = await readSetDraft(id).catch(() => null);
      if (d && !(d.allRowWritten && d.filesMovedOnPromotion)) await finishSetDraft(id, { finish: "Various" });
      await processPromotedSetDrafts();
    },
    async picksLost(mock) {
      const lost = [];
      const P = writePaths(), folder = setDraftFolder(id);
      const tagsIn = (prefix) => new Set([...mock._store.entries()].filter(([k]) => k.indexOf(prefix + "/") === 0)
        .map(([, e]) => e && e.value && e.value.__fiTag).filter(Boolean));
      const here = new Set([...tagsIn(folder), ...tagsIn(P.coinPhotos), ...tagsIn(P.coinReceipts)]);
      window.__sf.FILES.forEach(([n, t]) => { if (!here.has(t)) lost.push(n + " is in neither Staging nor its final folder"); });
      // Every coin on All is linked to this parent, or not linked at all yet
      // (a stop before its link); never to anything else.
      const all = window.__fi.rowsOf(mock, "All");
      all.filter(r => /-[A-Z]$/.test(String(r.CollectionID || ""))).forEach(r => {
        if (r.OriginSetID && r.OriginSetID !== id) lost.push(r.CollectionID + " is linked to " + r.OriginSetID);
      });
      // Promoted / files-moved are never set early.
      const d = mock._store.get(folder + "/set.json");
      const draft = d && d.value;
      if (draft && (draft.allRowWritten || draft.status === SET_STATUS.PROMOTED)) {
        const want = [id].concat((draft.children || []).map(c => c.collectionID));
        want.forEach(x => { if (!all.some(r => r.CollectionID === x)) lost.push("set.json says finished, but " + x + " has no All row"); });
        (draft.children || []).forEach(c => { const r = all.find(x => x.CollectionID === c.collectionID); if (r && r.OriginSetID !== id) lost.push("set.json says finished, but " + c.collectionID + " is not linked"); });
      }
      if (draft && draft.filesMovedOnPromotion) {
        window.__sf.FILES.forEach(([n]) => { if (mock._store.has(folder + "/" + n)) lost.push("filesMovedOnPromotion is set, but " + n + " is still in Staging"); });
      }
      return lost;
    }
  };
};

// Violations the sweep finds today, each tagged with its review finding.
// Finish set starts at [] (Ray, 6 Dec 2026: it is built on Promote's core,
// whose fi_promote / fi_force_add lists are [] since Build 5). The list only
// shrinks: a build that fixes one deletes its line.
const KNOWN_TRACKED = [];
const KNOWN_NOT_TRACKED = [];

module.exports = defineSuite("fi-finish-set", async ({ check, selfCheck, openApp, appReady, PHONE }) => {
  const ok = check; selfCheck(ok);
  const page = await openApp(PHONE);
  const fixtureSrc = SET_FINISH_FIXTURE.toString();
  const r1 = await sweepFlow(page, appReady, FLOW, { flowArg: { ALL_HEADERS, opts: {}, fixtureSrc } });
  ok("tracked Set: clean run finishes, no violations, the retry changes nothing", r1.cleanProblems.length === 0, r1.cleanProblems);
  ok("tracked Set: the flow makes write requests to sweep (" + r1.K + ")", r1.K >= 20, r1.calls);
  assertKnown(ok, "fi-finish-set (tracked)", r1, KNOWN_TRACKED);
  const r2 = await sweepFlow(page, appReady, FLOW, { flowArg: { ALL_HEADERS, fixtureSrc,
    opts: { notTracked: true } } });
  ok("not-tracked Set: clean run finishes, no violations, the retry changes nothing", r2.cleanProblems.length === 0, r2.cleanProblems);
  ok("not-tracked Set: the flow makes write requests to sweep (" + r2.K + ")", r2.K >= 8, r2.calls);
  assertKnown(ok, "fi-finish-set (not tracked)", r2, KNOWN_NOT_TRACKED);
}, module);
