# Set build: the app finishes a Set itself (plan only, no code)

Backlog (cf). Plan written 29 Nov 2026 on main `9795f51`; Revision 1 (Ray's answers and the workbook copy) below section 0 overrides the sections it names (Build 5 merge docs; app.html unchanged since `05de40c`). Nothing here is built. No code until Ray answers the questions at the end and gives the go-ahead.

Ray's goal: finishing a Set by hand-editing set.json and having Copilot type All rows is "an untenable methodology". Add Set should work like Add Coin: the app finishes the Set itself.

## 0. What I read, and what does not match

Read: CLAUDE.md, docs/CODEMAP.md, docs/BACKLOG.md (cf) and (r), docs/ref/ADD_SET.md, docs/ref/WORKBOOK.md (sheets, Containers), docs/ref/SAVE_AND_RECEIPTS.md (receipt naming), docs/REVIEW_BUILD_PLAN_2026-11.md (Builds 7-10), and in app.html: `buildSetDraft`, `addChildToSetDraft`, `markSetDraftComplete`, `saveCurrentChildUntimed`, `markCurrentSetComplete`, `renderChildStep`, `plannedPromotionMoves`, `movePromotedSetFiles`, `recordPromotedSetRecords`, `processPromotedSetDrafts`, `setPromotionUnfinished`, `finishPromotionFiles`, `promoteCoinDraftToAllSheetInStep`, `createAllSheetRow`, `writeNewRowKeyCells`, `writeOriginSetIdCell`, `applySetLinkageWriteInStep`, `coinDraftToAllValues`, `composeSetName`, `readAddSetPurchaseStorage`, `ensureContainersFetch`, `buildSetChildRow`, the Docket's Set sections.

Mismatches and findings:
1. CLAUDE.md "Current state" still says LIVE is Build 135 until Ray deploys Build 5. Ray says Build 5 was deployed from main on 29 Nov (build number not given). Fixed in this commit's Current state. Whether step 0 (the pre-deploy check) and step 8 (the first real save, with the save log) were done is not recorded anywhere.
2. No docs note is dated 23 Oct or titled "edit set saving and split". The nearest are backlog (r) (Ray, 26-27 Oct: Edit Set saving with a conflict check, then split, then partial sales, plus "Coins in this Set" from DB_SetComposition and the Set notes labels) and docs/ref/NAV_DASHBOARD.md "Set notes: report only". Overlap is in section 9.
3. DB_SetComposition: nothing in app.html reads it and docs/ref/WORKBOOK.md does not list it. Its columns are unknown to me (Q3).
4. `buildSetDraft` stores `setId: checklistSetId || productCode`. A Mint product code (e.g. "26RJ") is not a SetID (`S-XXYY-TT-##`), so set.json's `setId` can hold a product code today. Harmless while nothing writes it; it matters once the app writes SetID (Q2).
5. The "Done" bug is in the code as Ray saw it: `markCurrentSetComplete` marks the draft Complete with `children.length` and never looks at the form on screen (AY-00760: Complete with 1 of 2).
6. The year doubling: `composeSetName` always puts "{Year} " in front of the name. `dbSetTypeName` strips the year only when it LEADS a DB_Sets Description, so a name with the year inside it (e.g. "American Eagle 2026 One Ounce ...") gets a second year in front.
7. Purchase date: Add Set has a Purchase Date input, but only inside the Purchase Details drill-down; `readAddSetPurchaseStorage` does save it into set.json. I cannot tell from here why AY-00760's stayed blank (most likely it was never opened; Ray, did you type a date?). The plan shows it on the main view either way (Q12).
8. Child photos today are saved plain (`{childId}_obverse.jpg`, no crop, no original). Add Coin's (circle crop, `_cropped` plus `_original`) is not used for Set coins at all.
9. docs/ref/ADD_SET.md still says "the app NEVER writes the Excel workbook" and "the app never sets Promoted itself". Both stop being true with this build; the write-up is rewritten at its merge.

## Revision 1: Ray's answers and the workbook copy (29 Nov 2026, still plan only)

Ray's answers (29 Nov 2026): Q1 A (SetID only in the key write of NEW rows, never on an existing row; OriginSetID through `writeOriginSetIdCell`); Q2 yes (never a product code as SetID); Q3 read from the copy (below); Q4-Q7 yes; Q8 parent Year blank for a Various Set, otherwise the shared year; parent FaceValue from DB_Sets when the Set matches, blank when not; Q9 yes (sources checked below); Q10-Q15 yes (Q11's `{CollectionID}_receipt.pdf` matches `AY-00760_receipt.pdf`); Q16 yes (research lines defined below); Q17-Q18 yes. The Promote refactor is agreed, shown by negative controls; one merge; Builds 7/8/10 lines, Build 9's definition and the Copilot_Rules change at merge (the rule change itself is Ray's Copilot action). Items 8 and 9 stay in Build 6. Go-ahead given for Stage 1 on one branch, with a stop for TEST 1, but only "if nothing changes": the copy changes the items below, so this revision waits for Ray's R1-R8 before any code.

Read from a workbook copy Ray attached (read-only; nothing from it is committed; no purchase data quoted). Facts are in docs/ref/WORKBOOK.md "Sets in the workbook (29 Nov 2026 copy)".

What changes in the plan (each overrides the section named):
1. (Section 1 Step 2, Ray's decision 2.) DB_SetComposition has NO CoinID column: SetID, SlotPosition, Denomination, CoinType, MintMark, Qty, Notes, Status. A CoinID appears only inside Notes text on 5 of its 2,312 rows (2 of 243 Sets), and DB_Coins.SetID tags coins for 10 Sets. So "CoinID known" holds for very few Sets. A coin form starts from its slot instead: Denomination, MintMark, Year (the DB_Sets row's Year) and Description (CoinType); then Add Coin's matcher finds the CoinID as for any coin (R1).
2. (Section 1 Step 1.) Qty is 2 on 205 slots (the double mint sets, e.g. 1947). Each coin of a slot is its own child, and Expected count = the sum of Qty (R2).
3. (Section 1.) 6 slots hold a Denomination Add Coin's list does not have (3 blank, 1 "N/A", the numbers 1 and 20; corrected 30 Nov 2026: the 4 "Medal" slots are fine, Medal is an Add Coin denomination, so the earlier "8" was wrong) and 25 have no MintMark. Such a value starts blank; nothing is guessed (R3). The 6 are on BACKLOG (cm).
4. (Section 2 step 2.) All 41 child rows on All carry their parent's SetID (AY-00760-A and -B included). Children get the parent's SetID in their key write too, under Q1's rule (new rows only) (R4).
5. (Section 1 Finish screen, Q6.) All 159 Set rows on All have a Finish (Proof 102, Business Strike 42, Various 6, Specimen 4, Reverse Proof 3, others), and Lookup_Finishes has "Various" described as "Set-level records only; CoinID must be blank". The parent gets a Finish: Lookup_Finishes with Various (the "never Various" rule stays for coins), starting at the coins' common Finish or Various when they differ; Finish needs it (R5).
6. (Section 1 Step 1.) Add Set's Category dropdown is a hard-coded list of 10 plus "Other", and "Other" would be written to All.Category, which no Lookup_Categories row holds. It becomes Lookup_Categories column A where AppliesTo includes "Set" or is blank, in sheet order, no "Other" (R6). Coins keep Add Coin's list.
7. (Section 5.) A Lookup_Locations sheet exists (10 values; every StorageLocation on All and on Containers is in it). Storage Location's list is Lookup_Locations column A, read-only; "Add new" files a Docket line "add it to Lookup_Locations", as a new Container does for Containers (R7).
8. (Section 5, Q9's list check.) Containers and locations are clean: no near-duplicates, no swapped values, every All value is on its sheet (3 containers are not used yet). Seller is the messy list: 29 values, 7 of them eBay short links instead of names, and eBay sellers written three ways ("ebay / name", "ebay/name", a bare user name). The list leaves out links and shows values as they are on All; "Add new" snaps to an existing value ignoring case, spaces and the "ebay /" spacing (R8).
9. (Section 2, parent values.) Year: the number, blank for Various (Ray). FaceValue: DB_Sets.FaceValue of the matched SetID (439 of 441 DB_Sets rows hold a number), blank with no match (Ray). Today 150 of 159 Set rows have one.
10. (Section 9 follow-up.) Copilot_Rules B11 is not the only rule: B7 (children only when Ray asks), B8 (writing the All row), B10 (Receipts rows) and B11 (Photos rows) all need "not for a Set the app finished"; B6 (DB_Sets / DB_SetComposition rows) stays Copilot's.
11. Seen, no change: AY-00760 as finished by hand already matches the plan's shape (parent: Multiple, SetID, Finish; children: CoinID, SetID, OriginSetID, no Cost, the parent's Container; Photos `AY-00760_ogp_front.jpg` / `_ogp_back.jpg` as OGP_Obverse / OGP_Reverse, `AY-00760-A_obverse_cropped.jpg`; Receipts `AY-00760_receipt.pdf`). Its parent row has no FaceValue; nothing changes it.

