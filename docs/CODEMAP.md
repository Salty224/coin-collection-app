# Code map: app.html, function -> line (generated)

`app.html` is 41,814 lines. Generated at the (cq) + (cp) merge (5 Dec 2026, code `6c39e7d`, branch `claude/silent-loss-cq-cp`; before that `05de40c`, Build 5) by the script below; **line numbers drift with every code change**, so regenerate after each code merge (CLAUDE.md, end-of-work rule 5) and trust a grep over a stale number. Never read app.html whole: find the area here, then view only that range.

The function lists are hand-chosen (the functions the docs/ref/ files mention most, grouped by area) and kept by name; the script only refreshes the numbers and the region list. A renamed function is reported as MISSING: fix its name in this file.

Regenerate (from the repo root):

```
python3 - <<'PY'
import re
src = open('app.html', encoding='utf-8').read().split('\n')
decl = {}
for i, l in enumerate(src, 1):
    m = re.match(r'\s*(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(', l)
    if m and m.group(1) not in decl: decl[m.group(1)] = i
doc = open('docs/CODEMAP.md', encoding='utf-8').read()
def fix(m):
    n = m.group(1)
    if n not in decl: print('MISSING', n); return m.group(0)
    return '%s  L%d' % (n, decl[n])
doc = re.sub(r'(?m)^([A-Za-z_$][\w$]*)  L\d+$', fix, doc)
reg = []
for i, l in enumerate(src, 1):
    if re.match(r'\s*// ={20,}', l):
        j = i
        while j < len(src) and re.match(r'\s*// ={20,}', src[j]): j += 1
        m = re.match(r"\s*//\s+([A-Z][A-Z0-9 &/,'’\-—:()+.]{7,})", src[j]) if j < len(src) else None
        if m: reg.append('L%d  %s' % (i, m.group(1).strip().rstrip(' —-:(,.')))
doc = re.sub(r'(?s)(<!-- regions:start -->\n).*?(<!-- regions:end -->)', lambda m: m.group(1) + '\n'.join(reg) + '\n' + m.group(2), doc)
doc = re.sub(r'`app.html` is [\d,]+ lines', '`app.html` is {:,} lines'.format(len(src)), doc)
open('docs/CODEMAP.md', 'w', encoding='utf-8').write(doc)
PY
```

## Regions (the all-caps banner comments in app.html)

