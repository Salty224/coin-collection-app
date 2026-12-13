# Reference: ADD_SET (moved out of CLAUDE.md)

Read this file when: touching Add Set (Step 1/2, Set drafts, sub-groups, Set promotion).
The design head of "Add Set + real write layer" now sits at the top of this file (moved from CLAUDE.md in the (am) slimming, 4 Nov 2026), followed by its continuation.
Back to [CLAUDE.md](../../CLAUDE.md). Line numbers in this file's pointers refer to CLAUDE.md as it was at commit `21bcd95`, before it was slimmed (see [docs/INDEX.md](../INDEX.md)).

### Add Set + real write layer (BUILT and merged to main)
The app's first real OneDrive **write** layer, plus a new **Add Set** capture
flow that uses it and a durable **CollectionID reservation** module. Built to
a 3-part spec; all 12 clarifying answers are baked in. Verified entirely
headless via a mock Graph client (77 assertions); the real live-against-a-copy
run is Ray's to execute (see the numbered checklist committed alongside,
`docs/ADD_SET_LIVE_RUN_CHECKLIST.md`).
**Merge status correction:** this was previously flagged in this file as
"held on branch `claude/add-set-reservation`, NOT merged" — that was stale.
It was actually merged to main in an earlier session, and every subsequent
round of work (Needs Attention hub, Sets checklist, Medal tab, receipt-to-PDF,
this Bug 3 fix, etc.) has been built directly on top of it in main.
`claude/add-set-reservation` has no commits of its own that aren't already in
main's history — **main is now the source of truth for all Add Set/write-layer
work, full stop**; the branch name is kept here only as a historical pointer
to where this feature originated, not as a place future work should land.

