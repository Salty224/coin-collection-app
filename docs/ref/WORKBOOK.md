# Reference: WORKBOOK (moved out of CLAUDE.md in the (am) slimming, 4 Nov 2026)

Read this file when: touching workbook sheets or columns, ID schemes (CollectionID, CoinID, SetID, OriginSetID), header naming, or deciding whether a column exists.
Back to [CLAUDE.md](../../CLAUDE.md). Sections below are verbatim from CLAUDE.md as it was at commit `a7fcb20`; the original line numbers are in [docs/INDEX.md](../INDEX.md).

## ID schemes (locked in)
- CollectionID: `AY-#####` (5-digit). Child rows get `-A`/`-B`/etc., joined to
  their parent via the explicit `originSetId` field, never by parsing the
  parent ID string. **Superseded — the `-Set` suffix on parent rows is
  retired going forward** (resolved July 18 ProjectPlan item, "CollectionID
  Parent-Child Convention for Sets"): a new parent Set ID is always a plain
  `AY-#####`, whether or not it ever gets children, whether or not it's
  tracked coin-by-coin at all (see "Track coins individually" toggle under
  "Add Set + real write layer"). Confirmed nothing in the app depends on the
  `-Set` suffix being present — grepped the reservation module, the Add Set
  write layer, and every `FAKE_*` demo array; `reservationIdNumber()`/
  `collectionIdNumber()` already strip only the `AY-` prefix and ignore any
  suffix via `parseInt`, and child linkage was already `originSetId`-based,
  never suffix-parsed. Existing historical rows that already carry a
  `-Set` suffix are untouched by this — this only governs what the app
  itself generates going forward.
- CoinID: custom `C-YYYY-M-DDD-##`. Meant to be unique per DB_Coins row (one row
  per coin type/variant), but **this has only been audited for the ~326 DB_Coins
  rows tied to currently-owned coins, not all ~3,753 rows** — a real duplicate-
  CoinID row was already found and fixed once (2019-W Lincoln Cent Proof vs.
  Reverse Proof shared `C-2019-W-1C-01` until split). Don't assume CoinID
  uniqueness holds across the full DB_Coins table until the wider audit is done;
  don't build caching/indexing logic on that assumption without a way to detect
  a collision. (This is a different situation from `PCGS_Duplicate_Queue` below —
  that's an *expected, handled* collision on a different column, PCGS#.)
- SetID: custom `S-XXYY-TT-##`. **Distinct from `OriginSetID`** (the multi-coin
  Set-display join field, see "Multi-coin Set display") — SetID is Issue-3's
  "an individual coin *belongs to* a Set" chip linkage; OriginSetID is "these
  child coins are physically *inside* this Set bundle." Two different
  relationships, deliberately separate fields. **The parent/child `-Set`/`-A`
  suffix above is the human-readable provenance lineage, but the code join for
  child coins is the explicit `OriginSetID` field, not string-parsing the
  suffix.**
- SerNo (on All sheet): the PCGS/NGC **cert number alone** (not combined with the
  type/PCGS# — those are separate values; see PCGS Label Auto-Populate below for how
  a scanned label splits into its parts).

## Workbook naming conventions
- **Column headers have no spaces**, across DB_Coins, DB_Sets, All, and Albums —
  e.g. `MintMark`, `SerNo`, `CertLink`. Match this exactly when reading/writing via
  the Graph Excel API; a header with a space is stale.
- **Denomination values are short codes**, not full words: Cent → `1C`, Nickel →
  `5C`, Dime → `10C`, Quarter → `25C`, Half Dollar → `50C`, Dollar → `$1`. Any
  denomination dropdown/display in the app should use (or map to/from) these codes.

## Workbook sheets that matter
(Corrected 4 Nov 2026 in the (am) slimming: the row and column counts in this section (542 rows, A-AW, Photos 29 rows, Receipts 85) date from 10 Aug 2026; All is about 1,555 rows now. The flat photo / receipt column bullet is superseded by alignment Build 1. For current facts see the 4 Nov section below.)*
**Verified against the real workbook 2026-08-10** (during the Browse Edit
write-layer build). The counts and column facts in this section are as of
that date — the workbook is co-managed with Copilot between sessions, so
re-verify before relying on any of it for a write.
- **All** — owned coin records, backed by the table **`AllCoins`** (the table
  name matters: the Graph Excel API addresses it by name). **542 data rows,
  49 columns (A–AW)**, CollectionID unique across every row (zero
  duplicates — safe as a write key). **24 of those rows are real `-A`/`-B`
  child rows** living on All like any other row, not just the app's own
  nested `FAKE_SET_CHILDREN` demo model.
  - **`SpotValue` (Z) and `Total` (U) are LIVE FORMULAS** —
    `Total = Cost + Shipping`; SpotValue is a nested-VLOOKUP chain through
    DB_Coins → Lookup_MetalContent → Ref_SpotPrices. **Superseded:** this
    file previously said SpotValue was "not live yet — formula pending" and
    elsewhere that it had been deployed 7/13; neither described the actual
    state. **Both columns had been silently flattened to static values
    workbook-wide (all 1,084 cells), almost certainly by a Copilot "refresh
    formatting" pass** — a real data-loss failure, not a design gap: Total
    would have gone stale the instant Cost/Shipping changed and SpotValue
    would never have reflected updated spot prices again. Both were restored
    via targeted XML surgery, verified byte-for-byte against the original
    except those cells. **The naive restore-from-backup would have been
    WRONG** — DB_Coins and Lookup_MetalContent had gained columns since the
    backup, so the old formula pointed at the wrong DB_Coins column and
    omitted Copper/Nickel; the correct current formula was recovered from
    the `AllCoins` table's own `calculatedColumnFormula` metadata, which the
    flattening never touched. **Treat "a Copilot formatting pass can silently
    flatten formulas" as a known failure mode of this workbook**, and never
    let app code write a literal into a formula column.
  - **There is no `Notes` or `FunFact` column on All** — `Remarks` (AG) is
    the only free-text column. Notes/FunFact exist on DB_Coins (and Notes on
    Wishlist). Don't assume a per-specimen home for either.
  - `LastModified` (AW) exists, is blank on every row, and is stamped by the
    APP only — Copilot writes and manual Excel edits deliberately do not
    populate it. It is "last app touch," not an audit trail.
  - `Reviewed` (AS) exists and is blank on every row.
  - `Seller_Link` (V) holds seller NAMES far more often than URLs (7 of 233
    populated values are `http…`), despite the column name.
- **Photos** (new) — one row per photo, replacing the old fixed
  Obverse/Reverse/Photo3/Photo4/OGPPhoto columns on All: `PhotoID` (PH-#####),
  `CollectionID`, `PhotoType`, `SubGroupID`, `Filename`, `Label`, `DateAdded`.
  PhotoTypes in use: Obverse, Reverse, Slab_Obverse, Slab_Reverse, Reference
  (**capitalized** — the app's own `GALLERY_TYPES` uses lowercase, a mapping
  to resolve whenever photo reads migrate).
- **Receipts** (new) — `ReceiptID` (RC-#####), `CollectionID`, `Filename`,
  `DateAdded`. One row per (receipt × coin), so a multi-coin receipt is
  several rows sharing a ReceiptID and Filename. Cost/Shipping/PurchaseDate/
  Seller_Link deliberately stay on All as the single source of truth.
- **Containers** (new) — `ContainerName`, `StorageLocation`, `Notes`,
  `DateAdded`. One row per physical container, holding its current location,
  so moving a container is one edit here rather than an update to every coin
  row referencing it. `ContainerName` matches `All.Container` text exactly
  (the name IS the key — no separate ID). Currently 11 containers, and the
  data is clean: all 314 rows with a Container agree with it, zero orphans.
  The read-layer join that makes this actually cascade is BUILT — see
  "Browse Edit real write layer" below.
- *(Superseded by the receipts and photos alignment, Build 1: the app no longer reads these columns at all; the Photos / Receipts tabs are the only record, the columns are never written, and Copilot turns them into formulas and renames them after Build 1 is LIVE.)* **The All-sheet flat photo/receipt columns are still populated and still
  what the app reads** (Obverse, Obverse_Original, Reverse, Reverse_Original,
  Photo3, Photo4, Receipt, OGPPhoto). They're deliberately left in place
  until the app's photo/receipt reads move to the Photos/Receipts tabs, at
  which point they should be cleared to avoid two sources of truth. That
  migration is a known, still-unstarted piece of work — the Browse Edit
  write layer explicitly did NOT do it.
- **DB_Coins** — ~3,753 reference coin types. Add rows opportunistically when a gap
  is hit during other research — never proactively expand into an exhaustive catalog.
  Has Mintage (partially populated) and a **FunFact** column (confirmed present —
  this is the source Edit Coin's read-only Fun Fact display reads). Co-managed
  with Copilot outside app sessions (GSID population, PCGS# corrections, structural
  fixes have happened this way) — **treat any previously-pulled copy of DB_Coins as
  possibly stale**; re-pull before relying on it for anything beyond a quick mockup.
- **DB_Sets** — reference sets, including all albums (Type=AL). Columns and the Set sheets: see "Sets in the workbook (29 Nov 2026 copy)" below.
- **DB_SetComposition** — one row per coin slot of a DB_Sets Set (no CoinID column); see "Sets in the workbook (29 Nov 2026 copy)" below.
- **Sets** (new, table `Sets_Status`) — `Status`, `Year`, `Variety`,
  `Description`, `Lineage`, `SetID`, `FilledBy`. Nothing in the app reads it
  yet (deliberately, per Ray). Worth revisiting as a possibly better
  ownership signal for the Sets completeness checklist than the sparse
  `All.SetID` linkage — a separate scoping decision, not assumed.
- **Albums** (formerly AlbumSlots) — restructured; actual live columns are
  `Status`, `Year`, `MintMark`, `Description`, `AlbumName`, `AlbumID`, `CoinID`,
  `FilledBy` (plain CollectionID, blank = open hole/want-list). There is no
  SlotLabel/SlotCriteria/SlotYear/SlotMint — Year/MintMark are used directly, and
  **CoinID is what actually disambiguates two slots that share the same
  Year+MintMark** (e.g. a plain date vs. its VDB-type variety) — don't assume
  Year+MintMark alone is a unique key for a slot.
- **Wishlist** (new) — freestanding want-list items not tied to any album:
  Description, Notes, Target Price, Date Added.
- **DB_Rolls** (new) — separate table, not part of the main coin data. Not needed
  for the app shell yet. Don't confuse this with **RollID**, a distinct All-sheet
  column on owned rows that the Rolls tab is actually built against — see
  "Browse: navigation restructure" below.
- **ProjectPlan** and **ParkingLot** — the authoritative source of decisions and open
  items, date-stamped with row/column references. ParkingLot Status is now three
  states: Open / In progress / Resolved (+ Resolved Date). Default review filter
  shows Open + In progress only.

## Workbook facts from the coordinator's check (4 Nov 2026; corrections to the 3 Nov review's Part 5)
(Corrected 4 Nov 2026 in the (am) slimming: the recheck of ItemNumber / MfgProductID (DB_Sets), Type (Lookup_Graders) and TotalWeight (Lookup_MetalContent) is closed: the coordinator confirmed on 4 Nov 2026 that all four columns exist.)*
- **Formulas on All:** Total, SpotValue and GradeNum are table calculatedColumns; Receipt, Obverse, Reverse, Holder_Front, Holder_Back, References, COA_Photos, OGP_Photos, Other_Photos are formulas too (not calculatedColumns), and so is Albums.Status. Formula detection (backlog (al), 5.C) cannot rely on `calculatedColumnFormula` alone: read the range's `formulas`.
- **Lookup_Categories (5 Nov 2026):** the app READS column A (header excluded) for Add Coin's Category dropdown (optional sheet, like Lookup_Errors) and never writes it or adds a value. Coordinator's check (4 Nov 2026): All.Category is "Coin" on 359 rows, "Coin" is in Lookup_Categories, and no All row has a blank Category.
- **Columns the app reads that do NOT exist:** Photos has no OriginalFilename. *(Corrected 5 Nov 2026, (al) plan: this is NOT an F6 case. `writePhotoRow` and `replaceFileCells` write it only when the header has it (`if (map.OriginalFilename)`), on purpose: the raw's name is the cropped name with `_cropped` swapped for `_original`, and the file is kept either way. Ray, Q2: it stays a declared optional column, `PHOTOS_OPTIONAL_COLUMNS`.)* Wishlist headers are TargetPrice and DateAdded (no spaces). The review placed ItemNumber / MfgProductID / Type / TotalWeight on the wrong sheets: the app reads ItemNumber, ProductOption, MfgProductID, ContainerName from **DB_Sets**, Type from **Lookup_Graders**, TotalWeight from **Lookup_MetalContent**; to recheck on those sheets. DB_Coins has no Category; DB_Sets has no Type, Name or SetName (the app reads `Description` first, then Name, SetName). DB_Coins Year / Denomination / Variety ARE read (`mapWorkbookRowToDbCoin`), and `buildLiveAlbums` reads Variety.
- **Copilot workbook changes, 4 Nov 2026 (recorded 5 Nov):** Lookup_Categories is protected by Copilot_Rules A6 (no renaming or deleting its values; still so in the 15 Nov copy, see the list below); "Matte" was added to Lookup_Finishes, in cell A14 of that sheet (a CELL address, not a Copilot_Rules id: Copilot's LIVE check of 7 Nov 2026 lists Lookup_Finishes A13 Various, A14 Matte, A15 Diamond Field; docs/HISTORY.md (ar)); ParkingLot's text dates were converted to real dates.
- **Copilot_Rules, the A rules the app depends on (Ray's check of the 15 Nov 2026 copy, recorded 16 Nov 2026).** Copilot reorganised the sheet on 15 Nov; the A rules stop at A12 (there is no A14). These ids are Copilot_Rules ids, NOT the review's finding numbers (docs/REVIEW_2026-11.md A1-A20): always write "Copilot_Rules rule A11", never a bare "A11".
  - Rule A6 (sheet row 10): the sheets the app reads by name and header; never rename them or their columns. **Set build (Stage 1, 30 Nov 2026, on its branch until it merges): add DB_SetComposition to rule A6's list** (the app reads SetID, SlotPosition, Denomination, CoinType, MintMark, Qty, Notes and CoinID by header), and note that the app also reads DB_Coins.SetID and Lookup_Categories.AppliesTo (Add Set's Category list). Its last sentence: "Adding new values to Lookup_Categories is fine; renaming or deleting existing values is not." (Ray's check, 16 Nov 2026: so the app's Category list, read from Lookup_Categories column A, is covered; no new rule needed.)
  - Rule A7 (sheet row 11): never write All.LastModified; never edit Albums.Status.
  - Rule A11 (sheet row 15): never insert, delete or sort rows inside All, Photos or Receipts; add at the bottom only (was row 38 before the reorganisation; covers known gap (bi)). Its stated reason, "the coin app writes by row position", is half right (checked 3 Dec 2026): the app FINDS a row by its id (CollectionID, PhotoID, ReceiptID) read fresh at write time, then WRITES to that row's sheet address (All!F629:Q629); a new row claims the first blank row inside the table, by address. If rows move between the read and the write, or the read still shows the sheet before an Excel edit (reads can lag minutes), the write lands on whatever row now sits at that address. Proposed reason (Ray's Copilot action): "The coin app finds a row by its ID, then writes to that row's position on the sheet; just after an Excel edit its reads can be minutes behind. A row inserted, deleted or sorted inside the table can make an app write land on the wrong row."
  - Rule A12 (sheet row 16): never delete All's newest row without its Photos and Receipts rows (added 15 Nov 2026 for review finding A19; Build 4's consistency check shows Photos / Receipts rows whose CollectionID is not on All).
- Ref_SpotPrices has instruction text in rows 9-11: harmless only while it is read as the table (the update reads the used range; recheck when that code is next touched).

## Copilot workbook review questions, answered from the code (7 Nov 2026, branch `claude/device-cache-ao`; nothing changed)
1. **DB_Coins.MetalContentType vs Lookup_MetalContent[CoinType]** is an exact, case-sensitive string match (`ensureLiveNavDataFetch` / `applyLiveNavSheetRows` build `coinIdToContentType` and `contentTypeToCategory`; `buildCoinSpecsIndexes` keys `byContentType` by CoinType). A mismatch ("Morgan/Peace Modern Reissue" vs "… 1oz") means: the coin's `metalCategory` is blank, so `metalCategoryFor()` falls back to the words in its DB_Coins Composition (`metalCategoryFromComposition`: CLAD, PLATINUM, GOLD, SILVER, ZINC, COPPER/BRONZE/BRASS) and only lands in "Other" if that is blank or unrecognised (Catalog / Rolls Metal filter, Ledger by metal); the Specifications panel loses only the per-type top-up (Composition, TotalWeight, Gold/Silver/Platinum/PalladiumOz fill in only where the coin's own DB_Coins row is blank). The app calculates no melt value: it shows All.SpotValue (the workbook formula) as melt, so if that formula uses the lookup, the wrong / missing figure comes from the workbook.
2. **Lookup_Errors** feeds only Add Coin's (and Staging edit's) Error dropdown (`buildLookupErrorList`: "Error Type" / "ErrorType" column, rows with a blank Category skipped when a Category column exists, "═" divider rows skipped, duplicates dropped) plus "— none —" and "Other" (free text). The saved value is the text itself (`errorDesc` -> All.Error). A value not in the list is kept as "Other" with its text when a draft is reopened. All.Error is shown as plain text on the Details overview and never checked against Lookup_Errors; Edit Coin has no Error field. Free text like "Rev. Die Crack" is fine.
3. **EffectiveValue = MAX(Value, SpotValue, ComponentValue)** is not in the app: no code reads EffectiveValue or ComponentValue. The app's own figure is `coinValueFigure()`: recorded Value (floored at face value) if there is one, else SpotValue as "melt" if positive and at least face, else face value. So it is neither a MAX nor ComponentValue-aware; any EffectiveValue column is Copilot / workbook-side only.
4. **All column AE "Column1" (empty)**: nothing in the app names it or depends on its position. Reads map columns by header text; every write re-reads the table header and places cells by name (invariant 3; `readAllRowForWrite` reads A..the last needed column from that map). Deleting it as a table column is safe for the app; it only makes the column letters quoted in the docs (e.g. _Testing ValueDate AD, LastModified AZ) out of date. On the (ao) branch a header change also changes the workbook version, so the device's saved copy is re-read.

## LIVE All lost "Column1" (former AE), 7 Nov 2026
Ray deleted the empty default column "Column1" (AE) from All in the LIVE workbook. Every LIVE All column from AE onward moved one letter left (for example LastModified AZ -> AY). _Testing still has Column1 until its next refresh from LIVE, so the _Testing letters quoted elsewhere (ValueDate AD, LastModified AZ, Purged right of it) are unchanged until then. Older letters in this file (e.g. Remarks AG, LastModified AW, Reviewed AS from the Aug 2026 snapshot) were already historical. The app never depends on letters (columns by header name, header re-read at every write).


## Sets in the workbook (29 Nov 2026 copy)
Read from a copy of the LIVE workbook Ray attached on 29 Nov 2026 (read-only; for the set build plan, docs/SET_BUILD_PLAN_2026-11.md Revision 1). Counts are as of that copy; re-check before relying on them for a write. Seller names, costs and order data are deliberately not copied here (the repo is public).
- **DB_SetComposition** (2,312 rows, 243 Sets; every SetID is on DB_Sets). Columns: `SetID`, `SlotPosition` (1..n), `Denomination`, `CoinType` (the design name, e.g. "Roosevelt Dime"), `MintMark`, `Qty`, `Notes`, `Status` (a "verified" note with a date). **No CoinID column**: a CoinID appears only inside `Notes` text ("...; CoinID C-2015-W-10C-01") on 5 rows (2 Sets). `Qty` is 2 on 205 slots (double mint sets such as 1947), blank on 3. 10 rows hold something other than a coin code: 4 "Medal" (an Add Coin denomination, fine) and 6 for the Copilot clean-up list (docs/BACKLOG.md (cm)): 3 blank (CoinType "Medal"), 1 "N/A" (a planchet), the numbers 1 and 20 (two gold coins); 25 have no MintMark. **CoinID column (Ray, 30 Nov 2026, R1):** Copilot appends a column named exactly `CoinID` after Status (column I), empty, and fills a Set's rows just before Ray adds that Set; a Qty 2 slot's coins share it. The set build reads it by header name first (any position) and otherwise uses DB_Coins.SetID, a "CoinID C-..." in Notes, then Add Coin's matcher. Read only, on demand, by Add Set (set build, Stage 1; branch `claude/set-build-cf` until it merges).
- **DB_Sets** (441 rows with a SetID). Columns: `SetID`, `GSID`, `ProductOption`, `ItemNumber`, `Year`, `MintMark` (e.g. "P/W"), `Description`, `Variety`, `Coins`, `FaceValue` (a number on 439 rows, blank on 2), `Composition`, `KeyNotable`, `Mintage`, `Notes`, `MfgProductID`, `ContainerName` (the Mint packaging, not Ray's Containers), `Lineage`, `SetScope`, `History`. A Description can hold the year in the middle ("Morgan and Peace Dollar 2026 Diamond Field Two-Coin Set"): `dbSetTypeName` strips only a leading year.
- **DB_Coins.SetID** tags coins issued in a Set: 33 rows, 12 values (10 of them SetIDs of Sets on DB_SetComposition; 2 look like product codes, e.g. "09R1").
- **Set rows on All** (159 parents, Denomination "Multiple"): every one has a SetID, a whole-number Year and a Finish (Proof 102, Business Strike 42, Various 6, Specimen 4, Reverse Proof 3, others); FaceValue on 150; Category from the Set categories (Proof Set 58, Mint Set 36, Silver Proof Set 36, ...). **Child rows** (41, with an OriginSetID): every one carries its parent's SetID too; none has a Cost; 32 have a Container.
- **Lookup_Finishes** has "Various" ("Set-level records only; CoinID must be blank") and "Diamond Field". The app's Add Coin Finish list leaves Various out (the standing Finish-list rule).
- **Lookup_Categories** `AppliesTo` is "Set", "Coin", "Coin, Set" or "Roll"; "Diamond Field Set" has none. Add Set's Category dropdown is a hard-coded list today (10 values plus "Other").
- **Lookup_Locations** (`Location`, `Description`; 10 values). Every All.StorageLocation value (6 in use) and every Containers.StorageLocation is on it. Nothing in the app reads it yet.
- **Containers** (16 rows): every All.Container value (13 in use) matches a ContainerName exactly; 3 are not used yet; every row's StorageLocation agrees with its Container's. No near-duplicates in either list.
- **All.Seller_Link** (290 rows, 29 values): no near-duplicates by case or spacing, but 7 values are eBay short links rather than names, and eBay sellers are written three ways ("ebay / name", "ebay/name", a bare user name).
- **SetID on All (Ray, 29 Nov 2026, set build Q1; decided, not built yet):** SetID stays a never-write column for every save and every existing row. Once the set build merges, it is written in exactly one place: the key write of a NEW row (`writeNewRowKeyCells`, on a verified-blank row claimed by `createAllSheetRow`), for a Set's parent row and its child rows, and only a SetID that is exactly a DB_Sets row's SetID (never a product code). A row already on All with a blank SetID is never filled by the app.