Q16, exactly what "research lines" are. Today `buildSetDraft` writes these into set.json `researchNote` (text as in the code): "GSID pending — new release" (always); "Linked from Sets completeness checklist — {lineage} {year} (SetID {id}); confirm at reconciliation"; "SetID/product code unconfirmed — verify against Mint catalog"; "Product code entered but no DB_Sets match — confirm at reconciliation"; "Not tracked individually — single set-level record, no child coins expected." After Finish, the one Docket research entry for Copilot lists only what is still open, worked out at Finish from what was written, not copied from that text: (a) no SetID written (no DB_Sets match): "add the DB_Sets row (and its DB_SetComposition rows), then the SetID on All row N and on each child's row"; (b) the matched DB_Sets row has a blank GSID: "GSID missing on DB_Sets {SetID}"; (c) the product code typed matched nothing: "product code {code} is on no DB_Sets row". The checklist and "not tracked" lines are not research and are dropped. A coin written with no CoinID gets its own Re-check flag (`flagCoinIdNeedsRelink`), not a line here. No open item = no entry.

New questions (recommendation in brackets):
- R1. A coin starts from its slot (Denomination, MintMark, Year, Description = CoinType) and the matcher finds the CoinID. A CoinID is taken straight away only when exactly one DB_Coins row carries this SetID with the slot's Denomination, MintMark and Description, or the slot's Notes name a "CoinID C-..." whose DB_Coins row agrees on Denomination and MintMark. Optional: Copilot adds a CoinID column to DB_SetComposition later; the app would read it first when the header has it. [yes; the column is Ray's call]
- R2. A Qty 2 slot is two coins (-A, -B), Expected count = sum of Qty. [yes]
- R3. A slot value the app's lists lack starts blank for Ray to pick; the 8 odd Denomination rows go on a Copilot clean-up list for Ray. [yes]
- R4. Children get the parent's SetID in their key write (as all 41 child rows on All have it). [yes]
- R5. The parent gets a Finish (Lookup_Finishes with Various), starting at the coins' common Finish, else Various; Finish needs it. [yes]
- R6. Add Set's Category list from Lookup_Categories (AppliesTo includes Set, or blank), no "Other". [yes]
- R7. Storage Location's list from Lookup_Locations; a new location files a Docket line. [yes]
- R8. Seller list as in item 8; a one-off Copilot clean-up of the 7 links and the eBay spellings is Ray's call. [list as proposed; clean-up is your call]

Ray's answers to R1-R8 (30 Nov 2026): R1 yes, plus a `CoinID` column on DB_SetComposition (appended after Status, column I; Copilot fills a Set's rows just before Ray adds that Set; the app reads it first when filled; a Qty 2 slot's coins share it); R2 yes; R3 yes (the odd rows on BACKLOG (cm)); R4 yes; R5 yes (replaces Q6 for the parent); R6 yes; R7 yes; R8 as proposed (Ray's eBay form is "ebay/name"; the app never rewrites existing values; Ray has Copilot clean up the links and spellings). The Copilot_Rules B7, B8, B10, B11 changes are Ray's action after the merge. Go-ahead: build Stage 1 on one branch, one full gate, push, stop for TEST 1, no merge.

