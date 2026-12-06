// Photos/Receipts write layer + the stored-photo/receipt read side.
//
// WHAT WAS BROKEN. The gallery/crop UI produced real Blobs and real
// filenames and then dropped them into an in-memory store, so every capture
// outside Add Coin's own Staging flow vanished on reload. And NOTHING in
// the app had ever written a row to the Photos or Receipts tab, so even the
// files Add Coin did upload landed with nothing in the workbook pointing at
// them.
//
// The two facts that shape most of what's asserted here:
//   * Both tables overrun their data (Photos A1:G1030 holding 29 rows,
//     Receipts A1:D1073 holding 85), so APPENDING would drop new rows ~1000
//     past everything else. Rows are CLAIMED from the existing blanks, and
//     block C proves it by asserting the exact row number.
//   * One physical receipt legitimately covers several coins (RC-00001
//     already spans three), so a fresh RC per coin would produce duplicate
//     ids and byte-identical uploads on the COMMON path. Block G proves the
//     de-duplication, including that the second attach performs no upload.

const { defineSuite } = require("./harness");

const PHOTO_HEADERS = ["PhotoID", "CollectionID", "PhotoType", "SubGroupID", "Filename", "Label", "DateAdded"];
const PHOTO_HEADERS_WITH_ORIG = PHOTO_HEADERS.concat(["OriginalFilename"]);
const RECEIPT_HEADERS = ["ReceiptID", "CollectionID", "Filename", "DateAdded"];

// A table shaped like the real one: a few real rows, then blank rows the
// claim logic is supposed to find.
function photoSheet(headers, blanks) {
  const rows = [headers.slice()];
  rows.push(["PH-00001", "AY-00002", "Obverse", "", "AY-00002_obverse.jpg", "", ""]);
  rows.push(["PH-00002", "AY-00002", "Reverse", "", "AY-00002_reverse.jpg", "", ""]);
  for (let i = 0; i < (blanks == null ? 6 : blanks); i++) rows.push(new Array(headers.length).fill(""));
  return rows;
}
function receiptSheet(blanks) {
  const rows = [RECEIPT_HEADERS.slice()];
  rows.push(["RC-00001", "AY-00209", "FindersKeepers_2026-06-27_receipt.pdf", ""]);
  rows.push(["RC-00001", "AY-00212", "FindersKeepers_2026-06-27_receipt.pdf", ""]);
  for (let i = 0; i < (blanks == null ? 6 : blanks); i++) rows.push(new Array(RECEIPT_HEADERS.length).fill(""));
  return rows;
}

function seed(opts) {
  opts = opts || {};
  return {
    sheets: {
      Photos: photoSheet(opts.photoHeaders || PHOTO_HEADERS, opts.blanks),
      Receipts: receiptSheet(opts.blanks)
    }
  };
}

