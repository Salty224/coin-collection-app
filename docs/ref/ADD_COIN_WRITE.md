# Reference: ADD_COIN_WRITE (moved out of CLAUDE.md in the (am) slimming, 4 Nov 2026)

Read this file when: touching Add Coin's Save, Staging coin drafts, Promote / Mark ready, CollectionID reservation, the direct-write vs Staging choice, or post-save Albums matching.
Back to [CLAUDE.md](../../CLAUDE.md). Sections below are verbatim from CLAUDE.md as it was at commit `a7fcb20`; the original line numbers are in [docs/INDEX.md](../INDEX.md).

## Add Coin: the core workflow
1. Camera/library capture (existing pattern: separate 📷 Camera and 🖼️ Library
   buttons per photo slot — required for Samsung Internet, which skips the native
   chooser dialog).
2. Review/confirm screen before save.
3. **Direct write attempt**: assign next CollectionID, write row to the All table via
   the Graph Excel API, save photos into CoinPhotos named with that CollectionID —
   all in one step. CollectionID is only ever assigned at the exact moment the Excel
   write also succeeds — never assigned speculatively.
4. **Fallback**: if the write fails (workbook locked elsewhere, etc.), fall back to
   the existing Staging folder pattern instead — timestamp folder, generic photo
   names, blank collectionID. Nothing lost.
5. **Reconciliation** (assign ID → write Excel row → rename/move photos out of
   Staging into CoinPhotos/CoinReceipts → delete staging folder) is one shared
   function — runs instantly on save in the normal case, or later via a "pending
   coin" retry banner on the dashboard, which checks the Staging folder on load.
6. Batch orders / multi-coin receipts are explicitly OUT of scope for the app —
   that stays a Claude-chat + Copilot-paste workflow. The app's only role there is
   the "Batch receipt" capture action below.

### Post-save Albums matching (future requirement, not started — blocked on the write layer like everything else above)
When a coin is saved (via the flow above, not the reverse "tapped an open Album
slot" flow that already exists), the app should check Albums for a matching
open slot — Year + MintMark + Denomination + MajorVariety — and **offer** to
fill it; never auto-fill silently. Three cases:
- **Matching slot is open** → offer to fill it; Ray accepts or declines.
- **Matching slot is already filled by a different coin** → do NOT auto-replace.
  Surface both coins to Ray so he can make a manual "upgrade" decision (e.g. he
  found a nicer example of the same date/mint and wants to swap which coin sits
  in the album, moving the other one out).
- **No matching slot, or Ray doesn't want it in an album at all** (some coins
  are intentionally kept out — e.g. routed to a display Container instead, even
  when a slot exists) — this is a **choice Ray makes at save time**, not an
  assumption the app makes either way. Never assume "yes, fill it" and never
  assume "no, it doesn't go in an album" — always ask when a match exists.

### Direct-write vs. Staging (locked in)
A second Excel tab, **Staging**, mirrors All's exact columns plus one
addition, `StagedDate`. It's a genuinely separate array/tab from All (not a
status flag within All) so normal All/Browse browsing is never cluttered
with in-progress entries — `FAKE_STAGING` in the mockup, kept apart from
`FAKE_COINS` the same way.

**Confidence is driven purely by Variety recognition** (`isConfidentMatch()`
→ `isVarietyRecognized()`, see "Error and Variety" above) — a DB_Coins *miss*
(no catalog row at all for that Year+MintMark+Denom) is a separate,
pre-existing concern (the warning banner + Needs Attention queue above) and
does **not** by itself block a direct save; only a manually-typed Variety
that doesn't match the current filtered dropdown options does. Designation
is never part of the confidence check either (see below) — these three
checks are independent, even though an unrecognized Variety and a DB_Coins
miss often happen to coincide in practice.

**Save options**, presented together in Add Coin:
- **Save to Database** — primary/default, shown only when confident. Assigns
  a CollectionID and writes (in the mockup, pushes) directly into All.
