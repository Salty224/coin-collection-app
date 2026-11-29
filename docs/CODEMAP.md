# Code map: app.html, function -> line (generated)

`app.html` is 41,653 lines. Generated at Build 5's merge (29 Nov 2026, code `05de40c`, branch `claude/build5-promote-photo-save`; before that `2fa5ae8`, Build 4 F-1) by the script below; **line numbers drift with every code change**, so regenerate after each code merge (CLAUDE.md, end-of-work rule 5) and trust a grep over a stale number. Never read app.html whole: find the area here, then view only that range.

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
L24094  ALBUMS
L25557  WISHLIST
L25723  NEEDS ATTENTION
L26538  STAGING REVIEW — P
L27618  STATS & VALUE
L27742  LEDGER: MANUAL SPOT-PRICE UPDATE (R
L28632  FORMER HOLDINGS
L29093  RECEIPT
L29326  COMMIT A CAPTURED RECEIPT
L30179  PHOTO CROP ADJUSTER
L30631  STAGE 1 — BACKGROUND CROP
L31380  CROP PIPELINE ORCHESTRATOR
L31467  COMMIT A CAPTURED PHOTO
L31708  STORED PHOTOS IN THE CAPTURE UI
L31795  PHOTO LABELS SAVE WITH SAVE CHANGES (O
L32405  PHOTOS WAIT FOR SAVE (O
L32853  CROP FROM AN UPLOADED PHOTO
L33361  GALLERY CAPTURE WIDGET
L33481  SUB-GROUP PHOTO SHEET
L33508  DRAFT MODE (A
L33839  ADD SET
L33990  ADD SET STEP 2
L34059  MANAGE PHOTOS
L34722  GALLERY DISPLAY
L34821  IN-APP MEDIA VIEWER
L35790  FILES PICKER + PHOTO GUARD (A
L35825  UNIFIED IMAGE CHOOSER (O
L35892  PHOTO SLOTS
L36019  ADD COIN
L36051  GRADE PICKER
L36120  DESCRIPTION AUTO-FILL
L36640  DESCRIPTION CONSISTENCY GATE (A
L36830  PCGS LABEL AUTO-POPULATE
L37442  DIRECT-WRITE
L37811  ADD COIN SAVE — P
L38479  EDITING AN EXISTING STAGING DRAFT (P
L38812  EDITING A STAGING DRAFT — PHOTOS AND THE RECEIPT (P
L39693  YEAR PICKER
L40145  ADD SET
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
refreshVarietyOptions  L36607
applyDbCoinsRowToForm  L36931
readAddCoinFormForDraft  L37667
refreshAddCoinCategoryUI  L17311
addCoinDirectSaveGaps  L37477
addCoinMatchResolved  L37510
addCoinGateMessage  L37499
saveCoinDraftEdit  L38128
resetAddCoinForm  L38344
applyCoinDraftToForm  L38635

## Add Coin write layer, Staging drafts, Promote

buildRowCellEdits  L11824
saveCoinRowToWorkbook  L12212
writeCoinIdCell  L12402
setDraftFolder  L14398
coinDraftFolder  L14586
setFlipPhotoUrl  L16553
readBrowseEditForm  L23106
checkDesignationReresolution  L23986
collectionIdNumber  L26555
renderStagingList  L26594
promoteStagedCoin  L26914
rejectStagedCoin  L27543
findDbCoinsMatch  L36275
isVarietyRecognized  L36634
renderAmbiguousMatchList  L37058
isConfidentMatch  L37483
coinDraftPromoteGaps  L15312
allRowHoldsCoinDraft  L15335
coinOnLoadedAllSheet  L14778
coinDraftStaleOnAll  L14790
markCoinDraftAlreadyPromoted  L27078
finishCoinDraftWrite  L26994

## Add Set

getWriteToken  L10071
reservationIdNumber  L14283
addChildToSetDraft  L14511
plannedPromotionMoves  L15876
matchDbSetsByProductCode  L40236
dbSetTypeName  L40254
composeSetName  L40270
categoryFromLineage  L40310
readAddSetYear  L40784
resumeSetDraftAtStep1  L40908
startSetCapture  L41119
allSubGroupsFull  L41270
renderChildStep  L41276
readChildFormValues  L41384
restoreChildFormValues  L41399
saveCurrentChild  L41447

## Albums

mapWorkbookRowToDbSet  L8929
buildLiveAlbums  L9068
activeDbCoins  L9516
activeAlbums  L9632
setBrowseStepContext  L19760
resolveCoinAlbumLink  L21119
renderAlbumsList  L24317
initAlbums  L24372
computeAlbumPageRows  L24481
openAlbumAtPage  L24640
showAlbumDetail  L24725
slotMintage  L24756
formatAlbumMintage  L24777
renderSlotCell  L24981
turnAlbumPage  L25287
renderAlbumBook  L25384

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
forceAddCoinDraft  L27203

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
renderStats  L28380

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
ownedSetForSetId  L40388
applyAddSetContext  L40996

## CoinID matcher

activeLookupGraders  L9517
knownDbCoinsFinishValues  L23676
dbCoinsCandidatesFor  L23691
docketRecheckEntry  L25877
runWithButtonPending  L26950
promoteCoinDraft  L27148
recheckCoinDraftMatch  L27362
lookupDescriptionCandidates  L36182
normField  L36253
addCoinIdentityShape  L36292
currentAddCoinMatchState  L36351
checkDbCoinsMatch  L36377
resolveAddCoinCatalogMatch  L36489
parsePcgsLabel  L36860
updateSaveConfidenceUI  L37531
completeAddCoinSave  L37880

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
armLeaveGuard  L32167
mintMarkOtherSelected  L37211
selectMintMarkOther  L37215
buildSplashDiagnosticText  L39858
runSplashConnect  L39895
docketQueueReady  L39972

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
performBrowseEditWrite  L23344
renderNeedsAttentionHub  L26027
appendDocketRows  L26435
buildCoinRecordFromForm  L37643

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
escapeHtmlText  L29133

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
renderFormerHoldings  L28750

## Ledger, Stats, spot prices, Wishlist

statusSelectDisplayValue  L11288
setSelectValuePreservingUnknown  L22203
coinValueFigure  L22910
ensureSpotPricesForMeltLabels  L22965
loadSpotPrices  L27644
renderSpotPrices  L27701
refreshLedgerValueTiles  L28497

## Photos, crop, image chooser, receipts and the save-wait rules

writeReceiptRow  L13910
recordPromotedCoinRecords  L15238
seriesLabel  L18048
sanitizeSeriesName  L18079
referenceSeriesKey  L18083
showBrowseEditSetView  L22627
commitReceiptCapture  L29496
photoCommitTargetId  L31495
unsavedEditsForView  L31958
refreshEditSaveState  L32105
buildPhotoPairSlot  L33627
manageOpenEndedBlock  L34187
renderManagePhotos  L34366
renderManagePhotosInto  L34383
uploadCoinDraftPhotos  L37752
uploadDraftPhoto  L41041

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
addCoinCatalogFinish  L37491
applyCoinDraftToForm  L38635
applyDbCoinsRowToForm  L36931
applyLiveNavOptionalRows  L9343
buildLookupFinishList  L9393
catalogFinishGroupKey  L19659
populateFinishOptions  L9537
refetchMissingLiveNavSheets  L9463
resetAddCoinForm  L38344
setSelectValuePreservingUnknown  L22203

## Save speed and writes while Excel lags ((ax) Stage 1 + 2a, merged 7 Nov 2026)

allHeaderMapWidth  L12076
allRowForWriteFromDetail  L11745
claimedRows  L12585
createAllSheetRow  L12658
idbCacheDelete  L8402
keysNotVisibleError  L12603
keysNotVisibleRows  L12598
markCoinDraftAlreadyPromoted  L27078
markCoinDraftAlreadyPromotedUntimed  L27087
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

__getLastBgCropResultForTest  L30726
bakeBgCropFromOriginal  L30901
bgCropUntouched  L30884
blobIsJpeg  L30693
canvasToBlob  L30721
commitGalleryPhoto  L31511
decodeFullResOriented  L30702
describeGraphCall  L7807
draftRecropSource  L33609
ensureCoinPhotoThumb  L6376
ensureStoredThumbs  L32715
fetchCoinPhotoThumbBlob  L6360
galleryTypeTrimOnly  L31398
initBgCrop  L31121
initPhotoAdjuster  L30521
loadCropSourceBlob  L32895
openBgCrop  L30843
openPhotoAdjust  L30254
paintStoredThumbWhenReady  L34747
refreshBgCropSource  L30815
resetBgCropBox  L30831
runCropPipeline  L31399
showEntryInMediaViewer  L35176
showMediaViewerAt  L35075
smallCopyOf  L30713
storedTileFetch  L6393
uploadSizeText  L10341

## Crop-screen basics ((bs) Build 3, merged 14 Nov 2026)

roundCropAngle  L30209
snapCropAngle  L30226
steppedCropAngle  L30220
steppedCropZoom  L30233
cropAngleText  L30215
blockCropLongPress  L30239
bgCropFitBounds  L30761
layoutBgCropStage  L30781
bgCropHandOffRect  L30942
nudgeBgCropBox  L31093
renderBgCrop  L31043
clampBgBox  L31113
bgCropViewSize  L30958
clampBgCropPan  L30959
resetBgCropView  L30964
rememberBgCropViewCentre  L30970
setBgCropView  L30979
bgCropHandlePoint  L31001
bgCropZoomStep  L31007
showBgCropRect  L31019
photoAdjustZoomToPos  L30367
photoAdjustPosToZoom  L30371
syncPhotoAdjustZoomSlider  L30374
placePhotoAdjustZoomTick  L30382
setPhotoAdjustZoom  L30393
clampPhotoAdjustOffsets  L30415
quickRotatePhotoAdjust  L30441
photoAdjustOutputSize  L30458
bakePhotoAdjustFromSource  L30468
bakePhotoAdjustFromOriginal  L30494
__getLastPhotoAdjustResultForTest  L30463
startCropFromUpload  L32964
showWriteGuard  L14100

## Data safety part 1 (review Build 3: A1, A12, A2, A16, A4, B1, and the TEST round's B-1, F-1 to F-6; branch `claude/build3-data-safety`, 15-16 Nov 2026)

stagingFolderIdNumber  L14332
readMaxReservedIdFromStaging  L14335
newDraftToken  L14355
draftIdInUseError  L14360
writeNewDraftJson  L14365
uploadCoinDraftPhotos  L37752
uploadCoinDraftReceipt  L37793
completeAddCoinSaveUntimed  L37883
enterFirstSaveRetry  L38519
firstSavePhotoOrder  L38576
saveCoinDraftEdit  L38128
uploadStagingEditFiles  L39033
uploadDraftPhoto  L41041
startSetCapture  L41119
rejectOnAllRefusal  L27561
performRejectStagedCoin  L27577
writeNewRowKeyCells  L12446
finishCoinDraftWrite  L26994
refreshAfterCoinRowWrite  L27039
coinDraftNotClosedText  L27052
saveFailureReason  L7771
saveLogHeadline  L7194
saveLogStepLines  L7198
saveLogText  L7202
copySaveLog  L7209
photoSaveFailureText  L32662
addSetGalleryPhotosToSave  L41083
uploadSetGalleryPhotos  L41095
uploadSetDraftFile  L41046
setStartFilesText  L41244
startSetCaptureUntimed  L41125
saveCurrentChildUntimed  L41450
plannedPromotionMoves  L15876
recordPromotedSetRecords  L15912
addCoinSaveLabel  L37873
draftNotSavedText  L33525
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
finishCoinDraftWrite  L26994
markCoinDraftAlreadyPromotedUntimedInStep  L27090
uploadGalleryPhotoFiles  L31529
coinPhotoAdoptable  L31518
writeGalleryPhotoRow  L31623
galleryPhotoRowItem  L31635
noteGalleryPhotoRowWritten  L31642
savePendingPhotos  L32536
savePhotosAndLabels  L32621
commitReceiptCaptureInStep  L29499
addCoinFormIsEmpty  L37837
closeAddCoinAfterSave  L37847
saveAddCoinForm  L37851
promoteCoinDraft  L27148
promoteCoinDraftUntimed  L27151
forceAddCoinDraft  L27203
forceAddCoinDraftUntimed  L27206
promotionOwnsTiming  L15195
notePromotionOutcome  L15198
showToast  L17754
hideToast  L17774
toastTapGuardListener  L17792
renderStagingList  L26594
