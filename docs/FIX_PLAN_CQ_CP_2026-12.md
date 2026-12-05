# Fix plan: Add Set photos and receipts that vanish silently ((cq) + (cp)), plan only

Written 3 Dec 2026 on main `cb04b4f` (app.html as LIVE Build 138, `9795f51`). Ray's decision (3 Dec): fix (cq) and (cp) together on ONE small branch from main, with its own TEST, merged before the set build's Stage 2; the set branch (`claude/set-build-cf`) takes it from main afterwards. Plan first; code only on Ray's go-ahead. Branch: `claude/silent-loss-cq-cp`.

Status (3 Dec 2026): Ray's answers Q1 yes, Q2 yes, Q3 wait ("Preparing the receipt…"), Q4 go-ahead. BUILT: code `6c39e7d`; gate 5395 passed, 3 failed (only the 3 accepted Chromium "flow-start" checks), 0 page errors, 117 suites; Ray's device TEST (S25, _Testing, 5 Dec 2026) PASSED: 1 (only the 2 COA listed, ✕ asked, "with 6 files", Staging held set.jpg, _ogp_reverse, _obverse, _reverse, _coa_01, _coa_02, set.json), 2, 3 ("Preparing the receipt…" too quick to see), 4, 5 (Edit Coin; Edit Set not recorded), 6 ("Remove A and its 1 photo?"). MERGED to main 5 Dec 2026 by fast-forward. Write-ups: docs/ref/ADD_SET.md "Silent losses fixed" and docs/ref/SAVE_AND_RECEIPTS.md "A save waits for a receipt still being prepared". One change from the plan: Edit Coin / Edit Set's Save is live while a receipt is being prepared (it counts as a pick), found when the test's Save tap did nothing because the button was still dimmed.

## What is wrong (both reproduced headless on Build 138; detail in docs/SET_BUILD_PLAN_2026-11.md "Revision 2", on the set branch)

(cq) Add Set's "Certificates & other documents" widget (`initGalleryCapture("addSetGallery", addSetGalleryTargetId, "set", …)`):
1. Its grid (`render()`) lists every Set photo that is not a coin face: the Package pair and the Whole set pair too (the Whole set labelled "Sub-group — front / back"). AY-00761 (Ray, 3 Dec): Ray ✕'d the two "Sub-group" thumbnails, believing they were his subset photos; they were the Whole set pair.
2. Its ✕ removes at once: no question, no message (`removeGalleryEntry(id, index)`).
3. Nothing else is redrawn: the Whole set slots above keep showing the removed photos; the start then saves without them.
4. Its ✕ removes by the POSITION the photo had at the widget's last redraw: after a change elsewhere it removes a different photo.
5. Its type picker (`openGalleryTypePicker("set")`) also offers Package front / back and Sub-group front / back, so it can add a second Package front or Whole set front next to the slot's own (two files, two Photos rows of the same type at promotion).
Also: on Add Set, ✕ on a pair slot (Package, Whole set, a sub-group) asks "Its row on the Photos tab is detached…" and then says "Photos row detached. The stored file is untouched." though nothing was ever saved (`confirmRemoveGalleryPhoto` on a record that is not on All).

(cp) A receipt picked as a PHOTO is wrapped into a PDF after its preview shows (`prepareReceiptFile`), and only then becomes the receipt. A Save / Reserve in between goes ahead without it, saying nothing:
- Add Set's receipt slot (`wireAddSetPhotoSlot`, `addSetPhotoFiles.receipt`): set.json `receiptPhoto` "" (reproduced: preview at ~0.3 s).
- The shared slot (the receipt slot wiring around `receiptFiles[previewId] = await prepareReceiptFile(file)`): Add Coin's first save (`uploadCoinDraftReceipt`), the Staging-draft edit (`uploadStagingEditFiles`), Edit Coin and Edit Set (`holdPendingReceipt` -> `pendingReceipts`, saved at Save).
A picked PDF passes straight through and has no gap.

## The fix

(cq):
- The widget lists and offers ONLY the types it owns on Add Set: COA and Other (`initGalleryCapture` gains `opts.types: ["coa", "other"]`, which already limits the picker, and its grid shows only those types). The Package pair, the Whole set pair and the sub-group pairs are shown and changed only in their own slots.
- Its ✕ removes the photo that was tapped (looked up at the tap, `galleryFor(id).indexOf(entry)`), after a question: "Remove photo? It hasn't been saved yet, so taking it off writes nothing." (Cancel / Remove).
- One redraw for both places: a change in the widget redraws the slots and sub-group chips (`renderAddSetDocs`, `updateSubGroupPhotoChip`); a change in a slot or the sub-group sheet redraws the widget (`_galleryRender`).
- A pair slot's ✕ on Add Set says what is true: "Remove … ? It hasn't been saved yet, so taking it off writes nothing." and "Removed." (no "Photos row detached").
- A sub-group row's ✕ (which also removes that sub-group's photos, `removeSubGroupPhotos`) asks first when the sub-group has photos (Q2).