Status (5 Dec 2026): this branch merged main (with the (cq) + (cp) fix, merged 5 Dec after Ray's TEST); Ray's 5 Dec notes added as S2-8 and S2-9. Status (3 Dec 2026, later): Revision 3 added (Ray's decisions D1-D8; Stage 2 gains S2-7, subsets; TEST 2 steps 17-21; questions S-Q1 to S-Q6). Revision 2 added (AY-00761 investigation; Stage 2 gains S2-1 to S2-4; FaceValue rule); TEST 1 has 3 new steps (10-12). Earlier status (30 Nov 2026): Stage 1 BUILT on `claude/set-build-cf`, waiting on Ray's TEST 1 (write-up and TEST steps: docs/ref/ADD_SET.md "Set build, Stage 1"). Stage 2 not started; it starts only after Ray's TEST 1 results.

Ray's answers to the Stage 1 report (30 Nov 2026): Q1 yes: the 3 Chromium "flow-start" failures (verify_addcoin_shared_photos CR4-child-edit, CR4-child-manage, DK6: this container's Chromium reports justify-content "flow-start" for the COA strip; they fail the same on unchanged main) are accepted, ONLY those 3, and every gate report names them; any other failure is a real failure; the check is never loosened; BACKLOG (cn) rechecks that assertion on another browser. Q2 yes: Ray runs TEST 1, with a step added for a Qty 2 slot (step 9 in ADD_SET.md). Corrections: BACKLOG (cm) mostly done by Copilot on 29 Nov (marked there); _Testing's workbook may predate 21 Nov and lack DB_SetComposition rows 2311-2313, so a TEST 1 step 1 with no coin list is the data, not the code.

Added to Stage 2 (Ray, 30 Nov 2026): (a) removing the last coin (`removeLastSetChild`) also removes its photos from Staging/{parent}/ (Stage 1 keeps them); (b) Manage Photos' "Coins in this Set" on a DRAFT Set reads each child's `collectionID` (a draft child has no `id`), not `child.id`. Not added (Ray, 30 Nov): "$20" in the ordinary Denomination list; a $20 slot coin is picked by hand from the Bullion tier (BACKLOG (co)).

Size: unchanged (L to XL). R1-R3 make Stage 1 a little larger (slot start plus the matcher, Qty), R5-R6 a little (two read-only lists).

## Revision 2: AY-00761 investigation, Stage 2 additions, the FaceValue rule (3 Dec 2026, still plan only; nothing built)

Context (Ray): AY-00761 (S-2018-SP-03), added 3 Dec on LIVE Build 138 (`9795f51`) through Add Set with "Track coins individually" OFF, finished the old way (set.json edited by hand, Copilot All row 629, status Promoted; the app moved the files at launch: Photos rows 276-279, Receipts row 149).

Findings (read in the code and reproduced headless through the real photo-slot UI: pick, crop screen, Use, Reserve; scripts outside the repo):
1. Whole set front / back "dropped". NOT reproduced: through Step 1's "Set photos & documents", the Whole set pair reaches set.json and Staging on Build 135 (`bee3eec`), Build 138 (`9795f51`, main) and Stage 1 (`cb9730f`), tracked and not tracked alike; nothing in Add Set's photo path changed between Build 135 and 138 (Build 5 changed only the promotion's Photos rows into a batch). Two things to rule out first: (a) the pair is saved under coin-like names, `{id}_obverse.jpg` / `{id}_reverse.jpg` with PhotoType SubGroup_Obverse / SubGroup_Reverse (set.json `photos` types `subgroup_obverse` / `subgroup_reverse`), easy to miss as "whole set"; a normal save of Package front + back + Whole set front + back gives exactly 4 Photos rows, as AY-00761 has (276-279): Ray to check those rows' PhotoType / Filename. (b) Photos added to a Set DRAFT through Manage Photos are kept for the session only and never uploaded (photoCommitTargetId: a draft is not on All; the screen says so in one small line). That screen is reached from the Docket's "Missing whole-set photo" row and In Progress Sets' 📷 button. The Docket row is also mislabelled: it checks set.json `wholeSetPhoto`, which is the PACKAGE FRONT (set.jpg), not the Whole set pair.
2. Sub-groups: confirmed by design. Each sub-group has ONE fixed Front / Back pair (types subgroup_obverse / subgroup_reverse are not repeatable; files `{id}_{sgId}_obverse.jpg`); a second pick on the same sub-group is a Replace of that slot. Two sub-groups never overwrite each other (ids sg1, sg2 …; reproduced).
3. Package names: today the front is uploaded as `set.jpg` (set.json `wholeSetPhoto`) and moved to `{id}_set.jpg` at promotion (Photos row OGP_Obverse); the back goes through the gallery as `{id}_ogp_reverse.jpg`; and Edit Set / Manage Photos name a package front picked there `{id}_ogp_obverse.jpg` (GALLERY_TYPES suffix). Three names for one photo.
4. Receipt: REAL. Add Set's receipt slot shows the preview first and stores the receipt only after the PDF wrap ends (`wireAddSetPhotoSlot`, `prepareReceiptFile`). Reserve tapped in between: set.json `receiptPhoto` "", no file, `receiptBinder` false, and the toast says nothing (reproduced: preview at ~0.3 s, the receipt missing from set.json). The same shape is in the shared receipt slot (Add Coin, Edit Coin, Edit Set, the Staging-draft edit: `receiptFiles[previewId] = await prepareReceiptFile(file)` after the preview). AY-00761: if Receipts row 149's Filename is "Binder", set.json had the Binder choice (the launch writes that row only from `receiptPhoto` or `receiptBinder`); otherwise the row came from the hand edit.

Stage 2 scope gains (Ray, 3 Dec; S2-5 and S2-6 are items 7 and 8 below):
- S2-1 Set photos never silently lost: (a) Manage Photos on a Set draft either saves into Staging/{id}/ and set.json `photos` the way Add Set's start does, or does not offer to add (recommend: save, through `uploadSetDraftFile`); (b) the Docket gap row checks and names what it really checks (the Package front), or is replaced by "no photos at all"; (c) the start's toast lists each photo by name, so a missing one shows.
- S2-2 Sub-groups: Ray to decide whether a sub-group gets more than one pair (a repeatable "sub-group photo" type) or stays one pair; until then the slot says "Replace" when filled (it already does).
- S2-3 Names (Q10, all paths): Package `{id}_ogp_front.jpg` / `{id}_ogp_back.jpg` for (i) Add Set's start (the front stops going through `set.jpg` / `wholeSetPhoto`), (ii) Step 1 resume, (iii) promotion moves and Photos rows, (iv) old-shape drafts (`set.jpg` moved to `{id}_ogp_front.jpg`), (v) Edit Set and Manage Photos (the gallery suffixes). Proposed too (Ray to confirm): the Whole set pair as `{id}_set_front.jpg` / `{id}_set_back.jpg` instead of `{id}_obverse.jpg` / `{id}_reverse.jpg`, so a Set's photo never looks like a coin's Obverse (PhotoType stays SubGroup_Obverse / SubGroup_Reverse). Existing files keep their names.
- S2-4 Receipt wait: no save goes ahead while a receipt is still being wrapped (the Save / Reserve waits for it, saying "Preparing the receipt…"), in Add Set's slot and the shared slot. Recommended NOT to wait for Stage 2: a small separate fix from main (see the report of 3 Dec), since it can lose a receipt on LIVE today in Add Coin too.

Item 1 RESOLVED (3 Dec 2026, later): a REAL loss, cause found and reproduced. Ray's check of the workbook: Photos 276 OGP_Obverse `AY-00761_ogp_front.jpg`, 277 OGP_Reverse `AY-00761_ogp_back.jpg`, 278-279 COA `_coa_01` / `_coa_02`, and 280 SubGroup_Obverse `AY-00761_obverse.jpg` added by Ray AFTER promotion through Edit Set; Receipts 149 `AY-00761_receipt.pdf` came from his hand edit. So set.json never held the Whole set pair. (The `_ogp_front` / `_ogp_back` names are not app names; they came from the hand finish.)
Cause: Add Set's "Certificates & other documents" widget (`initGalleryCapture("addSetGallery", …)`, its `render()`) lists EVERY photo of the Set's photo section except coin faces: the Package pair and the Whole set pair too, the Whole set pair labelled "Sub-group — front" / "Sub-group — back" (item 8). Each thumbnail's ✕ removes the photo AT ONCE: no confirmation, no message, nothing re-drawn above (`removeGalleryEntry(id, index)` then the widget's own `render()`). The Whole set slots above are not re-drawn, so they STILL SHOW both photos, while the photo is gone from the list the start saves (`addSetGalleryPhotosToSave`). The widget's grid is only re-drawn when the widget itself adds or removes, so the extra thumbnails appear after the first COA is added. Reproduced headless on Build 138 (`9795f51`): Package front and back and Whole set front and back through their slots, two COA pages through the widget; the grid then reads "Package (OGP) — front, Package (OGP) — back, Sub-group — front, Sub-group — back, COA, COA"; ✕ on the two "Sub-group" thumbnails (strays to the eye on a Set with no sub-groups) gives no dialog; the Whole set slots still show 2 photos; Reserve saves set.jpg, `{id}_ogp_reverse.jpg`, `_coa_01`, `_coa_02` and NO Whole set pair, toast "with 4 files". Exactly AY-00761's rows. Ray to confirm he tapped ✕ on those thumbnails.
Second form of the same bug: the widget's ✕ removes by the POSITION the photo had at the widget's last redraw. After a change made elsewhere on the screen (a pair slot's ✕ / Replace), it removes a DIFFERENT photo from the one tapped (reproduced: ✕ on the first COA removed the second).
Ruled out (Ray's a-d): (a) taking a sub-group or its photos off (the row's ✕, the sub-group sheet's ✕) removes only that sub-group's own photos (by its id), never the Whole set pair (the default id); only the widget's ✕ reaches the Whole set. (b) Turning "Track coins individually" off changes no photo (reproduced both ways). (c) No timing gap for photos: the crop screen stays until the crop is done and the photo enters the list as Use completes (the receipt, (cp), is the one with a gap). (d) Other paths: Manage Photos on a Set DRAFT (session only, item 1 (b); not this Set: its Package front was set, so the Docket offered no gap row); leaving Add Set and coming back resets the whole form (visible).
Long-standing (the widget is unchanged since before Build 135; AY-00760 survived because nothing was ✕'d), on LIVE now, and the same on Stage 1 (the widget is Add Set's only user since Stage 1 removed Step 2's Reference widget). BACKLOG (cq).
Fix (small; recommended to go WITH the receipt fix (cp) on one small branch from main, ahead of Stage 2): the widget lists only the types it adds (COA, Other; never the Package or Whole set / sub-group pairs, which have their own slots); its ✕ removes the tapped photo itself (not a position) after the same "Remove photo?" confirmation the slots use; and a change in either place re-draws both. Tests: a suite that does exactly the reproduction above (must fail on main), plus the stale-position case; negative controls.

Two more findings on AY-00761 (Ray, 3 Dec 2026; read in the code at `cb9730f`, which matches LIVE Build 138 here; LIVE's Photos rows 276-279 cannot be read from this session, the only workbook copy is 29 Nov):
7. Details' main photo of a Set is cropped to a square. A Set's Details page shows one static photo (`renderSetStaticPhoto` into `#browseDetailSetPhoto`) in a 280 x 280 box whose CSS is `.set-static-photo { background: … center/cover }`: cover fills the square and cuts off whatever sticks out (the top and bottom of a wide photo, the sides of a tall one). It shows `setFlipPhotoUrl(coin, "obverse")`: the Whole set front (type subgroup_obverse with the default sub-group) when there is one, else the first Package photo (ogp_obverse, the old OGP_Obverse rows such as `{id}_set.jpg`, or an open-ended ogp). So it affects exactly those types, on a Set's Details page only: Sets are not shown in the round coin discs (Spotlight and the Coins grid leave Set rows out, and the Details flip card is hidden for a Set), and the Photos strip, Manage Photos tiles and the viewer already show a set photo whole. Fix (S2-5): `center/contain` in the same 280 x 280 box (letterboxed on the box's own background, so the page does not jump between a coin and a Set); a tap on it opens the viewer (full size). A coin's Obverse / Reverse disc stays a circle with cover (by design).
8. "Sub-group — front" on AY-00761's whole-set photo: the label comes from the PHOTO TYPE, not from the Photos row's Label. The app has no PhotoType of its own for the Whole set: the Whole set pair IS the sub-group pair with a blank SubGroupID (SubGroup_Obverse / SubGroup_Reverse; set.json `subgroup_obverse` / `subgroup_reverse` with sub-group `__default__`; files `{id}_obverse.jpg` / `{id}_reverse.jpg`). Every place that names a photo by its type (`GALLERY_TYPES` label "Sub-group — front" / "Sub-group — back": the Details Photos strip, the viewer's title, Manage Photos tiles and dialogs) says "Sub-group"; only Add Set's own screen and Manage Photos' section heading say "Whole set". A Photos.Label (caption) is added after " — " when there is one. What each route would have written:
   - Add Set, Whole set pair (any Set): SubGroup_Obverse / SubGroup_Reverse, SubGroupID blank, `{id}_obverse.jpg` / `{id}_reverse.jpg`, moved and recorded at promotion (Photos rows written by the launch).
   - Add Set, a sub-group's pair (Track ON only; a not-tracked Set such as AY-00761 has no sub-groups): the same types with SubGroupID `sg1`, `sg2` …, `{id}_sg1_obverse.jpg`.
   - Afterwards, Edit Set / Manage Photos on the Set once it is on All: the same types and names (`{id}_obverse.jpg`, or `_02` when taken), written at Save. On the DRAFT (before All): kept for the session only, never written (item 1 (b)).
   So the four AY-00761 rows (276-279) are, in code, most likely: OGP_Obverse `AY-00761_set.jpg`, OGP_Reverse `AY-00761_ogp_reverse.jpg`, SubGroup_Obverse `AY-00761_obverse.jpg` (SubGroupID blank), SubGroup_Reverse `AY-00761_reverse.jpg` (SubGroupID blank). Ray to confirm. If so, this explains item 1: the whole-set photos were saved, and read as "Sub-group" photos with coin-like names. It is not item 2 (a not-tracked Set has no sub-groups; a blank SubGroupID never collides with sg1, sg2). Related: a promoted Set's sub-group NAMES (Philadelphia, Denver) are only in set.json; Photos carries `sg1`, so Manage Photos names a promoted Set's sub-group "sg1".
   Fix (S2-6): the display label of a sub-group-type photo follows its SubGroupID: blank = "Whole set — front" / "Whole set — back"; `sgN` = that sub-group's name ("Philadelphia — front") when known, else "Sub-group — front". With S2-3's proposed names (`{id}_set_front.jpg` / `{id}_set_back.jpg`) the file names agree. Q for Ray: at promotion, write a sub-group's name into its Photos.Label when the Label is blank, so the name survives on the workbook [recommend yes].

TEST 2 gains (Stage 2): 15. A Set's Details page shows its Whole set front whole (a wide photo is not cut at top and bottom; tap opens it full size); with no Whole set photo, the Package front, whole. 16. The Whole set photos read "Whole set — front / back" on Details' Photos strip, in the viewer and on Manage Photos; a sub-group's read its name; the Photos rows keep PhotoType SubGroup_Obverse / SubGroup_Reverse (SubGroupID blank for the whole set).

FaceValue rule (Ray, 3 Dec 2026; Copilot_Rules B8 says it): a Set's parent row carries the WHOLE Set's face value, whether or not its children are broken out; each child carries its own. While the Set is intact the app counts the parent only, never both; a split or partial sale adjusts the parent then (backlog (r)). 19 Sets have FaceValue on the parent AND its children today (AY-00463 to -469, -555, -650 to -653, -680, -741 to -745, -760).
- Where All.FaceValue is read (3 Dec, `cb9730f`): `mapWorkbookRowToCoin` (`faceValue`) feeds `coinValueFigure` (a row's own figure: Value floored at face, else melt, else face), used per row by the Browse / Sets / Rolls cards and Set child rows (`compactValueText`), the detail Overview value, the screen-reader line and the share text, the melt-date note, the Ledger coin search, and the Rolls sort by value. Aggregates: `ledgerValueTotals` (the Ledger's Valued, Melt and Net tiles and the "at face only" line) sums EVERY owned row, parents and children alike, so an intact Set's parent and its children both count: face for rows with no Value and no melt, and also Value / melt (a parent's recorded Value plus its children's Value or melt). The Stats per-denomination bars leave parents out (Denomination "Multiple" is not in their list) and so count children only; the Ledger metal views leave Sets out. `valueWithFaceFloor` has no caller. The Set Details "Face Value" fact reads demo data only (`setFactsFor`). No export reads it. Writers: `coinDraftToAllValues` (FaceValue from the Denomination code).
- Stage 2 writes: the parent's FaceValue from DB_Sets (blank with no match, Q8); each child's from its own Denomination (`faceValueForDenomCode`, as Promote does).
- Stage 2 counts (Ray to confirm; it touches the Ledger, outside the original scope): `ledgerValueTotals` counts an intact Set once, by its parent: a child whose OriginSetID names an owned parent on All is left out of the Valued / Melt / Net tiles and the face line (the Item count stays as it is unless Ray says). Recommend Stage 2, since the set build is what makes these rows.

## Revision 3: Ray's decisions of 3 Dec 2026 (still plan only for Stage 2)

Ray's answers (3 Dec): Q1 cause confirmed. He took 6 photos in Add Set: the whole set's front and back, and front and back for two subsets. With "Track coins individually" OFF there was nowhere for the subset photos, so they replaced earlier ones in the same slots; he then ✕'d the two "Sub-group" thumbnails under "Certificates & other documents", believing they were the subset photos: they were the Whole set pair. Cause: (cq) plus the "Sub-group" label.
Decided:
- D1 (cq) + (cp) on one small fix branch from main, its own TEST, merged BEFORE Stage 2; this branch merges main afterwards. Plan: docs/FIX_PLAN_CQ_CP_2026-12.md (on main).
- D2 Until then Ray avoids ✕ under "Certificates & other documents" and waits a few seconds after picking a receipt.
- D3 (Stage 2, S2-3) The Whole set pair is named `{id}_set_front.jpg` / `{id}_set_back.jpg`, new files only; PhotoType stays SubGroup_Obverse / SubGroup_Reverse with SubGroupID blank.
- D4 (Stage 2, new S2-7) Subsets: a Set holds one front / back pair per subset, alongside the Whole set pair, WHETHER OR NOT coins are tracked individually; each subset has a name (e.g. "Philadelphia"). Design below.
- D5 (Stage 2) The Ledger counts an intact Set once, by its parent: Valued, Melt, Net and the "at face only" line; item counts unchanged.
- D6 (Stage 2, S2-6) At promotion, a subset's name is written into its Photos rows' Label when the Label is blank.
- D7 (Stage 2, S2-5) A Set's Details photo uses contain in the same 280 px box.
- D8 Copilot_Rules A11: Ray rewords its reason with Copilot, using the proposed text (docs/ref/WORKBOOK.md).

Ray's notes of 5 Dec 2026 (from the (cq) + (cp) TEST; recorded, Stage 2):
- S2-8 A Set's receipt gets its FINAL name when it is saved to Staging, not only at promotion: `{CollectionID}_receipt.pdf`, or `Seller_YYYY-MM-DD_receipt.pdf` for an order with other items (Q11's choice on the slot). Today it keeps the picked file's own name in Staging (e.g. `Screenshot_…_Chrome.pdf`) and set.json names that.
- S2-9 Add Set's "Whole set — front & back" note says "each sub-group has its own photos on its row above"; with Track OFF there are no sub-group rows. Reword it with the Subsets work (S2-7), where the Subsets section is always shown.
- (Backlog, not Stage 2: BACKLOG (cs), Edit Coin's receipt under Photos vs Purchase Details elsewhere.)

S2-7 design (D4):
- Step 1: a "Subsets" section that is ALWAYS shown, no longer inside the "Track coins individually" fields. Each row: the subset's name, its 📷 (one Front / Back pair, the sub-group sheet as today) and ✕. With "Track coins individually" ON the row also has its expected coin count, and coins are assigned to subsets as today; OFF, there is no count.
- Data unchanged in shape: set.json `subGroups` [{ id, name, expectedCount }] (expectedCount 0 when not tracked); photos stay types `subgroup_obverse` / `subgroup_reverse` with `subGroupId` `sg1`, `sg2` …; the Whole set pair keeps the default sub-group (blank SubGroupID on Photos).
- A subset with photos needs a name: Reserve / Save refuses and names the row ("Name subset 2"); today a nameless row is dropped from set.json while its photos are still saved under an id nothing names.
- Promotion: SubGroup_Obverse / SubGroup_Reverse rows with SubGroupID `sgN` and Label = the subset's name when blank (D6).
- Display (S2-6): a subset photo reads "Philadelphia — front"; the Whole set pair "Whole set — front / back". Manage Photos and Edit Set on a promoted Set name subsets from their rows' Label (today they show "sg1").
- File names for new subset photos (S-Q2): `{id}_sg1_front.jpg` / `{id}_sg1_back.jpg`.
Questions this raises (recommendation in brackets):
- S-Q1 On screens, call them "Subsets" (Ray's word) instead of "Sub-groups"; data names unchanged (set.json `subGroups`, PhotoType SubGroup_*). [yes]
- S-Q2 New subset photo files named `{id}_sg1_front.jpg` / `{id}_sg1_back.jpg` (the id, not the name, so a rename never renames a file). [yes]
- S-Q3 A subset with photos but no name refuses the save and says which row. [yes]
- S-Q4 Adding a NEW subset (with photos) to a Set already on All, through Edit Set / Manage Photos: not in Stage 2. [later; backlog]
- S-Q5 With coins tracked, a subset's coin count is optional (blank or 0 = photos only, no coins in it). [yes]
- S-Q6 A subset photo whose Label Ray typed keeps it at promotion (the name goes in only when blank). [yes, as D6 says]

Ray's answers (3 Dec 2026): S-Q1 yes ("Subsets" on screen); S-Q2 yes (`{id}_sg1_front.jpg` / `{id}_sg1_back.jpg`); S-Q3 yes; S-Q4 later, on BACKLOG (with AY-00761's two subset pairs to add once Edit Set can add subsets); S-Q5 yes; S-Q6 yes. Fix branch (cq) + (cp): Q1 yes, Q2 yes, Q3 wait, Q4 go-ahead; built as `claude/silent-loss-cq-cp` (code `6c39e7d`), waiting on its TEST; this branch merges main after it merges.

## 1. What Add Set's flow becomes, screen by screen

Step 1 (the Set itself), mostly as today:
- Product code, Name, Year, Category, Track coin by coin, Expected count, sub-groups, the Set's photo section, Purchase Details, Storage.
- New: Purchase Date sits on the main view (not only in the drill-down). Seller, Storage Location and Container are pick lists with "Add new..." (section 5).
- New: when the product code (or the Sets checklist) matches a DB_Sets row, the app reads that SetID's DB_SetComposition rows: Expected count starts at their number (still editable), and the coins to capture are listed ("1. 2026-P Lincoln Cent Proof ...").
- Name fix: the year is put in front only when the name does not already hold that year as a word.
- "Reserve ID & start" writes set.json as today (no-overwrite first write, A16).

Step 2 (the coins), now Add Coin's own form in a "coin of a Set" mode (Q4):
- Header: "Coin 2 of 5 in 2026 United States Mint Proof Set · AY-00770-B".
- When the Set has DB_SetComposition rows, the form starts from the next row: its CoinID's DB_Coins row fills the form exactly as an Add Coin match does (Denomination, Year, Mint, Variety, Description, Finish ...); Ray can change anything and the match follows the form. With no rows, the form starts blank (Year from Step 1) and Add Coin's normal lookup runs. Nothing blocks.
- Photos: Add Coin's photo section. Obverse / Reverse use the circle crop, and the capture (capsule and all) is kept as `{childId}_obverse_original.jpg` beside `{childId}_obverse_cropped.jpg`. Holder, Reference, COA and Other work as on Add Coin.
- Hidden in this mode: Purchase Details and the receipt (cost is on the parent only, Ray's decision 4), Assign to Album, Save to Staging / Save to Database.
- Buttons: "Save coin" (writes the coin into set.json and its photos into Staging/{parent}/, nothing on All), Pause (as today: fields and photos survive), Done.
- A list of the coins already captured, each with Edit (opens it in the same form); the last one can be removed (Q14).

Done (fixed):
- A coin on screen that is not saved: "The coin on screen is not saved. Save it / Discard it / Keep editing." Never silently dropped.
- Fewer coins than expected: "You have 1 of 2 coins. Keep adding / Finish with 1 (the count becomes 1)." Never silently Complete with coins missing.
- Then the draft is "Ready to finish" (stored status unchanged, Q13) and the app opens the Finish screen.

Finish screen (new; also reached from the Docket's card for the Set):
- What will be written: the parent row (name, SetID or "none", Category, cost, seller, date, storage) and one line per coin (thumbnail, identity, CoinID or "no CoinID: Re-check later"), the files to move and the rows to write.
- Gaps: a coin missing Denomination, Finish or Category stops Finish and says which (Edit it); a blank Purchase Date or Seller is a warning only (Q12).
- One button, "Finish set". It shows each step as it happens, then a result list: every row written with its sheet row, every link, every file moved, every Photos / Receipts row, and anything not finished with what to do ("Finish again" or "the app tries again at launch"). The save log gets one timed entry, "Finish set AY-00770".

Docket:
- A Set that is Ready to finish sits in the Staging section with Finish set, Edit and Reject (Q15), not under "Awaiting Copilot Research" with no actions.
- After Finish, the Set's research lines (GSID pending, SetID not confirmed) become one Docket research entry for Copilot (Q16); a coin written with no CoinID is flagged for Re-check (`flagCoinIdNeedsRelink`).
- A Finish whose rows landed but whose files did not finish is listed under "Other / Requires Photos" with Try again, exactly as a coin (Build 5).

Set Details: "Coins in this Set" shows each child's Obverse thumbnail (OneDrive thumbnail, `ensureCoinPhotoThumb`) in place of the coin icon; the icon stays when a child has no Obverse.

## 2. Finish set: the writes, in order

Before anything is written (reads only): the draft is read fresh; every column any row will write must be on All's header (F6); the gaps above; the reservation's id is still free or already this Set's.

Then, one write step (`runWorkbookStep`, one Excel session) per row, parent first so a child never points at a parent row that does not exist:
1. Parent row: look for the id (twice, as Promote does). None: claim the first blank row (`createAllSheetRow`), keys in one request: CollectionID and (Q1) SetID. Then the values (`saveCoinRowToWorkbook` with no snapshot): Denomination "Multiple", Description (the Set name), Year, Category, Cost, Shipping, PurchaseDate, Seller_Link, StorageLocation, Container, Status "Owned", Reviewed blank, LastModified last. A row already there (an earlier Finish that stopped): compared first, blank cells filled, a different value refuses the whole Finish and names the field (Promote's rule, F3 / F7).
2. Each child, -A, -B, ... in order: the same look / claim / compare; keys CollectionID and CoinID (blank when not known, Q5); values from its form (no Cost, Shipping, PurchaseDate or Seller, Q7); then the link: OriginSetID = the parent's CollectionID (Q1 decides whether it rides in the key write or goes through `writeOriginSetIdCell`).
3. set.json records each row as it lands (`rowsWritten: { id: sheetRow }`, `linked: { id: true }`), so Finish again skips nothing and repeats nothing. When every row and link is in: `allRowWritten: true`, status Promoted (the app sets it now), set.json written.
4. Only then the files and records: `movePromotedSetFiles` (Build 5's look-first `moveItem`, never over a file) and `recordPromotedSetRecords` (Build 5's batch row writer, one Photos read per record): the Set's photos and receipt on the parent's id, each coin's photos on its own id (the crop's row; its kept original beside it, as for a coin). When all are in: `filesMovedOnPromotion: true`.
5. The result list (section 1).

A stop anywhere leaves everything written so far correct and recorded; Finish again picks up from set.json and a fresh read. A key write Graph confirmed but no read shows yet stops with "not showing yet" and refuses to claim a second row (`KEYS_NOT_VISIBLE_YET`), as Promote does.

Launch retry (Ray's constraint): `setPromotionUnfinished` becomes the coin rule, "`allRowWritten` (or status Promoted, for Sets finished outside the app) and files not moved". It moves files and writes Photos / Receipts rows only; it never writes All. A Set whose All rows are half written is never touched at launch: it waits on the Docket for Ray's Finish again.

Old-shape drafts (children with plain `{childId}_obverse.jpg`, the Package front as `set.jpg`, e.g. the _Testing Set drafts from Build 131) are finished the same way; their files move under the new names (section 6) (Q18).

## 3. Functions touched or added

New:
- `finishSetDraft(id)` with the lock `setFinishInFlight` (a double tap joins the first; invariant 8 gains the name) around `finishSetDraftUnlocked`.
- `setFinishPlan(draft)` (pure: the rows, their values, the gaps; used by the Finish screen and the write, so the screen shows exactly what will be written).
- `setParentAllValues(draft)`, `setChildAllValues(draft, child)` (built on `coinDraftToAllValues`).
- `promoteValuesToAllSheetInStep(id, values, opts)`: the look / relook / claim / compare / save core taken out of `promoteCoinDraftToAllSheetInStep`, so Promote and Finish run the same code. Promote's behaviour must not change: its suites and the fi_promote / fi_force_add KNOWN lists stay exactly as they are (that is the check on the refactor). `allRowHoldsCoinDraft` gets a values form for the same reason.
- The child mode of Add Coin's form: `addCoinSetChildContext` (parent id, child id, composition row), `saveSetChildFromAddCoinForm`, `uploadSetChildPhotos` (Staging/{parent}/, through `uploadSetDraftFile`: never over a file).
- DB_SetComposition read: an optional sheet read with the other optional sheets (`applyLiveNavOptionalRows`; missing or failed = no rows, never a block), `setCompositionRowsFor(setId)`.
- `renderSetFinishScreen`, `renderSetFinishResult`, the Docket card actions, `rejectStagedSet` (A4's rule: refused when the parent or any child is on All, or a read fails).
- The shared pick list (section 5).

Changed:
- `markCurrentSetComplete` (the Done guards), `composeSetName` (no doubled year), `buildSetDraft` (children in coin-draft shape; `setId` holds only a DB_Sets SetID, Q2), `setPromotionUnfinished` (the coin rule), `plannedPromotionMoves` / `recordPromotedSetRecords` (new names, children's gallery photos), `buildSetChildRow` (thumbnail), `galleryFilenameFor`'s Package suffixes (Q10), the receipt name (section 6).
- Q1 option A: `writeNewRowKeyCells(row, id, coinId, keys)` and `createAllSheetRow(id, coinId, keys)` take the parent's SetID (and, if Ray agrees, a child's OriginSetID) for a brand-new row only.

Writers used: `createAllSheetRow` (with `writeNewRowKeyCells`), `saveCoinRowToWorkbook`, `writeOriginSetIdCell` (per Q1), `claimRecordRow` via `writePhotoRowsBatch` / `writeRecordRowInStep` / `writeReceiptRow` / `commitBinderReceipt`, `moveItem` via `moveFileWithoutOverwrite`. No seventh All writer under option A; `addTableRow` keeps its two callers (`createAllSheetRow`, `claimRecordRow`); no new table is written (Q9).

## 4. Data-safety rules that apply

- Copilot_Rules append-only: Finish never inserts, deletes or sorts rows inside All, Photos or Receipts; it claims blank rows inside the table (invariant 7) and writes by address.
- Invariant 1: SetID and OriginSetID stay never-write for the general save; they go only through the key writer / the link writer. Formula columns untouched; a formula cell refuses.
- Invariant 2: six All writers; option A widens `writeNewRowKeyCells` (new rows only, verified blank), option B adds a seventh (Q1).
- Invariant 3: header and row resolved fresh at each write; the Photos tab read once per record batch (B3).
- Invariant 4 / Promote's rule: an existing row is never overwritten: blank cells filled, a different value refuses.
- Invariant 5: Reviewed blank and LastModified last on each row the save writes.
- Invariant 6: PurchaseDate through `toWorkbookDate`.
- Invariant 7: claim inside the creation lock, `claimedRows`, keys verified on exactly one row, "not showing yet" never claims a second row. Photos / Receipts ids minted inside the lock.
- Invariant 9: files never overwritten; moves look first; a receipt is "the same document" by bytes; one ReceiptID never points at two files.
- Invariant 14: non-optimistic; per-item results named; a part-landed batch says what landed.
- Invariant 15: membership only from the child's OriginSetID; SetID is the catalogue id on the parent, never membership.
- Invariant 16: only Ray's tap changes a draft's state (Done, Finish, Reject); the launch retry finishes files only.
- Invariant 17 / 18: writes only when the session is checked and online; one Excel session per write step.
- Newest-row rule (Copilot_Rules A12, finding A19): the parent's id comes from the reservation as now; the children's ids hang off it; nothing new.
- The 5-minute wait after an Excel / Copilot edit, and (bi), are unchanged: Finish is a save like any other.

## 5. Pick lists with "Add new" (Seller, Storage Location, Container)

Proposed source (Q9):
- Container: the Containers sheet's ContainerName (already read, `ensureContainersFetch`). Picking a container fills Storage Location from its Containers row (what `resolveStorageLocation` already shows).
- Storage Location: the Containers sheet's StorageLocation values plus the distinct values on owned All rows.
- Seller: the distinct names in All.Seller_Link (URLs left out), one spelling per name (the most used).
- "Add new...": a text box; a value that matches an existing one apart from case and spaces is replaced by the existing one, so near-duplicates do not start. The new value is written only on the record being saved; no list sheet is written. A new Container also files a Docket line "New container X: add it to the Containers sheet" (the Containers sheet stays never-written, invariant 3).
- One control, used by Add Set Step 1, Add Coin, the Staging-draft edit and Edit Coin. Edit Set waits for (r).
- Similar fields: GradeSource, Finish and Category already come from Lookup_ sheets and are left alone.

## 6. Naming

- Package photos: `{id}_ogp_front.jpg` / `{id}_ogp_back.jpg` (today front lands as `{id}_set.jpg`, back as `{id}_ogp_reverse.jpg`). For new files only, wherever the gallery names a Package front / back (Add Set, Edit Set, Manage Photos). Existing files and rows keep their names. PhotoType stays OGP_Obverse / OGP_Reverse (Q10).
- Receipt (Q11): a choice on Add Set's receipt slot, "This receipt is for: this Set only / an order with other items" (default this Set only).
  - This Set only: `{id}_receipt.pdf` (the Set's CollectionID, as today).
  - An order with other items: `Seller_YYYY-MM-DD_receipt.pdf` (`receiptSellerDateName`, already built and tested, unused until now); Finish needs Seller and Purchase Date for it. If CoinReceipts already holds that name with the same bytes, its ReceiptID is reused (a shared receipt); different bytes take `_02`.
  - Attaching that file to the order's other items stays Batch Receipt's job (still a placeholder).
- The Receipts row goes on the parent only.

## 7. Size, and stages

Size: L to XL. Rough: +1,800 to 2,500 lines in app.html, 4 new suites (300 to 450 checks), several suites updated.

Recommended (Q17): one branch, two device TEST rounds, one merge and one full npm test:
- Stage 1 (L): Add Coin's form in "coin of a Set" mode, DB_SetComposition start, circle crop with `_original`, Edit / remove a captured coin, the Done guards, the name fix, Purchase Date on the main view. Writes Staging only. TEST 1.
- Stage 2 (L): Finish set (rows, SetID, links, files, records), the Finish screen and result, the launch-retry rule, the Docket actions and Reject, naming, the thumbnails, fi_finish_set. TEST 2, on the Set captured in TEST 1.
- Pick lists (S to M) as their own small build right after: they change Add Coin's and Edit Coin's forms, and keeping them apart keeps both TESTs readable.
Merging Stage 1 alone is not recommended: its set.json shape (coin-draft children, gallery photos) could then be finished neither by the app nor by the old Copilot route.

Full npm test: once, at the merge gate (two TEST rounds, still one full run).

## 8. Tests

New suites (each starts with `const ok = check; selfCheck(ok);`, statuses copied from the code: `SET_STATUS.*`, `COIN_DRAFT_STATUS.*`):
- `verify_set_child_form.js`: the child mode (header, hidden sections, composition start fills from DB_Coins, no composition = normal lookup, the circle crop saves `_cropped` + `_original` into Staging/{parent}/, Pause / resume, Edit a captured coin, remove the last, Done with an unsaved coin, Done with fewer than expected, the name never doubles the year, Purchase Date read).
- `verify_set_finish.js` (mock workbook): parent row values (Multiple, SetID by the key writer only, Cost on the parent only), children (CoinID, OriginSetID = parent, no Cost), Reviewed blank and LastModified last on each, rows claimed blank, set.json progress fields, files under the new names, Photos rows per id with the crop / original rule, Receipts row on the parent, both receipt names, an existing row filled / refused, a second Finish writes nothing, a double tap writes one set of rows, "not showing yet" stops without a second claim, a not-tracked Set writes the parent only, an old-shape draft, the launch-retry rule both ways (half-written rows never retried at launch; an old Promoted Set still retried), Reject refused when any row is on All.
- `verify_fi_finish_set.js`: every write request of Finish in turn fails, or lands with its answer lost, then Finish again; the KNOWN list holds only lines tagged with an open finding (for example A7 / A8 "answer lost" cases Build 8 fixes); an untagged line is a regression. A second flow sweeps "Save coin" (Staging writes) in the child mode (fi_add_set covers only the start).
- `verify_pick_lists.js` (with the pick-list build): sources, dedupe, "Add new" snapping to an existing value, Container filling Storage Location, the Docket line for a new container, nothing written to a list sheet.

Negative controls (each put in, run, must fail its named checks, taken out): SetID sent through the general save; a child's link skipped; Cost written on a child; files moved before the rows; the old launch-retry rule; Done ignoring the form on screen; the old `composeSetName`; an existing row overwritten instead of compared; the `setFinishInFlight` lock removed; "not showing yet" ignored; the product code written as SetID. And the refactor's own check: Promote's suites and fi_promote / fi_force_add KNOWN lists unchanged.

Suites to update (follow the design, never weaken): the addset suites (`verify_addset_track_individually`, `verify_addset_year`, `verify_bug3_photo_pause`, `verify_addset_receipt_pdf`), `verify_fi_add_set`, and the suites that name `set.jpg` / `_ogp_reverse` (`verify_ogp_open_ended`, `verify_build3_data_safety`, `verify_build5_promote_photo_save`, `verify_photo_receipt_write`, `verify_receipts_photos_alignment`, `verify_in_app_viewer`, `verify_photo_fullres`) where the new names apply.

Device TEST on _Testing (S25, a TEST build of the branch); set promotion's first real device test:

TEST 1 (Stage 1):
1. Add Set for a catalogued Set that has DB_SetComposition rows (Ray picks a small one): Expected count filled, coin 1 starts from its row.
2. Obverse with the circle crop: Staging/{id}/ holds `_cropped` and `_original`.
3. Pause in the middle of coin 2, resume: fields and photos back.
4. Done with a coin on screen: the warning. Done with fewer than expected: the count question.
5. A Set with no composition rows: the normal lookup, nothing blocks.
6. A name with the year inside: not doubled. Purchase Date on the main view.

TEST 2 (Stage 2):
7. Finish set on TEST 1's Set: the result list; on _Testing All the parent row (Multiple, SetID, Cost, date, seller) and the children (CoinID, OriginSetID, no Cost); Photos and Receipts rows; files in CoinPhotos / CoinReceipts under the new names; Staging holds only set.json.
8. Set Details: child thumbnails; on a child, the "Belongs to" chip.
9. A not-tracked Set: parent row only.
10. Airplane mode right after the parent row lands, then Finish again: no second row anywhere.
11. A receipt for "an order with other items": `Seller_YYYY-MM-DD_receipt.pdf`.
12. Double tap Finish: one set of rows.
13. Reject on a Set not on All (folder deleted) and on one that is (refused).
14. Docket > Check files and rows afterwards: nothing new.
15. (Revision 2, item 7) A Set's Details page shows its Whole set front WHOLE, not cropped to a square (a wide photo keeps its top and bottom); tap opens it full size; with no Whole set photo, the Package front, whole.
16. (Revision 2, item 8) The Whole set photos are labelled "Whole set — front / back" on Details' Photos strip, in the viewer and on Manage Photos (a sub-group's by its name); Photos rows keep PhotoType SubGroup_Obverse / SubGroup_Reverse with SubGroupID blank for the whole set.
17. (Revision 3, D4) Track OFF: two named subsets ("Philadelphia", "Denver"), each with Front and Back, plus the Whole set pair: set.json lists 6 photos; after Finish, Photos rows: the Whole set pair SubGroupID blank, files `{id}_set_front.jpg` / `{id}_set_back.jpg`; the subsets SubGroupID sg1 / sg2, Label "Philadelphia" / "Denver", files `{id}_sg1_front.jpg` …; Details and Manage Photos read "Philadelphia — front" etc.
18. (D4) Track ON: the same, plus coins assigned to each subset; a subset with a count of 0 holds photos only.
19. (D4, S-Q3) A subset row with photos and no name: Reserve refuses and names the row.
20. (D5) The Ledger on a Set whose parent has a Value and whose children have Values or melt: the Set counts once, by its parent, in Valued, Melt, Net and the face line; the item count is unchanged.
21. (D6, S-Q6) A subset photo whose Label was typed keeps that Label after Finish.
After merge and the LIVE deploy: the first real Set on LIVE with the save log Copy.

## 9. Overlap with (r) and later builds

- (r) Edit Set saving / split / partial sale: not designed here. The Finish writes a NEW parent row through the normal save; Edit Set still saves most fields to the session only (Build 7's A10 makes those read-only). Children are ordinary coin rows (Edit Coin works on them); split and partial sale will use the existing detach. (r)'s item 1 ("Coins in this Set" from DB_SetComposition) gets its data source from this build.
- Build 6 keeps items 8 and 9 (Recrop keeping its source as `_original`; Details showing the original).
- Lines for the build plan, added at this build's merge: Build 7 "covers the set build's writes" (A15, A17, A20 apply to Finish's adopt path and its shared receipt); Build 8 the same (the deadline and read-back cover Finish's requests); Build 10 the same (Finish's rows go through `saveCoinRowToWorkbook`); Build 9: a finished Set = `allRowWritten`, status Promoted, `filesMovedOnPromotion`, every record written.
- Follow-up for Ray after this ships: Copilot_Rules B11 changes so Copilot never adds Photos / Receipts rows (or All rows) for a Set the app finished; Copilot keeps GSID research.
- AY-00760 (finished by hand) is left alone. If its set.json has status Promoted and `filesMovedOnPromotion: true`, nothing touches it; if not, the launch retry would try its files again, as today.

## 10. Questions for Ray (recommendation in brackets)

- Q1. SetID on the parent row. A: `writeNewRowKeyCells` also writes the parent's SetID, in the same request as its CollectionID, on a brand-new verified-blank row only (no seventh writer; invariant 2's wording changes); a row found already on All with a blank SetID is then not filled by the app, only listed for Copilot. B: a seventh writer `writeSetIdCell` (one column, blank cell only). C: Copilot fills SetID from a Docket line. And: under A a child's OriginSetID could ride in its key write too (one request, no lag window), instead of your decision 1's `writeOriginSetIdCell`. [A for SetID; for OriginSetID keep `writeOriginSetIdCell` as you decided, with the row's CollectionID checked by address just before, unless you prefer the key write]
- Q2. Only a SetID that is exactly a DB_Sets row's SetID (from the product-code match or the checklist) is written; never the product code; otherwise blank and a Docket line for Copilot. [yes]
- Q3. DB_SetComposition's header row and 2-3 sample rows, from Copilot (is it keyed by SetID, one CoinID per row, a quantity, a mint or sub-group column?). [needed before Stage 1's code]
- Q4. The child form is Add Coin's own form in a "coin of a Set" mode, not a bigger copy of today's Step 2 form. [yes: one form, one matcher, one photo section]
- Q5. A coin with no confident CoinID at Finish is written with a blank CoinID (as Force Add) and flagged for Re-check. [yes; the other choice blocks Finish]
- Q6. Each coin needs Denomination, Finish and Category (as Promote); the parent needs Category, not Finish. [yes]
- Q7. On child rows: Cost, Shipping, PurchaseDate and Seller on the parent only; Storage Location and Container copied from the parent onto each child (editable before Finish). [yes to both]
- Q8. Parent Year for a "Various" Set: blank [blank] or the text "Various". Parent FaceValue: blank [blank] or the children's total.
- Q9. Pick-list sources as in section 5; "Add new" writes no list sheet; a new Container files a Docket line for the Containers sheet; used on Add Set, Add Coin, the Staging-draft edit and Edit Coin (Edit Set with (r)). [yes]
- Q10. `{id}_ogp_front.jpg` / `{id}_ogp_back.jpg` for new Package files everywhere; PhotoType stays OGP_Obverse / OGP_Reverse; existing files keep their names. [yes]
- Q11. "{setID}_receipt.pdf" means the Set's CollectionID (AY-00770_receipt.pdf), since SetID can be blank and every copy of a product shares it; the choice on the receipt slot decides the multi-item name; linking that file to the order's other items waits for Batch Receipt. [yes]
- Q12. Purchase Date on Step 1's main view; a blank one (and a blank Seller) warns at Finish but does not block. [warn, do not block]
- Q13. The stored status stays "Complete — pending research" (Copilot and old drafts know it), shown as "Ready to finish"; the app sets "Promoted" itself at Finish. [yes]
- Q14. Before Finish any captured coin can be edited; only the last one can be removed, so ids stay -A, -B, ... with no gaps. [yes]
- Q15. Reject on a Set draft's card, with A4's rule (refused when the parent or any child is on All, or a read fails). [yes]
- Q16. After Finish, the Set's research lines become one Docket research entry for Copilot. [yes]
- Q17. One branch, two TEST rounds, one merge; pick lists as their own small build right after. [yes]
- Q18. Old-shape Set drafts (LIVE and _Testing) are finished by the same Finish, files moved under the new names; no migration step. [yes]
