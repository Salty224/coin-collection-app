// Docket: per-row "Handed Off" / "Research" tag inside the Research
// section — live-testing item 4 of Ray's 4-item batch (Staging vs.
// Awaiting Copilot Research read as nearly identical; Ray's latitude was
// to either rename the section or visually distinguish row kinds — this
// is the latter). See CLAUDE.md "Docket: Research row tags".

const { defineSuite } = require("./harness");

module.exports = defineSuite("docket-row-tags", async ({ ok, openApp, PHONE }) => {
  const page = await openApp(PHONE);

  await page.evaluate(() => {
    window.DRAFT = (o) => Object.assign({
      type: "coin", version: 1, status: "Draft — awaiting review",
      denom: "1C", year: "1909", mint: "S", variety: "", description: "Test Coin",
      photos: [], createdDate: new Date().toISOString()
    }, o);
  });

  // ---------- A. Section is still just three, not four (no split) ----------
  const A = await page.evaluate(() => {
    navigate('needsdbcoins');
    const headers = [...document.querySelectorAll('#view-needsdbcoins .accordion-header')];
    // The count is digits, or "?" when the Docket queue couldn't be read.
    return headers.map(h => h.querySelector('span').textContent.replace(/\s+(\d+|\?)$/, '').trim());
  });
  ok(JSON.stringify(A) === JSON.stringify(["Staging", "Awaiting Copilot Research", "Other / Requires Photos", "Check files and rows", "About"]),
    "A1 still three work sections (plus Build 4's read-only Check files and rows, and the (ao) About diagnostics) — the distinction is a per-row tag, not a section rename/split: " + A.join(" | "));

  // ---------- B. A real Docket queue entry (genuine no-match) tags "Research" ----------
  const B = await page.evaluate(async () => {
    // FAKE_NEEDS_QUEUE ships empty (the real durable queue supersedes it as
    // a fallback — see CLAUDE.md "Docket research queue"), so this test
    // seeds its own queue entry the same way a real no-DB_Coins-match save
    // would, via appendDocketEntry() (docketWriteEnabled() is off by
    // default, so this lands in FAKE_NEEDS_QUEUE exactly like a genuine
    // flag-off entry would).
    await appendDocketEntry({ denom: "25C", year: "1932", mint: "D", desc: "Washington" });
    await renderNeedsAttentionHub();
    await new Promise(r => setTimeout(r, 200));
    const rows = [...document.querySelectorAll('#docketResearchContainer .wish-item')];
    const queueRow = rows.find(r => /1932/.test(r.textContent));
    return {
      found: !!queueRow,
      tagText: queueRow && queueRow.querySelector('.docket-tag') && queueRow.querySelector('.docket-tag').textContent,
      tagClass: queueRow && queueRow.querySelector('.docket-tag') && queueRow.querySelector('.docket-tag').className
    };
  });
  ok(B.found, "B0 sanity: a seeded Docket queue row renders in Research");
  ok(B.tagText === "Research", "B1 a real Docket queue entry is tagged \"Research\"");
  ok(/docket-tag-research/.test(B.tagClass || ""), "B2 ... with the research-specific tag class");

  // ---------- C. A coin draft marked ready (handed off) tags "Handed Off" ----------
  const C = await page.evaluate(async () => {
    const mock = createMockGraphClient({});
    __setGraphClientForTest(mock);
    __setAddCoinWriteEnabledForTest(true);
    const base = writePaths().stagingBase;
    await mock.uploadJson(base + "/AY-04001/coin.json",
      DRAFT({ collectionID: "AY-04001", description: "Handed Off Cent", status: "Ready for reconciliation" }));
    await renderNeedsAttentionHub();
    await new Promise(r => setTimeout(r, 250));
    const row = [...document.querySelectorAll('#docketResearchContainer .wish-item')]
      .find(r => /AY-04001/.test(r.textContent));
    const res = {
      found: !!row,
      tagText: row && row.querySelector('.docket-tag') && row.querySelector('.docket-tag').textContent,
      tagClass: row && row.querySelector('.docket-tag') && row.querySelector('.docket-tag').className
    };
    __setAddCoinWriteEnabledForTest(null); __setGraphClientForTest(null);
    return res;
  });
  ok(C.found, "C0 sanity: the handed-off draft renders in Research");
  ok(C.tagText === "Handed Off", "C1 a coin draft marked ready is tagged \"Handed Off\"");
  ok(/docket-tag-handoff/.test(C.tagClass || ""), "C2 ... with the handoff-specific tag class");

  // ---------- D. A ready Set (SET_STATUS.COMPLETE) is in Staging now ----------
  // Set build Stage 2 (Revision 4, 4.2 "Docket"): a Set marked ready waits in
  // Staging with Finish set / Edit / Reject; it is no longer a bare
  // "Handed Off" row in Research (the app finishes it itself).
  const D = await page.evaluate(async () => {
    const mock = createMockGraphClient({});
    __setGraphClientForTest(mock);
    const base = writePaths().stagingBase;
    await mock.uploadJson(base + "/AY-04002/set.json", {
      type: "set", version: 1, collectionID: "AY-04002", setName: "Test Set",
      status: SET_STATUS.COMPLETE, children: [], expectedChildCount: 0,
      confirmedChildCount: 0, createdDate: new Date().toISOString(),
      wholeSetPhoto: true, dismissedGaps: []
    });
    await renderNeedsAttentionHub();
    await new Promise(r => setTimeout(r, 250));
    const find = sel => [...document.querySelectorAll(sel + ' .wish-item')].find(r => /AY-04002/.test(r.textContent));
    const row = find('#docketStagingContainer');
    const res = {
      found: !!row,
      inResearch: !!find('#docketResearchContainer'),
      tag: !!(row && row.querySelector('.docket-tag')),
      buttons: row ? [...row.querySelectorAll('button')].map(b => b.textContent.trim()) : []
    };
    __setGraphClientForTest(null);
    return res;
  });
  ok(D.found, "D0 sanity: the ready Set draft renders in Staging", D);
  ok(!D.inResearch && !D.tag && D.buttons.join("|") === "Add set to collection|Edit|Reject",
    "D1 a ready Set is listed once, in Staging, untagged, with Add set to collection (TEST 2 F-18), Edit and Reject", D);

  // ---------- E. Staging/Other rows never carry a Research-section tag ----------
  const E = await page.evaluate(async () => {
    await renderNeedsAttentionHub();
    await new Promise(r => setTimeout(r, 200));
    return {
      stagingTags: document.querySelectorAll('#docketStagingContainer .docket-tag').length,
      otherTags: document.querySelectorAll('#docketOtherContainer .docket-tag').length
    };
  });
  ok(E.stagingTags === 0 && E.otherTags === 0, "E1 the tag is scoped to Research-section rows only, not Staging/Other");

  // ---------- F. Nav smoke / no overflow ----------
  const F = await page.evaluate(() => {
    navigate('needsdbcoins');
    document.getElementById('docketResearchHeader').click();
    return { overflow: document.body.scrollWidth > window.innerWidth };
  });
  ok(F.overflow === false, "F1 no horizontal overflow at 412px with Research expanded and tags visible");
}, module);