(cp):
- Every receipt slot remembers a wrap in progress (`receiptWrapsInFlight`, keyed by slot; set before the wrap, cleared when it ends, failed or not). The slot shows "Preparing the receipt…" meanwhile.
- `awaitReceiptWraps()` runs first in every save that can carry a receipt: Add Coin's Save to Staging / Save to Database and the Staging-draft edit's Save (`saveAddCoinForm`), Edit Coin's and Edit Set's Save, and Add Set's Reserve / Save (`startSetCapture`). When a wrap is in progress the button shows "Preparing the receipt…" and the save continues once it ends (a wrap that fails falls back as today: Add Set keeps the photo as the receipt, the shared slot shows the slot empty and the save goes on without it, and says so).
- A wrap in progress counts as unsaved for the leave guard (`unsavedEditsForView`), so leaving asks.
- A wrap that ends after its form was left (Discard) is dropped, never attached to another record.

## Functions touched
`initGalleryCapture` (types filter on the grid; ✕ by entry with a question; `onChange` hook), `renderAddSetDocs` / `renderSubGroupPhotoSheet` (redraw the widget), `confirmRemoveGalleryPhoto` (text for a record not on All), `addSubGroupRow` (✕ asks when photos exist), `wireAddSetPhotoSlot` and the shared receipt slot handler (wrap tracking), new `receiptWrapsInFlight` / `awaitReceiptWraps`, `saveAddCoinForm`, the Edit Coin / Edit Set Save handlers, `startSetCapture`, `unsavedEditsForView`. No write-layer change: no new write, no new writer, no change to what is written or where; the fix only stops a pick from being dropped before the existing save sees it.

## Tests
- New `tests/verify_silent_loss_cq_cp.js` (must-fail self-check first; conditions with ceilings, no fixed waits; a test seam makes the PDF wrap slow on purpose, `__setReceiptWrapDelayForTest`):
  - Q1 the AY-00761 sequence through the real screen (Package + Whole set through their slots, two COA through the widget): the widget lists only the 2 COA; no ✕ there reaches the Whole set; Reserve saves the Whole set pair, the Package pair and both COA (this check FAILS on main: the proof).
  - Q2 the widget's picker offers only COA and Other.
  - Q3 its ✕ asks, Cancel keeps, Remove takes off the tapped photo even after a change elsewhere (the stale-position case fails on main).
  - Q4 a change in the widget redraws the slots and the reverse.
  - Q5 a pair slot's ✕ on Add Set says "hasn't been saved", not "Photos row detached".
  - Q6 a sub-group row's ✕ with photos asks first.
  - R1 Add Set: Reserve while the wrap is in progress waits and saves the receipt (set.json `receiptPhoto`, the file in Staging); fails on main.
  - R2 Add Coin Save to Staging the same; R3 the Staging-draft edit; R4 Edit Coin Save (a Receipts row and the file); R5 Edit Set Save.
  - R6 the leave guard counts a receipt being prepared; R7 a wrap that ends after Discard attaches to nothing.
- Negative controls (each put in, must fail its named checks, taken out): the old grid (all types), ✕ by position, no redraw, the old picker, no wait in each save (one control per save path), the old leave guard.
- Affected suites run while working: the receipt suites (`receipt`), Add Set (`build3_data_safety`, `fi_add_set`), Add Coin (`addcoin`), Edit Coin / Edit Set (`browse_edit`, `edit_set`), `files_picker`, `fi_receipts`, `fi_addcoin`, `fi_edit_coin`; the fi_ KNOWN lists must stay exactly as they are.
- One full `npm test` at the merge gate (the 3 accepted Chromium "flow-start" failures named; any other is real).

## Device TEST (S25, a TEST deploy of the fix branch, _Testing; do the pre-deploy look at LIVE Staging first; redeploy main afterwards)
1. Add Set (Track OFF): Package front / back and Whole set front / back in their slots, two COA pages under "Certificates & other documents". That section shows only the 2 COA. ✕ on a COA asks; Cancel keeps it. Reserve: Staging and set.json hold the Whole set pair, the Package pair and both COA.
2. Add Set: ✕ on the Package back slot: the dialog says it was never saved; the toast says "Removed."
3. Add Set: pick a receipt PHOTO and tap Reserve at once: "Preparing the receipt…", then saved; set.json `receiptPhoto` names the PDF.
4. Add Coin: pick a receipt photo, tap Save to Staging at once: the draft holds the receipt.
5. Edit Coin on a _Testing coin: pick a receipt photo, Save at once: a Receipts row and the file in _Testing/CoinReceipts.
6. Add Set (Track ON): a sub-group with photos, ✕ on its row: asks first.
After the merge and the LIVE deploy: the first real Add Set or receipt save on LIVE with the save log Copy.

## Size and order
S to M (one session). Order: (cq) first (smaller, one screen), then (cp) across the save paths, tests with each, one gate. Merges before Stage 2; the set branch then merges main (a conflict in app.html's Add Set area is expected and small: Stage 1 did not touch the widget, the slots or the receipt slot).

## Questions for Ray (recommendation in brackets)
- Q1 The widget offers only COA and Other on Add Set (no second Package or Whole set photo from there). [yes]
- Q2 A sub-group row's ✕ asks first when that sub-group has photos (today it removes them with no question). [yes, in this branch]
- Q3 A save waits for a receipt still being prepared, rather than the Save button staying disabled until then. [wait: it covers every path the same way]