- **Save to Staging** — always available as a manual override even when
  confident (Ray may want a second look before it's final), and the *only*
  option shown when not confident.
  **Writes the draft only, never All** (fact, checked in the code 7 Nov 2026,
  formerly backlog (bg)): `completeAddCoinSaveUntimed` writes
  `Staging/{CollectionID}/coin.json` (which claims the CollectionID for the
  reservation), the photos and the receipt; All is written only by Save to
  Database with a catalog match and Finish + Category (`wantsDirect`,
  `savedVia` "direct") or later by Promote.
- Both destinations reserve a CollectionID at the moment of that save (not
  deferred) via `getNextCollectionId()` — **this scans All and Staging
  together**; there was no "next available CollectionID" logic anywhere in
  the codebase before this, so it's one function checking both arrays from
  the start rather than something that needed updating in several places.

### CollectionID-reservation system — Promotion / Rejection (locked in)
The reservation *engine* (`getNextCollectionId()` scanning `FAKE_COINS` +
`FAKE_STAGING` together, reserve-on-Staging-save, the confidence-driven
Save-to-Database/Save-to-Staging button pair, Variety match/no-match
routing, and the shared ambiguous-Designation "pick one" picker) was already
built in a prior session. This round added the two remaining reservation
rules — **Promotion** and **Rejection** — plus the minimal review surface
that triggers them. Still mockup-only: everything operates on the in-memory
`FAKE_COINS`/`FAKE_STAGING` arrays; **no OneDrive/Graph write calls were
added** (that's still a separate future task).
- **Staging Review** is a new **dashboard-only** destination (same standing
  as Needs Attention — a Dashboard "Go To" tile with a live count badge,
  `#view-staging`, `renderStagingList()`), **not** a persistent nav item. It
  lists each staged row with its already-reserved CollectionID and two
  actions.
- **Promote** (`promoteStagedCoin()`) moves the row Staging → All (`FAKE_COINS`)
  with the reserved **CollectionID carried forward unchanged** — never
  re-reserved or re-validated (it was decided at Staging entry). Staging-only
  fields (`stagedDate`, `remarks`) are stripped so the promoted row matches an
  All-sheet record's shape.
- **Reject** (`rejectStagedCoin()`) deletes the Staging row, freeing its
  CollectionID. **Monotonic `max+1`, permanent gaps allowed (Ray's explicit
  Q2 call):** only the **highest** reserved ID actually becomes reusable when
  rejected (next reservation reuses it); a rejected **mid-sequence** ID stays
  a permanent gap and is deliberately **never** handed back out — reusing a
  gap ID is the exact bug class behind two real prior collisions (2019-W
  Lincoln Cent CoinID, Morgan/Peace mislink), and a mid-range ID may already
  be referenced by a photo/receipt. The reject toast states which case
  happened. This preserves the AY-00470 reservation/release precedent (that
  was a top-most release) without extending it to gap reclamation.
- **Reused vs. newly written**: reused unchanged — `getNextCollectionId()`,
  `isConfidentMatch()`/`isVarietyRecognized()`, `validVarietiesForCurrentCoin()`/
  `refreshVarietyOptions()`, `renderAmbiguousMatchList()`,
  `checkDesignationReresolution()`, `saveAddCoinForm()`, the button pair and
  banners. Newly written — the `#view-staging` markup, `renderStagingList()`,
  `promoteStagedCoin()`, `rejectStagedCoin()`, `updateStagingBadge()`, the
  `collectionIdNumber()`/`highestReservedIdNumber()` helpers, the Staging
  Review dashboard tile + `.staging-*` CSS, and a badge refresh on
  save-to-Staging.
- **Conformance check (all 12 original task rules verified, headless-browser
  driven, 23/23 assertions passing):** format `AY-#####` zero-padded (r1);
  next-ID scans both arrays (r2); reserve at Staging save (r3); promote
  carries ID forward, no re-reserve (r4); reject frees the ID, top-most
  reusable / mid gap permanent (r5); confidence-gated button pair, Staging
  always available (r6); confidence reuses the existing green-checkmark logic
  (r7); unspecified Designation doesn't block a direct write (r8); 2+
  Designation candidates always surface the shared picker, never
  auto-resolve (r9); Variety filtered to Year+MintMark+Denomination (r10);
  unrecognized Variety routes to Staging regardless of typed-vs-clicked (r11);
  Error field never affects eligibility (r12). No deviations found; nothing
  needed re-derivation.
- **Assumptions made**: (a) the reserved CollectionID is treated as the row's
  identity key for both promote (findIndex by `id`) and reject — safe since
  IDs are unique by construction; (b) Staging Review lists newest-first
  (matches the Needs Attention list's ordering); (c) since `FAKE_STAGING`
  starts empty on load, the Staging list/badge are only exercised once a coin
  is actually saved to Staging in-session — no seed staging data was added.

**"Add Set to database" — now BUILT (held on branch `claude/add-set-reservation`,
awaiting Ray's review + explicit go-ahead before merge).** This was previously
filed here as a deliberately-out-of-scope future item; it's now implemented as
the app's first real OneDrive write layer. See the dedicated section
"Add Set + real write layer" below for the full design. Note it is a SEPARATE,
real reservation module from the coin-side in-memory mockup in this section —
the two coexist by design and were NOT unified (Q8): the coin-side mockup here
(monotonic `max+1`, app-driven Promotion/Rejection over `FAKE_*` arrays) is
untouched; the new Set-side module reserves against the LIVE workbook and uses
an external-reconciliation Promoted model.

On Staging rejection, a deleted Staging row's CollectionID becomes available
again for the next `getNextCollectionId()` call only under the monotonic
`max+1` rule above (top-most only), same spirit as the AY-00470
reservation/release precedent from ProjectPlan history.

**Designation handling**: unspecified Designation at entry time does not
block a direct write — it defaults to linking the base/parent (non-designated)
CoinID. A **later edit** that adds/confirms Designation (Browse Edit's
bounded Designation field) re-checks DB_Coins for a Designation-specific row
via `checkDesignationReresolution()`. If 0 or 1 DB_Coins rows share the
coin's base Year+MintMark+Denom+Variety key, there's nothing ambiguous —
resolve straight through. **If 2+ rows share that base key, always surface
the same "pick one" UI used for PCGS label ambiguous matches
(`renderAmbiguousMatchList()`, factored out to be shared by both) — never
auto-resolve silently, even if one candidate's Designation happens to match
exactly.** This is a firm rule, not a preference: several real data bugs in
this project's history trace back to exactly this kind of silent/assumed
resolution (the 2019-W Lincoln Cent CoinID collision, a Morgan/Peace
mislink) — ambiguous matches always need a human's eyes. `FAKE_DB_COINS` now
carries a `designation` field per row, including a deliberate ambiguous pair
(1909-S plain Lincoln Wheat, RD vs. BN) kept as real test data for this
exact scenario rather than collapsed into one row.

### Add Coin write layer — Phase 1 (BUILT and merged to main)
(Corrected 4 Nov 2026 in the (am) slimming: "the gate is `WRITE_TARGET === "copy"`" and the future tense for Phase 2 are stale: every write flag is plain `true` and Phase 2 is built. See "Add Coin Phase 2 + live-device retest batch" below.)*
Add Coin's Save was the last pure placeholder in the app ("Nothing written to
OneDrive yet"), and the actual blocker on logging a new physical coin in-app.
This is **Phase 1 of a deliberately phased build** — architectural/cross-cutting,
so per the merge policy it's held pending Ray's explicit go-ahead, same standing
as Thread A and the original Docket build.

**SUPERSEDED IN PART — Phase 2 IS BUILT.** Everything below still describes
Phase 1 accurately and is worth keeping for its reasoning, but it was written
while Phase 2 was still ahead, and reads throughout in the future tense
("Phase 2 will also need `Finish` added to `ALL_WRITABLE_COLUMNS`" — already
done, along with Category, Error and CACBean). For what actually shipped, see
**"Add Coin Phase 2 + live-device retest batch"** and **"Phase 2 promote:
duplicate-row bug"** below. The predicted Phase 2 design — append a blank row,
then reuse `saveCoinRowToWorkbook()` unchanged — is what was in fact built,
so the reasoning here held up; only the tense is wrong.

**The phasing, and why.** Scoped as three branches rather than one:
- **Phase 1 (this build)** — Staging drafts only. Reservation unified, real
  `coin.json` drafts with photos, real Staging Review, matcher integration.
  Zero new Graph primitives; everything reuses Add Set's proven draft pattern.
- **Phase 2 (since BUILT)** — the real direct-write path into `All`.
- **Phase 3** — nothing further; photo capture already lands in Phase 1.
  (A later, separately-scoped **Phase A** added editing a coin while it sits
  in Staging; its own **Phase B** — add/remove a photo mid-edit — is now
  built, see "Editing a Staging draft: photos, receipt and research note
  (Phase B)". Those letters are a different, later track, not this numbered plan.)

Phase 1 first defers the one genuinely novel capability while delivering
durable value, and matches the project's own risk posture: it has written
Staging JSON safely for months and has **never created a workbook row**.

**The Phase 2 approach is decided, and it is NOT the obvious one.** The
obvious call — `POST /workbook/tables('AllCoins')/rows/add` with a values
array — is wrong here: that array must supply a value for every one of the
49 columns, **including the two live formula columns** (`Total` at U,
`SpotValue` at Z). That's the same "a rectangle write must fill every cell"
hazard `buildRowCellEdits()` exists to prevent, and this workbook has already
lost all 1,084 formula cells once. It would also mean a second write
mechanism able to address never-write columns, breaking the "an unlisted
column has no code path to a PATCH" guarantee.
- **Instead: append a BLANK row, then reuse `saveCoinRowToWorkbook()`
  unchanged.** Reading it closely, it already handles creation correctly with
  no modification — `detectRowConflicts()` opens with `if (!snapshot) return []`,
  so a `null` snapshot against a fresh blank row skips the conflict check,
  counts every populated field as changed, and stamps `Reviewed`/`LastModified`
  (both correct for an app-created row). Formula columns are untouched because
  they aren't on the allow-list. **The only genuinely new primitive Phase 2
  needs is "append a blank row and tell me its row number."**
- **Accepted tradeoff: it is not atomic.** A blank add that lands followed by
  a failed PATCH leaves an orphan row. Deliberate: an orphan row carrying a
  CollectionID and a blank `Reviewed` is visible and recoverable, whereas a
  clobbered formula is silent and catastrophic.
- **Phase 2 will also need `Finish` added to `ALL_WRITABLE_COLUMNS`** — it's
  captured now (below) but is currently read-only context
  (`ALL_CONTEXT_COLUMNS`), so a new row can't yet carry it. Deliberately NOT
  added in Phase 1, since that would make it editable in Browse Edit too — a
  scope change nobody asked for.

**Gate: `ENABLE_ADDCOIN_WRITE`**, its own flag for the same reason
every other one is (it writes a different thing again), folded into
`WRITE_LAYER_ENABLED`. **Superseded:** now `(WRITE_TARGET === "copy")`
rather than a bare `false` — true in the shipped default, since
`WRITE_TARGET` itself is the real safety boundary now (see "Real-Graph
flags always on..." below). With the flag off (`WRITE_TARGET` at `"live"`
and this one not yet re-enabled) the build behaves **exactly** as it used
to with the flag hardcoded false — asserted, not assumed: a save makes
zero Graph calls, still pushes to `FAKE_STAGING`, and both interim
notices stay hidden.

**Reservation unified — the mock authority is retired.** `readMaxReservedIdFromStaging()`
used to call `listSetDrafts()`, which drops anything without `type === "set"`.
Once Add Coin writes `coin.json` drafts, **every coin reservation would have
been invisible to it and the two features would have collided in the same
`AY-#####` namespace.** It now reads the Staging **folder names** instead:
- One authority across every draft kind — the folder name is the CollectionID
  by construction for both `setDraftFolder()` and `coinDraftFolder()`, so
  this covers set drafts, coin drafts, and any future kind with no per-kind
  maintenance.
- One Graph call instead of one per draft.
- **Fails in the safe direction**: a folder whose JSON was deleted or is
  unreadable still counts as reserved, so a part-cleaned-up folder can never
  hand its id to a different coin. Non-draft folders (`_Docket`) parse to NaN
  and are skipped.
- `getNextCollectionId()` is renamed `getNextCollectionIdInMemory()` and is
  now **the flag-off fallback only**, reached solely through
  `reserveCoinCollectionId()`. The two never run in the same session — the
  flag picks one — so there is no window in which two authorities coexist.
  This resolves the Add Set write layer's own deferred Q11 ("Add Coin
  migrates to it LATER").

**Coin drafts: `{stagingBase}/{CollectionID}/coin.json` + that coin's photos
as siblings.** Per-coin FOLDER rather than the Docket's one-document shape,
because of photos: the Docket queue is pure metadata, a coin draft carries
real image bytes, and a folder named for the CollectionID is exactly where
Add Set already puts a Set's photos. Safe alongside set drafts structurally —
each lister drops anything without its own `type` marker, so neither can ever
see the other's drafts.

**Photos are captured for real, and the temp-id problem is fixed.** Add Coin's
gallery is keyed by `ADDCOIN_GALLERY_ID` (`"__addcoin_draft__"`) because no
CollectionID exists until save, so every filename in it is built against that
temp id. `uploadCoinDraftPhotos()` re-derives each filename against the real
reserved id before uploading — the reconciliation the gallery module's own
comment always said a real write layer would need. Uploads the cropped image
plus, for flip sources, the untouched `_original` (per the crop-commit
convention); raw bytes come back via `fetch(rawUrl)`, the same trick the
Adjust button uses. Receipts upload as `{CollectionID}_receipt.pdf` from the
existing `receiptFiles` registry — the "ready-but-unconsumed" registry finally
has a consumer. **A single file failing never loses the capture**: each upload
is caught individually, the draft still lands, and its research note says what
didn't upload. The in-progress gallery is cleared after a real save, or the
next coin would re-upload the previous coin's photos under its own id.

**The silent first-candidate bug — the most important fix here.**
`findDbCoinsMatch()` returns `dbCoinsCandidatesFor(record)[0]`, and Add Coin's
banner and save both ran off it. On the real ~3,753-row catalog a base key
routinely has several rows (227 ambiguous groups even after the Finish tier),
so this silently picked one. Harmless while the save was a mockup that wrote
no CoinID anywhere; **the moment a save records a CoinID it becomes a silent
wrong-link — exactly the failure behind this project's two historical mislink
incidents.**
- `findDbCoinsMatch()` is now documented as answering "is there a match at
  all", never "which row is it", and is left returning `[0]` for that
  boolean-ish use.
- New `resolveAddCoinCatalogMatch()` resolves at save time: 0 → CoinID pending
  + Docket entry; 1 → linked; **2+ → the shared ambiguous picker, always, per
  the firm rule.** Nothing is reserved or written until the user picks;
  cancelling writes nothing and keeps everything typed.
- New `addCoinIdentityShape()` is the Add Coin counterpart of Browse Edit's
  `identityShape`, so the live banner and the save-time resolution can never
  match on different keys. It carries `gradeSource`, which **engages Thread
  A's cert-protection guard on Add Coin too**.
- The banner is now honest about multiplicity ("2 catalog entries match this
  coin — you'll be asked to pick when you save") instead of claiming a match.
- `matchedHow` (`single`/`picked`/`none`) is recorded on the draft, because
  reconciliation needs to know whether a link was a human judgement or an
  unambiguous catalog hit.

**Finish input added to Add Coin** (Business Strike / Proof / Reverse Proof /
SMS / Specimen / Circulated). Add Coin had none, so `shape.finish` was always
blank and **the Finish tier never ran at all** — new entries resolved on a
strictly weaker key than edited ones, and a Proof vs. a Business Strike of the
same date were indistinguishable. Verified: the pair goes 2 candidates → 1
with Finish set, and an All-only value (`Circulated`, absent from DB_Coins)
still falls back softly rather than to zero. A matched catalog row also
carries its Finish onto the form. Optional — blank never blocks a save.

**Staging Review is real, and labelled as interim.** Reads durable drafts when
the flag is on; the action is labelled **"Mark ready"**, not "Promote", and an
interim banner states plainly that the app does not write the workbook yet and
Copilot moves the row across. Reject deletes the whole draft folder (JSON +
photos). The monotonic max+1 gap rule needs no separate bookkeeping on the real
path: the reservation scan reads folder names, so a deleted folder simply stops
being counted and a mid-sequence rejection leaves the max untouched. **Add
Coin carries the same interim notice**, because in Phase 1 "Save to Database"
writes a draft like the other option — `savedVia` records which was chosen.
- **`#stagingBadge` no longer exists** (retired when the Needs Attention hub
  absorbed Staging Review's dashboard tile); `updateStagingBadge()` is
  vestigial but harmless and was left wired.

**Two real integration gaps found while testing, both fixed:**
- **The Docket couldn't see real drafts.** `renderNeedsAttentionHub()` read
  only `FAKE_STAGING`, so once staged coins became durable drafts every one of
  them would have been **invisible in the Docket** — the same class of gap as
  the reservation one. It now reads coin drafts when the flag is on; a draft's
  own field names are already the shape `findDbCoinsMatch()` wants. A draft
  marked ready is no longer Ray's to decide on, so it renders in the research
  section as "waiting on the All-sheet row". A second bug fell out of this: the
  research-row label read `c.name`, which exists on a `FAKE_STAGING` row but
  **not** on a draft (it has `description`) — so real drafts rendered with no
  name at all.
- **The mock Graph client's `deleteItem()` wasn't faithful.** It deleted only
  the exact key, while Graph's DELETE on a folder is recursive — so a test
  could not see that rejecting a draft also removes its photos. Fixed to sweep
  descendants; a file path has none, so it's a no-op there.

**Commemorative / `Description` blind spot — assessed, and deliberately NOT
folded into the matcher.** Four owned coins are mis-linked because their
correct and incorrect candidate rows differ only in `Description`. The
recommendation went the opposite way from where it started, on evidence:
- **The picker already renders `row.description`**, so those candidates are
  already distinguishable to a human. The commemorative exposure was never
  that the matcher can't narrow — it was that `findDbCoinsMatch()` never
  reached the picker. **Fixing that (above) closes the hole for new coins**;
  a Description tier would only *suppress* the prompt.
- Suppressing it would contradict the project's own firm rule ("2+ always
  reach a human"), whose sole exception (the Designation tier) had a crisp
  verified semantic and *still* needed the cert-protection guard bolted on
  after live testing. `Description` has no such semantic: free text,
  user-editable on the `All` side, auto-filled from Ref_Denominations — a
  *different source* than `DB_Coins.Description`.
- The four existing mis-links are themselves evidence that Description-based
  identity for commemoratives is fragile.
- Cost of not narrowing: one picker prompt on a rare event (~22 individual
  commemorative rows of 542).
- Benefit: **zero change to `dbCoinsCandidatesFor()`'s tier logic**, so Thread
  A's live-tested behaviour for Browse Edit and Docket isn't re-opened.
- Browse Edit was already safe here — its `checkDesignationReresolution()`
  path already sends 2+ to the picker.
- **If picker frequency ever becomes annoying, the follow-on is to surface
  Description more prominently, not to auto-resolve on it.**

**A real defect in that reasoning, caught by screenshot and fixed.** The
premise above only holds if the Description is actually *readable*, and
`.form-row .fr-summary` carried `white-space: nowrap` + `text-overflow:
ellipsis` — so a differentiator late in the string would be truncated away,
recreating the Part-F "both options look identical" bug by another route.
`renderAmbiguousMatchList()` now tags its rows `.ambiguous-match`, which opts
them out of the one-line ellipsis. Fixed at the shared renderer, so Browse
Edit and the Docket get it too. Presentation only — no matching logic changed.

### Add Coin Phase 2 + live-device retest batch (BUILT and merged to main)
The first real-device pass this branch has had. CAC Bean, Mint Mark "None
(Other)" and the reverse-face flip content all came back clean. Seven items
came out of it; all seven are built here.

**1. THE CRITICAL ONE — Add Coin's write path dead-ended after hand-off.**
Ray built a coin, saved to Staging, marked it Ready, and found nothing
further to do — the coin sat in "Awaiting Copilot Research" even though its
CoinID had resolved cleanly. Confirmed by reading the code rather than
guessing: `markCoinDraftReady()` set a status and rewrote the draft JSON,
full stop. Its own comment said so outright ("PHASE 1 INTERIM — deliberately
does NOT touch the All sheet"). **No coin, matched or not, had any path into
All**, and match status had never been consulted at that point. The Graph
client had no append-row primitive at all.

- **`addTableRow()` — the one genuinely new primitive.** Appends a
  GENUINELY BLANK row. Graph's `rows/add` does accept a values array and
  using it is the obvious-looking approach; it is also wrong here, because
  that array must supply a value for every column **including the two live
  formula columns** (Total at U, SpotValue at Z) — the exact
  fill-every-cell hazard that cost this workbook all 1,084 of its formula
  cells once. Appending blank lets Excel fill calculated columns from the
  table's own `calculatedColumnFormula`, and every real value then lands
  through the existing allow-list-filtered `saveCoinRowToWorkbook()` with
  no new write surface. **Accepted, deliberate tradeoff: not atomic.** A
  blank add followed by a failed PATCH leaves an orphan row — visible,
  recoverable, and carrying a blank `Reviewed`; a clobbered formula would
  be silent and catastrophic.
- **`writeNewRowKeyCells()` (Q1, confirmed as the permanent mechanism).**
  CollectionID and CoinID are on `ALL_NEVER_WRITE_COLUMNS`, correctly, for
  EDITING. A newly CREATED row is the one genuine exception. Rather than
  loosen the allow-list — which would weaken the "an unlisted column has no
  code path to a general PATCH" guarantee every other write rests on — this
  follows `writeCoinIdCell()`'s precedent: a separate, narrow,
  explicitly-audited path that can write nothing but those two columns.
  **`ALL_NEVER_WRITE_COLUMNS` is untouched.**
- **`createAllSheetRow()` re-resolves by CollectionID** before a single
  data value is written, rather than trusting arithmetic on Graph's
  data-body index — rule 1 of this layer is "a row is located by
  CollectionID at write time, never by a remembered or derived position",
  and this honours it at creation too.
- **`saveCoinRowToWorkbook()` gained `opts.gate`** so Add Coin's own flag
  authorizes its write. Hard-wiring it to `browseEditWriteEnabled()` would
  have meant Add Coin's promote silently requiring Browse Edit's flag —
  exactly the coupling this file's standing rule forbids.
- **Category, Finish and CACBean added to `ALL_WRITABLE_COLUMNS` (Q2,
  confirmed).** All three were captured on the draft carrying a standing
  "needs an allow-list entry before Phase 2" note; without them promotion
  would silently drop three real captured values. Finish also moved OUT of
  `ALL_CONTEXT_COLUMNS`, since listing it in both would read the same column
  twice. **Correction to this section's original claim: being on the
  allow-list does NOT by itself make a field editable in Browse Edit.**
  CACBean genuinely is — it has real dual-checkbox wiring in
  `readBrowseEditForm()`. Category and Finish are NOT — `readBrowseEditForm()`
  never collects either from any form input, so the allow-list entry only
  means the general PATCH machinery could write them if a value arrived some
  other way (which it now does, via Add Coin's own promotion write); no
  Browse Edit UI exists to set either one. Found while adding Error, below,
  and worth knowing before assuming any of the three is user-editable there.
- **`Error` added to `ALL_WRITABLE_COLUMNS` too (2026-08-30 follow-up,
  Ray's explicit authorization) — the KNOWN GAP this section originally
  flagged is now closed.** Same treatment as Category/Finish/CACBean:
  `coinDraftToAllValues()` now maps `draft.errorDesc` onto `Error`, so a
  captured Error description survives promotion instead of being silently
  dropped. Same caveat as Category/Finish immediately above — no Browse Edit
  UI input exists for Error either, so it isn't independently editable
  there; the allow-list entry only means the general PATCH machinery can
  carry it through when a value arrives via Add Coin's own write. Verified
  headless (`tests/verify_phase2_and_retest_batch.js`, B2b/C4b): the
  allow-list membership and a full promotion end-to-end with a real
  `errorDesc` landing correctly in the Error column, both with a verified
  negative control. All 635 assertions across 16 suites re-run clean.

**Q4's model, implemented as Ray specified** (his correction to my proposed
"clean match skips Staging" boundary): Staging is a genuine working area for
EVERY coin regardless of match status.
- **No new status enum and no migration** — where a READY draft is listed
  derives from whether it has a CoinID. READY + CoinID stays in **Staging**
  with **Promote** offered right there (and in Staging Review, where Mark
  ready was pressed). READY without one moves to **Research** with
  **Re-check / Force Add / Dismiss**.
- **Force Add** writes the coin with CoinID and SetID genuinely blank, sets
  `forceAdded`, and **deliberately keeps the card** in Research as "written
  to the All sheet with no CoinID" until Re-check resolves it or the user
  Dismisses.
- **Dismiss requires a reason**, on the same reasoning `promptDocketDismiss()`
  already enforces, and sets status PROMOTED (the row genuinely IS on the
  sheet) with the reason kept on the draft as the audit trail.
- **Two deliberate divergences, confirmed with Ray, recorded so neither
  looks like an oversight later**: the app now sets `PROMOTED` ITSELF for
  coins (the Set-side rule that only external reconciliation may set it
  exists because the app never wrote a Set's row — here the app IS what
  wrote it), and **a force-added row is a real, unlinked All row** —
  visible in Catalog, counted in Ledger — until Re-check closes the gap.

**Q4.1 — attaching a CoinID to an already-written row: the mechanism
already existed.** `applyDocketResolution()` has done exactly this since the
Docket work: `findAllSheetRowNumber()` then `writeCoinIdCell()`. The gap was
reach, not capability — it was wired only to Docket **queue entries**, while
the coin-draft Re-check path wrote the draft JSON alone (correct, until Force
Add made a row exist). `applyCoinDraftMatch()` now also writes the cell when
`allRowWritten` is set, reusing that same audited path — no new write
surface, and no re-entry of the coin's data.

**Q4.2 — two data models, one already-shared renderer.** Worth knowing
before touching this area again: the Research section is fed by three
independent sources. A "no DB_Coins match" card like "1943-S Lincoln Wheat
Steel" is a **Docket queue entry** (`_Docket/docket.json`, keyed `entryId`,
identity fields only, can originate from Browse Edit's re-link as well as
Add Coin). A per-coin "Handed Off" card is a **coin draft**
(`Staging/{ID}/coin.json`, keyed `collectionID`, carrying the whole capture
— photos, cost, grade, cert). Different files, different keys, different
lifecycles. **`appendDocketRows()` is already generic though**, taking
per-row callbacks, so Promote/Force Add were two more optional callbacks
plus two buttons — the records need reconciling, the card rendering does
not. Note also that the per-coin Handed Off card previously had **neither**
Re-check nor Dismiss (Re-check lived on the per-coin *Draft* row and on the
Docket-entry card; Dismiss only on the latter), so this added four actions
to it, not two.

**Q3 — photo relocation is fully app-driven**, confirmed by reading
`movePromotedSetFiles()`: `getItemMeta` → `getFileBytes` → `uploadBytes` →
`getItemMeta` (verify) → `deleteItem`, all the app's own Graph calls, with a
failed or unverifiable copy always leaving the source intact.
`plannedCoinPromotionMoves()`/`movePromotedCoinFiles()` mirror it exactly.
One refinement over the Set path: because the app itself promotes a coin, the
move runs **immediately after the write** rather than only at launch;
`processPromotedCoinDrafts()` still runs at launch to resume anything that
failed or was interrupted.

**2. Sets: the flip-card removal was genuinely incomplete.** The prior pass
cleared the corner TEXT and neutered the flip gesture but left
`#browseDetailFlipFrame` and its interactive `.coin-disc` rendering — Ray was
right that this wasn't the removal that was asked for. The frame is now
hidden outright and a genuinely separate `#browseDetailSetPhoto` element
takes its place: square, static, no interaction, no corner labels, showing
the real whole-set/OGP photo via `setFlipPhotoUrl()`'s existing priority or a
plain 📦 placeholder. Individual coins — including a Set's own children
reached through "Coins in this Set" — are untouched.
- **Year now rides in the page title** (`detailTitleText()`): "1957 United
  States Proof Set", per Ray's Q5 correction. Skipped when the name already
  starts with the year, and for a Roll's literal `"Various"`.
- **Edit Set gained a "Link a coin to this Set" accordion** (Q6:
  session-only). Candidates are owned coins that are neither Sets nor
  already claimed by one; linking mutates the same in-memory
  `FAKE_SET_CHILDREN` model the read side uses, so it round-trips visibly
  everywhere. **Deliberately not persisted**: real linkage is
  `All.OriginSetID` on the CHILD's row, and OriginSetID is on
  `ALL_NEVER_WRITE_COLUMNS` — a second never-write exception on a different
  row than the one being edited, held for its own later pass. "Back"
  collapses the control and returns to the plain list.

**3. Long-name corner text overlapping the coin — root cause was that
nothing ever checked.** Reproduced against the reported AY-00463-B and it
was worse than reported: BOTH the wrapped second line and the third line
intersected the disc (91px and 72px from its centre against a 105px radius).
The fit test only ever asked "does the text fit its own box"; the box is
anchored 10px from the frame corner and grows DOWNWARD as lines are added,
straight into the disc's band, and no amount of box-fitting can see that. So
this was a **predicate** fix, not the tolerance/spacing nudge it looked
like:
- **`cornerClearsDisc()`** measures each rendered line against the disc's
  actual circle (nearest-point-to-centre against the radius — a bounding-box
  test would report the corners as hits exactly where corner labels live),
  and `cornerFits()` now requires both.
- **`.corner-line` boxes hug their own text** (`width: fit-content`) so the
  measurement is honest — a short line stacked under a long one used to
  inherit the long one's width and report reaching much further across the
  card than its ink did. **`max-width: 100%` is not optional there**: these
  lines are `nowrap`, which makes min-content equal max-content, so
  `fit-content` resolves to max-content and overflows the parent instead of
  being clamped — without the cap the overflow test that drives wrapping
  silently never fired.
- **The two-line wrap is now balanced, not greedy.** Greedy turned the First
  Spouse name into "Martha" / "Washington First Spouse Gold $10", whose
  second line was nearly as wide as the unwrapped original, so wrapping
  bought almost nothing. Choosing the split that minimises the WIDER line is
  what actually earns font size back.
- **Shrink prefers a comfortable floor before wrapping** (`CORNER_COMFORTABLE_FRACTION`
  = 0.82), then re-shrinks the wrapped layout from natural size, then falls
  back to the full range on a single line for a one-word value that has
  nothing to wrap. Two extra shrink steps were added (0.56, 0.48) because
  with clearance enforced a three-line corner genuinely needs them.
- Measured outcomes: "Morgan" untouched at 27px; "Lincoln Memorial" still
  resolves by shrink ALONE at 22.14px without gaining a third line (last
  round's regression guard still holds); the ATB quarter wraps at 15.12px;
  First Spouse wraps at 12.96px — all four now clearing the coin.
- **A real side effect worth knowing**: the BR composition corner now
  shrinks for "99.95% Platinum", because measurement showed its first line
  sat 94.1px from the disc centre against a 105px radius at full size — it
  was genuinely overlapping and nothing could see it. A prior assertion that
  claimed "no shrink applied" was asserting that bug.

**4. Dimes + Silver hiding a real silver dime — NOT a stale cache.** The
filter and the flip card read two DIFFERENT joins: `metalCategory` comes
from a four-hop chain (`All.CoinID → DB_Coins.CoinID → MetalContentType →
Lookup_MetalContent.CoinType → MetalCategory`), `composition` from a two-hop
one (`All.CoinID → DB_Coins.Composition`). The reported coin had Composition
populated and MetalContentType blank, so the filter saw a blank category
(bucketed "Other") while the card saw real silver. The workbook-side fix is
to populate MetalContentType; the app should not silently disagree with
itself meanwhile, so **`metalCategoryFor()` now derives from the composition
string** via `metalCategoryFromComposition()` when the primary join yields
nothing. Compound terms are tested first so "Copper-Nickel Clad" lands on
Clad, not Copper; Bronze/Brass bucket under Copper exactly as
Lookup_MetalContent does. **Also fixed the genuine staleness half**:
`refreshLiveCoinsAfterWrite()` clears the once-per-session memo so a
just-promoted coin is immediately browsable and filterable without a reload.

**5-7. The three smaller items.**
- **Error on the Overview** — a plain fact row, coin-only, omitted when
  blank. It was previously reachable ONLY by flipping the card, so invisible
  to anyone who never did.
- **Purchase Details finally populates for real coins.** The Seller and
  Purchase Date rows already existed — they read `FAKE_COIN_DETAILS`, which
  is empty for every live coin, because `mapWorkbookRowToCoin()` never read
  `Seller_Link`, `Shipping` or `PurchaseDate` back even though Browse Edit
  has been able to WRITE all three since the write layer landed. The rows
  existed; the data never reached them. Now mapped (dates converted from
  Excel serials to ISO), with the coin's own values winning over the demo
  lookup.
- **Prev/next stepping at the detail level.** The list is captured at
  grid-render time (`browseStepIds`), so it is exactly what the user is
  looking at — same filters, same sort, same order — rather than re-derived
  later from filter state that an external Browse entry may since have
  reset. Stored by id, not object reference, since a live refresh rebuilds
  `LIVE_COINS` wholesale. A coin reached outside any list (a "Belongs to"
  chip) falls back to CollectionID order; a **Set child gets no arrows at
  all**, since it lives in its own nested lookup and stepping into an
  unrelated top-level coin would be a jump, not a step. Arrows hide at each
  end rather than wrapping.

**Verified headless — new committed suite
`tests/verify_phase2_and_retest_batch.js` (70 assertions); 633 across all 16
suites, zero failures.** Covers: the blank-row primitive and the untouched
formula cells through a full create-and-populate cycle; the allow-list/
never-write invariants; a clean-match promotion end to end with Add Coin's
own flag authorizing it while Browse Edit's is OFF; Promote refusing an
unmatched draft while writing nothing, and Force Add writing the same coin
with a genuinely blank CoinID; **Q4.1 end to end** — a force-added row
getting its CoinID from a later Re-check with nothing else disturbed;
Dismiss refusing a blank reason and keeping a real one; the photo move's
copy-verify-delete and its completion flag; total inertness with the flag
off; the Docket's Staging-vs-Research split by CoinID with the right actions
on each; both Set shapes losing the frame AND the disc while an ordinary
coin keeps both; the title's year rules; the session-only linking round trip
including its no-double-claim and no-Sets-as-children rules; all four
measured corner cases clearing the disc; the balanced wrap; the
composition-derived metal categories and the reported filter bug; the Error
row; the three newly-mapped purchase columns and the Total they produce; and
stepping through a filtered list, an unfiltered fallback, and a child's
correct absence of arrows.
**Verified negative control**: disc clearance removed from the fit
predicate, the composition-derived category removed, the Set frame restored,
and Promote's no-match guard disabled — 7 assertions failed with exactly the
reported symptoms (`clears: false` on both long-name cases, the metal filter
blind again, the Set frame back), then all four were restored and every
assertion re-confirmed.
- **`WRITE_TARGET` stays `"copy"` throughout — untouched.**
- **Superseded: the Phase 2 write HAS since had a real `_Testing` run, and
  it found a duplicate-row bug.** See the section immediately below.

## Finish / Category gate and idempotent Promote (BUILT on `claude/addcoin-finish-required-and-draft-cleanup`, 5 Nov 2026; merged to main 5 Nov 2026 by fast-forward to `7c3c82c` after Ray's TEST passed (all 7 checks))

Why: AY-00760 (2026 Lincoln Shield Cent) reached the All sheet with Finish and Category blank although its one catalog row says Business Strike. A single matching row made the form "confident" while Finish was blank (`dbCoinsCandidatesFor()` skips the Finish tier for a blank Finish), and a live match fills only Description. DB_Coins has no Category column, so nothing could fill it.

**The gate (G1-G4).**
- G1 `isConfidentMatch()` = `addCoinMatchResolved()` (the old catalog test, unchanged) AND a Finish AND a Category (`addCoinDirectSaveGaps()`). Save to Staging never needs either. The not-confident banner names what is missing and the catalog's own Finish (`addCoinGateMessage()`, e.g. "Pick a Finish and a Category to save straight to the database — the catalog entry says Business Strike. Save to Staging stays available.").
- G2 Two explicit one-tap buttons, never a silent fill: "Use <Finish> (from the catalog)" (`#addCoinUseCatalogFinishBtn`; offered only while the catalog resolved, Finish is blank and the catalog Finish is a Finish dropdown option; `addCoinCatalogFinish()`), and a "Coin" button beside the Category dropdown (`#addCoinCategoryCoinBtn`). Both are recorded as user edits (`markAddCoinUserEdit`) so a Staging edit's Save and the leave guard see them.
- G3 `completeAddCoinSave()`: promotes only when the form being saved has Finish AND Category (`wantsDirect`, `gateBlocked`); otherwise the draft is written as `savedVia: "staging"` and the toast says "It was NOT written to the All sheet: Finish and Category are needed first".
- G4 `promoteCoinDraftToAllSheetUnlocked()` refuses a non-force Promote when the draft lacks either (`coinDraftPromoteGaps()`, reason `needs-finish-category`). **Force Add is the exception** (`force: true` skips the check; blank Finish / Category still writes). Staging Review and the Docket show "Needs Finish and Category — Edit" in place of Promote (Edit and Revert stay); no one-tap fill on the list rows.

**Category control.** `#addCoinCategory` (dropdown) + `#addCoinCategoryCoinBtn`, next to Finish; `refreshAddCoinCategoryUI()` draws it. State: `addCoinPlainCategory`; `addCoinCategoryValue()` = bullion Category, else the plain one. `readAddCoinFormForDraft()` carries it. The plain Category is NEVER passed to the matcher (`addCoinIdentityShape()` reads the bullion Category only), so choosing one cannot change which catalog row matches. A bullion pick and a dropdown Category can never both be set: bullion clears the plain one and locks the dropdown ("Set by the Bullion pick above"). `applyCoinDraftToForm()` restores a stored Category as bullion only when a `BULLION_TIER_OPTIONS` entry matches denom AND category; "Coin" or any dropdown value restores as plain.
- **Lookup_Categories (read only, new read).** Column A, header excluded (`buildLookupCategoryList()`: trimmed, deduped, blanks and ═ dividers dropped); an optional sheet beside Lookup_Errors (`LIVE_NAV_OPTIONAL_SHEETS`, `LIVE_LOOKUP_CATEGORIES`, `activeLookupCategories()`). The app never writes it and never adds a value to it. If nothing in the list fits, the coin goes to Staging until the value is added to the sheet.
- **If the sheet cannot be read** (live session): the dropdown holds only "— not recorded —", a note says "Category list unavailable right now — the Coin button still works", and the Coin button works (the value shows in the dropdown even though the list lacks it). If the list loaded but has no "Coin", the button is off with a note. Nothing else breaks.
- `COIN_DEFAULT_CATEGORY = "Coin"` is the one place the literal lives. `ALL_WRITABLE_COLUMNS` already had Category and Finish: no allow-list change, no new All writer.

**Idempotent Promote (S4).** `promoteCoinDraftToAllSheetUnlocked()`: if the first `findAllSheetRowNumber` finds nothing, it waits `PROMOTE_RELOOK_MS` (1500 ms; test seam `__setPromoteRelookMsForTest`, which `tests/harness.js openApp` sets to 0 unless `realPromoteRelook`) and looks again before creating. A row found on the second look, or the lone row named by `createAllSheetRow`'s tripwire (the error now carries `code: "ALL_ROW_EXISTS"` and `rows`; its message and throw are unchanged), is adopted. **Promote never overwrites a row that is already on the sheet (Ray, 5 Nov 2026; F7, then F3).** This covers every way Promote can find the coin's row: the first look (a Force Added coin later linked by Re-check, or a retry after a failed bookkeeping step), the second look after the wait, or the createAllSheetRow tripwire. One compare, `allRowHoldsCoinDraft(rowNumber, draft, force)`, runs BEFORE anything is written, with the conflict check's own comparison (`cellsEqual`). Only fields the draft would actually write are looked at (a value on the sheet where the draft is blank was added by hand and stays); each is one of equal, `fills` (the sheet cell is BLANK where the draft has a value) or `conflicts` (the sheet cell holds a DIFFERENT value).
- **Fully identical (CoinID included):** nothing is written (no LastModified stamp, no Reviewed blanking); Promote finishes normally, `{ ok, adopted: true, written: [] }`; the caller marks the draft Promoted and moves files by the usual rules.
- **Only blank cells differ** (F3; a keys-only row left by a failed write, for instance): just those cells are filled, in ONE `saveCoinRowToWorkbook(id, fillValues, snapshot, { gate })` call whose snapshot is the row as compared (so a row that moved in between blocks the write). It is the ordinary audited save writer, so it stamps LastModified and blanks Reviewed like any app save; `buildRowCellEdits` still keeps date columns as real dates and stops ranges at formula columns. Then Promote finishes normally: `{ ok, adopted: true, filled: [columns], written: [...] }`.
- **Blank CoinID on the sheet, draft has one** (expected after Re-check): written LAST, with `writeCoinIdCell(row, coinId, { stampLastModified: true })`, the narrow single-column writer; the CoinID cell and the LastModified cell go in ONE request (Reviewed is not blanked, as for the Set link). With nothing else to fill this is the whole write: `linkedOnly: true`. A fill and a link are two requests (fill first, so a failed link leaves a row a retry finishes).
- **Any cell holding a DIFFERENT value** (`conflicts`): nothing is written to All, the draft is left unchanged (not Promoted, files not moved), the result is `{ ok: false, reason: "row-differs", differs }`, and the toast lists each such field as "Column: on the sheet <value>, in the draft <value>" (date columns shown as dates, blanks as "(blank)") followed by "Fix the row or the draft, or use Mark as promoted." Blank cells are not listed.
- **A different non-blank CoinID** is refused outright, and two rows with the id remain a hard error. `force` (Force Add, which writes CoinID blank on purpose) skips both CoinID rules.
- A freshly created row (the id was not on the sheet) still goes through `saveCoinRowToWorkbook(id, values, null)`; that is the only path that writes ALL the draft's fields, and only into a row this Promote just claimed. `completeAddCoinSave`'s direct save and Force Add's own first write are unaffected.
- **Mark as promoted** (DOCKET_STAGING.md) runs the same compare with `force = true` (it never touches CoinID): it fills blank cells first, keeps the sheet's values for conflicting cells ("Kept the sheet's Cost (99); the draft had 3."), and only then closes the draft; if the fill fails the draft stays open.
- **Not changed / for later:** the refusal message says "or use Mark as promoted", but that card is only shown for a draft that is NOT `allRowWritten`, so a Force Added draft that Re-check re-linked (flag set) has no such button; recorded as F8 under (al).

**Bookkeeping (S1).** `finishCoinDraftWrite()`: a failed coin.json re-read falls back to the in-memory draft; the Promoted + allRowWritten write comes first and is retried once (`__setFinishWriteRetryMsForTest`); a second failure is reported ("is on the All sheet, but tidying up afterwards failed"); the live-coins refresh and redraws are best-effort. Draft-side parts (S2, S3): see DOCKET_STAGING.md.

**Tests.** `tests/verify_addcoin_finish_category_gate.js` (44 incl. self-check: form gate A, save-time belt B, Promote gate and Force Add exception C, Category control / Lookup_Categories / bullion exclusion D, Staging-edit restore and save E) and `tests/verify_draft_cleanup.js` (43). Negative controls, each FAILS on main: A1 (one catalog row + blank Finish is not confident), C1 (a blank Finish / Category draft is refused), S-a (re-read throws, the draft still ends Promoted), S-d1 (a column read that lags once no longer ends in "already appears on the All sheet", Ray's exact error). Existing suites changed to follow the design (set a Finish / Category, never weakened): see HISTORY.md.

**Not verified:** a real device; the real Lookup_Categories sheet (the mock list only); the 1.5 s wait on a real workbook; Mark as promoted on a real leftover draft (AY-00760's on _Testing is the natural check); `PROMOTE_RELOOK_MS` against a real lag.


## Build 3 of the November 2026 review: data safety part 1 (A1, A12, A2, A16, A4, B1) (branch `claude/build3-data-safety`, 15 Nov 2026; MERGED 16 Nov 2026 by fast-forward to `bc9b260`)

Plan: docs/REVIEW_BUILD_PLAN_2026-11.md "Build 3"; findings: docs/REVIEW_2026-11.md. Suite: `tests/verify_build3_data_safety.js` (P, N, W, D, R, B blocks); the failure sweeps (`tests/verify_fi_*.js`) lost their A2, A4 and A16 lines (and 6 A8 lines, below).

### A1: Staging listings page, and a new draft's first write never overwrites
- `RealGraphClient.listChildren(folder)` asks `$top=LIST_CHILDREN_PAGE_SIZE` (999) and follows `@odata.nextLink` to the end (cap `LIST_CHILDREN_MAX_PAGES`, 200, only against a link that never ends). A 404 on the FIRST page is an empty folder; any failure on a later page THROWS: a partial list is never returned, so `reserveNextCollectionId()` refuses instead of guessing. The mock client's `listChildren` is unchanged (it has no pages).
- `writeNewDraftJson(folder, fileName, draft)`: a NEW draft's first `coin.json` / `set.json`. The draft carries a random `firstWriteToken` (`newDraftToken()`, 24 hex). First the folder is listed: anything in it other than `fileName` refuses (`DRAFT_ID_IN_USE`, `draftIdInUseError`: "AY-… is already in use in Staging — nothing was overwritten. Save again to use the next free id."), which also stops a coin and a Set sharing one folder. Then `uploadJson(path, draft, NO_OVERWRITE)` (`uploadJson` gained an `opts` argument; the real client sends `conflictBehavior=fail`). On a 409 the file there is read: this save's own token returns `"already"` (an earlier attempt of this same save whose answer was lost) and the save carries on; anything else is `DRAFT_ID_IN_USE`. Any other failure throws as it is: whether it landed is NOT known, and the caller keeps the id and token (below).
- Every later write of the same draft is the ordinary `writeCoinDraft` / `writeSetDraft` (replace): it is that draft's own file.
- Left alone on purpose: the token stays in the draft (harmless; the fi sweeps drop it from their compare like a time stamp). Graph's real page size and order for a folder's children were not checked (Microsoft's docs could not be reached); the fix does not depend on either.

### A12: only exact AY-##### names count in Staging; stage.html retired
- `STAGING_DRAFT_FOLDER_RE` (`^AY-\d{5}$`) and `stagingFolderIdNumber(name)`: `readMaxReservedIdFromStaging()` counts only those. The old `reservationIdNumber()` (parseInt after "AY-") still reads All's own column, so a child id `AY-00012-A` on All still counts as 12.
- `stage.html` is a plain notice page ("This form was retired", a link to `app.html`; no sign-in, no script, no form; Ray's Q3). `verify_files_picker` pins 30 inputs (was 38) and 16 camera inputs (was 20). Ray removes the `stage.html` redirect URI in Entra when convenient; nothing depends on it.

### A2: a first save that does not finish keeps everything and finishes under the same id
- `uploadCoinDraftPhotos()` now records per entry: `firstSaveNames` (the names given), `stagingLanded` (names that landed), `stagingTried` (a name sent with no answer: it may have landed), `uploadError` ("uploading the photo: …" / "uploading its original: …"), and returns `reasons` per failed file. A photo counts as uploaded only when its crop AND its original landed (a half pair is finished by Save again under the same names). `uploadCoinDraftReceipt()` records `firstSaveName` and `stagingTried`.
- `completeAddCoinSaveUntimed()` (new coin): the first write is `writeNewDraftJson`. `addCoinPendingFirstWrite` ({ id, token }) is set before it and cleared once the outcome is known; while it is set, Save again uses that id and token (no new reservation), so a lost answer is found by its token. `resetAddCoinForm()` clears it. Its failure toast no longer says "nothing was written": "Couldn't save AY-…: … Your entry is still here — tap Save again: it keeps AY-… and finishes whatever landed."
- After the uploads and the final draft write: if any file failed OR the final write failed, `enterFirstSaveRetry(collectionId, draft, { receiptName, recorded, direct })` instead of the reset. The form becomes the Staging-draft edit of the same id: a photo that landed and is in coin.json is a stored photo (`stagingStored`, as `beginCoinDraftEdit` loads it; `stagingRawUrl` from its own original); one that landed but is not in coin.json yet (the final write failed) is `stagingUploaded` with its `stagingNames`; a failed pick stays as it was with `stagingNames` = the names it was given. The receipt likewise (stored, uploaded-not-recorded, or still picked with "Not saved — tap ↻"). Touched fields are cleared (the draft holds them). Banner: "AY-… is in Staging, but its save didn't finish. What didn't upload is still here — tap Save again to finish it [and put the coin on the All sheet]." The Staging button reads "Save again". `editDraftFiles.firstSave` = { direct, recorded }; when `recorded` is false the leave guard counts one unsaved field (the draft does not hold this form yet).
- Save to Database with a failed file stops at the draft (Ray's Q4); the toast says the coin was NOT put on All yet.
- Save again is `saveCoinDraftEdit()`: `uploadStagingEditFiles()` sends only what did not land; a `stagingTried` name is checked first (`getItemMeta` + `sameFileBytes`): the same bytes are adopted, different bytes are refused as a taken name. The receipt the same way. When `firstSave` is set, coin.json is written exactly as a clean first save writes it: photos in the form's order (`firstSavePhotoOrder`), the "Some captured files failed to upload" line dropped, no `editedDate`; then Add Coin resets to a new coin (no navigation), and when `direct` was set and the match, Finish and Category still hold, it promotes (`promoteCoinDraft`) as the first save would have.
- The Save to Database double-row case (Build 2's sweep, Ray's Build 2 Q4) is closed: a failed or lost final draft write no longer leaves a filled form whose Save reserves a second id; the second Save finishes AY-… and puts ONE row on All.
- KNOWN lines deleted: A2 30 (staging 12, database 18). Also 6 A8 lines in `verify_fi_addcoin` ("C4 reported nothing written, but: files +N") went with it: that path no longer says "nothing was written" (it carries on under the same id). A8's seventh line (`verify_fi_edit_coin`) stays for Build 8.
- Left alone: the general Staging-draft edit still re-chooses names after a failed retry (a second failure of a lost-answer upload can still leave an unlisted copy in Staging: A14's shape, Build 5). Promoting the draft from Staging Review while the form still holds failed picks makes Save again refuse ("already on the All sheet") with the picks still on screen. Ray, 15 Nov 2026 (Build 3 Q4): backlog only, (ce).

### A16: Add Set's start writes set.json first and never overwrites
- `startSetCapture()` (new Set): `set.json` first through `writeNewDraftJson` (token, no-overwrite), then the whole-set photo and the receipt, then `set.json` again with their names. `addSetUnfinishedStart` ({ id, token, createdDate, firstWritten }) makes the same button finish the SAME id after any failure (never a second reservation); cleared on success, on `DRAFT_ID_IN_USE`, and by `showAddSetStep1()`. Failure toast: "Couldn't finish AY-…: … Your Set is still here — tap the same button again: it keeps AY-…".
- `uploadDraftPhoto(collectionId, fileKey, fileName)` (whole-set, receipt, child photos, Step 1 resume): never over an existing file. The plain name when free; a file already there with the SAME bytes is this photo and is used as it is; otherwise `_02`, `_03`… (`FREE_NAME_MAX_TRIES`). The old upload replaced the file.
- KNOWN lines deleted: A16 4. The fi_add_set retry now presses the button again after a start that said it failed (a failed start can leave its draft, so "no draft yet" no longer tells it).

### A4: Reject never deletes the only photos of a coin on All
- `performRejectStagedCoin()` keeps the draft-flag refusal and adds `rejectOnAllRefusal(id)`: refused when `allRowKeysSentThisSession` holds the id (filled by `writeNewRowKeyCells` BEFORE the key write is sent, so a lost answer and Graph's read lag are covered; memory only; a new test client clears it), when a fresh read of All (`findAllSheetRowNumber`) shows it, and when that read fails ("Couldn't check the All sheet … so nothing was deleted"). The refusal says to use Mark as promoted.
- `finishCoinDraftWrite()`: when the status write fails twice it still runs `refreshAfterCoinRowWrite()` (the loaded rows, the draft cache, the Needs Attention hub and Staging redraw; split out of the old tail) before throwing, so the card changes at once to "Already on the All sheet: Mark as promoted".
- Toast (`coinDraftNotClosedText`, Promote and Force Add): "AY-… is on the All sheet, but updating its draft failed: …. Its photos are still in Staging — tap Mark as promoted (Staging Review or the Docket) to finish." (was "… tidying up afterwards failed … photos retry at next launch", untrue in this state).
- The fi sweeps' A4 check now asks Reject itself (it runs against a client that refuses every delete and counts whether Reject tried); the 8 A4 lines are deleted. The launch-retry part of A4 is Build 5.

### B1: why a save failed, and the last 10 saves
- `saveFailureReason(e)` (one line, at most 120 characters). A Graph call that fails inside a timed save is noted as "Graph … (failed: <reason>)". `commitGalleryPhoto()` sets `entry.saveStep` ("choosing its file name", "uploading the photo", "uploading its original", "writing its Photos row"); `savePendingPhotos()` keeps `failedReasons`, and `photoSaveFailureText()` adds "Why: <file> — <step>: <error>." The Add Coin first save and the Staging-draft edit toasts carry the same reasons.
- Docket > About: `recentSaveTimings` keeps the last `SAVE_LOG_KEEP` (10) saves, newest first; each has its headline ("Last save (…)" keeps `id="docketLastSaveLine"`, older ones "Save before that (…)") and its own steps; "Copy the save log (N)" copies `saveLogText()` (target and build commit in its first line) through the clipboard, or shows it in a dialog to copy by hand. Memory only (Ray's Q5).

### TEST round fixes (Ray's device TEST of Build 129 · `051c29a`, 15 Nov 2026)
- B-1 (blocker): Add Set's start saved only the Package / OGP front (as set.jpg); every other photo of its photo section (Whole set front / back, Package back, COA, Other, sub-group photos) lived only in memory and was dropped behind "Reserved … set saved". Present on main too (a probe against `79e9bf4` gave the same result: set.json + set.jpg only); not caused by A16. Fixed: see docs/ref/ADD_SET.md "Add Set saves every photo (B-1)". Also found in passing: Step 2's Pause swallowed a child photo upload failure and said "Left as Draft"; it now says the photo did not upload.
- F-1: Add Set's saves are timed into the save log: `startSetCapture` (labels "Add Set: reserve and save", "Add Set: finish the start of AY-…", "Add Set: save Step 1 of AY-…") and `saveCurrentChild` ("Add Set: save a coin of AY-…"), each noting its outcome.
- F-2: every exit of the Add Coin first save notes its outcome (`noteSaveOutcome`): "not finished: … didn't upload (file — step: error); AY-… is in Staging, nothing on All; the form waits for Save again", "failed: the draft's first write (…)", "refused: … in use", "saved AY-… to Staging with N files", "saved; promoted AY-… to All". The Staging-draft edit notes "not saved: … didn't upload" or "saved changes to AY-…".
- F-3: `addCoinSaveLabel()`: a Save again that finishes a first save is "Add Coin: Save again, finishing AY-… (then Promote to All)" (or "… in Staging"), and notes "draft finished; promoted AY-… to All"; a Staging edit is "Add Coin: Staging edit of AY-…".
- F-4: `showToast` keeps a message over 130 characters up for 1.8 s + 70 ms a character, at most `TOAST_LONG_MAX_MS` (25 s); shorter ones are unchanged. Not tap-to-dismiss: the toast has `pointer-events: none` and turning that on would block taps on the screen behind it.
- F-5: the first save's toast counts files as Staging Review does (every photo file and the receipt): Holder + Reference + receipt is "with 3 files".
- F-6: the button in A2's retry state reads "Save again" (as this write-up says); the failed photo's tile said "Not saved — tap Save changes again" (`DRAFT_NOT_SAVED_TEXT`, the Staging edit's words). It now follows the button: `draftNotSavedText()` gives "Not saved — tap Save again" while `editDraftFiles.firstSave` is set.
- Tests: `verify_build3_data_safety` S1-S3 (B-1, F-1) and L1-L4 (F-2/F-3, F-5, F-4, F-6), 27 checks; `verify_fi_add_set` now has a Whole set front photo in its flow (its sweep found that a failed final set.json write left that photo out of set.json on the retry; fixed before commit, `setDraftSaved`).

### Not verified (Build 3)
- Nothing here ran on a device or against real Graph: paging with a real `@odata.nextLink`, `conflictBehavior=fail` on a JSON upload, the clipboard on the S25. Device TEST steps: the build report and docs/BACKLOG.md "Unverified on a real device / LIVE".

## Build 5 of the November 2026 review: Promote / photo save (A5, B3, A3, B4, A18, A14, N1, (bv)) (21-29 Nov 2026, branch `claude/build5-promote-photo-save`; MERGED 29 Nov 2026 by fast-forward on Ray's go-ahead after his device TEST and re-check)

Plan and Ray's answers: docs/REVIEW_BUILD_PLAN_2026-11.md "Build 5 full plan". Code map: docs/CODEMAP.md "Promote / photo save". Suite: `tests/verify_build5_promote_photo_save.js` (43 checks).

### A5: a new Photos / Receipts row is one request, and a retry finds it
- `patchRecordRow` sends the row range AND each real date cell's value + `numberFormat` in ONE `patchWorkbookRanges` call (one `$batch`, the date edit after the row). It used to be two calls; a failure of the second left a row that the save called failed. Every caller gains it (Photos and Receipts rows, detach, Purge's field clear). A part-landed batch still throws `batchWriteError`; the item stays pending.
- A REPEATABLE photo (Reference, Other, COA, Package) whose row an earlier attempt already wrote is found by the same CollectionID AND Filename (letter case ignored) and written again in place with its own PhotoID (`writeOnePhotoRow`): never a second row for one file. The same Filename under another CollectionID is never reused. Single-slot types already found their row by type and sub-group.

### B3: one Photos read per Save
- `writePhotoRowsBatch(collectionId, items)`: ONE write step (`runWorkbookStep("Photos rows")`), ONE hold of `withRecordRowLock(PHOTOS_TABLE_NAME)`, ONE read of the Photos tab (`readPhotosTableForWrite`: header fresh, PhotoID column, the table's cells), and one request per row. Each row is decided from that read: a single-slot match, the Replace's own row (`replacePhotoId`), A5's reuse, else the first blank row (`claimRecordRow` with the read; the PhotoID minted by `mintRecordIdFromColumn` from the read column and `lastMintedIds`; the row noted in `claimedRows` before its write). `writePhotoRow` is a batch of one.
- The first row that fails stops the batch: the rest are "not tried: an earlier Photos row did not save" and stay pending (after a failed or unanswered write the read no longer describes the sheet). A session change before anything was written re-reads once (`runWorkbookStep`).
- The read lives for one Save (`photoSaveScope`, `withPhotoSaveScope`: `savePhotosAndLabels` and a promotion's records), is kept in step with the Save's own writes (`notePhotoRowInRead`), dropped after any failed write (`dropPhotoSaveRead`), and never carried to another Save.
- `savePendingPhotos`: every photo's files first (`uploadGalleryPhotoFiles`), then all their rows in one batch (`galleryPhotoRowItem`, `noteGalleryPhotoRowWritten`); `commitGalleryPhoto` = the two halves for one photo (the immediate path).
- Labels (`writePhotoLabelInStep`) and removals (`detachPhotoRowWhere`) use the Save's read too. Every write to an EXISTING row (a Replace's file cells, a label, a removal, A5's reuse) first reads that ONE row and checks its PhotoID and CollectionID (`checkPhotoRowAt`; 1 request, it was a whole-table read of 3).
- `claimRecordRow(sheet, table, idColumn, map, ctx)` is the one claim: `writeRecordRowInStep` (Receipts, and any record row) uses it without a read (as before: the column, then up to `RECORD_ROW_CLAIM_ATTEMPTS` row reads), the Photos batch with its read. `addTableRow()`'s callers are `createAllSheetRow()` and `claimRecordRow()`.
- Measured on the mock: a Save of four new photos 38 requests -> 15 (4 name checks, 4 uploads, 3 reads, 4 row writes).

### A3: a promotion is finished only when everything landed
- `finishPromotionFiles(draft, kind, moves, record, writeDraft)` (coin: `movePromotedCoinFiles`; Set: `movePromotedSetFiles`): every move, then (only when all moved) the records; `filesMovedOnPromotion` is set only when every move AND every Photos / Receipts row landed. Otherwise the result names each file and why (`unfinished`), kept in memory for the Docket (`promotionProblems`). A move that throws is caught per file (the others still run). Marking the draft finished that fails after everything landed is "not finished" too (the next launch re-records, which A5 makes safe). One run per id at a time (`runPromotionFilesOnce`, `promotionFilesInFlight`).
- Promotion rows go through the batch (`recordPhotoRowsInto`; a Set's rows in one Photos read, one batch per record); `out.reasons` carries each failure's reason.
- `processPromotedCoinDrafts` (launch) retries every coin draft with `allRowWritten` (or status Promoted) and files not finished, WHATEVER the status (`coinPromotionUnfinished`): a Force Added coin (status Ready) used to be skipped for good. A draft without `allRowWritten` is never this retry's (Reject / Mark as promoted, Build 3). Sets: `setPromotionUnfinished` (status Promoted and files not finished), as before.
- `finishCoinDraftWrite` returns the move result (`{ moved }`); Promote, Force Add and Mark as promoted show a second toast when the photos are not finished (`promotionUnfinishedText`: "AY-… is on the All sheet, but its photos are not finished: <file> — <why>. Nothing was overwritten. The app tries again at each launch; the Docket lists it (Try again there)."). The timed save's outcome says what the files did (`notePromotionOutcome`; see the TEST round below).
- Mark as promoted (Ray's Q2) no longer skips the move, or sets the flag, when the coin already has Photos / Receipts rows: it runs the same move and records (a file already in CoinPhotos with its Staging copy gone counts as moved; an existing row is reused or replaced in place).
- The Docket row: docs/ref/DOCKET_STAGING.md "Promotions whose photos are not finished (Build 5)".

### B4 + A18: Promote moves files with Graph's move
- New client method `moveItem(srcPath, destPath, opts)` (both clients; in `GATED_GRAPH_METHODS`). Real client: `PATCH /me/drive/root:/{src}?@microsoft.graph.conflictBehavior=fail` with `{ parentReference: { id }, name }` (a Set's files are renamed on the move); the folder id from one `getItemMeta`, kept per folder path on the client (`_folderIds`); a 409 throws `e.conflict`. Mock: moves the store entry; 409 on a taken name with no-overwrite; 404 for a missing source.
- `moveFileWithoutOverwrite(m)`: look at both ends (`getItemMeta`); source gone and destination there = "already moved"; destination taken: sizes differ = refused with nothing downloaded, same size = the byte compare (`sameFileBytes`), identical = the Staging copy deleted, different = refused; destination free = `moveItem` with `NO_OVERWRITE`; a 409 goes to the compare; a move with no answer looks at both ends again and is never re-sent blind; A18: after the move the destination's size must equal the source's ("size differs … left as it is", nothing deleted). Per file: 3 to 4 small requests, no transfer (before: 5, two of them full transfers).
- TEST builds only: Docket > About > "Next move: skip the look first" (`testSkipNextMoveLook`, `syncSkipLookSwitch`, wired at start-up by `wireSkipLookSwitch`): the NEXT move skips the look, so a device TEST sees what Graph itself does on a taken name; it switches itself off; never shown or honoured when `WRITE_TARGET` is "live".
- `uploadBytes` stays in both clients: nothing in the app calls it after B4, but several suites seed fixtures with it and the session-gate suite calls it (Ray, 21 Nov 2026: removed unless a test needs it; BACKLOG line).

### A14, N1, (bv)
- A14: `commitGalleryPhoto`'s upload (`putNew`, inside `uploadGalleryPhotoFiles`): a 409 whose file holds EXACTLY these bytes and that no Photos row names (`coinPhotoAdoptable`) is adopted: nothing is sent, the row is written. The kept original gets the same rule. Anything else is never overwritten and the next Save picks a new name (as before). The lost-answer case: a network error keeps the name (only a 409 clears it), so Save again meets its own file.
- N1: `commitReceiptCaptureInStep` calls `opts.onSending(filename)` BEFORE the upload; `savePendingReceipt` keeps it (`p.sentName`) and the retry passes `landedName: p.landedName || p.sentName`; the existing byte check decides.
- (bv) (Ray's Q7): `savePendingPhotos` counts "replaced" only when the pick was a Replace or Recrop of a stored photo (`entry.saveWasReplace`, noted from `entry.pendingReplaces` at the Save's start), whichever attempt lands it; everything else is "added". The save log notes "no upload for …: it landed on an earlier attempt" and "adopted …".

### Tests, negative controls, KNOWN lines
- `tests/verify_build5_promote_photo_save.js` (43 checks): R1-R5 (A5), Q1-Q4, Q6-Q8 (B3; Q5's "session change re-reads once" is `runWorkbookStep`'s own behaviour, covered by verify_workbook_session_bk), P1-P9 (A3, incl. the Set side P7 and Mark as promoted P8), M1-M8 (B4), Z1 (A18), U1-U4 (A14), V1-V2 (N1), W1-W2 ((bv)), T1-T2 (the TEST switch).
- 15 negative controls, each put in and taken out, each failing its named checks: A5 reuse off (R1, R3, P3, P6 and the A5 fi_ lines back); row and format split again (R1-R3, Q1, Q6); one Photos read per photo (Q1, Q4, Q7, Q8); no stop after a failed row (Q6, P2); the flag set whatever the records say (P1, P2, P3, P7 and fi_promote's A3 lines back); the launch retry for status Promoted only (P3 and fi_force_add's lines back); Mark as promoted's skip back (P8); the Docket row off (P1, P5); no look first with an overwriting move (P5, P5b, M2, M3, M6, T1, T2); an unanswered move re-sent blind (M4, M5); A18 off (Z1); A14 off (U1, U4 and the A14 fi_ lines back); N1 off (V1 and fi_receipts' line back); (bv) old count (W1); the TEST switch shown on LIVE (T1).
- fi_ KNOWN lines: deleted A3 105, A5 24, A14 3, N1 1 (as planned). Not planned: A5's one-request row changed the swept requests, so 2 N4 lines and 2 A17 lines now carry the new label ("Photos!A#:H#,G#:G#", "Receipts!A#:D#,D#:D#"), and 4 N4 lines and 2 A17 lines are gone because the separate date-format request they named no longer exists to fail (N4 and A17 are NOT fixed: Build 7). 148 -> 9: A17 2, A8 1, N2 3, N3 1, N4 2. Test changes that follow the design (none loosened): the draft flows and fi_addcoin read "not finished" as not saved; fi_edit_coin pins its three writes exactly; `tests/fi_lib.js` labels `moveItem`; verify_date_writes_real_dates P7 finds the date edit inside the row's call (+ P7b: one call per row); verify_photos_wait_for_save W3c expects the removal's one call; verify_draft_cleanup S-b6 (Mark as promoted runs the move; + S-b6c: a recorded photo whose file is nowhere is not finished); verify_phase2_and_retest_batch G (its fixture has a Receipts tab, since the flag now needs the receipt row); verify_replace_never_overwrites R8c / R8d (the move is Graph's move, no upload).
- Gate (one full run, at `75acbf0`): 5370 passed, 0 failed, 0 page errors, 116 suites, 231 s (5325 + 43 new + 2 added checks).

### Left alone on purpose
- The All writers (invariant 2's six functions), Promote's All side, the receipt naming, Staging-edit uploads (Build 3), Add Set's draft uploads, Purge (Build 7 owns N2-N4 and (ch)), `findPhotoRowByPhotoId` (Purge still uses it), the name checks before an upload (`getItemMeta` per name: OneDrive is the store).
- Sets (Ray, 21 Nov 2026, BACKLOG (cf)): A3 / B3 / B4 apply to the Set promotion code; nothing else; the set build reworks Set promotion.

### TEST round (Ray's device TEST, TEST Build 136 · `0f7429f`, S25, _Testing, 29 Nov 2026)
- Results: step 1 PASSED (four-photo Edit Coin save on AY-00003: 15 requests, 18.0 s, saved); step 2 PASSED on Wi-Fi, not mobile data (Promote AY-00770: All row 629, 2 Photos rows; the moved file kept its 16:20 Staging time: a move, not a copy); steps 3-5 SKIPPED (Graph's move on a taken name stays unverified on a device; B4's look-first check is covered headless only); step 6 PASSED (Force Add AY-00771, Reference only: All row 630 and its Photos row); step 7 PASSED (Check files and rows found nothing from this TEST; its 30 unlinked CoinPhotos files are _Testing copies of the leftovers tidied on LIVE on 21 Nov). Step 8 and the LIVE step 0 come after the merge.
- F-1 (on main before Build 5): after a successful Add Coin save the drawer stayed open on a blank form (Ray saved twice). Now `closeAddCoinAfterSave()` closes it (Close Drawer, `navigate("dashboard")`) after a new Save to Staging, a Save to Database and a Save again that finishes a first save, as the Staging-draft edit already returns to Staging Review. A save that did not finish keeps the drawer open (the form waits for Save again).
- F-2 (on main before Build 5): Save to Staging accepted a completely empty form and wrote an empty draft (AY-00772). Now `saveAddCoinForm` refuses a NEW coin (not a Staging-draft edit, not a first save waiting to finish) when `addCoinFormIsEmpty()`: no photo in the Add Coin gallery, no receipt (file or Binder pick), and every field in `ADD_COIN_DETAIL_FIELDS` blank (Denomination, Year, Mint Mark, Variety, Description, Finish, Designation, Error, Grade, cert number / SerNo). Fields that fill themselves (Category's default, Status "Owned", the Value date) and the purchase fields do not count. Message (`ADD_COIN_EMPTY_TEXT`): "Nothing to save yet: add a photo or the coin's details (Denomination, Year, Description …) first. Nothing was written." Nothing is reserved or sent.
- F-3: Promote and Force Add are each ONE timed save (`promoteCoinDraft` / `forceAddCoinDraft` wrap `promoteCoinDraftUntimed` / `forceAddCoinDraftUntimed`): the All row, every look and move and every Photos / Receipts row are its steps, and its outcome says what the files did (`notePromotionOutcome`: "promoted to All; every file moved and every row written (4 files)" or "...; photos not finished"). Force Add had no timed entry (its writes were "Write outside a timed save" lines); Promote's ended after the All row. Inside another save (Add Coin's Save to Database) the outer save keeps its own outcome and a "photos not finished" is passed up (`promotionOwnsTiming`). Docket Try again ("Try again: photos of …") and each launch-retry draft ("Launch retry: photos of …") are timed too, so their writes do not fill the 10-entry log one write at a time.
- Staging Review's group heading "Marked ready — waiting on reconciliation" (from when Copilot reconciled) is now "Ready to promote". A Ready draft with no CoinID also sits in that group (it needs Re-check or Force Add first; its row says so).
- F-4 (investigated, not fixed): the All write with LastModified last (7 ranges in one `$batch`) took 7.3 s / 7.4 s against about 1.2 s for other batches. Most likely cause, from the code: `patchWorkbookRanges` chains every sub-request with `dependsOn`, so Graph runs the 7 range PATCHes one after another, and each is a separate write into the All table, whose calculated and formula columns (Total, SpotValue, GradeNum on about 1,555 rows; Receipt / Obverse / ... lookups into Photos and Receipts) Excel recalculates after each write; a Photos row batch is 2 sub-requests on a tab with no formulas. LastModified itself is not special: it is one more chained range, last by rule (F1). Not proved here (the save log times the whole POST, not its sub-requests). A fix: (ax) 2b D1, already shelved, "data ranges in parallel inside the $batch (measure)": the data ranges without `dependsOn`, LastModified depending on all of them; a part-landed batch then lands in any order (`batchWriteError` already reports by index). Cost: S to M with tests, plus a device measurement first (a TEST build timing a 1-range against a 7-range write) because Excel may serialise them anyway, in which case the gain is nil. Fewer ranges is not possible: a range must stop at a formula column (invariant 1).
- F-5 (Ray's review of the round, 29 Nov 2026): taps never fall through a toast. The toast used to have `pointer-events: none` at all times, so ANY tap on it, not only one as it disappeared, went to the button underneath (Ray's tap landed on Save to Staging; Force Add, Reject or Promote were as exposed). Now a shown toast catches taps (`.toast.show { pointer-events: auto }`) and a tap on it closes it and goes no further (`toastTapGuardListener` on `window`, capture phase: it swallows the tap's pointer, mouse, touch and click events and closes on pointerup or click, since a cancelled touchstart sends no click on a phone). For `TOAST_TAP_GUARD_MS` (500 ms) after any toast goes (timed out or tapped; `hideToast` records its area plus `TOAST_TAP_GUARD_MARGIN_PX`, 8 px), a real tap inside that area is swallowed; taps elsewhere and a script's `click()` are untouched (only `isTrusted` input is guarded). The display times are unchanged (Build 3's up to 25 s, `TOAST_LONG_MAX_MS`). Toasts hold text only: none has a button or link, so nothing inside a toast was tappable before or after. The "Not saved — tap Save again" / ↻ marks are on the photo tiles in the page, not in a toast; they behave as before, except that a tap on a tile lying under a toast's area within 500 ms of that toast going is swallowed like any other (tap again). Tests: F-5a-g (real mouse input; the test page has no touch screen, so the touch path is for the device re-check); 2 negative controls (the toast letting taps through: F-5a-c; the guard off: F-5b, F-5d).
- Tests: +7 checks in `tests/verify_build5_promote_photo_save.js` (F-2, F-2b, F-1, F-1b, two F-3, H1; 50 in all); 4 negative controls (the empty-form refusal off: F-2; no close after a save: F-1; Promote / Force Add timed as before: both F-3; the old heading: H1). verify_addcoin_bugfixes 16.2 / 16.5 follow the new heading; verify_build3_data_safety L1 caught the nested-outcome case (fixed by `promotionOwnsTiming`).

- Ray's re-check (TEST deploy at `a6cd58e`, S25, _Testing, 29 Nov 2026): all passed. F-1: a successful Save to Staging closed the drawer. F-5: a tap on a toast closed it and the Cabinet drawer underneath did not open; a tap as a toast timed out was ignored, one a moment later worked. F-2: an empty Add Coin save was refused ("Nothing to save yet"), no folder made. The Promote log: "Promote AY-00772" is one entry, "promoted to All; every file moved and every row written (1 file)", 36.4 s; per file getItemMeta source, getItemMeta destination, moveItem, getItemMeta after; the Photos row inside the same entry. Seen in it: the 6-range All write waited 6.2 s (F-4 again), and the Staging list refresh after the Promote took about 9 s of the 36.4 s (every draft's coin.json / set.json read; BACKLOG under Build 9).

### Not verified (Build 5)
- Graph's move on a personal OneDrive (TEST steps 3-5 were skipped, 29 Nov 2026; the look-first check is covered headless only): `conflictBehavior=fail` on a taken name, moving by `parentReference.id` of a folder found by path, and that a moved file keeps its dates (TEST steps 2-5 decide; Q6: B4 comes off if Graph renames or overwrites).
- The request counts and times on a phone (only the mock's counts are measured); a Set promotion on a device (headless only, Q9).