module.exports = defineSuite("photo-receipt-write", async ({ ok, openApp, PHONE, TABLET }) => {
  const page = await openApp(PHONE);

  // ---------- A. Filename convention ----------------------------------
  // .jpg because both crop stages bake canvas.toBlob(..., "image/jpeg");
  // full type word + zero-padded index because that is what the 29 real
  // Photos rows already use (AY-00207_reference_01.jpg).
  const A = await page.evaluate(() => ({
    flip: galleryFilenameFor("AY-00001", "obverse", 0, null),
    ref0: galleryFilenameFor("AY-00001", "reference", 0, null).cropped,
    ref9: galleryFilenameFor("AY-00001", "reference", 9, null).cropped,
    other: galleryFilenameFor("AY-00001", "other", 0, null).cropped,
    coa: galleryFilenameFor("AY-00001", "coa", 1, null).cropped,
    slab: galleryFilenameFor("AY-00001", "slab_obverse", null, null).cropped,
    sgDefault: galleryFilenameFor("AY-00022", "subgroup_obverse", null, "__default__").cropped,
    sgNamed: galleryFilenameFor("AY-00022", "subgroup_obverse", null, "sg2").cropped
  }));
  ok(A.flip.cropped === "AY-00001_obverse_cropped.jpg", "A1 flip source cropped name is .jpg");
  ok(A.flip.raw === "AY-00001_obverse_original.jpg", "A2 retained raw is .jpg");
  ok(A.ref0 === "AY-00001_reference_01.jpg", "A3 repeatable type uses the full word + zero-padded index");
  ok(A.ref9 === "AY-00001_reference_10.jpg", "A4 index padding widens correctly past 9");
  ok(A.other === "AY-00001_other_01.jpg", "A5 'other' also uses its full type word");
  ok(A.coa === "AY-00001_coa_02.jpg", "A6 COA indexes from 1, zero-padded");
  ok(A.slab === "AY-00001_slab_obverse.jpg", "A7 single-instance type takes no index");
  // (Set build Stage 2, S2-3 / D3) New files only: the Whole set pair is
  // {id}_set_front, a subset's {id}_sg2_front; never a coin-like {id}_obverse.
  ok(A.sgDefault === "AY-00022_set_front.jpg", "A8 the implicit default sub-group (the Whole set) is {id}_set_front, never {id}_obverse: " + A.sgDefault);
  ok(A.sgNamed === "AY-00022_sg2_front.jpg", "A9 a NAMED subset is namespaced, front not obverse: " + A.sgNamed);
  ok(!JSON.stringify(A).includes(".png"), "A10 nothing still names a .png");

  // ---------- B. PhotoType vocabulary ---------------------------------
  const B = await page.evaluate(() => ({
    map: GALLERY_TYPES.map(t => [t.key, photoTypeForGalleryType(t.key)]),
    back: ["Obverse", "Slab_Reverse", "OGP_Obverse", "COA", "SubGroup_Reverse", "Other"]
      .map(v => galleryTypeForPhotoType(v)),
    caseInsensitive: galleryTypeForPhotoType("  slab_obverse  "),
    unknown: galleryTypeForPhotoType("Nonsense")
  }));
  ok(B.map.length === 12 && B.map.every(([, v]) => !!v), "B1 every gallery type has a PhotoType");
  const expected = {
    obverse: "Obverse", reverse: "Reverse", slab_obverse: "Slab_Obverse",
    slab_reverse: "Slab_Reverse", reference: "Reference", ogp_obverse: "OGP_Obverse",
    ogp_reverse: "OGP_Reverse", ogp: "OGP", coa: "COA", subgroup_obverse: "SubGroup_Obverse",
    subgroup_reverse: "SubGroup_Reverse", other: "Other"
  };
  ok(B.map.every(([k, v]) => expected[k] === v), "B2 the five existing sheet values are matched exactly and the seven new ones (OGP since Oct 2026) follow the same shape");
  ok(JSON.stringify(B.back) === JSON.stringify(["obverse", "slab_reverse", "ogp_obverse", "coa", "subgroup_reverse", "other"]),
    "B3 the reverse mapping round-trips");
  ok(B.caseInsensitive === "slab_obverse", "B4 reverse mapping tolerates case/whitespace from the sheet");
  ok(B.unknown === "", "B5 an unrecognised PhotoType maps to nothing rather than guessing");

  // ---------- C. Writing a Photos row CLAIMS a blank ------------------
  const C = await page.evaluate(async (s) => {
    const mock = createMockGraphClient(s);
    __setGraphClientForTest(mock); __resetSheetHeaderMapsForTest();
    const res = await writePhotoRow("AY-00500", { type: "slab_obverse", caption: "PCGS holder" },
      "AY-00500_slab_obverse.jpg", "");
    const g = mock._grids.Photos;
    const out = { res, row: g[res.row - 1], rowCount: g.length };
    __setGraphClientForTest(null); __resetSheetHeaderMapsForTest();
    return out;
  }, seed());
  ok(C.res.row === 4, "C1 claimed the FIRST blank row (4), rather than appending past every blank");
  ok(C.rowCount === 9, "C2 the table did not grow — nothing was appended");
  ok(C.res.photoId === "PH-00003", "C3 PhotoID minted as max+1");
  ok(C.row[1] === "AY-00500" && C.row[2] === "Slab_Obverse", "C4 CollectionID and PhotoType written");
  ok(C.row[4] === "AY-00500_slab_obverse.jpg", "C5 Filename written");
  ok(C.row[5] === "PCGS holder", "C6 the entry's caption becomes Label");
  ok(typeof C.row[6] === "number" && C.row[6] > 40000, "C7 DateAdded is an Excel serial, not ISO text");

  // ---------- D. Replace vs. add --------------------------------------
  const D = await page.evaluate(async (s) => {
    const mock = createMockGraphClient(s);
    __setGraphClientForTest(mock); __resetSheetHeaderMapsForTest();
    const first = await writePhotoRow("AY-00500", { type: "obverse", caption: "" }, "AY-00500_obverse_cropped.jpg", "");
    const again = await writePhotoRow("AY-00500", { type: "obverse", caption: "" }, "AY-00500_obverse_cropped.jpg", "");
    const r1 = await writePhotoRow("AY-00500", { type: "reference", caption: "one" }, "AY-00500_reference_01.jpg", "");
    const r2 = await writePhotoRow("AY-00500", { type: "reference", caption: "two" }, "AY-00500_reference_02.jpg", "");
    const g = mock._grids.Photos;
    const out = {
      first, again, r1, r2,
      obverseRows: g.filter(r => r[1] === "AY-00500" && r[2] === "Obverse").length,
      refRows: g.filter(r => r[1] === "AY-00500" && r[2] === "Reference").length
    };
    __setGraphClientForTest(null); __resetSheetHeaderMapsForTest();
    return out;
  }, seed());
  ok(D.again.replaced === true && D.again.row === D.first.row, "D1 re-capturing a single-instance type REPLACES its row in place");
  ok(D.again.photoId === D.first.photoId, "D2 the replacement keeps the original PhotoID");
  ok(D.obverseRows === 1, "D3 exactly one Obverse row exists for the coin, not two near-duplicates");
  ok(D.r2.replaced === false && D.r2.row !== D.r1.row, "D4 a repeatable type ADDS rather than replacing");
  ok(D.refRows === 2, "D5 both reference photos are recorded");

  // ---------- E. OriginalFilename -------------------------------------
  // Preferred over a second row: the raw is the uncropped source of the SAME
  // photo, and a second row would render as a duplicate gallery item.
  const E = await page.evaluate(async ({ withCol, without }) => {
    const run = async (s) => {
      const mock = createMockGraphClient(s);
      __setGraphClientForTest(mock); __resetSheetHeaderMapsForTest();
      const res = await writePhotoRow("AY-00500", { type: "obverse", caption: "" },
        "AY-00500_obverse_cropped.jpg", "AY-00500_obverse_original.jpg");
      const g = mock._grids.Photos;
      const out = { row: g[res.row - 1], width: g[0].length, rows: g.filter(r => r[1] === "AY-00500").length };
      __setGraphClientForTest(null); __resetSheetHeaderMapsForTest();
      return out;
    };
    return { withCol: await run(withCol), without: await run(without) };
  }, { withCol: seed({ photoHeaders: PHOTO_HEADERS_WITH_ORIG }), without: seed() });
  ok(E.withCol.row[7] === "AY-00500_obverse_original.jpg", "E1 the raw is recorded in OriginalFilename when the column exists");
  ok(E.withCol.rows === 1, "E2 still exactly ONE row — the raw never gets its own");
  ok(E.without.rows === 1 && E.without.row.length <= 7, "E3 with no such column the write still succeeds and adds no second row");

  // ---------- F. Detach blanks the row, never deletes the file --------
  const F = await page.evaluate(async (s) => {
    const mock = createMockGraphClient(s);
    __setGraphClientForTest(mock); __resetSheetHeaderMapsForTest();
    await mock.uploadFile("CoinCollection/_Testing/CoinPhotos/AY-00500_slab_obverse.jpg", new Uint8Array([1, 2]));
    const w = await writePhotoRow("AY-00500", { type: "slab_obverse", caption: "" }, "AY-00500_slab_obverse.jpg", "");
    const det = await detachPhotoRow("AY-00500", "slab_obverse", null);
    const g = mock._grids.Photos;
    // .slice() matters: the reclaim below writes into this very array, and
    // capturing the live reference would report the reclaimed row instead
    // of the blanked one.
    const rowAfter = g[w.row - 1].slice();
    const fileStillThere = !!(await mock.getItemMeta("CoinCollection/_Testing/CoinPhotos/AY-00500_slab_obverse.jpg"));
    // A blanked row goes back into the claimable pool — the same mechanism
    // from the other side.
    const reclaimed = (await writePhotoRow("AY-00501", { type: "obverse", caption: "" }, "AY-00501_obverse_cropped.jpg", "")).row;
    const out = { det, rowAfter, fileStillThere, reclaimed };
    __setGraphClientForTest(null); __resetSheetHeaderMapsForTest();
    return out;
  }, seed());
  ok(F.det.detached === true, "F1 the row is detached");
  ok(F.rowAfter.every(c => c === "" || c === null), "F2 every cell in that row is now blank");
  ok(F.fileStillThere === true, "F3 the stored FILE is untouched — this layer never deletes one");
  ok(F.reclaimed === F.det.row, "F4 the blanked row returns to the claimable pool");

  // ---------- G. Receipts: one document, one id, one upload ----------
  const G = await page.evaluate(async (s) => {
    const mock = createMockGraphClient(s);
    // Count upload CALLS, not stored keys: a duplicate upload writes the
    // same path, so a key count cannot tell "skipped" from "re-uploaded".
    let uploads = 0;
    const realUpload = mock.uploadFile.bind(mock);
    mock.uploadFile = (path, f) => { uploads++; return realUpload(path, f); };
    __setGraphClientForTest(mock); __resetSheetHeaderMapsForTest(); __setAddCoinWriteEnabledForTest(true);
    const prepared = { blob: new Blob(["x"]), filename: "ProfileCoins_2026-08-15_receipt.pdf", sourceWasPdf: true };
    const first = await commitReceiptCapture("AY-00600", prepared);
    const uploadsAfterFirst = uploads;
    const second = await commitReceiptCapture("AY-00601", prepared);
    const uploadsAfterSecond = uploads;
    // A photographed receipt is inherently per-coin.
    const photo = await commitReceiptCapture("AY-00602",
      { blob: new Blob(["y"]), filename: "image.pdf", sourceWasPdf: false });
    // Re-attaching to a coin that already has one replaces that coin's row.
    const replace = await commitReceiptCapture("AY-00600",
      { blob: new Blob(["z"]), filename: "Other_receipt.pdf", sourceWasPdf: true });
    const g = mock._grids.Receipts;
    const out = {
      first, second, photo, replace, uploadsAfterFirst, uploadsAfterSecond,
      rowsFor600: g.filter(r => r[1] === "AY-00600").length,
      allRows: g.filter(r => r[0]).map(r => [r[0], r[1], r[2]])
    };
    __setGraphClientForTest(null); __resetSheetHeaderMapsForTest(); __setAddCoinWriteEnabledForTest(null);
    return out;
  }, seed());
  ok(G.first.receiptId === "RC-00002" && G.first.reused === false, "G1 a new document mints the next ReceiptID");
  ok(G.second.reused === true && G.second.receiptId === "RC-00002",
    "G2 the SAME document on a second coin reuses that ReceiptID — Ray's common buying pattern");
  ok(G.uploadsAfterFirst === 1 && G.uploadsAfterSecond === 1,
    "G3 and performs no second upload of byte-identical bytes");
  ok(G.second.row !== G.first.row, "G4 but each coin still gets its own row");
  ok(G.photo.filename === "AY-00602_receipt.pdf", "G5 a photographed receipt keeps the {ID}_receipt.pdf convention");
  ok(G.photo.receiptId === "RC-00003", "G6 and gets its own id");
  ok(G.replace.replaced === true && G.rowsFor600 === 1, "G7 re-attaching replaces THIS coin's row rather than adding a second");

  // ---------- H. storedReceiptFilename in isolation --------------------
  const H = await page.evaluate(() => ({
    pdf: storedReceiptFilename("AY-00700", { filename: "GreatCollections_2026-07-05_receipt.pdf", sourceWasPdf: true }),
    img: storedReceiptFilename("AY-00700", { filename: "image.pdf", sourceWasPdf: false }),
    unsafe: storedReceiptFilename("AY-00700", { filename: "a/b:c*receipt.pdf", sourceWasPdf: true }),
    none: storedReceiptFilename("AY-00700", null)
  }));
  ok(H.pdf === "GreatCollections_2026-07-05_receipt.pdf", "H1 a picked PDF keeps its own name — what makes de-dup reachable at all");
  ok(H.img === "AY-00700_receipt.pdf", "H2 a wrapped photo does not");
  ok(!/[\\/:*?"<>|]/.test(H.unsafe), "H3 a picked name is sanitised for path-hostile characters");
  ok(H.none === "AY-00700_receipt.pdf", "H4 no prepared file falls back to the per-coin convention");

  // ---------- I. Which captures commit directly ------------------------
  const I = await page.evaluate(async () => {
    __setAddCoinWriteEnabledForTest(true);
    const on = {
      owned: photoCommitTargetId("AY-00001"),
      addCoinTemp: photoCommitTargetId(ADDCOIN_GALLERY_ID),
      unknown: photoCommitTargetId("AY-99999"),
      child: photoCommitTargetId("AY-00022-A"),
      junk: photoCommitTargetId(null)
    };
    __setAddCoinWriteEnabledForTest(false);
    const off = photoCommitTargetId("AY-00001");
    __setAddCoinWriteEnabledForTest(null);
    return { on, off };
  });
  ok(I.on.owned === "AY-00001", "I1 an already-owned record commits directly");
  ok(I.on.addCoinTemp === null, "I2 Add Coin's temp draft key does NOT — it rides its own Staging flow");
  ok(I.on.unknown === null, "I3 an id with no All row does not commit");
  ok(I.on.child === "AY-00022-A", "I4 a Set's child coin does, keyed on its own CollectionID");
  ok(I.on.junk === null, "I5 a missing target is handled rather than throwing");
  ok(I.off === null, "I6 nothing commits while the write layer is off");

  // ---------- J. A failed upload is LOUD and loses nothing -------------
  // The whole point of this layer is that a capture never silently vanishes,
  // so a flaky connection has to leave the Blob in hand and offer a retry.
  const J = await page.evaluate(async (s) => {
    const mock = createMockGraphClient(s);
    let fail = true;
    const realUpload = mock.uploadFile.bind(mock);
    mock.uploadFile = (path, f) => fail ? Promise.reject(new Error("network down")) : realUpload(path, f);
    __setGraphClientForTest(mock); __resetSheetHeaderMapsForTest(); __setAddCoinWriteEnabledForTest(true);
    galleryStore["AY-00001"] = [];
    const entry = { type: "slab_obverse", url: "blob:x", blob: new Blob(["p"]), caption: "",
      filename: "AY-00001_slab_obverse.jpg", rawFilename: null };
    // Photos wait for Save (Oct 2026): the capture is held, then Save writes it.
    await addGalleryEntryAndCommit("AY-00001", entry, () => {});
    await savePhotosAndLabels("AY-00001", null);
    const afterFail = {
      stillInGallery: galleryFor("AY-00001").indexOf(entry) !== -1,
      keptBlob: !!entry.blob,
      error: entry.uploadError,
      rows: mock._grids.Photos.filter(r => r[1] === "AY-00001").length
    };
    fail = false;
    // The retry is the next Save: the photo stayed pending.
    await savePhotosAndLabels("AY-00001", null);
    const afterRetry = {
      error: entry.uploadError,
      rows: mock._grids.Photos.filter(r => r[1] === "AY-00001").length,
      uploaded: !!(await mock.getItemMeta("CoinCollection/_Testing/CoinPhotos/AY-00001_slab_obverse.jpg"))
    };
    delete galleryStore["AY-00001"];
    __setGraphClientForTest(null); __resetSheetHeaderMapsForTest(); __setAddCoinWriteEnabledForTest(null);
    return { afterFail, afterRetry };
  }, seed());
  ok(J.afterFail.stillInGallery === true, "J1 a failed upload leaves the capture in the gallery");
  ok(J.afterFail.keptBlob === true, "J2 with its Blob intact, so a retry needs no re-capture");
  ok(/network down/.test(J.afterFail.error || ""), "J3 and records the real error");
  ok(J.afterFail.rows === 0, "J4 no Photos row is written for a failed upload");
  ok(!J.afterRetry.error, "J5 the retry clears the error");
  ok(J.afterRetry.rows === 1 && J.afterRetry.uploaded === true, "J6 and lands both the file and its row");

  // ---------- K. Promotion records a draft's photos and receipt --------
  const K = await page.evaluate(async (s) => {
    const mock = createMockGraphClient(s);
    __setGraphClientForTest(mock); __resetSheetHeaderMapsForTest(); __setAddCoinWriteEnabledForTest(true);
    const folder = "CoinCollection/_Testing/Staging/AY-00707";
    await mock.uploadBytes(folder + "/AY-00707_obverse_cropped.jpg", new Uint8Array([1]));
    await mock.uploadBytes(folder + "/AY-00707_obverse_original.jpg", new Uint8Array([2]));
    await mock.uploadBytes(folder + "/AY-00707_receipt.pdf", new Uint8Array([3]));
    const draft = {
      type: "coin", version: 1, collectionID: "AY-00707", status: "Promoted",
      photos: [
        { type: "obverse", filename: "AY-00707_obverse_cropped.jpg", caption: "" },
        { type: "obverse", filename: "AY-00707_obverse_original.jpg", caption: "original" }
      ],
      receiptPhoto: "AY-00707_receipt.pdf"
    };
    const planned = plannedCoinPromotionMoves(draft).map(m => m.src);
    const res = await movePromotedCoinFiles(draft);
    const g = mock._grids.Photos;
    const out = {
      planned, allOk: res.allOk,
      photoRows: g.filter(r => r[1] === "AY-00707").map(r => [r[2], r[4]]),
      receiptRows: mock._grids.Receipts.filter(r => r[1] === "AY-00707").map(r => [r[0], r[2]]),
      movedCropped: !!(await mock.getItemMeta("CoinCollection/_Testing/CoinPhotos/AY-00707_obverse_cropped.jpg")),
      movedRaw: !!(await mock.getItemMeta("CoinCollection/_Testing/CoinPhotos/AY-00707_obverse_original.jpg"))
    };
    __setGraphClientForTest(null); __resetSheetHeaderMapsForTest(); __setAddCoinWriteEnabledForTest(null);
    return out;
  }, seed());
  ok(!K.planned.some(p => /\[object Object\]/.test(p)),
    "K1 promotion move paths are real filenames — draft.photos entries are objects, and this used to concatenate one straight into the path");
  ok(K.allOk === true && K.movedCropped && K.movedRaw, "K2 both files reach CoinPhotos");
  ok(K.photoRows.length === 1, "K3 exactly ONE Photos row — the raw rides along, it does not get its own");
  ok(!!K.photoRows[0] && K.photoRows[0][0] === "Obverse" && K.photoRows[0][1] === "AY-00707_obverse_cropped.jpg",
    "K4 the row records the DISPLAYED file");
  ok(K.receiptRows.length === 1 && K.receiptRows[0] && K.receiptRows[0][1] === "AY-00707_receipt.pdf",
    "K5 the receipt gets its own row");

  // ---------- L. Read side --------------------------------------------
  const L = await page.evaluate(() => {
    __setStoredPhotosForTest({
      "AY-00900": [
        { photoType: "Obverse", galleryType: "obverse", subGroupId: "", filename: "AY-00900_obverse_cropped.jpg", originalFilename: "", label: "" },
        { photoType: "Slab_Obverse", galleryType: "slab_obverse", subGroupId: "", filename: "AY-00900_slab_obverse.jpg", originalFilename: "", label: "" }
      ]
    });
    __setStoredReceiptsForTest({ "AY-00900": { receiptId: "RC-00009", filename: "AY-00900_receipt.pdf" } });
    const fromTab = {
      obv: storedPhotoFilename({ id: "AY-00900" }, "obverse"),
      rev: storedPhotoFilename({ id: "AY-00900" }, "reverse")
    };
    // No All-column fallback any more (receipts and photos alignment,
    // Build 1): a coin named only in All.Obverse / All.Receipt, mapped the
    // way a live row is, has no photo and no receipt.
    const oldWay = mapWorkbookRowToCoin({ CollectionID: "AY-00706", Denomination: "1C",
      Obverse: "AY-00706_slab_obverse.jpg", Receipt: "GreatCollections_2026-07-05_receipt.pdf" });
    const legacy = storedPhotoFilename(oldWay, "obverse");
    const missing = {
      photosTabOnly: coinMissingPhoto({ id: "AY-00900", denom: "1C" }),
      legacyOnly: coinMissingPhoto(oldWay),
      genuinelyNone: coinMissingPhoto({ id: "AY-00901", denom: "1C" })
    };
    __setStoredReceiptsForTest({ "AY-00900": { receiptId: "RC-00009", filename: "AY-00900_receipt.pdf" },
      "AY-00903": { receiptId: "RC-00010", filename: "Binder" } });
    const receipts = {
      fromTab: storedReceiptFor({ id: "AY-00900" }),
      legacy: storedReceiptFor(oldWay),
      binder: storedReceiptFor(mapWorkbookRowToCoin({ CollectionID: "AY-00904", Receipt: "Binder" })),
      binderRow: storedReceiptFor({ id: "AY-00903" }),
      none: storedReceiptFor({ id: "AY-00905" })
    };
    const guard = ["Binder", "", "  ", "x.pdf", "AY-1_receipt.jpg", " binder "].map(isBinderReceiptName);
    __setStoredPhotosForTest(null); __setStoredReceiptsForTest(null);
    return { fromTab, legacy, missing, receipts, guard };
  });
  ok(L.fromTab.obv === "AY-00900_obverse_cropped.jpg", "L1 the Photos tab is the primary source for a coin's own photo");
  ok(L.fromTab.rev === "", "L2 a side with no row resolves to nothing");
  ok(L.legacy === "", "L3 the old All.Obverse column is NOT a fallback any more (the Photos tab is the only record)");
  ok(L.missing.photosTabOnly === false, "L4 a Photos row alone is enough to count as 'has a photo'");
  ok(L.missing.legacyOnly === true, "L5 the old All.Obverse column alone no longer counts");
  ok(L.missing.genuinelyNone === true, "L6 a coin with neither is still flagged in the Docket");
  ok(L.receipts.fromTab && L.receipts.fromTab.receiptId === "RC-00009", "L7 the Receipts tab is the receipt source");
  ok(L.receipts.legacy === null, "L8 the old All.Receipt column is not read");
  ok(L.receipts.binder === null && L.receipts.binderRow && L.receipts.binderRow.binder === true,
    "L9 'Binder' in All.Receipt is not read; a Binder Receipts row is the paper receipt (binder: true)");
  ok(L.receipts.none === null, "L10 a coin with no Receipts row resolves to nothing");
  ok(JSON.stringify(L.guard) === JSON.stringify([true, false, false, false, false, true]),
    "L11 isBinderReceiptName accepts only 'Binder' (any case, trimmed)");

  // ---------- M. Browse detail shows the stored receipt ----------------
  const M = await page.evaluate(() => {
    __setStoredReceiptsForTest({ "AY-00001": { receiptId: "RC-00009", filename: "AY-00001_receipt.pdf" } });
    const coin = FAKE_COINS.find(c => c.id === "AY-00001");
    showBrowseDetail(coin);
    // Purchase Details is a collapsed accordion, so its body is in the DOM
    // but excluded from innerText — read the markup, not the rendered text.
    const acc = document.getElementById("detailAccordions");
    const withFile = acc.innerHTML.includes("AY-00001_receipt.pdf");
    __setStoredReceiptsForTest(null);
    // "Binder" must render as text, never as a link (a Binder Receipts row).
    const binderCoin = Object.assign({}, FAKE_COINS.find(c => c.id === "AY-00003"));
    __setStoredReceiptsForTest({ "AY-00003": { receiptId: "RC-00011", filename: "Binder" } });
    showBrowseDetail(binderCoin);
    __setStoredReceiptsForTest(null);
    const el = document.getElementById("detailReceiptLink");
    const binderHtml = document.getElementById("detailAccordions").innerHTML;
    return {
      withFile,
      binderLinkEl: !!el,
      binderNotScanned: binderHtml.includes("Not scanned (paper receipt in binder)"),
      binderNoAnchor: !/Binder[^<]*<\/a>/.test(binderHtml)
    };
  });
  ok(M.withFile === true, "M1 the stored receipt's filename renders on Browse detail");
  ok(M.binderLinkEl === false, "M2 a 'Binder' placeholder never becomes a link element");
  ok(M.binderNotScanned === true, "M3 and is labelled as not scanned rather than presented as a file");
  ok(M.binderNoAnchor === true, "M4 nor wrapped in an anchor that could only ever 404");

  // ---------- O. The flip card actually shows a stored photo -----------
  // The headline read-side change: before this, no coin's own stored photo
  // was displayed anywhere in the app — applyDiscContent() went straight
  // from a just-captured session blob to the SERIES reference image.
  const O = await page.evaluate(() => {
    __setStoredPhotosForTest({
      "AY-00001": [{ photoType: "Obverse", galleryType: "obverse", subGroupId: "",
                     filename: "AY-00001_obverse_cropped.jpg", originalFilename: "", label: "" }]
    });
    __setCoinPhotoCacheForTest("AY-00001_obverse_cropped.jpg", "blob:stored-photo");
    const coin = FAKE_COINS.find(c => c.id === "AY-00001");
    const disc = document.createElement("div");
    document.body.appendChild(disc);
    applyDiscContent(disc, coin, "obverse");
    const obv = { bg: disc.style.backgroundImage, title: disc.title, cls: disc.className, text: disc.textContent };
    // The reverse has no stored row and no cached file, so it must NOT
    // inherit the obverse's photo — resolved independently per side.
    const disc2 = document.createElement("div");
    document.body.appendChild(disc2);
    applyDiscContent(disc2, coin, "reverse");
    const rev = { bg: disc2.style.backgroundImage };
    disc.remove(); disc2.remove();
    __setStoredPhotosForTest(null); __resetCoinPhotoCacheForTest();
    return { obv, rev };
  });
  ok(O.obv.bg.includes("blob:stored-photo"), "O1 a coin's own STORED photo paints onto the flip card");
  ok(!O.obv.cls.includes("reference-image"), "O2 and is not styled as a generic series reference image");
  ok(O.obv.title === "Photo of this coin", "O3 with the right tooltip");
  ok(O.obv.text === "", "O4 the year-number placeholder is cleared");
  ok(!O.rev.bg.includes("blob:stored-photo"), "O5 the reverse does not inherit the obverse's photo");

  // ---------- P. Replacing a photo that already exists -----------------
  // The gap AY-00208 exposed: Manage Photos rendered ONLY from
  // galleryStore, so a coin with a real Photos row drew the empty "＋"
  // face, showed no count, and hid both Remove and Adjust — leaving no way
  // to tell the slot was occupied, let alone to swap the file.
  const P = await page.evaluate(async (s) => {
    const id = "AY-00004"; // no FAKE_GALLERIES seed, so the gallery starts genuinely empty
    delete galleryStore[id];
    __setStoredPhotosForTest({
      [id]: [
        // A LEGACY hand-filed name — no _cropped/_original pair, no
        // OriginalFilename. This is AY-00208's exact shape.
        { photoId: "PH-00004", photoType: "Obverse", galleryType: "obverse", subGroupId: "",
          filename: "AY-00004_obverse.jpg", originalFilename: "", label: "" },
        // A repeatable type with a real Label to preserve.
        { photoId: "PH-00010", photoType: "Reference", galleryType: "reference", subGroupId: "",
          filename: "AY-00004_reference_01.jpg", originalFilename: "", label: "PCGS listing" }
      ]
    });
    // Real object URLs, not string stand-ins: the pair slot renders its
    // face as an <img src>, and a fake blob: URL raises a page error.
    const obvUrl = URL.createObjectURL(new Blob([new Uint8Array([1])], { type: "image/jpeg" }));
    const refUrl = URL.createObjectURL(new Blob([new Uint8Array([2])], { type: "image/jpeg" }));
    __setCoinPhotoCacheForTest("AY-00004_obverse.jpg", obvUrl);
    __setCoinPhotoCacheForTest("AY-00004_reference_01.jpg", refUrl);

    const beforeHydrate = galleryFor(id).length;
    const ctx = { id, name: "Lincoln Wheat Cent", meta: id, kind: "coin" };
    renderManagePhotosInto("managePhotosSections", ctx);
    const host = document.getElementById("managePhotosSections");
    host.querySelectorAll(".accordion-header").forEach(h => h.click());

    const obvSlot = host.querySelector(".sg-photo-slot");
    const obvImg = obvSlot.querySelector(".sg-photo-img");
    const obvEmpty = obvSlot.querySelector(".sg-photo-empty");
    // Unified image chooser (Oct 2026): a filled slot has ONE Replace button
    // that opens the shared chooser, instead of per-slot 📷/🖼️.
    const repBtn = obvSlot.querySelector('[data-act="replace"]');
    const out = {
      beforeHydrate,
      afterHydrate: galleryFor(id).length,
      obvShowsImage: !!obvImg && obvImg.getAttribute("src") === obvUrl,
      obvShowsPlus: !!obvEmpty && obvEmpty.textContent.trim() === "＋",
      replaceLabel: !!repBtn && repBtn.textContent.trim() === "Replace",
      camAria: repBtn ? repBtn.getAttribute("aria-label") : "",
      hasRemove: !!obvSlot.querySelector('[data-act="remove"]'),
      hasAdjustLegacy: !!obvSlot.querySelector('[data-act="adjust"]'),
      adjustLegacyTitle: (obvSlot.querySelector('[data-act="adjust"]') || {}).title || "",
      // Header counts now reflect what is actually on file.
      counts: [...host.querySelectorAll(".accordion-header")].map(h => h.textContent).join(" | "),
      // The open-ended (repeatable) thumbnail carries its own Replace pair.
      refThumb: (() => {
        const t = host.querySelector(".gc-thumb");
        return t ? {
          hasReplace: !!t.querySelector('[data-role="replace"]'),
          // The camera and library stay SEPARATE inputs — now the shared
          // chooser's, not one pair per thumbnail.
          separateInputs: !t.querySelector('input[type="file"]') &&
            !!document.getElementById("imageChooserCameraInput") && !!document.getElementById("imageChooserLibraryInput"),
          caption: t.querySelector(".gc-label-line").title
        } : null;
      })()
    };

    // Idempotence: a re-render must not duplicate hydrated entries.
    renderManagePhotosInto("managePhotosSections", ctx);
    out.afterSecondRender = galleryFor(id).length;

    // A session capture must win over the sheet, not be overwritten by it.
    galleryFor(id).length = 0;
    const freshUrl = URL.createObjectURL(new Blob([new Uint8Array([3])], { type: "image/jpeg" }));
    galleryFor(id).push({ type: "obverse", url: freshUrl, blob: new Blob(["f"]), caption: "",
      filename: "AY-00004_obverse_cropped.jpg" });
    hydrateStoredPhotos(id);
    const obvEntries = galleryFor(id).filter(e => e.type === "obverse");
    out.sessionWins = obvEntries.length === 1 && obvEntries[0].url === freshUrl;

    // Adjust availability, in isolation.
    out.raw = {
      legacy: storedRawFilenameFor({ stored: true, storedFilename: "AY-00004_obverse.jpg", storedOriginalFilename: "" }),
      derived: storedRawFilenameFor({ stored: true, storedFilename: "AY-1_obverse_cropped.jpg", storedOriginalFilename: "" }),
      column: storedRawFilenameFor({ stored: true, storedFilename: "x.jpg", storedOriginalFilename: "x_original.jpg" }),
      sessionEntry: storedRawFilenameFor({ stored: false, rawUrl: "blob:r" })
    };

    // A record with nothing on file hydrates nothing.
    delete galleryStore["AY-00003"];
    hydrateStoredPhotos("AY-00003");
    out.unknownHydrates = galleryFor("AY-00003").length;

    delete galleryStore[id]; delete galleryStore["AY-00003"];
    __setStoredPhotosForTest(null); __resetCoinPhotoCacheForTest();
    return out;
  }, seed());
  ok(P.beforeHydrate === 0 && P.afterHydrate === 2, "P1 a record's stored photos hydrate into its gallery");
  ok(P.obvShowsImage === true, "P2 the pair slot shows the CURRENT stored photo");
  ok(P.obvShowsPlus === false, "P3 and no longer draws the empty '＋' face — the reported symptom");
  ok(P.replaceLabel === true, "P4 a filled slot is explicitly labelled Replace (one Replace button, unified chooser)");
  ok(/Replace/.test(P.camAria || ""), "P5 and its pick button says Replace, not Add");
  ok(P.hasRemove === true, "P6 Remove is available on a stored photo (it was hidden before)");
  // SUPERSEDED design: Adjust used to be hidden with no resolvable raw.
  // Most photos already on the Photos tab predate the crop pipeline and
  // will never have one, yet they are exactly the mis-framed ones — so
  // Adjust now falls back to re-cropping the displayed file, and says so.
  ok(P.hasAdjustLegacy === true, "P7 Adjust IS offered for a legacy name with no resolvable raw — AY-00208's case");
  ok(/Recrop \(from the saved photo\)/.test(P.adjustLegacyTitle),
    "P7b and its label says it re-crops the stored photo rather than working from an original");
  ok(/1 photo/.test(P.counts), "P8 the section header counts stored photos");
  ok(P.refThumb && P.refThumb.hasReplace, "P9 a repeatable type gets a per-thumbnail Replace");
  ok(P.refThumb && P.refThumb.separateInputs, "P10 picking stays on SEPARATE camera/library inputs (the shared chooser's; Samsung Internet skips the native chooser)");
  ok(P.refThumb && P.refThumb.caption === "PCGS listing", "P11 the stored Label renders as the thumbnail's caption");
  ok(P.afterSecondRender === 2, "P12 re-rendering does not duplicate hydrated entries");
  ok(P.sessionWins === true, "P13 a session capture is never overwritten by hydration");
  ok(P.raw.legacy === "" && P.raw.sessionEntry === "", "P14 no raw is claimed for a legacy name or a session entry");
  ok(P.raw.derived === "AY-1_obverse_cropped.jpg".replace("_cropped.", "_original."), "P15 our own _cropped name implies its _original sibling");
  ok(P.raw.column === "x_original.jpg", "P16 an OriginalFilename column value wins outright");
  ok(P.unknownHydrates === 0, "P17 a record with nothing on file (a draft) hydrates nothing");

  // ---------- Q. A replace updates the row in place --------------------
  const Q = await page.evaluate(async (s) => {
    const mock = createMockGraphClient(s);
    __setGraphClientForTest(mock); __resetSheetHeaderMapsForTest(); __setAddCoinWriteEnabledForTest(true);
    const id = "AY-00004";
    delete galleryStore[id];
    // Seed the sheet with the legacy row and its file.
    await writePhotoRow(id, { type: "obverse", caption: "" }, "AY-00004_obverse.jpg", "");
    await writePhotoRow(id, { type: "reference", caption: "PCGS listing" }, "AY-00004_reference_01.jpg", "");
    await mock.uploadFile("CoinCollection/_Testing/CoinPhotos/AY-00004_obverse.jpg", new Uint8Array([9]));
    const rowsBefore = mock._grids.Photos.filter(r => r[1] === id).map(r => [r[0], r[2], r[4], r[5]]);
    const obvId = rowsBefore.find(r => r[1] === "Obverse")[0];
    const refId = rowsBefore.find(r => r[1] === "Reference")[0];

    __setStoredPhotosForTest({
      [id]: [
        { photoId: obvId, photoType: "Obverse", galleryType: "obverse", subGroupId: "",
          filename: "AY-00004_obverse.jpg", originalFilename: "", label: "" },
        { photoId: refId, photoType: "Reference", galleryType: "reference", subGroupId: "",
          filename: "AY-00004_reference_01.jpg", originalFilename: "", label: "PCGS listing" }
      ]
    });
    hydrateStoredPhotos(id);
    const list = galleryFor(id);
    const oldObv = list.find(e => e.type === "obverse");
    const oldRef = list.find(e => e.type === "reference");

    // Exactly what runCropPipeline hands back for a fresh flip-source capture.
    await replaceGalleryEntryAndCommit(id, oldObv, {
      type: "obverse", url: null, rawUrl: null, blob: new Blob(["new"]), caption: "",
      filename: "AY-00004_obverse_cropped.jpg", rawFilename: null
    }, () => {});
    // A repeatable replace brings no caption of its own — the Label must survive.
    await replaceGalleryEntryAndCommit(id, oldRef, {
      type: "reference", url: null, rawUrl: null, blob: new Blob(["nr"]), caption: "",
      filename: "AY-00004_reference_02.jpg", rawFilename: null
    }, () => {});
    await savePhotosAndLabels(id, null); // photos wait for Save (Oct 2026)

    // Isolates the SHEET-side Label fallback specifically. The JS side
    // already copies the old caption onto the replacement, so without this
    // the fallback could be removed and every other assertion would still
    // pass — the "green assertion hiding a real bug" trap this project has
    // hit repeatedly.
    const bareLabelReplace = await writePhotoRow(id, { type: "reference", caption: "" },
      "AY-00004_reference_03.jpg", "", refId);
    const bareLabelRow = mock._grids.Photos.find(r => r[0] === refId);

    const g = mock._grids.Photos;
    const out = {
      rowsBefore, bareLabel: bareLabelRow ? bareLabelRow[5] : null,
      bareLabelReplaced: bareLabelReplace.replaced,
      rowsAfter: g.filter(r => r[1] === id).map(r => [r[0], r[2], r[4], r[5]]),
      oldFileStillThere: !!(await mock.getItemMeta("CoinCollection/_Testing/CoinPhotos/AY-00004_obverse.jpg")),
      newFileUploaded: !!(await mock.getItemMeta("CoinCollection/_Testing/CoinPhotos/AY-00004_obverse_cropped.jpg")),
      galleryObvCount: galleryFor(id).filter(e => e.type === "obverse").length
    };
    delete galleryStore[id];
    __setStoredPhotosForTest(null); __setGraphClientForTest(null);
    __resetSheetHeaderMapsForTest(); __setAddCoinWriteEnabledForTest(null);
    return out;
  }, seed());
  ok(Q.rowsAfter.length === 2, "Q1 replacing updates rows in place — still exactly two, none added");
  ok(Q.rowsAfter.find(r => r[1] === "Obverse")[0] === Q.rowsBefore.find(r => r[1] === "Obverse")[0],
    "Q2 the replaced photo keeps its PhotoID");
  ok(Q.rowsAfter.find(r => r[1] === "Obverse")[2] === "AY-00004_obverse_cropped.jpg",
    "Q3 the row's Filename moves to the current convention");
  ok(Q.oldFileStillThere === true, "Q4 the old file is left on disk — never deleted, only orphaned");
  ok(Q.newFileUploaded === true, "Q5 the replacement's bytes are uploaded");
  const refRows = Q.rowsAfter.filter(r => r[1] === "Reference");
  ok(refRows.length === 1, "Q6 a REPEATABLE type's replace updates its row rather than adding one");
  ok(refRows[0] && refRows[0][0] === Q.rowsBefore.find(r => r[1] === "Reference")[0],
    "Q7 keeping its PhotoID — matched on the row carrying the NEW filename, so an added row can't pass this");
  ok(Q.galleryObvCount === 1, "Q8 the gallery holds one obverse entry, not the old and new both");
  ok(Q.bareLabelReplaced === true && Q.bareLabel === "PCGS listing",
    "Q9 writePhotoRow's own Label fallback holds even when the replacement carries no caption at all");

  // ---------- R. Adjust source priority --------------------------------
  // Raw when one is genuinely FETCHABLE, the displayed file otherwise.
  // "Fetchable", not merely name-derivable: a _cropped name implies an
  // _original sibling by convention, but an older build may never have
  // uploaded one, and that must fall through rather than dead-end.
  const R = await page.evaluate(async (s) => {
    const id = "AY-00004";
    const mk = c => URL.createObjectURL(new Blob([new Uint8Array([c])], { type: "image/jpeg" }));
    const stored = (filename, originalFilename) => ({
      stored: true, type: "obverse", storedFilename: filename,
      storedOriginalFilename: originalFilename || "", storedPhotoId: "PH-1"
    });

    // (a) the _original really is fetchable -> the raw wins.
    __resetCoinPhotoCacheForTest();
    const rawUrl = mk(2), cropUrl = mk(1);
    __setCoinPhotoCacheForTest("AY-00004_obverse_cropped.jpg", cropUrl);
    __setCoinPhotoCacheForTest("AY-00004_obverse_original.jpg", rawUrl);
    const a = await resolveStoredAdjustSource(stored("AY-00004_obverse_cropped.jpg"));

    // (b) the _original name is derivable but 404s -> falls through.
    __resetCoinPhotoCacheForTest();
    const cropOnly = mk(1);
    __setCoinPhotoCacheForTest("AY-00004_obverse_cropped.jpg", cropOnly);
    __setCoinPhotoCacheForTest("AY-00004_obverse_original.jpg", null); // a confirmed 404
    const b = await resolveStoredAdjustSource(stored("AY-00004_obverse_cropped.jpg"));

    // (c) a LEGACY name — no raw derivable at all. The case this exists for.
    __resetCoinPhotoCacheForTest();
    const legacyUrl = mk(7);
    __setCoinPhotoCacheForTest("AY-00004_obverse.jpg", legacyUrl);
    const c = await resolveStoredAdjustSource(stored("AY-00004_obverse.jpg"));

    // (d) the OriginalFilename column wins outright when populated.
    __resetCoinPhotoCacheForTest();
    const colRaw = mk(5);
    __setCoinPhotoCacheForTest("AY-00004_obverse.jpg", mk(7));
    __setCoinPhotoCacheForTest("legacy_original.jpg", colRaw);
    const d = await resolveStoredAdjustSource(stored("AY-00004_obverse.jpg", "legacy_original.jpg"));

    // (e) nothing loadable at all -> null, so the caller can say so rather
    //     than throwing.
    __resetCoinPhotoCacheForTest();
    __setCoinPhotoCacheForTest("AY-00004_obverse.jpg", null);
    const e = await resolveStoredAdjustSource(stored("AY-00004_obverse.jpg"));

    __resetCoinPhotoCacheForTest();
    return {
      a, b, c, d, e, rawUrl, cropUrl, cropOnly, legacyUrl, colRaw,
      // adjustStoredPhoto must actually USE this decision and end in the
      // same Replace write every other capture path uses — a source guard,
      // since driving it means opening the real crop overlay.
      src: adjustStoredPhoto.toString()
    };
  }, seed());
  ok(R.a && R.a.fromRaw === true && R.a.url === R.rawUrl, "R1 a fetchable raw is what the crop tool opens on");
  ok(R.a && R.a.filename === "AY-00004_obverse_original.jpg", "R2 resolved from our own _cropped/_original convention");
  ok(R.b && R.b.fromRaw === false && R.b.url === R.cropOnly,
    "R3 a derivable-but-absent _original falls through to the displayed file rather than dead-ending");
  ok(R.c && R.c.fromRaw === false && R.c.url === R.legacyUrl,
    "R4 a legacy name with no raw adjusts the displayed file — the case this change exists for");
  ok(R.d && R.d.fromRaw === true && R.d.url === R.colRaw, "R5 an OriginalFilename column value wins outright");
  ok(R.e === null, "R6 nothing loadable resolves to null rather than throwing");
  ok(/resolveStoredAdjustSource/.test(R.src), "R7 adjustStoredPhoto uses that decision");
  ok(/replaceGalleryEntryAndCommit/.test(R.src) && /fromRaw \? " \(from the original\)" : " \(re-crop\)"/.test(R.src),
    "R8 and ends in the same Replace write, labelling the crop tool by source");

  // ---------- R2. Adjusting writes through as a Replace ----------------
  // adjustStoredPhoto's last act, driven directly — the crop overlay in
  // between is what it already was for a first-time capture.
  const R2 = await page.evaluate(async (s) => {
    const mock = createMockGraphClient(s);
    __setGraphClientForTest(mock); __resetSheetHeaderMapsForTest(); __setAddCoinWriteEnabledForTest(true);
    const id = "AY-00004";
    delete galleryStore[id];
    await mock.uploadFile("CoinCollection/_Testing/CoinPhotos/AY-00004_obverse.jpg", new Blob([new Uint8Array([7])]));
    await writePhotoRow(id, { type: "obverse", caption: "" }, "AY-00004_obverse.jpg", "");
    const photoId = mock._grids.Photos.find(r => r[1] === id && r[4] === "AY-00004_obverse.jpg")[0];
    __setStoredPhotosForTest({ [id]: [{ photoId, photoType: "Obverse", galleryType: "obverse",
      subGroupId: "", filename: "AY-00004_obverse.jpg", originalFilename: "", label: "" }] });
    hydrateStoredPhotos(id);
    const entry = galleryFor(id).find(e => e.type === "obverse");
    await replaceGalleryEntryAndCommit(id, entry, {
      type: "obverse", url: null, rawUrl: null, blob: new Blob([new Uint8Array([8])]), caption: "",
      filename: "AY-00004_obverse_cropped.jpg", rawFilename: null
    }, () => {});
    await savePhotosAndLabels(id, null); // photos wait for Save (Oct 2026)
    const rows = mock._grids.Photos.filter(r => r[1] === id);
    const out = {
      rowCount: rows.length, photoId, rowPhotoId: rows[0] && rows[0][0], rowFilename: rows[0] && rows[0][4],
      oldFileKept: !!(await mock.getItemMeta("CoinCollection/_Testing/CoinPhotos/AY-00004_obverse.jpg")),
      newFileWritten: !!(await mock.getItemMeta("CoinCollection/_Testing/CoinPhotos/AY-00004_obverse_cropped.jpg"))
    };
    delete galleryStore[id];
    __setStoredPhotosForTest(null); __setGraphClientForTest(null);
    __resetSheetHeaderMapsForTest(); __setAddCoinWriteEnabledForTest(null);
    return out;
  }, seed());
  ok(R2.rowCount === 1, "R9 adjusting writes through as a normal Replace — one row, not two");
  ok(R2.rowPhotoId === R2.photoId, "R10 keeping its PhotoID");
  ok(R2.rowFilename === "AY-00004_obverse_cropped.jpg", "R11 and moving the row to the current convention filename");
  ok(R2.newFileWritten === true && R2.oldFileKept === true, "R12 with the old file left on disk, never deleted");

  // ---------- S. The read cache follows a re-crop ----------------------
  // A re-crop can land on the SAME filename it read from. Without
  // refreshing the cache, the flip card and Albums would keep showing the
  // pre-adjust image for the rest of the session.
  const S = await page.evaluate(async (s) => {
    const mock = createMockGraphClient(s);
    __setGraphClientForTest(mock); __resetSheetHeaderMapsForTest(); __setAddCoinWriteEnabledForTest(true);
    __resetCoinPhotoCacheForTest();
    const id = "AY-00004";
    delete galleryStore[id];
    const stale = URL.createObjectURL(new Blob([new Uint8Array([1])], { type: "image/jpeg" }));
    __setCoinPhotoCacheForTest("AY-00004_obverse_cropped.jpg", stale);
    const fresh = URL.createObjectURL(new Blob([new Uint8Array([2])], { type: "image/jpeg" }));
    await addGalleryEntryAndCommit(id, {
      type: "obverse", url: fresh, rawUrl: null, blob: new Blob([new Uint8Array([2])]), caption: "",
      filename: "AY-00004_obverse_cropped.jpg", rawFilename: null
    }, () => {});
    await savePhotosAndLabels(id, null); // photos wait for Save (Oct 2026)
    const after = getCachedCoinPhotoUrl("AY-00004_obverse_cropped.jpg");
    delete galleryStore[id];
    __setGraphClientForTest(null); __resetSheetHeaderMapsForTest();
    __setAddCoinWriteEnabledForTest(null); __resetCoinPhotoCacheForTest();
    return { stale, fresh, after };
  }, seed());
  ok(S.after === S.fresh && S.after !== S.stale,
    "S1 a commit repoints the read cache at the bytes it just wrote, so the flip card doesn't keep the old image");

  // ---------- T. What you frame in the circle is what the card shows ---
  // Reported live on AY-00002: after adjusting a photo to FILL the Stage 2
  // circle, the flip card still showed a ring of background around the coin.
  //
  // Cause, measured rather than guessed: Stage 2's framing was thrown away.
  // The entry carried the STAGE 1 rectangle as its url/blob, and the card
  // simply masked that square into a circle. With a realistic Stage-1 trim
  // (coin at 80% of the square — Stage 1 trims background, it does not make
  // the coin touch all four edges) the coin rendered at 0.80 of the circle's
  // diameter against the 1.00 just framed. Stage 2's 110% default zoom means
  // a gap appears even when Stage 1 is perfectly tight.
  const T = await page.evaluate(async () => {
    // A synthetic "coin": a black disc filling 80% of a square, i.e. a
    // normal Stage-1 crop with margin left around the subject.
    const mk = (size, discFrac) => {
      const c = document.createElement("canvas"); c.width = c.height = size;
      const x = c.getContext("2d");
      x.fillStyle = "#fff"; x.fillRect(0, 0, size, size);
      x.fillStyle = "#000"; x.beginPath();
      x.arc(size / 2, size / 2, size * discFrac / 2, 0, Math.PI * 2); x.fill();
      return c;
    };
    const toBlob = (c) => new Promise(r => c.toBlob(r, "image/jpeg", 0.92));
    // Width of the dark run across the middle row, as a fraction of the
    // image width — i.e. how much of the rendered circle the coin fills.
    const ratio = async (blob) => {
      const bmp = await createImageBitmap(blob);
      const c = document.createElement("canvas"); c.width = bmp.width; c.height = bmp.height;
      const g = c.getContext("2d"); g.drawImage(bmp, 0, 0);
      const d = g.getImageData(0, Math.floor(bmp.height / 2), bmp.width, 1).data;
      let first = -1, last = -1;
      for (let i = 0; i < bmp.width; i++) if (d[i * 4] < 128) { if (first < 0) first = i; last = i; }
      return { ratio: first < 0 ? 0 : (last - first + 1) / bmp.width, w: bmp.width };
    };
    const srcBlob = await toBlob(mk(1200, 0.80));

    // Drives the REAL pipeline. Stage 1's crop box is set to the WHOLE
    // frame rather than accepting its default (which insets 10% a side and
    // would silently do part of the framing for us) — so the coin is exactly
    // 0.80 of the Stage-1 output and Stage 2's zoom to fill the guide is
    // exact arithmetic rather than an approximation.
    let sawAdjuster = false;
    let expectedBakeW = 0;
    const runPipeline = async (type) => await new Promise((resolve) => {
      sawAdjuster = false;
      runCropPipeline(srcBlob, type, "AY-00002", resolve, null);
      const t1 = setInterval(() => {
        if (!bgCropState) return;
        clearInterval(t1);
        bgCropState.box = { left: 0, top: 0, right: bgCropState.dispW, bottom: bgCropState.dispH };
        document.getElementById("bgCropUseBtn").click();
        let waited = 0;
        const t2 = setInterval(() => {
          if (!photoAdjustState) {
            // A non-flip type never opens Stage 2 — stop waiting for it.
            if (++waited > 25) clearInterval(t2);
            return;
          }
          clearInterval(t2);
          sawAdjuster = true;
          photoAdjustState.zoom = 1 / 0.80; // fill the circle
          applyPhotoAdjustTransform();
          // The bake's own expected output width, from the live state — so
          // the assertion proves the stored image IS the Stage-2 bake and
          // not the (differently sized) Stage-1 rectangle.
          const st = photoAdjustState;
          expectedBakeW = Math.max(480, Math.min(1400,
            Math.round(st.circleSize / (st.baseScale * st.zoom))));
          document.getElementById("photoAdjustUseBtn").click();
        }, 20);
      }, 20);
    });

    delete galleryStore["AY-00002"];
    const flip = await runPipeline("obverse");
    const flipSawAdjuster = sawAdjuster;
    const stored = await ratio(flip.blob);

    // What the flip card actually paints, off the real DOM.
    const disc = document.createElement("div");
    disc.style.cssText = "width:210px;height:210px;border-radius:50%;";
    document.body.appendChild(disc);
    galleryStore["AY-00002"] = [flip];
    applyDiscContent(disc, { id: "AY-00002", year: 1889 }, "obverse");
    const card = { bg: disc.style.backgroundImage, size: disc.style.backgroundSize };
    disc.remove(); delete galleryStore["AY-00002"];

    // A NON-flip type never runs Stage 2 and must be untouched by this.
    const slab = await runPipeline("slab_obverse");
    const slabSawAdjuster = sawAdjuster;
    const slabStored = await ratio(slab.blob);
    delete galleryStore["AY-00002"];

    // Defect 2: the guide's assumed size vs its real visible content box.
    // `* { box-sizing: border-box }` plus a 2px border makes a 240px element
    // 236px inside, so a hardcoded 240 exported ~2px per side that sat under
    // the border, unseen.
    const geom = await new Promise((resolve) => {
      openPhotoAdjust(srcBlob, { onComplete: () => {} });
      const t = setInterval(() => {
        if (!photoAdjustState) return;
        clearInterval(t);
        photoAdjustState.zoom = 1;
        applyPhotoAdjustTransform();
        const el = document.getElementById("photoAdjustCircle");
        const img = document.getElementById("photoAdjustImg");
        const out = {
          circleSize: photoAdjustState.circleSize,
          clientWidth: el.clientWidth,
          cssWidth: el.getBoundingClientRect().width,
          renderedImgWidth: img.getBoundingClientRect().width
        };
        closePhotoAdjust();
        resolve(out);
      }, 20);
    });

    return {
      stored, card, slabStored, geom, flipSawAdjuster, slabSawAdjuster, expectedBakeW,
      flipUrlIsCircle: flip.url === flip.circleUrl,
      slabCircleUrl: slab.circleUrl,
      cardUsesEntryUrl: card.bg.indexOf(flip.url) !== -1
    };
  });
  ok(T.stored.ratio > 0.98,
    "T1 the STORED image is what was framed — the coin fills the circle (was 0.80, the reported ring)");
  ok(T.cardUsesEntryUrl === true && T.card.size === "cover",
    "T2 and that is exactly the image the flip card paints");
  ok(T.flipUrlIsCircle === true && T.stored.w === T.expectedBakeW,
    "T3 the stored bytes ARE the Stage-2 bake — its own computed output width, not the Stage-1 rectangle's");
  ok(T.stored.w > 480, "T4 output resolution follows the source rather than a fixed 480 that would downsample every photo");
  ok(T.stored.w <= 1400, "T5 and stays within Stage 1's own cap");
  ok(T.flipSawAdjuster === true, "T6 a flip source does run Stage 2");
  ok(T.slabSawAdjuster === false && T.slabCircleUrl === null,
    "T7 a non-flip type never opens Stage 2 at all");
  ok(Math.abs(T.slabStored.ratio - 0.80) < 0.02,
    "T8 and keeps the Stage-1 rectangle exactly as before — the coin still at 0.80, untouched by this fix");
  ok(T.geom.circleSize === T.geom.clientWidth && T.geom.clientWidth < T.geom.cssWidth,
    "T9 the adjuster measures the guide's real VISIBLE diameter, not its border-box CSS width");
  ok(Math.abs(T.geom.renderedImgWidth - T.geom.clientWidth) < 1.5,
    "T10 so at 100% zoom the preview fills the visible circle exactly — no ring hidden under the border and then baked in");

  // ---------- U. Trash: confirmed, and the two surfaces agree ----------
  // Two live defects on AY-00002, both measured before fixing.
  //
  // (1) NO CONFIRMATION. Trash sits immediately beside Replace's camera and
  //     library icons with no visual separation and was tapped by accident.
  //     The confirmation this was supposed to have was never wired.
  //
  // (2) THE TWO READ PATHS DISAGREED. storedPhotoFilename() (flip card,
  //     Albums) reads the Photos tab and FALLS BACK to the legacy flat
  //     All.Obverse/Reverse column; hydrateStoredPhotos() read the Photos
  //     tab only. For a coin recorded only the old way — AY-00002 is one of
  //     five — the card showed the real photo while Manage Photos drew an
  //     empty slot with no Replace, Adjust or Remove.
  const U = await page.evaluate(async (s) => {
    const id = "AY-00002";
    const mock = createMockGraphClient(s);
    __setGraphClientForTest(mock); __resetSheetHeaderMapsForTest(); __setAddCoinWriteEnabledForTest(true);
    const coin = { id, name: "Morgan Dollar", denom: "$1", year: 1889, mint: "CC",
                   obversePhotoFile: "AY-00002_obverse.jpg", reversePhotoFile: "" };
    const mk = () => URL.createObjectURL(new Blob([new Uint8Array([1])], { type: "image/jpeg" }));
    const ctx = { id, name: coin.name, meta: id, kind: "coin" };
    const openSlot = () => {
      renderManagePhotosInto("managePhotosSections", ctx);
      const host = document.getElementById("managePhotosSections");
      const h = host.querySelectorAll(".accordion-header")[0];
      if (h) h.click();
      return host.querySelector(".sg-photo-slot");
    };
    const guard = () => document.getElementById("writeGuardOverlay");
    const guardBtns = () => [...document.getElementById("writeGuardBtns").querySelectorAll("button")];
    // Null-safe throughout: a regression here (no confirmation, or an empty
    // slot) must fail the assertion that names it, not throw and take the
    // whole block down — a thrown suite hides WHICH property broke.
    const clickIn = (el, sel) => { const b = el && el.querySelector(sel); if (b) b.click(); return !!b; };
    const clickGuard = (i) => { const b = guardBtns()[i]; if (b) b.click(); return !!b; };
    const out = {};

    // --- (2) a LEGACY-only photo: the card showed it, Manage Photos didn't.
    __setLiveCoinsForTest([coin]);
    __setStoredPhotosForTest({});
    __setCoinPhotoCacheForTest("AY-00002_obverse.jpg", mk());
    delete galleryStore[id];
    const disc = document.createElement("div");
    disc.style.cssText = "width:210px;height:210px;";
    document.body.appendChild(disc);
    applyDiscContent(disc, coin, "obverse");
    out.cardShowsLegacy = /blob:/.test(disc.style.backgroundImage);
    disc.remove();
    let slot = openSlot();
    out.legacy = {
      hasImg: !!slot.querySelector(".sg-photo-img"),
      hasReplace: !!slot.querySelector('[data-act="replace"]'),
      hasRemove: !!slot.querySelector('[data-act="remove"]'),
      entries: galleryFor(id).length,
      legacyOnlyFlag: !!(galleryFor(id)[0] || {}).legacyOnly
    };
    // Removing a legacy-only photo is impossible (this app never writes the
    // flat columns), and says so rather than silently doing nothing.
    clickIn(slot, '[data-act="remove"]');
    out.legacyGuard = { shown: !guard().classList.contains("hidden"),
      title: document.getElementById("writeGuardTitle").textContent,
      buttons: guardBtns().map(b => b.textContent) };
    clickGuard(0);
    await new Promise(r => setTimeout(r, 120));
    out.legacyKept = galleryFor(id).length;

    // --- (1) a real Photos row: confirmation required, Cancel is inert.
    __setStoredPhotosForTest({ [id]: [{ photoId: "PH-00001", photoType: "Obverse",
      galleryType: "obverse", subGroupId: "", filename: "AY-00002_obverse.jpg",
      originalFilename: "", label: "" }] });
    // The stored file itself, so "never deleted" is a real check rather than
    // a check that an absent file stayed absent.
    await mock.uploadFile("CoinCollection/_Testing/CoinPhotos/AY-00002_obverse.jpg",
      new Blob([new Uint8Array([1])]));
    delete galleryStore[id];
    slot = openSlot();
    clickIn(slot, '[data-act="remove"]');
    out.realGuard = { shown: !guard().classList.contains("hidden"),
      buttons: guardBtns().map(b => b.textContent),
      warnsAboutLegacy: /old <strong>All<\/strong> sheet/.test(document.getElementById("writeGuardBody").innerHTML) };
    clickGuard(0); // Cancel
    await new Promise(r => setTimeout(r, 150));
    out.afterCancel = { entries: galleryFor(id).length,
      rowPresent: mock._grids.Photos.some(r => r[0] === "PH-00001") };

    // Confirm.
    clickIn(openSlot(), '[data-act="remove"]');
    clickGuard(1);
    // Photos wait for Save (Oct 2026): the ✕ is held, Save detaches the row.
    out.heldUntilSave = mock._grids.Photos.some(r => r[0] === "PH-00001");
    await savePhotosAndLabels(id, null);
    await new Promise(r => setTimeout(r, 300));
    out.afterConfirm = { rowPresent: mock._grids.Photos.some(r => r[0] === "PH-00001"),
      indexEntries: (LIVE_PHOTOS && LIVE_PHOTOS[id] || []).length,
      fileKept: !!(await mock.getItemMeta("CoinCollection/_Testing/CoinPhotos/AY-00002_obverse.jpg")) };

    // --- The mirror-image defect: with NO legacy column, a detached photo
    //     must not come straight back on the next re-render off a stale
    //     Photos index.
    const plain = { id: "AY-00099", name: "Plain", denom: "1C", year: 1909, mint: "" };
    __setLiveCoinsForTest([plain]);
    __setStoredPhotosForTest({ "AY-00099": [{ photoId: "PH-00050", photoType: "Obverse",
      galleryType: "obverse", subGroupId: "", filename: "AY-00099_obverse_cropped.jpg",
      originalFilename: "", label: "" }] });
    await writePhotoRow("AY-00099", { type: "obverse", caption: "" }, "AY-00099_obverse_cropped.jpg", "");
    delete galleryStore["AY-00099"];
    const ctx2 = { id: "AY-00099", name: "Plain", meta: "AY-00099", kind: "coin" };
    renderManagePhotosInto("managePhotosSections", ctx2);
    let host2 = document.getElementById("managePhotosSections");
    host2.querySelectorAll(".accordion-header")[0].click();
    clickIn(host2.querySelector(".sg-photo-slot"), '[data-act="remove"]');
    clickGuard(1);
    await savePhotosAndLabels("AY-00099", null);
    await new Promise(r => setTimeout(r, 300));
    out.plainAfterConfirm = { entries: galleryFor("AY-00099").length };
    renderManagePhotosInto("managePhotosSections", ctx2);
    out.plainAfterRerender = { entries: galleryFor("AY-00099").length,
      slotEmpty: !!document.getElementById("managePhotosSections")
        // Unified image chooser: an empty slot is now the "+" box.
        .querySelector(".sg-photo-slot .sg-photo-add") };

    // --- A FAILING detach must leave the screen alone. Removing locally and
    //     firing the write off unawaited is what let the screen and the sheet
    //     disagree in the first place.
    // A real row behind the photo, so the detach really reaches its write
    // (and fails) — without one there is no write to fail.
    const realRow = await writePhotoRow("AY-00099", { type: "obverse", caption: "" }, "AY-00099_obverse_cropped.jpg", "");
    const realPatch = mock.patchWorkbookRanges.bind(mock);
    mock.patchWorkbookRanges = () => Promise.reject(new Error("network down"));
    __setStoredPhotosForTest({ "AY-00099": [{ photoId: realRow.photoId, photoType: "Obverse",
      galleryType: "obverse", subGroupId: "", filename: "AY-00099_obverse_cropped.jpg",
      originalFilename: "", label: "" }] });
    delete galleryStore["AY-00099"];
    renderManagePhotosInto("managePhotosSections", ctx2);
    const host3 = document.getElementById("managePhotosSections");
    const h3 = host3.querySelectorAll(".accordion-header")[0]; if (h3) h3.click();
    // A marker on the live entry. Counting entries alone does NOT
    // discriminate: an optimistic removal drops the entry and the very next
    // re-render hydrates a FRESH one back off the (unsynced) index, landing
    // on the same count. Only identity proves the entry was never removed.
    const probed = galleryFor("AY-00099")[0];
    if (probed) probed.__probe = "keep-me";
    clickIn(host3.querySelector(".sg-photo-slot"), '[data-act="remove"]');
    clickGuard(1);
    await savePhotosAndLabels("AY-00099", null);
    await new Promise(r => setTimeout(r, 300));
    out.afterFailedDetach = { entries: galleryFor("AY-00099").length,
      survived: (galleryFor("AY-00099")[0] || {}).__probe === "keep-me",
      indexEntries: (LIVE_PHOTOS && LIVE_PHOTOS["AY-00099"] || []).length,
      stillPending: !!(galleryFor("AY-00099")[0] || {}).pendingRemove,
      rowKept: mock._grids.Photos.some(r => r[0] === realRow.photoId) };
    mock.patchWorkbookRanges = realPatch;

    __setStoredPhotosForTest(null); __setLiveCoinsForTest(null); __setGraphClientForTest(null);
    __resetSheetHeaderMapsForTest(); __setAddCoinWriteEnabledForTest(null); __resetCoinPhotoCacheForTest();
    delete galleryStore[id]; delete galleryStore["AY-00099"];
    return out;
  }, seed());
  // Receipts and photos alignment, Build 1: the Photos tab is the ONLY
  // record. A photo named only in the old All.Obverse column is not read by
  // the card or by Manage Photos (the two read paths still agree, now on
  // "nothing"); every real All filename already has a Photos row.
  ok(U.cardShowsLegacy === false, "U1 the flip card no longer shows a photo named only in the old All.Obverse column");
  ok(U.legacy.hasImg === false && U.legacy.entries === 0,
    "U2 and Manage Photos shows nothing for it either — the two read paths agree");
  ok(U.legacy.hasReplace === false && U.legacy.hasRemove === false,
    "U3 the slot is an empty '+' (no Replace / Remove on a photo that isn't on the Photos tab)");
  ok(U.legacy.legacyOnlyFlag === false, "U4 no legacyOnly entry exists any more");
  ok(U.legacyGuard.shown === false, "U5 no 'can't remove this one' dialog");
  ok(U.legacyKept === 0, "U6 and nothing was hydrated from the old column");
  ok(U.realGuard.shown === true && JSON.stringify(U.realGuard.buttons) === JSON.stringify(["Cancel", "Remove"]),
    "U7 Trash on a real photo CONFIRMS first — the missing dialog that caused the accidental tap");
  ok(U.realGuard.warnsAboutLegacy === false,
    "U8 and no longer warns about the old All columns (they are not read, so a removed photo stays removed)");
  ok(U.afterCancel.entries === 1 && U.afterCancel.rowPresent === true,
    "U9 Cancel changes nothing — not the gallery, not the workbook");
  ok(U.heldUntilSave === true, "U9b Confirm writes nothing yet: the row stays until Save");
  ok(U.afterConfirm.rowPresent === false, "U10 Confirm, then Save, detaches the Photos row");
  ok(U.afterConfirm.indexEntries === 0, "U11 and updates the session's Photos index, so it can't be re-hydrated back");
  ok(U.afterConfirm.fileKept === true, "U12 while the stored file is never deleted");
  ok(U.plainAfterConfirm.entries === 0 && U.plainAfterRerender.entries === 0 && U.plainAfterRerender.slotEmpty === true,
    "U13 with no legacy column, a removed photo stays removed across a re-render");
  ok(U.afterFailedDetach.entries === 1 && U.afterFailedDetach.survived === true && U.afterFailedDetach.indexEntries === 1 &&
     U.afterFailedDetach.stillPending === true && U.afterFailedDetach.rowKept === true,
    "U14 a FAILED detach at Save removes nothing — the SAME entry is still there, still waiting to come off at the next Save, and its row is kept: " + JSON.stringify(U.afterFailedDetach));

  // ---------- V. The gallery viewer shows the WHOLE photo --------------
  // Reported live on AY-00207: the reference-photo viewer showed a small
  // zoomed sliver ("191" of "1916...") instead of the image.
  //
  // Cause, measured rather than guessed, and it is neither object-fit nor
  // anything about how the file is served. galleryThumbInner() paints its
  // image as a BACKGROUND on a .gc-img, and the full treatment for that
  // (center/cover, no-repeat, dark ground, overflow hidden) lives on
  // `.gc-thumb .gc-img` — a selector the viewer's own `.gv-cell` never
  // matched. The viewer therefore inherited none of it: background-size fell
  // back to `auto` and background-position to `0% 0%`, painting the image at
  // NATURAL size clipped to a 130px square. On a 1600x900 reference photo
  // that is 1.17% of the image — its top-left corner at 1:1, which for a
  // cert screenshot is exactly the "1916..." text.
  const V = await page.evaluate(async () => {
    const shot = async (w, h, label) => {
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const x = c.getContext("2d");
      x.fillStyle = "#fff"; x.fillRect(0, 0, w, h);
      x.fillStyle = "#123c66"; x.font = "bold " + Math.round(h / 4) + "px sans-serif";
      x.fillText(label, 20, h / 2);
      return URL.createObjectURL(await new Promise(r => c.toBlob(r, "image/jpeg", 0.92)));
    };
    const id = "AY-00207";
    const wide = [1600, 900], tall = [900, 1600];
    galleryStore[id] = [
      { type: "reference", url: await shot(wide[0], wide[1], "1916-D 10C"), caption: "", filename: "a.jpg" },
      { type: "reference", url: await shot(tall[0], tall[1], "portrait"), caption: "tall", filename: "b.jpg" }
    ];
    openGalleryViewer(id, "Mercury Dime — photos");
    const cells = [...document.querySelectorAll("#galleryViewerGrid .gc-img")];
    const read = (img, nat) => {
      const cs = getComputedStyle(img), r = img.getBoundingClientRect();
      // With `contain` the whole image is inside the box and at least one
      // dimension touches it. With the old `auto` neither holds.
      const scale = Math.min(r.width / nat[0], r.height / nat[1]);
      return {
        boxW: Math.round(r.width), boxH: Math.round(r.height),
        size: cs.backgroundSize, pos: cs.backgroundPosition, repeat: cs.backgroundRepeat,
        renderedW: nat[0] * scale, renderedH: nat[1] * scale,
        // What the OLD behaviour showed: natural size clipped to the box.
        autoVisibleFraction: (r.width * r.height) / (nat[0] * nat[1])
      };
    };
    const out = { wide: read(cells[0], wide), tall: read(cells[1], tall), count: cells.length };
    document.getElementById("galleryViewerOverlay").classList.add("hidden");

    // Scope guard: the viewer's own box must not leak onto the Manage Photos
    // THUMBNAIL. Since Oct 2026 (Ray's tablet test of 22c407f) that thumbnail
    // is the photo's own shape (cover on a box of the same shape) at the
    // row height, not the viewer's much taller contain box.
    const host = document.getElementById("managePhotosSections");
    activateViewOnly("managephotos"); // laid out, so the box has a real height
    renderManagePhotosInto("managePhotosSections", { id, name: "Mercury Dime", meta: id, kind: "coin" });
    [...host.querySelectorAll(".accordion-header")].forEach(h => { if (h.getAttribute("aria-expanded") !== "true") h.click(); });
    const thumb = host.querySelector(".gc-thumb .gc-img");
    out.thumbSize = thumb ? getComputedStyle(thumb).backgroundSize : null;
    out.thumbH = thumb ? Math.round(thumb.getBoundingClientRect().height) : null;
    const rowEl = thumb && thumb.closest(".gc-row-grid");
    out.rowH = rowEl ? Math.round(parseFloat(getComputedStyle(rowEl).getPropertyValue("--gc-row-h"))) : null;
    delete galleryStore[id];
    return out;
  });
  ok(V.count === 2, "V1 the viewer renders one cell per photo");
  ok(V.wide.size === "contain" && V.tall.size === "contain",
    "V2 the viewer sizes its image to CONTAIN — it inherited no background-size at all before, so it painted at natural size");
  ok(V.wide.pos === "50% 50%" && V.wide.repeat === "no-repeat",
    "V3 centred and un-tiled (it was 0% 0% and repeat)");
  // renderedW/H are what `contain` yields for that box — so these MUST also
  // require the element to actually be in contain mode, or they pass against
  // the broken CSS by computing a hypothetical. (Caught by the control: they
  // did exactly that at first.)
  ok(V.wide.size === "contain" &&
     V.wide.renderedW <= V.wide.boxW + 1 && V.wide.renderedH <= V.wide.boxH + 1 &&
     Math.abs(V.wide.renderedW - V.wide.boxW) < 1.5,
    "V4 a WIDE photo shows whole, fitted to the box width");
  ok(V.tall.size === "contain" &&
     V.tall.renderedW <= V.tall.boxW + 1 && V.tall.renderedH <= V.tall.boxH + 1 &&
     Math.abs(V.tall.renderedH - V.tall.boxH) < 1.5,
    "V5 a TALL photo shows whole too, fitted to the box height");
  ok(V.wide.autoVisibleFraction < 0.25,
    "V6 the box is far smaller than the image, so painting at natural size showed a sliver — this is what the old CSS did");
  ok(V.wide.boxW > 250, "V7 and the viewer is now a size worth opening a dialog for (was a 130px square)");
  ok(V.thumbSize === "cover" && V.rowH && V.thumbH <= V.rowH && V.thumbH >= V.rowH - 1,
    "V8 the Manage Photos thumbnail keeps its own row-height box (the viewer's contain box doesn't leak onto it): " + JSON.stringify([V.thumbSize, V.thumbH, V.rowH]));

  // ---------- N. Nav smoke + no overflow ------------------------------
  for (const [vp, name] of [[PHONE, "phone"], [TABLET, "tablet"]]) {
    const p2 = await openApp(vp);
    const res = await p2.evaluate(() => {
      const routes = ["dashboard", "browse", "albums", "sets", "wishlist", "addcoin",
        "addset", "stats", "needsdbcoins", "staging", "acquisitions", "batchreceipt"];
      routes.forEach(r => navigate(r));
      navigate("dashboard");
      return { overflow: document.body.scrollWidth > window.innerWidth + 1 };
    });
    ok(res.overflow === false, "N1 no horizontal overflow after a full nav sweep (" + name + ")");
    await p2.close();
  }
}, module);