**Two bugs found during Ray's live copy-workbook run, both fixed and
re-verified headless (checklist itself passed — B8-B9/C12-C14/D16/E19-E20 all
confirmed against real OneDrive data; these were refinements on top, not
architecture changes):**
- **Bug 1 — Pause used to discard whatever was typed but not yet formally
  saved.** Fixed via a new `partialChild` field on the draft (distinct from a
  real `children[]` entry — never counted as captured, never gets a
  CollectionID). The Pause handler reads the current form fields
  (`readChildFormValues()`, identity fields — see Bug 3 below for photos,
  which are handled separately) and persists them before navigating away;
  `renderChildStep()` restores them into the form on resume
  (`restoreChildFormValues()`) and clears `partialChild` the moment it's
  consumed, so a stale partial can't reappear after being shown once. A real
  save (`addChildToSetDraft()`) always clears any leftover `partialChild`
  too, since a formal save supersedes it. Pausing a genuinely blank form
  leaves `partialChild` as `null` rather than persisting an empty object.
  **Superseded in part by Bug 3 below**: this original fix explicitly
  excluded photos ("in-memory Files can't round-trip through a JSON draft,
  so they're deliberately not part of this") — that exclusion is what Bug 3
  fixes; the text-field persistence described here is otherwise unchanged.
- **Bug 2 — no way to correct `expectedChildCount` after Step 1, and hitting
  it produced a nonsensical "Coin 4 of 3."** Fixed two ways: (a) an inline
  "Expected count [Update]" control now sits on the child-capture screen
  itself, editing the flat `expectedChildCount` for an ungrouped set or the
  **currently-active sub-group's** own `expectedCount` for a sub-grouped one
  (`adjustExpectedCount()` — mutates the actual object inside `draft.subGroups`,
  not a copy, so the persisted write is correct); (b) once captured count
  reaches or exceeds what's expected, the progress line stops trying to show
  a fill-in-the-blank "Coin N of M" and instead reads "You've captured N
  coins — add another, or mark this set complete?" — for a sub-grouped set
  this triggers once **every** sub-group is full (`allSubGroupsFull()`), not
  per-group, since there's no single sensible "next group" left to name at
  that point. `currentSubGroupForNextChild()` now returns `null` (not a
  last-group fallback) once all groups are full, which is what
  `allSubGroupsFull()`'s equivalent condition relies on.
- 20 new headless assertions cover both: unsaved-then-paused fields
  surviving a resume and then being formally saved correctly, a blank pause
  not leaving a junk partial, adjusting count mid-capture on both flat and
  sub-grouped sets, and the graceful overflow message at exactly-met and
  past-met counts for both set shapes.
- **Bug 3 — a captured-but-not-yet-saved child photo didn't survive Pause.**
  Found during review of the Bug 1 fix (photos were explicitly excluded from
  `partialChild`), confirmed by design rather than a live reproduction, and
  fixed the same session. A photo is now uploaded to this draft's real
  Staging folder (`setDraftFolder()`, i.e. `CoinCollection/Staging/
  {CollectionID}/` under whichever `WRITE_TARGET` is active — same `"copy"`
  gating as every other Add Set write, unchanged) **the moment Pause is
  tapped**, not deferred to a formal Save — using the exact same
  `{childId}_obverse.jpg`/`_reverse.jpg` filenames `saveCurrentChild()`
  itself uses, since `nextChildCollectionId()` is stable for as long as one
  child-capture form stays open. Only the resulting **filename reference**
  is written into `partialChild.photos` — never the photo bytes — keeping
  the JSON draft small. `renderChildStep()` now also calls a new
  `restorePartialChildPhotos()` on resume, which fetches those bytes back
  from Staging and repopulates both the live preview and `addSetPhotoFiles`,
  so `saveCurrentChild()`'s existing upload call transparently re-uses the
  already-staged photo — no special-casing needed there, and Ray never has
  to re-take a photo that already exists in Staging. Guarded against a race
  where a fresh capture lands while the async restore is still in flight
  (checked both before the fetch starts and again right after it resolves,
  so the slower-to-arrive restored photo can never clobber a newer one Ray
  just took). A second Pause correctly overwrites the Staging file if the
  photo was re-taken, and falls back to the already-referenced filename
  (rather than uploading blank) if resume's restore hasn't finished landing
  yet when Ray pauses again. 23 new headless assertions (mock Graph client):
  photo persists byte-for-byte across Pause → resume, the reference is
  cleared once the child is formally saved (with the saved child's own
  record carrying the same unchanged photo bytes) and correctly replaced if
  the photo is re-taken instead, a Pause with no photo taken behaves exactly
  as before (blank `photos.obverse`/`reverse`, nothing uploaded), a fully
  empty Pause still stores `partialChild = null`, and the mid-restore race
  guard. Verified working for sub-grouped sets too (a separate ad-hoc check,
  not part of the saved suite files). The 6 existing suite files (77
  assertions) re-run clean alongside — 105/105 total across everything run
  this session, zero regressions.

**Structured Year field + child-coin pre-fill (BUILT, locked in).** Add Set
Step 1 had no structured Year — only free-text Set name/description — so
child-coin capture had nothing to pre-fill from and Year had to be retyped
by hand on every coin, even for a single-year set. Fixed per Ray's explicit
scoping (not open for further design questions): every catalogued Mint
product is tied to exactly one year; only a personal/custom grouping can
span multiple years — so Year is a required **either/or**, never a third
"blank" state.
- **New Step 1 field**: a number input (`#addSetYear`) plus a `Various`
  checkbox (`#addSetYearVarious`, reusing the existing `.grade-range-toggle`
  class rather than inventing a new one). Checking Various disables and
  blanks the number input, so the two states can't both hold a stale value.
  `readAddSetYear()` returns a specific number, the literal string
  `"Various"` (same convention the Rolls tab already uses for a mixed-date
  roll's own `year` field — reused, not reinvented), or `null` if genuinely
  neither was chosen — `startSetCapture()` blocks submission on `null` via
  the same `showToast()` validation pattern as the existing "give the set a
  name" check.
- **`draft.year` is no longer checklist-only.** It already existed as a
  draft field (populated only via the Sets-checklist deep-link, see that
  section below) — now `startSetCapture()` always sources it from
  `readAddSetYear()` regardless of entry path, so a checklist deep-link and
  a plain Add Set entry both end up going through the same real form field.
  `applyAddSetContext()` now pre-fills `#addSetYear` with the checklist
  tile's year (always a specific number, Various left unchecked) instead of
  passing it through a side-channel — genuinely simplifies that code path,
  not just adds to it.
- **Child pre-fill lives in `clearChildForm()`** (`prefillChildYear()`):
  a freshly-opened child form (first coin, or right after a save) pre-fills
  `#addSetChildYear` from `currentSetDraft.year` whenever that's a specific
  number; `"Various"` or a missing/legacy value (a draft written before this
  feature existed) leaves it blank, exactly as before. Applies identically
  regardless of sub-groups — sub-groups split by mint mark, not year, and
  this doesn't branch on `subGroups` at all. **Deliberately NOT applied**
  when resuming a Paused `partialChild` — `restoreChildFormValues()` is
  untouched, since a restored partial represents exactly what Ray had
  already typed/cleared, which must win over the Step 1 default. Still just
  a normal editable value either way — a per-coin override is respected and
  isn't sticky (the next child gets the Step 1 pre-fill again, not the
  override).

#### (continued) Add Set + real write layer (BUILT and merged to main)

The design part of this section stays in CLAUDE.md; this is the rest of it (original lines 5870-6175).

- Verified headless (19 new assertions, `verify_addset_year.js`): the
  required either/or block, the Various checkbox's disable/blank behavior,
  pre-fill on a specific-year set (including re-applying for a second child,
  not a one-shot), no pre-fill on a Various set, pre-fill applying
  identically across both sub-groups of a sub-grouped set (including after
  rolling from one sub-group to the next), a per-coin override being
  respected and not sticking to later coins, the checklist deep-link
  pre-filling the new field correctly, and a legacy no-year draft degrading
  gracefully. Two existing suites (`verify_addset_receipt_pdf.js`,
  `verify_bug3_photo_pause.js`) needed a Year value added to their own Step 1
  calls now that it's required — updated, not weakened; one of those
  (`verify_bug3_photo_pause.js`'s empty-pause test) switched to Various
  specifically, since a specific-year draft's child form is no longer
  trivially empty by design. All 8 suites (119 assertions total) re-run
  clean, zero regressions.

**"Track coins individually within this set?" toggle + CollectionID `-Set`
suffix retirement (BUILT, locked in).** Resolves the July 18 ProjectPlan item
"CollectionID Parent-Child Convention for Sets." Two parts, shipped together
since the second is really the consequence of the first.
- **New Step 1 toggle** (`#addSetTrackIndividually`): whether this Set
  captures a per-coin breakdown (Step 2, as already built) or completes as
  one **single set-level record** — same shape as an existing bare-ID owned
  Set row in the workbook (e.g. `AY-00542`), no `-A/-B/-C` children ever
  expected. **Default is driven by the new Category field**
  (`#addSetCategory`, also new this round — Step 1 had no Category selector
  before): `Mint Set` / `Proof Set` / `Silver Proof Set` default **NO**
  (`defaultTrackIndividually()`); `Commemorative` / `Silver Eagle` /
  `Reverse Proof Set` / `Prestige Set` / `Legacy Collection` /
  `Assembled Set` / `Best of the Mint Set` default **YES**; blank or any
  other value (including `Other`) defaults **NO** — expressed as a single
  membership test against the YES set, so there's no way for a category to
  fall through neither bucket. **Always overridable in either direction** —
  two independent "touched" flags (`addSetCategoryTouched`,
  `addSetTrackIndividuallyTouched`), each reset only on a fresh Step 1 entry
  (`showAddSetStep1()`), make sure auto-fill (Category from a product-code
  match or a checklist deep-link; the toggle from Category) only ever
  applies *before* Ray's own choice, never silently overwrites it after.
- **Category auto-fills from two existing signals**, both already computing
  a category-shaped value before this round: a matched product code
  (`matchDbSetsByProductCode()`, already showing `m.category` in the match
  note) now also sets the dropdown; a Sets-checklist deep-link's `lineage`
  now maps onto Category too (`categoryFromLineage()` — "Uncirculated Coin
  Set" lineage → `"Mint Set"` category, same label/value split the
  completeness-checklist pill rename already established). Both paths are
  standard-issue-only by construction, so they always land on a default-NO
  category — correct, not a coincidence.
- **Unchecked → Step 2 is genuinely skipped, not just hidden.**
  `startSetCapture()` branches: Expected Count and Sub-groups are read as
  empty/zero regardless of what's still sitting in those (now-hidden)
  fields (`#addSetIndividualTrackingFields`, shown/hidden by
  `updateAddSetTrackIndividuallyVisibility()`, which also relabels the
  Start button — "Reserve ID & start capturing coins" vs. "Reserve ID &
  save set"); `renderChildStep()` is never called; the draft is written
  with `status` set directly to `SET_STATUS.COMPLETE` (the same terminal
  status Step 2's own "Done" button reaches via `markSetDraftComplete`) and
  `confirmedChildCount: 0` (never `null`, so a downstream reader can't
  mistake this for "Step 2 started but never finished"); Ray lands back on
  the Dashboard, since there's nothing left to do. A `trackIndividually:
  false` flag is stored on the draft itself, and the research note gains an
  explicit "Not tracked individually — single set-level record, no child
  coins expected" line — both purely for the reconciliation team's benefit,
  so an empty `children[]` on a `Complete` draft reads as "by design," not
  "capture stalled partway." Falls out of existing hub/dashboard logic for
  free: never appears in "In Progress Sets" (never enters `Draft` status),
  correctly appears under the Needs Attention hub's "Waiting on Copilot
  research" section like any other `Complete` draft, and the promotion
  file-move loop already tolerates an empty `children[]` (it always did —
  confirmed by re-reading `plannedPromotionMoves()`, which iterates
  `draft.children || []`).
- **`-Set`/`-SET` CollectionID suffix retired going forward.** Grepped the
  whole file: nothing in the reservation module, the Add Set write layer, or
  any `FAKE_*` demo data actually generates, parses, or depends on that
  suffix — `reservationIdNumber()`/`collectionIdNumber()` (two separate but
  structurally identical helpers, coin-side mockup and Add Set write layer)
  both strip only the `AY-` prefix and `parseInt` the rest, which silently
  ignores *any* suffix, `-Set` or otherwise, without special-casing it. Every
  real parent ID `reserveNextCollectionId()` produces is already a plain
  `AY-#####` — confirmed nothing needed to change there. Child linkage was
  already `originSetId`-based, never suffix-parsed (`setChildrenFor()`,
  `isSetRow()` — keyed on `denom === "Multiple"`, not the ID string). One
  stale comment (in the old Browse-restructure `FAKE_COINS` seed data)
  speculatively described a future `AY-#####-Set/-A/-B` suffix scheme that
  was never actually built that way — corrected in place to point at the
  real `originSetId` mechanism and the retirement decision, so a future
  session doesn't mistake it for a still-open design question.
- **Nothing else in the codebase assumes every Set gets an `-A/-B/-C`
  child** — this was checked directly, not assumed: `markSetDraftComplete()`
  never required `children.length > 0`; the promotion move-planner already
  handled zero children gracefully (needed anyway for the childless-backlog
  case the older coin-side `FAKE_SET_CHILDREN` mockup already exercised);
  the Needs Attention hub's Draft/Complete branching keys purely on
  `status`, never on children count. The only real gap was the missing
  *path* to reach a childless Complete draft at all (Step 2 was previously
  mandatory) — that's exactly what this toggle closes.
- Verified headless (39 new assertions, `verify_addset_track_individually.js`):
  every named category's default in both directions, blank/`Other`
  defaulting NO, a manual override in either direction surviving a
  subsequent Category change, the tracked path behaving exactly as before
  (Step 2 runs, `status` stays `Draft`), the not-tracked path's full draft
  shape (`status`, `children`, `expectedChildCount`, `confirmedChildCount`,
  the research-note line, Step 2 never activating, landing on Dashboard,
  absence from In Progress Sets), the Expected-Count/Sub-groups section's
  show/hide plus confirmation that a stray value typed before switching to
  NO never reaches the saved draft, and both auto-fill paths (checklist
  deep-link, product-code match) correctly setting Category and thus the
  default. All 9 suites (158 assertions total) re-run clean, zero
  regressions.

**Scope boundary — what the app writes (Q1=b / Q3):** the app NEVER writes the
Excel workbook. Its only writes are (i) Staging **drafts as JSON files** in
OneDrive folders, (ii) photo uploads to those folders, (iii) promotion-time
photo **file moves**, (iv) nothing else. Moving confirmed data into the real
All/DB_Sets/DB_Coins rows and setting `Status="Promoted"` is the EXTERNAL
manual/Copilot reconciliation step — the app only ever READS that status.

**Safety posture (all gates default to the safe state):**
- **Superseded:** `ENABLE_SET_WRITE_LAYER` is now `(WRITE_TARGET === "copy")`,
  not a bare `false` — see "Real-Graph flags always on; WRITE_TARGET is the
  actual safety boundary" below. `WRITE_TARGET` is the real gate now: at its
  shipped `"copy"` default this flag is true and the write layer is fully
  active (against the `_Testing` copy only); flipping `WRITE_TARGET` to
  `"live"` is what turns it back off. When off, `getWriteToken()` still
  returns null and never fires an auth redirect, so Add Set's Save
  degrades to a toast instead of a broken sign-in navigation — that
  mechanism is unchanged, only the condition that triggers it moved from
  "no production redirect URI" (resolved) to "WRITE_TARGET is live and this
  hasn't been re-enabled yet."
- `WRITE_TARGET = "copy"` (Q5) → every path resolves under
  `CoinCollection/_Testing/` (`WRITE_PATHS`), so nothing can touch the real
  workbook/Staging. Flipping to `"live"` is a manual, Ray-only, one-line
  change and STILL only writes Staging folders + photos, never the workbook.
  **Superseded (Oct 2026):** `WRITE_TARGET` is derived from the build stamp,
  not flipped by hand — see "The build decides its data target".
- The real workbook is never duplicated by the app — **Ray creates the test
  copy himself** at `CoinCollection/_Testing/CoinCollection (AI) COPY.xlsx`.

**Graph client abstraction (`RealGraphClient` / `createMockGraphClient` /
`graph()` / `__setGraphClientForTest`):** all reservation/draft/promotion
logic depends on a swappable `graph()` client, never on `fetch()` directly,
so a `MockGraphClient` (in-memory path→entry store + seeded workbook columns)
drives the whole flow headlessly with no OneDrive (Q12). `RealGraphClient`
adapts stage.html's proven `Files.ReadWrite` PUT pattern and adds
`getFileBytes`/`getItemMeta`/`listChildren`/`deleteItem`/`readWorkbookColumn`.

**Reservation module (`reserveNextCollectionId`, standalone/reusable per
Part 1 — Add Coin migrates to it LATER, not this round, Q11 — **superseded:
that migration is done, see "Add Coin write layer — Phase 1" below**):**
- Next parent ID = `max(All!CollectionID, open Staging draft parent IDs) + 1`,
  zero-padded `AY-#####`. The All read is the one unavoidable live-workbook
  touch and is **read-only** (Graph workbook `usedRange`, Q2=a); a counter
  file is the documented fallback if that proves slow/lock-prone.
- Reserving a parent implicitly reserves its whole `-A/-B/-C…` child namespace
  (`childSuffix()` is bijective base-26, correct past Z). The claim becomes
  durable the instant Step 1 writes the Draft (a real Staging file, so it
  survives close/reopen and other devices — Part 1 #3).
- Abandoned Draft reservations are left sitting indefinitely — no auto-expiry
  (Part 1 #4).

**Add Set flow (`view-addset` Step 1 → `view-addset-children` Step 2):**
- **Step 1** (set-level basics): name, optional Mint product code (live
  `matchDbSetsByProductCode()` against a sparse `FAKE_DB_SETS` stand-in →
  prefill note), self-declared expected child count, optional dynamic
  **sub-groups** (name + per-group count), optional whole-set + receipt
  photos. Submitting reserves the ID and writes the Draft IMMEDIATELY (does
  not require any children yet). GSID is stored **empty = pending** (Q9) with
  a `researchNote` spelling out what's unresolved (GSID + product-code
  confirmation), same shape as the NGC/PCGS research queues.
- **Step 2** (children one at a time): reuses the app's photo-slot + field
  widgets (NOT a forked form) but captures **identity + grade + photos only**
  — no DB_Coins confidence/routing, no per-child Save-to-DB-vs-Staging choice
  (Q7). Each child gets an app-assigned `-A/-B/-C` id and an `originSetId`
  pointing at the parent, appended into the parent's `set.json` (embedded, for
  reliable association) and persisted on each save. Sub-grouped sets show a
  per-group "coin N of M" and auto-advance to the next unfilled group.
- **Status field** (drives resume + the promotion loop): `Draft` (resume
  state) → `Complete — pending research` (Ray marks capture done; may confirm
  a final count differing from the declared expected) → `Promoted` (set
  EXTERNALLY by reconciliation; the app only reads it). The app never sets
  `Promoted` itself.
- **Resume** via a Dashboard-only **"In Progress Sets"** tile with a count
  badge (Q10): lists `Draft` drafts newest-first, tap to resume Step 2 at the
  right coin/sub-group. Same dashboard-tile pattern as Staging Review / Needs
  Attention.

**Promotion file-move loop (`processPromotedSetDrafts`, Part 3 step 3, runs at
launch):** for each `Promoted` draft not yet moved (`filesMovedOnPromotion`
flag), relocate its photos from the Staging folder to the final convention
(`CoinPhotos/{childId}_obverse.jpg` etc., `CoinReceipts/{parent}_receipt.pdf`,
whole-set → `CoinPhotos/{parent}_set.jpg`). **Every move is strictly
copy-then-verify-then-delete-original (Q4) — a failed/unverifiable copy always
leaves the source intact**, the draft stays `Promoted` (flag not set), and the
next launch retries; per-move idempotent (dest-exists + source-gone = already
moved). No whole-workbook backup this round (Q4) — the app never writes the
workbook, so there's nothing to protect; that logic is shelved until Add
Coin/reconciliation writes Excel directly.

**Reused vs. newly written:** REUSED — stage.html's PUT pattern (adapted into
`RealGraphClient`), the photo-capture File-per-slot idiom, `loadOrientedImageCanvas`,
`DENOM_LABELS`, the dashboard-tile/badge pattern, the coin-side `collectionIdNumber`
concept. NEW — the entire write layer + mock, the reservation/draft/promotion
modules, the three views + `initAddSet` controller, `FAKE_DB_SETS`, and the two
dashboard tiles. The coin-side in-memory reservation/Staging-Review mockup is
completely untouched (Q8).

**Step 1 field reorder + product-code-driven auto-populate + year-less Name
(small-fixes follow-up, locked in).** Product code moved to be the FIRST
field (most reliable identifier when Ray buys directly from the Mint — should
drive the fields below it, not be a late optional aside), followed by Name,
Year, Category — same order top to bottom now.
- **`matchDbSetsByProductCode()` is now live-data-aware** — previously
  `FAKE_DB_SETS`-only (explicitly out of scope when live-nav-data was built).
  Now reads through `activeDbSets()` and checks THREE possible fields per
  row: the two real, confirmed DB_Sets columns (`ItemNumber`, `ProductOption`
  — via `mapWorkbookRowToDbSet`, live data only) or `FAKE_DB_SETS`'s own
  single mock `productCode` field (demo data only, unchanged) — whichever is
  populated on that row. Today's demo codes (`1999RG`, `2021RC`) keep
  matching unchanged; a live row becomes matchable once
  `ENABLE_LIVE_NAV_DATA` is on. `mapWorkbookRowToDbSet()` gained `itemNumber`/
  `productOption` fields; the old unconfirmed `productCode` guess field was
  dropped from the live mapper (real column names superseded it).
  **Bug caught and fixed while widening this**: the product-code match path
  used to set Category directly from a matched row's raw `.category` field
  (`= String(colVal(row, "Lineage"))` on a live row) instead of running it
  through `categoryFromLineage()` — harmless on demo data (whose `productCode`
  rows already store a pre-translated category string) but would have set
  Category to `"Uncirculated Coin Set"` on a real match, a value with no
  matching `<option>` in the dropdown (silently resets to blank). Now uses
  `categoryFromLineage(m.lineage)`, consistent with every other auto-fill
  path on this form.
- **A miss is non-blocking** (expected for a brand-new, not-yet-catalogued
  Mint product) — Ray can keep entering everything by hand; the note reads
  "Not found in catalog — may be a new release, continue entering manually."
- **On a match: Name, Year, AND Category all auto-fill**, each independently
  gated by its own touched flag (`addSetNameTouched`/`addSetYearTouched`,
  new — same mechanism `addSetCategoryTouched` already established: set only
  by that field's own genuine `input`/`change` listener, never by a
  programmatic auto-fill `.value =` set, which never dispatches an event).
  A manual edit to any one of the three always wins over a later
  product-code match touching that same field — the other two can still
  auto-fill independently.
- **Name field is now year-less — holds a set TYPE, never one entry per
  year** (`dbSetTypeName()`): strips a DB_Sets row's own leading year off its
  Description using the row's real, separately-confirmed `Year` column —
  not a blind regex over the text — so a row with no such leading-year
  prefix (a rare non-annual product) passes through unchanged
  (`dbSetTypeName(s) === s.name` for those). The Name datalist
  (`populateAddSetNameOptions()`) now dedupes on this type name instead of
  the raw dated Description — supersedes the original one-entry-per-year
  list (~438 raw rows against real data, too granular to scan) with a
  deduplicated set-type list (~100 entries against real data, per Ray's own
  audit — "United States Mint Proof Set", "United States Mint Uncirculated
  Coin Set", "Best of the Mint Set," etc.). Free text still always works.
- **Category auto-fill logic changed to match (item 4)**, since Name no
  longer carries the year: `updateAddSetCategoryFromNameYear()`, called on
  every genuine Name or Year/Various change. When Year is a specific number,
  matches STRUCTURALLY — `s.year === yearValue && dbSetTypeName(s) ===
  typedName` — against every DB_Sets row, rather than reconstructing and
  re-matching a `"{Year} {Name}"` string; functionally identical for the
  normal case (every annual product's Description literally is
  `"{Year} {Type}"`) but avoids any assumption about exact spacing/
  punctuation in the real Description text. When Year is "Various"/unset,
  only a genuinely year-less Description (the rare non-annual product) can
  match a bare Name directly — never guesses which year's row an annual
  product's own type name should resolve to. Still exact-match only, no
  fuzzy matching (Ray's standing call).
- **Stored/displayed `draft.setName` recomposes `"{Year} {Name}"`**
  (`composeSetName()`) at save time — the Name FIELD is year-less, but the
  Docket, In Progress Sets, and the child-capture header all read
  `draft.setName` directly and don't separately show `draft.year` next to
  it, so the stored string stays the rich, year-prefixed label those
  screens already expect. A "Various"/unset year has nothing sensible to
  prefix, so it's left as just the Name in that case.
  `resumeSetDraftAtStep1()` uses the inverse (`typeNameFromDraft()`, via the
  draft's own real `year` field, not text-parsing) to correctly repopulate
  the now-year-less Name field regardless of when the draft was originally
  created.
- **Checklist deep-link (`applyAddSetContext()`) now also marks Name/Year
  touched** after pre-filling them, alongside its existing Category
  auto-fill — a deep-link from a specific known checklist slot is a
  stronger, more deliberate signal than a code lookup, so it shouldn't get
  silently overwritten by a product code entered afterward (Ray's explicit
  call). Its own banner sentence ("Adding the missing X") still shows the
  full dated name (more informative as a one-off message); only the Name
  FIELD itself gets the stripped type, via `dbSetTypeName()` against the
  checklist tile's own `{name, year}` shape.
- Verified headless (Playwright, no committed suite files — this project's
  established scratchpad-script convention): field order; datalist dedup
  (10 entries against the small `FAKE_DB_SETS` mockup, none year-prefixed);
  a product-code match auto-filling Name/Year/Category together; a manual
  Name edit surviving a subsequent different product-code match while Year
  (left untouched in that same test) still auto-filled independently — both
  correct per the per-field touched-flag design, not a bug; the non-blocking
  "not found" note; Category resolving from Name+Year both when Name is
  entered first and when Year changes after (recompute-on-either-field);
  the Various branch leaving Category blank for an annual-type name (no
  crash, no wrong guess); `composeSetName()`'s two branches; and
  `resumeSetDraftAtStep1()` correctly recovering a year-less Name from a
  synthetic composed-`setName` draft. Not verified: any real live-OneDrive
  click-through (product-code match against real `ItemNumber`/
  `ProductOption` data, the ~100-entry datalist against the real ~438-row
  DB_Sets sheet) — same "needs a real session" caveat as the rest of
  live-nav-data; Ray's own audit of the real Description column ("confirmed
  clean, no messy edge cases") is what this was built against, not an
  independent re-verification from this environment.

### Add Set's start: set.json first, uploads never overwrite (review A16, Build 3, branch `claude/build3-data-safety`, 15 Nov 2026)
`startSetCapture()` writes `set.json` first (no-overwrite, with a token: `writeNewDraftJson`), then the photos, then `set.json` again; after any failure the same button finishes the same id (`addSetUnfinishedStart`). `uploadDraftPhoto()` never writes over a file: the plain name when free, the same bytes adopted, else `_02`, `_03`…. Full write-up: docs/ref/ADD_COIN_WRITE.md "Build 3 of the November 2026 review".

### Add Set saves every photo (B-1, Build 3 TEST round, 15 Nov 2026)
Add Set's photo section is a gallery (`ADDSET_GALLERY_ID`, or the draft's id once it exists): Package / OGP front and back, Whole set front and back (`subgroup_obverse` / `subgroup_reverse` with `DEFAULT_SUBGROUP_ID`), COA, Other, and each sub-group's pair. Before this fix only the Package front was saved (mirrored into `addSetPhotoFiles.whole` by the pair slot's onChange, uploaded as `set.jpg`, moved to `{id}_set.jpg` at promotion); everything else was dropped at the start, on main as well (Ray's TEST: AY-00764 on _Testing holds only set.json).
- `addSetGalleryPhotosToSave(collectionId)`: every Set- or sub-group-tier entry with a picture, from the temp gallery and the draft's own, except the Package front (it keeps the set.jpg route).
- `uploadSetGalleryPhotos(collectionId, existing)`: each to `Staging/{id}/` under its gallery name (`galleryFilenameFor`: `{id}_obverse.jpg`, `{id}_reverse.jpg`, `{id}_ogp_reverse.jpg`, `{id}_coa_01.jpg`, `{id}_{sg}_obverse.jpg` …) through `uploadSetDraftFile` (never over a file: the same bytes adopted, else `_02` …); an entry remembers where it went (`setDraftSaved`) so a retry lists it again without sending it again. set.json gains `photos: [{ type, subGroupId, filename, caption }]` (`buildSetDraft` starts it empty). Used by the new start (`startSetCaptureUntimed`, before the second set.json write; any failure leaves the start unfinished for the same button, A16) and by Step 1 resume.
- Promotion: `plannedPromotionMoves` moves each listed file to CoinPhotos under the same name; `recordPromotedSetRecords` writes its Photos row (type, sub-group, label).
- The start's toast counts every file it saved (`setStartFilesText`): "Reserved AY-… — set saved (not tracked coin-by-coin), with 5 files."
- Not changed: a Complete (not tracked) Set's card under "Awaiting Copilot Research" has no actions (no Reject, no Promote): existing design, the reconciliation is Copilot's (Ray wants Add Set built out like Add Coin: backlog (cf)). Not verified on a device yet (Ray's repeat TEST).

### Set build, Stage 1: a coin of a Set on Add Coin's own form (backlog (cf), branch `claude/set-build-cf`, 30 Nov 2026; NOT merged, waiting on Ray's TEST 1)
Plan: docs/SET_BUILD_PLAN_2026-11.md (Ray's answers Q1-Q18, Revision 1, R1-R8). Stage 1 writes Staging only (set.json and photos); nothing in it writes the workbook. Stage 2 (Finish set: the All rows, SetID, links, moves, Photos / Receipts rows) follows on the same branch after TEST 1; the two merge together.

Step 1 (Add Set):
- Name: `composeSetName` puts the year in front only when the name does not already hold that year as a word ("Morgan and Peace Dollar 2026 Diamond Field Two-Coin Set" is kept as is; AY-00760 read "2026 ... 2026 ...").
- Purchase Date (`#addSetPurchaseDate`) moved from the Purchase Details drill-down to the main view (same id, same `readAddSetPurchaseStorage`).
- Category (R6): `populateAddSetCategoryOptions` fills `#addSetCategory` from Lookup_Categories (raw rows `liveNavOptionalRows.Lookup_Categories`) where AppliesTo includes "Set" or is blank, sheet order; `ADD_SET_CATEGORY_FALLBACK` (the old list without "Other") until that sheet is read. Refilled when the sheet lands (`applyLiveNavOptionalRows`) and on every fresh Step 1. A stored value the list lacks (an old "Other") stays shown (`setSelectValuePreservingUnknown`).
- SetID (Q2): `buildSetDraft` stores `setId` only when it is a real DB_Sets SetID (`realSetIdOf`, `REAL_SET_ID_RE`), from the checklist deep-link or the matched DB_Sets row (`addSetMatchedDbSet`: checklist SetID, else the product code's match, else exactly one row with this Name + Year); a product code is never stored as SetID (it stays in `productCode`). Step 1 resume refreshes `dbSetsMatch`, `setId` and `composition`.
- DB_SetComposition (R1-R3): read on demand, never written (`ensureSetCompositionFetch`: `graph().readUsedRangeDetail(writePaths().workbook, "DB_SetComposition")`, by header name; a failed read is not kept; `LIVE_SET_COMPOSITION` Map SetID -> rows; test seam `__setSetCompositionForTest`). `setCompositionCoins(setId)` gives one coin per unit (a Qty 2 slot is two coins sharing the slot), in SlotPosition order. `refreshAddSetComposition` (on product code, name, year, a checklist deep-link and resume) shows "Coins in S-... (from the catalog): 1. $1 ... · 2. ..." under Category (`#addSetCompositionNote`) and sets Expected count to their number until Ray types his own (`addSetExpectedTouched`). The start stores them in set.json `composition` (`addSetStartComposition`).
- DB_Coins.SetID is now mapped (`mapWorkbookRowToDbCoin` `setId`), read only by `setCompositionCoinRow`.

Step 2 (the Set's coins screen, `renderChildStep`): the old inline coin form (its own Obverse / Reverse inputs, Denomination ... Designation fields, Holder / Reference sections and their functions `saveCurrentChild`, `clearChildForm`, `readChildFormValues`, `restoreChildFormValues`, `restorePartialChildPhotos`, `renderAddSetChildExtras`, `initAddSetChildExtras`) is REMOVED. The screen keeps the header, progress, Expected count and the sub-group picker, and lists the coins saved in the draft (`renderSetChildList`: id, details, CoinID or "No CoinID yet", photo count, Edit on each, ✕ on the LAST only, Q14). Buttons: "Add coin AY-…-B" (or "Continue coin … (paused)"), "Done — ready to finish", "Leave for now".

The coin form (Q4): `openSetChildForm(draft, { editIndex })` opens ADD COIN's own form (navigate("addcoin"), then `setChildCtx` and `applySetChildModeUI(true)`: `#view-addcoin.set-child-mode`, title "Add a coin to the Set", `#setChildBanner`). In that mode the Purchase Details accordion (with the receipt) and the Storage accordion (with Assign to Album) are hidden (class `set-child-hide`), as are Save to Staging / Save to Database, the interim banner and the mock note; `#setChildActions` shows Save coin, Done and Pause (Pause hidden for an edit). The confidence banner's text is reworded for this mode (`setChildConfidenceText`). `resetAddCoinForm` always leaves the mode.
- A new coin starts from the Set's coin (`prefillSetChildForm`): the DB_Coins row from `setCompositionCoinRow` (the slot's CoinID column; else exactly one DB_Coins row tagged with this SetID and the slot's Denomination, MintMark and Description; else a "CoinID C-..." in the slot's Notes whose row agrees on Denomination and MintMark; a CoinID DB_Coins lacks is never used) fills the form as an ID lookup does (`applyIdentifierDbCoinsMatch`, a remembered pick); otherwise the slot's Denomination and MintMark (only values Add Coin's lists offer: `addCoinSelectOffers`, R3), CoinType as the Description and the Set's Year, then the matcher. The catalog list is read again at open (`setDraftCompositionCoins`: used when it has the stored number of coins, so a CoinID Copilot filled in since the start is used). Prefilled values are not "unsaved" (only trusted user events count).
- A saved or paused coin comes back with `applyCoinDraftToForm` and its photos from the Set's Staging folder as stored entries (`loadSetChildPhotos`, `setChildFiles: true`); a stored photo taken off counts as unsaved (`setChildRemovedCount`) and comes off the coin at Save (its file stays in Staging; the Remove dialog says so).
- Save coin (`saveSetChildCoin` -> `saveSetChildCoinUntimed`, timed "Add Set: save coin AY-…-A"): needs something on the form and a Denomination; the matcher's ambiguous picker as on Add Coin; then `uploadSetChildPhotos` puts each new photo in Staging/{parent}/ under the coin's own names (`galleryFilenameFor(childId, …)`: `{childId}_obverse_cropped.jpg` and its kept capture `{childId}_obverse_original.jpg`, Ray's decision 3) through `uploadSetDraftFile` (never over a file: the same bytes adopted, else _02 …); a stored photo is listed as it is; one sent by an earlier try of the same save (`setChildSaved`) is not sent again. Any photo that fails stops the save before set.json is touched (the photo stays on the form; the toast names it). Then set.json is read fresh and the coin written into `children` (`buildSetChildRecord`: Add Coin's `buildCoinDraft` details incl. `coinId`, `matchedHow`, `researchNote`, `remarks`, without the coin-draft workflow fields and without cost, shipping, purchase date, seller, storage, container, album or receipt (Q7); plus `kind: "setChild"`, `originSetId`, `subGroup`, `slot`, `photos` in the coin-draft list shape with the original as caption "original"). A coin whose id is already in `children` is replaced (an earlier try whose answer was lost); a new coin whose id is no longer the next one is refused (another device added a coin). `partialChild` of that id is cleared.
- Pause (`pauseSetChildCoin`): the coin on screen (details and photos, uploaded the same way) goes into set.json `partialChild` with its `collectionID`; "Add coin" then reads "Continue coin … (paused)" and brings it back. An empty form just leaves. A failed photo stops the Pause (said).
- Edit: a clean Save writes nothing ("No changes to save.") and goes back; a changed coin is replaced in place.
- Remove (`confirmRemoveLastSetChild` / `removeLastSetChild`): only the last coin, so ids keep their letters; its photos stay in Staging.

Done (the AY-00760 bug: Complete with 1 of 2 coins and the second on screen):
- From the coin form (`doneFromSetChildForm`): a coin on screen that is not saved asks "This coin isn't saved": Keep editing / Discard it / Save it (then Done continues).
- `markCurrentSetComplete` reads set.json fresh: a paused coin asks "A paused coin isn't saved": Keep it for later / Discard it / Continue it; fewer coins than expected (or none) asks "Fewer coins than expected": Keep adding / Finish with N (a flat Set's Expected count becomes N). Only then `markSetReadyNow` sets status `SET_STATUS.COMPLETE` (stored value unchanged, Q13) and `confirmedChildCount`, refusing when the draft's coin count changed meanwhile; timed "Add Set: Done for AY-…". The toast says the Set is ready to finish and waits on the Docket (Finish set is Stage 2).

Left alone on purpose (Stage 2): the Docket's Set card (still under Awaiting Copilot Research, no actions), the "Ready to finish" display text, the promotion code (`plannedPromotionMoves`, `recordPromotedSetRecords`, `setPromotionUnfinished` still read the OLD child shape `photos: { obverse, reverse }`: a Stage 1 Set must not be finished by hand or by Copilot before Stage 2), package photo names, the receipt naming choice, parent Finish (R5) and FaceValue, the Set Details thumbnails. Manage Photos' "Coins in this Set" row for a DRAFT Set reads `child.id` (a draft child has `collectionID`): pre-existing, not touched in Stage 1; fixed in Stage 2 (Ray, 30 Nov). Remove keeps the coin's photos in Staging in Stage 1; Stage 2 removes them (Ray, 30 Nov). `markSetDraftComplete` is now unused (kept). Pick lists (Seller / Storage / Container) are the separate build after this one.

Tests: `tests/verify_set_child_form.js` (26 checks incl. the self-check pair: N1-N2 the name, K1-K3 categories and Purchase Date, S1 SetID, C1-C2 the catalog coins, T1 Step 1, F1-F3 the form, P1-P3 Save coin, Z1-Z2 Pause / Continue, E1-E2 Edit / Remove, D1-D4 Done, G1 the leave guard); `tests/verify_fi_set_child.js` (Save coin swept: 3 write requests, fail / answer lost, KNOWN = [] ). Updated, not weakened: `verify_files_picker` (Add Set Step 2's 4 file inputs retired: 30 -> 26 pinned, 16 -> 14 cameras), `verify_addcoin_shared_photos` W10 (Add Set's own Holder / Reference sections are gone; W11 removed with them). 11 negative controls on verify_set_child_form, each failing its named checks; 1 on verify_fi_set_child (a failed upload recorded anyway: 7 violations).

TEST 1 for Ray (S25, a TEST deploy of `claude/set-build-cf`, _Testing; a TEST deploy replaces LIVE until main is deployed again, so redeploy main afterwards):
1. Add Set with a catalogued Set that has DB_SetComposition rows (e.g. product code 15C3 or DM5, S-2015-CM-01, 3 coins): the note under Category lists the 3 coins, Expected count says 3; the Category list shows Set categories with no "Other"; Purchase Date is on the main screen. Track coins individually, then Reserve ID & start. (Ray, 30 Nov: _Testing's workbook may predate 21 Nov and lack DB_SetComposition rows 2311-2313; if no coin list shows, that is the data, not the code.)
2. "Add coin …-A": Add Coin's form with the Set banner; Purchase Details and Storage are gone; it starts from the catalog's first coin. Take the Obverse with the circle crop, and the Reverse. Save coin. In OneDrive _Testing/Staging/{id}/: {id}-A_obverse_cropped.jpg AND {id}-A_obverse_original.jpg (and the reverse pair).
3. "Add coin …-B": type something, Pause. Reopen the Set from In Progress Sets: the button reads "Continue coin …-B (paused)"; the details and photos come back. Save coin.
4. Edit on …-A: change the Notes, save; no new files appear in Staging. Open Edit again and save without a change: "No changes to save."
5. Done (2 of 3 saved): "Fewer coins than expected" -> Keep adding. Add …-C, type a field, tap Done on the form: "This coin isn't saved" -> Save it -> the Set is marked ready (toast) and leaves for the Dashboard.
6. A Set with no catalog rows (no product code, just a name): the coin form starts with the Year only; Save coin needs a Denomination ("Pick a denomination for this coin."), nothing else blocks it. (Wording corrected 6 Dec 2026, F-3: Ray agrees with the code.)
7. The 2026 Morgan and Peace Set (product code 26XS): the stored name is not "2026 … 2026 …" (In Progress Sets / Docket).
8. Back from a coin form with something typed: "Discard unsaved edits?".
9. (Added by Ray, 30 Nov) A Set with a Qty 2 slot (e.g. a 1947 double mint set): Expected count is the SUM of Qty (the note lists that slot's coin twice, "(1 of 2)" and "(2 of 2)"), and the slot gives two coins, …-A and …-B, each starting from that slot's coin.
Added 3 Dec 2026 (after AY-00761, investigation in docs/SET_BUILD_PLAN_2026-11.md "Revision 2"). Do steps 10-12 twice: once with "Track coins individually" ON (the Set of step 1) and once OFF (a parent-only Set, which saves at once and goes to the Dashboard).
10. Whole set photos: in "Set photos & documents", take the Whole set Front and Back (and the Package Front and Back), and add two COA pages through "Certificates & other documents". 10b (the AY-00761 loss, BACKLOG (cq), fixed on main 5 Dec and in this branch since it merged main): "Certificates & other documents" shows only the 2 COA; its ✕ asks. EXPECTED TO PASS. Before tapping Reserve, wait until each crop screen has closed. After the start, in _Testing/Staging/{id}/ and in set.json's `photos`: the Whole set pair is saved as `{id}_obverse.jpg` (type subgroup_obverse) and `{id}_reverse.jpg` (subgroup_reverse); the Package front as `set.jpg` (set.json `wholeSetPhoto`), the back as `{id}_ogp_reverse.jpg`. The toast counts every file ("with N files"). Expected to PASS on Stage 1 (it passes in code on Build 135, Build 138 and Stage 1); the names are the old ones until Stage 2.
11. Sub-groups (Track ON only; OFF has none): add two sub-groups, give each a Front and Back from its row's 📷 button. set.json lists 4 sub-group photos (`{id}_sg1_obverse.jpg` … `{id}_sg2_reverse.jpg`) and Staging holds them. Then pick a new Front for the first sub-group again: it REPLACES that sub-group's front (one pair per sub-group, by design today), it does not add a second pair. Expected on Stage 1: passes as described (a second pair per sub-group is not possible yet).
12. Receipt: pick a receipt photo in Purchase Details and tap Reserve at once: "Preparing the receipt…" (may be too quick to see), then set.json `receiptPhoto` names the PDF and Staging holds it. EXPECTED TO PASS since this branch merged main with (cp) (5 Dec 2026).
Do NOT finish a Stage 1 Set by hand or through Copilot: the promotion code still reads the old coin shape until Stage 2.

TEST 1 RESULT (Ray, Build 141 · `87eb9b9`, S25, _Testing, 6 Dec 2026): steps 1-12 and 10b all PASSED. 1: 15C3 matched S-2015-CM-01, 3 coins listed, Expected 3, no "Other"; name "2015 March of Dimes 3-Coin Set" (year once). 2: coin A started matched (C-2015-W-$1-01); _obverse / _reverse `_cropped` + `_original` saved. 3: Pause / Continue kept B's notes; B saved as C-2015-P-10C-02. 4: Edit A wrote no new files; "No changes to save." 5: "Fewer coins than expected" -> Keep adding; Done on unsaved C -> "This coin isn't saved" -> Save it -> ready, Dashboard. 6: no catalog rows: Year only; Save coin needs a Denomination (step wording fixed, F-3). 7: 26XS name with the year once. 8: "Discard unsaved edits?" on Back from a coin form. 9: Year 1955 + "Uncirculated Mint Set" matched S-1955-MS-01; slots listed (1 of 2) / (2 of 2). 10 (Track ON): Package pair + Whole set pair, "with 4 files"; 10b: the documents ✕ asked, only COA listed. 11: two sub-groups kept separate photos; a second front replaced only that one. 12: receipt photo + Reserve at once: PDF saved, receiptPhoto names it. Ray's notes F-2 (Done the main button at the count), F-4 (Add Set before Reserve leaves with no warning), Purchase Date back under Purchase Details, TEST 2 to finish the leftover _Testing Set drafts: Stage 2, docs/SET_BUILD_PLAN_2026-11.md "Revision 4".

Not verified: the real DB_SetComposition read (Graph usedRange of 2,312 rows; mock only); the CoinID column (R1) before Copilot adds it.

### Silent losses fixed: the "Certificates & other documents" widget ((cq), branch `claude/silent-loss-cq-cp`, code `6c39e7d`, 3 Dec 2026; MERGED 5 Dec 2026 after Ray's device TEST passed)
Plan: docs/FIX_PLAN_CQ_CP_2026-12.md. AY-00761 (LIVE Build 138) lost its Whole set pair here: the widget's grid listed every Set photo except coin faces, the Whole set pair as "Sub-group — front / back"; Ray ✕'d those believing they were his subset photos; the ✕ removed at once, unasked, while the Whole set slots above still showed both photos, and the start saved without them.
- `initGalleryCapture(…, opts)`: with `opts.types` the grid shows ONLY those types (it already limited the picker); its ✕ asks (`confirmRemoveUnsavedPhoto`: "Remove photo? It hasn't been saved yet, so taking it off writes nothing.") and removes the tapped photo, looked up at the tap (`galleryFor(id).indexOf(entry)`), not the position it had at the last redraw; a new `opts.onChange` runs after an add or a remove.
- Add Set passes `types: ["coa", "other"]` and `onChange: renderAddSetDocs`; the Package pair, the Whole set pair and the sub-group pairs are shown and changed only in their own slots. A slot change (`renderAddSetDocs`'s pair `onChange`) and a sub-group sheet change redraw the widget (`redrawAddSetDocsWidget`).
- `confirmRemoveGalleryPhoto`: a photo of a record not on All that was never stored asks with the same "hasn't been saved yet" text and says "Removed." (it used to speak of detaching a Photos row and say "Photos row detached").
- A sub-group row's ✕ (`addSubGroupRow`) asks "Remove sub-group?" when the sub-group has photos (they go with it; nothing is written); with none it goes at once, as before (Ray, Q2).
- Left alone: the slots themselves, the start's upload (`uploadSetGalleryPhotos`), the names. Manage Photos on a Set DRAFT still keeps photos for the session only (set build, Stage 2, S2-1).
- Tests: `tests/verify_silent_loss_cq_cp.js` Q1-Q6 (the AY-00761 sequence through the real screen; on main Q1-Q6 all fail). Negative controls: the old grid, the old picker, no question, no redraw, a stale position with no redraw (with the redraw in place a stale position cannot arise, so that control is run together with "no redraw"), the old slot wording, the sub-group ✕ never asking.
- Device TEST (Ray, S25, _Testing, 5 Dec 2026): steps 1, 2 and 6 passed.

### Set build, Stage 2: Finish set and the Stage 2 items (backlog (cf), branch `claude/set-build-cf`, 6 Dec 2026; NOT merged, waiting on Ray's TEST 2)
Plan: docs/SET_BUILD_PLAN_2026-11.md Revision 4 (section 4) with Ray's answers of 6 Dec (S2Q1-S2Q15; Q3 and Q4 changed) and concerns 1-8. TEST 2 = Revision 4 section 4.12 (20 steps), as adjusted in the branch report.

Finish set (the Set's rows on All):
- `finishSetDraft(id, opts)` (lock `setFinishInFlight`, a Map per parent id; a second call joins the first and is flagged `coalesced`; timed as "Finish set {id}") runs `finishSetDraftUnlocked`. opts: `finish` (the parent's Finish picked on the screen), `storage` ({childId: {storageLocation, container}}, Ray's Q3), `onStep` (the screen's step line).
- Order: write gates (`addCoinWriteEnabled`, `workbookWritesAllowed`); `readSetDraft`; the picks saved into the draft; `setFinishPlan(draft)` (pure: `blocks` stop Finish, `warns` do not; `parent` / `coins` values; the planned moves); F6 over the columns every row writes (header read fresh) BEFORE any row is claimed; set.json written; the parent row; then each coin -A, -B ... (its row, then its link `applySetLinkageWrite(childId, "", parentId)`, then its Re-check flag when it has no CoinID); `finishProgress` {rows, linked, flagged} written to set.json after each; then ONE set.json write sets `allRowWritten`, `finishedByApp`, status `SET_STATUS.PROMOTED`, `promotedDate`; then the files (`movePromotedSetFiles`, step hook `setFinishStepHook`); then the research note; then `refreshAfterCoinRowWrite`.
- Each row is its own write step (`finishSetRowInStep`: `runWorkbookStep(..., { operation: true })`) through `promoteValuesToAllSheetInStep(collectionId, core)`, the core Promote now shares (Promote's own path calls it with the same arguments as before; every Promote suite and fi_promote / fi_force_add / fi_mark_promoted KNOWN lists unchanged). Existing rows are compared, never overwritten (blank cells filled; a different value refuses and names the field). `finishSetWording` turns Promote's "Promote (or Force Add) X again" into "Tap Finish set again"; `KEYS_NOT_VISIBLE_YET` returns reason "not-visible".
- SetID (Q1 A): only in the key write of a NEW row (`writeNewRowKeyCells(rowNumber, collectionId, coinId, keys)` with `keys.SetID`, called inside `createAllSheetRow`), only a real DB_Sets SetID (`realSetIdOf`; anything else throws "Not a SetID"). On an existing row it is read (`readAllSheetCell`): a different one refuses, a blank one is reported (`setIdBlankOnRow`) and goes into the research note, never filled.
- Values: `setParentAllValues` (Denomination "Multiple", Description = the Set's name, Year blank for "Various", Category, the picked Finish (Various allowed), FaceValue from the DB_Sets row (`setFinishDbSet`) or blank, Cost / Shipping / PurchaseDate / Seller, storage). `setChildAllValues` (the coin's own form values; never Cost, Shipping, PurchaseDate or Seller; storage from `setChildStorage`: the coin's own when set on the Finish screen, else the parent's; FaceValue from its Denomination).
- Blocks: still Draft; a paused next coin; no Category; no parent Finish ("Pick the Set's Finish."); coin ids not -A, -B ... in order; an originSetId naming another parent; a coin missing Denomination, Finish or Category ("X needs Finish (Edit it)."); a coin with Finish "Various". Warns: no Purchase Date; no Seller; an order receipt that falls back to `{id}_receipt.pdf`; no SetID.
- A coin with no CoinID is written blank and filed on the Docket with kind "no-db-coins-match" (the Add Coin Re-check entry) through `appendDocketEntry`, once (`finishProgress.flagged`).
- Research note (Q16): `setFinishResearchLines` (no SetID written; SetID blank on an existing row; GSID missing on DB_Sets; product code on no DB_Sets row) filed once as a Docket entry kind "set-research" (Dismiss only); its id kept in set.json `researchEntryId`.
- Result: {ok, id, rows [{id, row, adopted, filled}], links, warns, moved, research, finished, setIdBlankOnRow, stoppedAt, reason, message}.
- Finish again after any stop writes nothing twice (rows found by CollectionID, links checked fresh, `originSetCellEquals`); a Set with `allRowWritten` skips straight to the files.
- Launch rule: `setPromotionUnfinished(d)` = (`allRowWritten` or status Promoted) and not `filesMovedOnPromotion`. A half-written Set (Finish stopped) is never touched at launch; only Finish set carries it on.

Files at Finish (S2-3 names, S2-6 labels, S2-8 receipt):
- `setPromotionDestName`, `setWholeSetPhotoDest`, `setReceiptDest`, `setChildPromotionPhotos`, `coinPhotoRowItems`: new names for new files (Package `{id}_ogp_front` / `_ogp_back`, Whole set `{id}_set_front` / `_set_back`, subset `{id}_sg1_front` ...); old-shape drafts renamed at the move (`set.jpg` -> `_ogp_front`, `_ogp_reverse` -> `_ogp_back`, whole-set `_obverse` / `_reverse` -> `_set_front` / `_set_back`, `_sg1_obverse` -> `_sg1_front`); a coin's own files keep their names. Photos rows on each coin's own id, a crop's row carrying its `_original` as OriginalFilename. A subset photo's Label is the subset's name when blank; a typed Label is kept.
- Receipt (Q5, Ray's Q4): `chooseSetReceiptFinalName(draft)` picks the CoinReceipts name ONCE (kept in set.json `receiptFinalName`): the wished-for name (`setReceiptWishName`: an order's `Seller_YYYY-MM-DD_receipt.pdf` from the Seller and date as they are at Finish, else `{id}_receipt.pdf`); the same bytes already there = a shared receipt (ReceiptID reused); different bytes = `_02`, `_03` ... At the Staging save (`addSetReceiptStagingName`, `SET_RECEIPT_FOR`, the "This Set only / An order with other items" radios) a blank Seller or date never blocks Reserve: the Staging file is `{id}_receipt.pdf` with `receiptFor: "order"` kept, and Finish makes the order name.

The Finish screen (`view-setfinish`):
- `openSetFinishScreen(id)` (through `guardLeaveEditScreen`; Back goes to the Docket), `renderSetFinishScreen`: the parent's Finish (`#setFinishParentFinish`, Lookup_Finishes plus Various, starting at the coins' common Finish, else Various; a not-tracked Set starts blank: `setFinishParentFinishStart`), each coin (`.set-finish-coin[data-id]`) with its Storage Location / Container (`.sf-loc` / `.sf-cont`, starting at the parent's), the files line (`#setFinishFilesLine` "N files to move; M rows to write on All"), the gaps (`#setFinishGaps`, `.set-finish-block` / `.set-finish-warn`; a block turns the button off).
- `runSetFinishFromScreen`: `#setFinishBtn` off and `editSaveInFlight` set while it runs (the leave guard refuses, as for any save); the step line `#setFinishStepLine` (role status) shows "Writing the Set's row (ID)…", "Writing coin i of n (ID-X)…", "Linking coin i of n (ID-X)…", "Moving files…", "Writing Photos rows…", "Filing the research note…", ending "Done." or "Stopped."; `renderSetFinishResult` lists each row with its sheet row, the links, the moves and what is still open. Before it runs, a changed parent Finish or coin storage is unsaved (`setFinishChangedCount`, counted by the leave guard).

Docket, Edit, Reject:
- A ready Set (status Complete) is in Staging with Finish set, Edit, Reject ("Ready to finish · N coins"); a half-finished one says "Finish stopped after n of total rows — Finish set carries on" and offers Finish set only; nothing goes under Awaiting Copilot Research for it. The gap row is "No Set photos yet — ID" (`docket-set-nophotos`), skipped when the Set has any photo or the old "wholeSetPhoto" gap was dismissed.
- `editReadySetDraft`: tracked -> the coins screen; not tracked -> Step 1's resume.
- `rejectStagedSet(id)` asks ("Reject ID?", Cancel / Reject); `rejectStagedSetNow` (lock `setRejectInFlight`) refuses when `finishProgress` has rows or `allRowWritten` ("... from Finish set ..."), else asks `rejectOnAllRefusal` for the parent and each coin (A4), else deletes `setDraftFolder(id)`.

Other Stage 2 items:
- S2-1 Manage Photos on a Set DRAFT (In Progress Sets 📷): photos and labels wait for Save, as on a saved record (a change from plan S2Q7's "at once", named in the branch report). `setDraftPhotoTargetId`, `photoPendingTargetId`, `loadSetDraftPhotosForManage(ctx)` (entries flagged `setDraftStored`, `setDraftWhole`, `setDraftSaved`), `saveSetDraftPhotos(id, setProgress)`: uploads (`uploadSetDraftFile`, `galleryFilenameFor`; an upload whose answer was lost keeps its name in `setDraftSaved` and is not sent again), reads set.json fresh and refuses when `allRowWritten`, takes off / adds / relabels in ONE set.json write, then deletes the files set.json no longer names (a failed delete is named in the message: "Could not delete from Staging: ... (they do no harm)").
- S2-3 names (`galleryFilenameFor` subgroup tier), S2-6 labels (`noteSetSubsetNames`, `setSubsetNames`, `galleryEntryTypeLabel`, `galleryEntryLabelWithCaption`: "Whole set — front", "Philadelphia — front"), S2-7 subsets shown whether tracked or not (`#view-addset.addset-tracked` shows the counts; Reserve refuses a subset with photos and no name: `unnamedSubsetWithPhotos`; Expected from the subset counts when tracked), S2-9 the note.
- S2-5 the Details Set photo: `setFlipPhotoEntry`, `renderSetStaticPhoto` (CSS `center/contain`, `.has-photo`; a tap opens it in the viewer, `openCoinPhotoInViewer`).
- R1-a Remove the last coin (`confirmRemoveLastSetChild`, `removeLastSetChild`): set.json is written first, then `deleteRemovedSetChildFiles(draft, child)` deletes only the coin's files set.json no longer names (`setDraftNamedFiles`); a failed delete is named in the toast ("... could not be deleted from Staging (...); they do no harm."). A Remove whose set.json write landed but whose answer was lost (the screen still shows the coin) is finished by tapping Remove again: it deletes that coin's files and removes nothing else. A coin Finish already wrote is never removed (`setFinishRowWritten`). R1-b the confirm says the photos are deleted.
- D5 the Ledger tiles count an intact Set once, by its parent: `ledgerValueTotals` leaves out a coin whose OriginSetID names a Set row in the owned list (`t.inSet`); a coin of a sold Set counts again.
- F-2: at the expected count with no coin paused, Done is the main button and comes first (`renderSetChildList`).
- F-4: Add Set before Reserve is a leave-guard screen (`activeEditScreen` returns "addset"): `initAddSetLeaveGuard`, `addSetLeaveControl`, `addSetUnsavedCounts`, `resetAddSetLeaveGuard`, `markAddSetSaved`, `discardAddSetStep1`; the screen's Back, device Back, Close Drawer and every other drawer / nav item ask "Discard unsaved edits?"; a prefill (checklist deep link) is not unsaved; a clean Step 1 leaves at once; after Reserve the coins screen keeps its own rules.
- Purchase Date is back inside Purchase Details (its collapsed row shows it).

Tests: `verify_set_finish` (64 checks, fixture `tests/set_finish_flow.js`), `verify_fi_finish_set` (tracked and not-tracked sweeps, KNOWN [] each), `verify_set_stage2_screens` (30 checks); sweeps added: `verify_fi_set_child` (Remove last coin, KNOWN []), `verify_fi_manage_photos` (Set draft add / ✕ / label, KNOWN []). Suites updated to the design: docket_row_tags, row_tiles_viewer_label, silent_loss_cq_cp, set_child_form, image_chooser (the section is "Subsets"), save_only_when_changed (K2: Add Set is a leave-guard screen), photo_receipt_write (A8 / A9: the new Whole set and subset names).

Left alone on purpose: Category prefill on Set coins and a guided step-by-step add flow (Ray, 6 Dec: not in Stage 2); Copilot_Rules B7 / B8 / B10 / B11 and A6 (the coordinator's change before the first LIVE Finish); DB_SetComposition's CoinID column (Ray's Copilot action); Edit Set adding subsets (BACKLOG (cr)); batching rows (concern 6: row at a time).

TEST 2 round 1 (13 Dec 2026, Ray's findings F-7 to F-18 on Build 143; steps 1-3 had passed). The action "Finish set" is called "Add set to collection" on screen everywhere (F-18; the Finish FIELD keeps its name; internal names `finishSetDraft`, `setFinish*`, `view-setfinish` stay; button texts `SET_FINISH_BUTTON` / `SET_FINISH_BUTTON_RUNNING`). Wording above that quotes "Finish set" on screen now reads "Add set to collection". Changes:
- F-7 "Subset for this coin"; the subset sheet's default title "Subset photos".
- F-8 at the expected count "Add coin" is hidden and `setAtCountText` says to raise the count (Update brings the button back).
- F-9 while it runs: `#setFinishBtn` greyed (`:disabled` style) reading "Adding…", the spinning coin `#setFinishDisc` (`splashSpin`) and `#setFinishKeepOpen` "Keep this screen open until it's done."; all go at the end.
- F-10 the result: one line (`setFinishSummaryText`), the full list under "Show details" (`setFinishResultLines`); the save log keeps both.
- F-14 `buildSetChildRow` paints the coin's own Obverse (Photos row: `storedPhotoFilename`, `getCachedCoinPhotoUrl` / `ensureCoinPhotoFetch`) into its icon box; none = 🪙.
- F-15 a not-tracked Reserve opens `offerAddSetToCollectionNow`: "Add set to collection now" (`openSetFinishScreen`) or "Later" (home screen).
- F-16 Step 1's resume (Edit on a not-tracked draft) loads set.json's photos into the slots (`addSetResumeId`, `addSetDraftStoredEntries`, `fetchSetDraftStoredUrls`); `setDraftPhotoTargetId` routes their ✕ / Replace / add / label to the draft, waiting for Save changes; the save writes the fields, then `saveSetDraftPhotos(id, null, { noNote: true })`, then re-reads set.json; a photo failure keeps the screen with the change pending. New picks under the temp key upload as before (`uploadSetGalleryPhotos(..., { tempOnly: true })`). `addSetUnsavedCounts` counts a pending ✕ or label on a stored photo.
- F-17 `buildSetDraft` takes `gsid` from the DB_Sets match (`setDraftGsidOf`); `SET_GSID_PENDING_LINE` only when there is none; `refreshSetDraftGsid` (Save changes, and Add set to collection before its first row) fills a blank gsid from the live DB_Sets row or the stored match and drops the pending line; never blanks one. All has no GSID column: nothing is written to All.
F-11 timing (investigated, not changed), F-13 OGP storage and F-6 photo slots (plans only): docs/SET_BUILD_PLAN_2026-11.md Revision 5. Tests added: set_finish FS-1i (F-9), FS-18d (F-17 at Add set to collection); set_stage2_screens F2b / F2c (F-8), T2-F7, T2-F14, T2-F15, T2-F17, T2-F16a-c; 13 negative controls (B7-B17b), each failed its check.

Not verified on a real device / LIVE: everything above until TEST 2; Graph's behaviour for a Finish that stops mid-way on a phone (TEST 2 step 5); the receipt's order name made at Finish (TEST 2 step 12).