<!-- regions:start -->
L5635  REAL-GRAPH FEATURE FLAGS + THE ONE SHARED MSAL INSTANCE
L6164  STORED PHOTOS / RECEIPTS
L6166  THE PHOTOS AND RECEIPTS TABS ARE THE ONLY RECORD
L6577  LIVE NAV DATA
L7229  CONSISTENCY CHECK (B7, B
L10031  ONEDRIVE WRITE LAYER + COLLECTIONID RESERVATION + ADD SET
L11095  BROWSE EDIT WRITE LAYER
L12332  COINID RE-LINKING ON IDENTITY EDIT
L12774  SET ATTACH / DETACH — A
L12989  PHOTOS / RECEIPTS TABLE WRITE LAYER
L13649  PURGE
L14016  CONTAINERS READ-LAYER JOIN
L14093  WRITE-LAYER GUARD DIALOGS
L14551  ADD COIN
L14855  ADD COIN PHASE 2
L15584  DOCKET RESEARCH QUEUE
L15966  FAKE DATA
L16250  PHOTO GALLERY & CROP PIPELINE
L17813  SECTION LOADING INDICATOR
L17849  SHARING
L17882  DASHBOARD
L21281  RECORD ACCORDIONS
L21730  BROWSE DETAIL — EDIT
L24106  ALBUMS
L25569  WISHLIST
L25735  NEEDS ATTENTION
L26550  STAGING REVIEW — P
L27630  STATS & VALUE
L27754  LEDGER: MANUAL SPOT-PRICE UPDATE (R
L28644  FORMER HOLDINGS
L29105  RECEIPT
L29405  COMMIT A CAPTURED RECEIPT
L30259  PHOTO CROP ADJUSTER
L30711  STAGE 1 — BACKGROUND CROP
L31460  CROP PIPELINE ORCHESTRATOR
L31547  COMMIT A CAPTURED PHOTO
L31788  STORED PHOTOS IN THE CAPTURE UI
L31875  PHOTO LABELS SAVE WITH SAVE CHANGES (O
L32488  PHOTOS WAIT FOR SAVE (O
L32936  CROP FROM AN UPLOADED PHOTO
L33463  GALLERY CAPTURE WIDGET
L33583  SUB-GROUP PHOTO SHEET
L33610  DRAFT MODE (A
L33942  ADD SET
L34100  ADD SET STEP 2
L34169  MANAGE PHOTOS
L34845  GALLERY DISPLAY
L34944  IN-APP MEDIA VIEWER
L35913  FILES PICKER + PHOTO GUARD (A
L35948  UNIFIED IMAGE CHOOSER (O
L36015  PHOTO SLOTS
L36150  ADD COIN
L36182  GRADE PICKER
L36251  DESCRIPTION AUTO-FILL
L36771  DESCRIPTION CONSISTENCY GATE (A
L36961  PCGS LABEL AUTO-POPULATE
L37573  DIRECT-WRITE
L37942  ADD COIN SAVE — P
L38616  EDITING AN EXISTING STAGING DRAFT (P
L38949  EDITING A STAGING DRAFT — PHOTOS AND THE RECEIPT (P
L39830  YEAR PICKER
L40282  ADD SET
<!-- regions:end -->

## Add Coin / Edit Coin forms

mapWorkbookRowToDbCoin  L9139
activeCoins  L9514
isExitStatus  L11217
ownedCoins  L11230
buildCoinDraft  L14617
coinDraftToAllValues  L14939
compositionLabelCandidates  L19278
setFittedCornerText  L19298
roundToCents  L22845
valueWithFaceFloor  L22887
refreshVarietyOptions  L36738
applyDbCoinsRowToForm  L37062
readAddCoinFormForDraft  L37798
refreshAddCoinCategoryUI  L17311
addCoinDirectSaveGaps  L37608
addCoinMatchResolved  L37641
addCoinGateMessage  L37630
saveCoinDraftEdit  L38264
resetAddCoinForm  L38480
applyCoinDraftToForm  L38772

## Add Coin write layer, Staging drafts, Promote

buildRowCellEdits  L11824
saveCoinRowToWorkbook  L12212
writeCoinIdCell  L12402
setDraftFolder  L14398
coinDraftFolder  L14586
setFlipPhotoUrl  L16553
readBrowseEditForm  L23112
checkDesignationReresolution  L23998
collectionIdNumber  L26567
renderStagingList  L26606
promoteStagedCoin  L26926
rejectStagedCoin  L27555
findDbCoinsMatch  L36406
isVarietyRecognized  L36765
renderAmbiguousMatchList  L37189
isConfidentMatch  L37614
coinDraftPromoteGaps  L15312
allRowHoldsCoinDraft  L15335
coinOnLoadedAllSheet  L14778
coinDraftStaleOnAll  L14790
markCoinDraftAlreadyPromoted  L27090
finishCoinDraftWrite  L27006

## Add Set

getWriteToken  L10071
reservationIdNumber  L14283
addChildToSetDraft  L14511
plannedPromotionMoves  L15876
matchDbSetsByProductCode  L40373
dbSetTypeName  L40391
composeSetName  L40407
categoryFromLineage  L40447
readAddSetYear  L40943
resumeSetDraftAtStep1  L41067
startSetCapture  L41278
allSubGroupsFull  L41431
renderChildStep  L41437
readChildFormValues  L41545
restoreChildFormValues  L41560
saveCurrentChild  L41608

## Albums

mapWorkbookRowToDbSet  L8929
buildLiveAlbums  L9068
activeDbCoins  L9516
activeAlbums  L9632
setBrowseStepContext  L19760
resolveCoinAlbumLink  L21119
renderAlbumsList  L24329
initAlbums  L24384
computeAlbumPageRows  L24493
openAlbumAtPage  L24652
showAlbumDetail  L24737
slotMintage  L24768
formatAlbumMintage  L24789
renderSlotCell  L24993
turnAlbumPage  L25299
renderAlbumBook  L25396

## All-sheet write layer (Browse Edit, new rows, Set link, dates)
headerMapFromTableHeader  L11579
ensureAllHeaderMap  L11597
ensureSheetHeaderMap  L13065
missingWriteColumns  L11615
assertNoFormulaCells  L11647
readAllRowForWrite  L11732
batchWriteError  L11536
partialSaveResult  L11901

refreshLiveCoinsAfterWrite  L10025
__setBrowseEditWriteEnabledForTest  L11327
excelSerialToday  L11378
workbookDateToday  L11417
localISODateToday  L11460
toWorkbookDate  L11467
__resetAllHeaderMapForTest  L11658
findAllSheetRowNumber  L11662
detectIdentityOverwrites  L11804
createAllSheetRow  L12658
writeOriginSetIdCell  L12852
writeRecordRow  L13160
resolveStorageLocation  L14073
showWriteGuard  L14100
promoteCoinDraftToAllSheetUnlocked  L15381
forceAddCoinDraft  L27215

## Auth, Graph reads, flags, OneDrive paths

acquireGraphToken  L6023
getReferenceImageToken  L6077
fetchReferenceImageBlob  L6109
ensureReferenceImageFetch  L6140
__setSplashTimingsForTest  L6704
noteRetryAfter  L6734
abortStartupRequests  L6781
withRequestTimeout  L6788
refetchMissingLiveNavSheets  L9463
liveDataMode  L9605
saveDocketQueue  L15749
hasReferenceImage  L18100
applyRealReferenceImage  L18243

## Browse detail, Edit Set, sharing

resolveCoinSpecs  L9718
graph  L11053
loadDocketQueue  L15685
galleryFlipEntry  L16536
buildCertLookupUrl  L16805
spotlightCoinList  L17981
applyDiscContent  L18157
originSetIdKeysMatch  L20806
setChildrenFor  L20811
compositionTextFor  L21089
resolveChildParentSet  L21199
renderDetailAccordions  L21354
buildSetChildRow  L22023
catalogFunFactFor  L22605
formatCurrency  L22866
renderStats  L28392

## Catalog, Sets tab, Rolls, live-nav data

colVal  L8705
buildLookupCategoryList  L9415
activeDbSets  L9515
coinMatchesSearchQuery  L19013
metalCategoryFor  L19185
coinsTabBaseRows  L20003
medalTabBaseRows  L20016
applyCoinsTabFilters  L20040
applySetsTabFilters  L20067
renderSetChecklist  L20091
rollYearNumber  L20148
applyRollsTabFilters  L20195
resetBrowseFilters  L20252
showBrowseTab  L20300
detailTitleText  L20933
ownedSetForSetId  L40525
applyAddSetContext  L41155

## CoinID matcher

activeLookupGraders  L9517
knownDbCoinsFinishValues  L23688
dbCoinsCandidatesFor  L23703
docketRecheckEntry  L25889
runWithButtonPending  L26962
promoteCoinDraft  L27160
recheckCoinDraftMatch  L27374
lookupDescriptionCandidates  L36313
normField  L36384
addCoinIdentityShape  L36423
currentAddCoinMatchState  L36482
checkDbCoinsMatch  L36508
resolveAddCoinCatalogMatch  L36620
parsePcgsLabel  L36991
updateSaveConfidenceUI  L37662
completeAddCoinSave  L38016

## Dashboard, navigation, splash, startup

ensureLiveNavDataFetch  L9763
coinDetailsFor  L16182
setNavBack  L17502
navigate  L17564
initCabinet  L17909
updateDocketFob  L17942
resetSpotlightTimer  L18927
browseMetalTest  L19619
sortRollRows  L20161
rollsMetalTest  L20187
armLeaveGuard  L32250
mintMarkOtherSelected  L37342
selectMintMarkOther  L37346
buildSplashDiagnosticText  L39995
runSplashConnect  L40032
docketQueueReady  L40109

## Docket, Needs Attention, Staging Review

getCachedWorkbookWebUrl  L11063
__resetWorkbookWebUrlCacheForTest  L11072
getCachedFolderWebUrl  L11082
flagCoinIdNeedsRelink  L13996
listSetDrafts  L14494
dismissSetDraftGap  L14543
buildDocketEntry  L15776
docketOpenEntries  L15809
appendDocketEntry  L15819
coinMissingPhoto  L19052
wireStaticAccordionToggle  L22754
performBrowseEditWrite  L23350
renderNeedsAttentionHub  L26039
appendDocketRows  L26447
buildCoinRecordFromForm  L37774

## Flip card and corner labels

mapWorkbookRowToCoin  L8739
wireSideToggle  L18219
renderCornerLines  L18262
wrapTextToTwoLines  L18285
renderFittedCornerLines  L18347
renderTypeDenomCorner  L18559
gradeDesignationCornerText  L18708
applyFlipCorners  L18721
cornerClearsDisc  L19402
shrinkCornerToFit  L19462
setCompositionCornerText  L19565
renderBrowseGrid  L19762
toggleBrowseDetailSide  L20748
showBrowseDetail  L20941
isSetRow  L21135
escapeHtmlText  L29145

## Former Holdings and Purge

formerHoldings  L11266
writePurgedCell  L12885
patchRecordRow  L13213
readRecordRows  L13264
buildPhotoRowPatch  L13602
clearPhotoRowField  L13620
purgeablePhotosFor  L13683
fileRowsForPhotos  L13724
finalisePurgedFlag  L13782
purgeCoinPhotos  L13824
activeYearFilterState  L19947
yearRowTestAgainst  L19955
updateActiveYearFilterButtonUI  L19980
applyAfterYearFilterChange  L19984
browseStepListFallback  L20839
renderFormerHoldings  L28762

## Ledger, Stats, spot prices, Wishlist

statusSelectDisplayValue  L11288
setSelectValuePreservingUnknown  L22203
coinValueFigure  L22910
ensureSpotPricesForMeltLabels  L22965
loadSpotPrices  L27656
renderSpotPrices  L27713
refreshLedgerValueTiles  L28509

## Photos, crop, image chooser, receipts and the save-wait rules

writeReceiptRow  L13910
recordPromotedCoinRecords  L15238
seriesLabel  L18048
sanitizeSeriesName  L18079
referenceSeriesKey  L18083
showBrowseEditSetView  L22627
commitReceiptCapture  L29575
photoCommitTargetId  L31575
unsavedEditsForView  L32038
refreshEditSaveState  L32188
buildPhotoPairSlot  L33729
manageOpenEndedBlock  L34297
renderManagePhotos  L34476
renderManagePhotosInto  L34493
uploadCoinDraftPhotos  L37883
uploadDraftPhoto  L41200

## Device cache, read-only gate, load report, recent writes ((ao), merged 7 Nov 2026)

applyLiveNavSheetRows  L9922
checkSessionAgainstWorkbook  L8062
checkWorkbookVersion  L7044
deleteWorkbookCacheForWrite  L8432
fetchWorkbookSheetRows  L6814
fetchWorkbookVersion  L6998
finishCoinRowSave  L12190
fullReadVersionTrusted  L8134
gatedGraphClient  L7956
hashSheetValues  L8142
idbOpenCache  L8359
isMsalNetworkError  L8270
launchFromSavedCopy  L8522
loadWorkbookCacheRecord  L8486
noteFullReadReport  L6944
noteRecentRowWrite  L11949
noteSaveOutcome  L12042
onFullReadLanded  L8154
recordWorkbookVersionCheck  L7028
refreshSessionFromWorkbook  L8109
renderDocketDataLine  L8594
renderLagProbe  L8677
renderLoadReport  L7101
renderSessionState  L8225
rowsFromSheetValues  L6877
saveWorkbookCacheAfterRead  L8439
setConnectionTrouble  L8035
settleSavedCopyVersion  L8550
startLagProbe  L8645
tokenFailureAction  L8280
whenWritesAllowed  L8193
withRecentWrites  L11960
withSaveTiming  L7790
workbookSessionChecked  L7868
workbookWritesAllowed  L7872

## Add Coin Finish list from Lookup_Finishes ((ar), merged 7 Nov 2026)

activeLookupFinishes  L9530
addCoinCatalogFinish  L37622
applyCoinDraftToForm  L38772
applyDbCoinsRowToForm  L37062
applyLiveNavOptionalRows  L9343
buildLookupFinishList  L9393
catalogFinishGroupKey  L19659
populateFinishOptions  L9537
refetchMissingLiveNavSheets  L9463
resetAddCoinForm  L38480
setSelectValuePreservingUnknown  L22203

## Save speed and writes while Excel lags ((ax) Stage 1 + 2a, merged 7 Nov 2026)

allHeaderMapWidth  L12076
allRowForWriteFromDetail  L11745
claimedRows  L12585
createAllSheetRow  L12658
idbCacheDelete  L8402
keysNotVisibleError  L12603
keysNotVisibleRows  L12598
markCoinDraftAlreadyPromoted  L27090
markCoinDraftAlreadyPromotedUntimed  L27099
noteClaimedRow  L12589
noteOwnRowState  L12012
ownCellsMatch  L11994
ownStateIndex  L12027
readAllRowForSave  L12093
readAllRowForWrite  L11732
readBackLastModified  L12145
rowClaimedThisSession  L12590
rowGuessProblem  L12080
saveCoinRowToWorkbook  L12212
savedCopyDeleteStepName  L8012
serialToClockWithSeconds  L12136
startSaveWatch  L7717
stopSaveWatch  L7746
withLatestOwnState  L12032
writeRecordRow  L13160

## Workbook session ((bk), merged 8 Nov 2026)

createExcelSession  L10178
dropExcelSession  L10149
excelSessionIdForRequest  L10160
excelSessionRejection  L10265
excelSessionsApply  L10148
excelWorkbookFetch  L10285
noteExcelSessionEvent  L10135
postCreateSession  L10168
prepareExcelSessionForStep  L10233
promoteCoinDraftToAllSheetInStep  L15389
runWorkbookStep  L7924
sessionChangedError  L10275
startExcelSessionAfterLaunch  L10255
writeRecordRowInStep  L13163

## Full-resolution photos ((ak), merged 11 Nov 2026)

RealGraphClient.putContentInSession is an object method (no line entry): look for `async putContentInSession(` inside `const RealGraphClient = {`.

__getLastBgCropResultForTest  L30806
bakeBgCropFromOriginal  L30981
bgCropUntouched  L30964
blobIsJpeg  L30773
canvasToBlob  L30801
commitGalleryPhoto  L31591
decodeFullResOriented  L30782
describeGraphCall  L7807
draftRecropSource  L33711
ensureCoinPhotoThumb  L6376
ensureStoredThumbs  L32798
fetchCoinPhotoThumbBlob  L6360
galleryTypeTrimOnly  L31478
initBgCrop  L31201
initPhotoAdjuster  L30601
loadCropSourceBlob  L32978
openBgCrop  L30923
openPhotoAdjust  L30334
paintStoredThumbWhenReady  L34870
refreshBgCropSource  L30895
resetBgCropBox  L30911
runCropPipeline  L31479
showEntryInMediaViewer  L35299
showMediaViewerAt  L35198
smallCopyOf  L30793
storedTileFetch  L6393
uploadSizeText  L10341

## Crop-screen basics ((bs) Build 3, merged 14 Nov 2026)

roundCropAngle  L30289
snapCropAngle  L30306
steppedCropAngle  L30300
steppedCropZoom  L30313
cropAngleText  L30295
blockCropLongPress  L30319
bgCropFitBounds  L30841
layoutBgCropStage  L30861
bgCropHandOffRect  L31022
nudgeBgCropBox  L31173
renderBgCrop  L31123
clampBgBox  L31193
bgCropViewSize  L31038
clampBgCropPan  L31039
resetBgCropView  L31044
rememberBgCropViewCentre  L31050
setBgCropView  L31059
bgCropHandlePoint  L31081
bgCropZoomStep  L31087
showBgCropRect  L31099
photoAdjustZoomToPos  L30447
photoAdjustPosToZoom  L30451
syncPhotoAdjustZoomSlider  L30454
placePhotoAdjustZoomTick  L30462
setPhotoAdjustZoom  L30473
clampPhotoAdjustOffsets  L30495
quickRotatePhotoAdjust  L30521
photoAdjustOutputSize  L30538
bakePhotoAdjustFromSource  L30548
bakePhotoAdjustFromOriginal  L30574
__getLastPhotoAdjustResultForTest  L30543
startCropFromUpload  L33047
showWriteGuard  L14100

## Data safety part 1 (review Build 3: A1, A12, A2, A16, A4, B1, and the TEST round's B-1, F-1 to F-6; branch `claude/build3-data-safety`, 15-16 Nov 2026)

stagingFolderIdNumber  L14332
readMaxReservedIdFromStaging  L14335
newDraftToken  L14355
draftIdInUseError  L14360
writeNewDraftJson  L14365
uploadCoinDraftPhotos  L37883
uploadCoinDraftReceipt  L37924
completeAddCoinSaveUntimed  L38019
enterFirstSaveRetry  L38656
firstSavePhotoOrder  L38713
saveCoinDraftEdit  L38264
uploadStagingEditFiles  L39170
uploadDraftPhoto  L41200
startSetCapture  L41278
rejectOnAllRefusal  L27573
performRejectStagedCoin  L27589
writeNewRowKeyCells  L12446
finishCoinDraftWrite  L27006
refreshAfterCoinRowWrite  L27051
coinDraftNotClosedText  L27064
saveFailureReason  L7771
saveLogHeadline  L7194
saveLogStepLines  L7198
saveLogText  L7202
copySaveLog  L7209
photoSaveFailureText  L32745
addSetGalleryPhotosToSave  L41242
uploadSetGalleryPhotos  L41254
uploadSetDraftFile  L41205
setStartFilesText  L41405
startSetCaptureUntimed  L41286
saveCurrentChildUntimed  L41611
plannedPromotionMoves  L15876
recordPromotedSetRecords  L15912
addCoinSaveLabel  L38009
draftNotSavedText  L33627
showToast  L17754

## Consistency check (review Build 4: B7 + A19; branch `claude/build4-consistency-check`, 16 Nov 2026)

consistencyReadClient  L7257
consistencyReadTableRows  L7289
gatherConsistencyData  L7314
compareConsistency  L7367
consistencySectionCount  L7577
consistencyResultLines  L7584
consistencyResultText  L7613
renderConsistencyCheck  L7617
runConsistencyCheck  L7636
copyConsistencyResult  L7674

## Promote / photo save (review Build 5: A5, B3, A3, B4, A18, A14, N1, (bv), TEST round F-1 to F-5; merged 29 Nov 2026)
Write-up: docs/ref/ADD_COIN_WRITE.md "Build 5 of the November 2026 review".
mintRecordIdFromColumn  L13098
claimRecordRow  L13182
patchRecordRow  L13213
writePhotoRow  L13317
writePhotoRowsBatch  L13338
withPhotoSaveScope  L13367
readPhotosTableForWrite  L13372
checkPhotoRowAt  L13407
notePhotoRowInRead  L13417
writeOnePhotoRow  L13432
writePhotoLabelInStep  L13525
detachPhotoRowWhere  L13560
moveFileWithoutOverwrite  L15069
syncSkipLookSwitch  L15058
runPromotionFilesOnce  L15127
finishPromotionFiles  L15141
movePromotedCoinFiles  L15170
movePromotedSetFiles  L15899
recordPhotoRowsInto  L15212
promotionUnfinishedRowText  L15175
promotionUnfinishedText  L15183
coinPromotionUnfinished  L15299
setPromotionUnfinished  L15302
finishCoinDraftWrite  L27006
markCoinDraftAlreadyPromotedUntimedInStep  L27102
uploadGalleryPhotoFiles  L31609
coinPhotoAdoptable  L31598
writeGalleryPhotoRow  L31703
galleryPhotoRowItem  L31715
noteGalleryPhotoRowWritten  L31722
savePendingPhotos  L32619
savePhotosAndLabels  L32704
commitReceiptCaptureInStep  L29578
addCoinFormIsEmpty  L37968
closeAddCoinAfterSave  L37978
saveAddCoinForm  L37982
promoteCoinDraft  L27160
promoteCoinDraftUntimed  L27163
forceAddCoinDraft  L27215
forceAddCoinDraftUntimed  L27218
promotionOwnsTiming  L15195
notePromotionOutcome  L15198
showToast  L17754
hideToast  L17774
toastTapGuardListener  L17792
renderStagingList  L26606

## Silent losses (cq) + (cp) (merged 5 Dec 2026)

initGalleryCapture  L34724
confirmRemoveUnsavedPhoto  L33410
confirmRemoveGalleryPhoto  L33419
redrawAddSetDocsWidget  L33963
renderAddSetDocs  L33968
addSubGroupRow  L40874
beginReceiptWrap  L29330
clearReceiptPreparingState  L29324
cancelReceiptWrap  L29352
awaitReceiptWraps  L29361
prepareReceiptFile  L29379
wireMockPhotoSlot  L36031
wireAddSetPhotoSlot  L40572
saveAddCoinForm  L37982
startSetCapture  L41278
unsavedEditsForView  L32038
