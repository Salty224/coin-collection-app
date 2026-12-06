// In-page fixture for Finish set (set build, Stage 2; docs/SET_BUILD_PLAN_2026-11.md
// Revision 4, 4.2): a ready Set draft AY-00770 (tracked, 2 coins: -A with a
// CoinID, -B without), its Set photos, its coins' photos and a receipt in
// Staging, and an All / Photos / Receipts workbook with blank rows to claim.
// Not a suite; tests/verify_set_finish.js and tests/verify_fi_finish_set.js
// load it with page.evaluate(SET_FINISH_FIXTURE, args).

const ALL_HEADERS = [
  "CollectionID", "CoinID", "Denomination", "Category", "Year", "MintMark",
  "Variety", "Description", "Finish", "Designation", "Grade", "GradeSource",
  "SerNo", "CACBean", "Cost", "Shipping", "Total", "Seller_Link",
  "PurchaseDate", "SpotValue", "Value", "StorageLocation", "Container",
  "Remarks", "Reviewed", "LastModified", "Error", "Status", "FaceValue", "SetID", "OriginSetID"
];

const SET_FINISH_FIXTURE = ({ ALL_HEADERS, opts }) => {
  opts = opts || {};
  const ID = opts.id || "AY-00770";
  const PH = ["PhotoID", "CollectionID", "PhotoType", "SubGroupID", "Filename", "Label", "DateAdded", "OriginalFilename"];
  const RH = ["ReceiptID", "CollectionID", "Filename", "DateAdded"];
  const tagged = (tag, size, type) => {
    const a = new Uint8Array(size); for (let i = 0; i < size; i++) a[i] = (tag.charCodeAt(i % tag.length) * 3 + i) & 255;
    const b = new Blob([a], { type: type || "image/jpeg" }); b.__fiTag = tag; return b;
  };
  // A not-tracked Set (opts.notTracked) has no coins, so no coin files.
  if (opts.notTracked) opts.draftPatch = Object.assign({ trackIndividually: false, children: [], expectedChildCount: 0 }, opts.draftPatch || {});
  const FILES0 = opts.oldShape ? [
    ["set.jpg", "pkgf"], [ID + "_obverse.jpg", "wsf"], [ID + "_ogp_reverse.jpg", "pkgb"],
    [ID + "-A_obverse.jpg", "aobv"], [ID + "_receipt.pdf", "rcpt"]
  ] : [
    [ID + "_set_front.jpg", "wsf"], [ID + "_ogp_front.jpg", "pkgf"], [ID + "_coa_01.jpg", "coa1"],
    [ID + "-A_obverse_cropped.jpg", "aobc"], [ID + "-A_obverse_original.jpg", "aobo"],
    [ID + "-B_obverse_cropped.jpg", "bobc"], [ID + "_receipt.pdf", "rcpt"]
  ];
  const FILES = opts.notTracked ? FILES0.filter(([n]) => !/-[A-Z]_/.test(n)) : FILES0;
  const blankRow = (n) => new Array(n).fill("");
  window.__sf = {
    ID, FILES, ALL_HEADERS, tagged,
    // All rows (as objects) whose CollectionID is id.
    rows(mock, id) {
      const g = mock._grids.All, h = g[0];
      return g.slice(1).map((r, i) => ({ sheetRow: i + 2, o: Object.fromEntries(h.map((k, j) => [k, r ? r[j] : ""])) }))
        .filter(x => String(x.o.CollectionID || "").trim() === id);
    },
    sheetRows(mock, sheet) {
      const g = mock._grids[sheet], h = g[0];
      return g.slice(1).filter(r => r && r.some(v => v !== "" && v != null)).map(r => Object.fromEntries(h.map((k, j) => [k, r[j]])));
    },
    draft(mock) { const e = mock._store.get(setDraftFolder(ID) + "/set.json"); return e ? JSON.parse(JSON.stringify(e.value)) : null; },
    setup() {
      const all = [ALL_HEADERS.slice(), ["AY-00001", "C-OLD", "$1", "", 1889, "CC"]];
      (opts.existingRows || []).forEach(vals => {
        const r = blankRow(ALL_HEADERS.length);
        Object.keys(vals).forEach(k => { r[ALL_HEADERS.indexOf(k)] = vals[k]; });
        all.push(r);
      });
      for (let i = 0; i < 6; i++) all.push(blankRow(ALL_HEADERS.length));
      const mock = createMockGraphClient({ sheets: {
        All: all,
        Photos: [PH.slice(), ...Array.from({ length: 12 }, () => blankRow(PH.length))],
        Receipts: [RH.slice(), ...Array.from({ length: 4 }, () => blankRow(RH.length))]
      } });
      const folder = setDraftFolder(ID);
      FILES.concat(opts.extraFiles || []).forEach(([n, t]) => mock._store.set(folder + "/" + n, { kind: "bytes", value: tagged(t, 200 + n.length, /\.pdf$/.test(n) ? "application/pdf" : "image/jpeg") }));
      const draft = opts.oldShape ? {
        type: "set", version: 1, collectionID: ID, setName: "1957 Proof Set", status: SET_STATUS.COMPLETE,
        trackIndividually: true, expectedChildCount: 1, confirmedChildCount: 1, year: 1957,
        category: "Proof Set", productCode: "", setId: "", dbSetsMatch: null, createdDate: "2026-11-20T10:00:00.000Z",
        cost: 30, shippingCost: null, purchaseDate: "", vendor: "", storageLocation: "Safe", container: "",
        wholeSetPhoto: "set.jpg", receiptPhoto: ID + "_receipt.pdf", dismissedGaps: [], subGroups: [],
        photos: [
          { type: "subgroup_obverse", subGroupId: DEFAULT_SUBGROUP_ID, filename: ID + "_obverse.jpg", caption: "" },
          { type: "ogp_reverse", subGroupId: "", filename: ID + "_ogp_reverse.jpg", caption: "" }
        ],
        children: [
          { collectionID: ID + "-A", originSetId: ID, subGroup: "", denom: "1C", year: "1957", mint: "", variety: "", grade: "PR-65",
            designation: "", finish: "Proof", category: "Proof Set", coinId: "C-1957--1C-02", photos: { obverse: ID + "-A_obverse.jpg" } }
        ]
      } : {
        type: "set", version: 1, collectionID: ID, setName: "2015 March of Dimes 3-Coin Set", status: SET_STATUS.COMPLETE,
        trackIndividually: true, expectedChildCount: 2, confirmedChildCount: 2, year: 2015,
        category: "Commemorative", productCode: "15C3", setId: "S-2015-CM-01", dbSetsMatch: { setId: "S-2015-CM-01" },
        createdDate: "2026-12-01T10:00:00.000Z",
        cost: 45, shippingCost: 5, purchaseDate: "2026-12-01", vendor: "eBay/coinseller", storageLocation: "Safe", container: "Box 1",
        wholeSetPhoto: "", receiptPhoto: ID + "_receipt.pdf", receiptFor: SET_RECEIPT_FOR.SET, dismissedGaps: [],
        subGroups: [],
        photos: [
          { type: "subgroup_obverse", subGroupId: DEFAULT_SUBGROUP_ID, filename: ID + "_set_front.jpg", caption: "" },
          { type: "ogp_obverse", subGroupId: "", filename: ID + "_ogp_front.jpg", caption: "" },
          { type: "coa", subGroupId: "", filename: ID + "_coa_01.jpg", caption: "page 1" }
        ],
        children: [
          { collectionID: ID + "-A", originSetId: ID, subGroup: "", denom: "$1", year: "2015", mint: "W", variety: "",
            description: "March of Dimes Silver Dollar", grade: "PR-70", gradeSource: "", designation: "",
            finish: "Proof", category: "Commemorative", coinId: "C-2015-W-$1-01",
            photos: [{ type: "obverse", filename: ID + "-A_obverse_cropped.jpg", caption: "" },
                     { type: "obverse", filename: ID + "-A_obverse_original.jpg", caption: "original" }] },
          { collectionID: ID + "-B", originSetId: ID, subGroup: "", denom: "10C", year: "2015", mint: "P", variety: "",
            description: "Roosevelt Dime", grade: "", gradeSource: "", designation: "",
            finish: "Reverse Proof", category: "Commemorative", coinId: "",
            photos: [{ type: "obverse", filename: ID + "-B_obverse_cropped.jpg", caption: "" }] }
        ]
      };
      if (opts.draftPatch) Object.assign(draft, opts.draftPatch);
      mock._store.set(folder + "/set.json", { kind: "json", value: draft });
      __setGraphClientForTest(mock);
      __setAddCoinWriteEnabledForTest(true); __setBrowseEditWriteEnabledForTest(true);
      __setDocketWriteEnabledForTest(!!opts.docket);
      __setLiveDbSetsForTest([{ year: 2015, lineage: "Commemorative", setScope: "Commemorative", setId: "S-2015-CM-01",
        name: "March of Dimes 3-Coin Set", category: "Commemorative", itemNumber: "DM5", productOption: "15C3", mfgProductId: "",
        containerName: "", coinsCount: 3, history: "", faceValue: 1.2, gsid: opts.gsid || "" }]);
      __resetAllHeaderMapForTest(); __resetSheetHeaderMapsForTest();
      __setPromoteRelookMsForTest(0);
      // Every workbook PATCH, in order, with the All headers each edit covers
      // (so a check can say which request carried SetID).
      window.__sfLog = [];
      const origPatch = mock.patchWorkbookRanges.bind(mock);
      mock.patchWorkbookRanges = (wb, sheet, edits) => {
        const head = (mock._grids[sheet] || [[]])[0] || [];
        window.__sfLog.push({ kind: "patch", sheet, edits: edits.map(e => {
          const m = /^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?$/.exec(e.address);
          const c0 = columnLettersToIndex(m[1]), c1 = columnLettersToIndex(m[3] || m[1]);
          const cols = []; for (let c = c0; c <= c1; c++) cols.push(head[c - 1]);
          return { row: Number(m[2]), cols, values: e.values[0] };
        }) });
        return origPatch(wb, sheet, edits);
      };
      const origMove = mock.moveItem.bind(mock);
      mock.moveItem = (a, b, o) => { window.__sfLog.push({ kind: "move", src: a, dest: b }); return origMove(a, b, o); };
      const origJson = mock.uploadJson.bind(mock);
      mock.uploadJson = (path, obj, o) => {
        if (/\/set\.json$/.test(path)) window.__sfLog.push({ kind: "setjson", value: JSON.parse(JSON.stringify(obj)) });
        return origJson(path, obj, o);
      };
      if (!window.__sfToastHooked) {
        window.__sfToastHooked = true;
        const orig = window.showToast;
        window.showToast = function (msg, ...rest) { window.__fiToasts = (window.__fiToasts || []).concat([String(msg)]); return orig.call(this, msg, ...rest); };
      }
      window.__fiToasts = [];
      return mock;
    }
  };
};

module.exports = { ALL_HEADERS, SET_FINISH_FIXTURE };
