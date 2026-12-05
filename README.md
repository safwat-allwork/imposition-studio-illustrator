# Imposition Studio for Adobe Illustrator

A CEP panel for Adobe Illustrator that lays out the pages of a PDF onto press sheets (imposition) for book and booklet printing, with a live preview of every sheet. The idea follows the general principle of tools like Kodak Preps; the code is original.

**Status: early, experimental (v1.0).** The imposition logic was covered by 46 tests and the preview ran in a browser. Building the document and saving the PDF inside a real Illustrator has not been tested yet. Bug reports are welcome.

## The problem it solves

A print shop has a finished book PDF and needs it arranged in signatures (folded groups of pages) on the sheet size of a given machine, in the right order, with fold, cut and collating marks. Doing it by hand is slow and easy to get wrong. Arabic books also read right to left, so page order flips.

## What it does

- Reads the page count and page size of the PDF you choose (or you type them in)
- Fields for machine, sheet size, gripper, trimmed page size, bleed, first and last page, page count
- Reading direction: E (English, left to right) or A (Arabic, right to left)
- Binding: glue (spine edge trimmed), sewn, or saddle stitch
- Layouts: signatures, saddle stitch, work and turn, cut and stack, and flats (repeat one page for cards)
- Signatures of 4, 8 or 16 pages, or automatic. 12 pages split 8+4 and 32 pages split 16+16.
- Print mode: sheetwise (front and back), work and tumble, or front only
- Cover of 2 or 4 pages with spine width calculated
- Marks: crop, fold (with arrows), collating, registration, centre, slug line
- Creep compensation for saddle stitch
- A preview of each sheet showing front and back, the number of each page, the gripper edge and feed arrow, head direction and spine edge
- Save and open your settings as a template file
- "Build in Illustrator" creates a document with one artboard per front and back, places the PDF pages with trim and bleed, then you save the PDF

Defaults until you confirm your own values: spine trim 3 mm for glue binding, paper thickness 0.1 mm, gripper 10 mm.

The panel labels are in Arabic (right to left).

## Requirements

- Adobe Illustrator CC 2015.2 or newer (manifest host range 16.0 and up)
- Windows for the bundled installer. On macOS, copy the folder to `~/Library/Application Support/Adobe/CEP/extensions/` and set `PlayerDebugMode` to `1` for each `com.adobe.CSXS.<n>` (n = 5 to 13).

## Install (Windows)

1. Close Illustrator.
2. Double-click `install/Install-Windows.bat`. It copies the panel to `%APPDATA%\Adobe\CEP\extensions\FVImpositionStudio` and sets `PlayerDebugMode` for unsigned panels.
3. Start Illustrator and open Window > Extensions > FV Imposition Studio.

## Use

1. Choose the PDF, or type its page count and page size.
2. Set the sheet size, trimmed page size, bleed, direction, binding and layout.
3. Check the preview sheet by sheet.
4. Press "Build in Illustrator", check the result, then save as PDF.

## Tested

- Imposition logic: 46 automated checks.
- Preview: in a modern browser.
- The Illustrator script: on a mock object only.
- Illustrator itself (any version): not tested yet.

## Layout

```
CSXS/manifest.xml   CEP manifest
index.html          panel UI
js/imposition.js    page ordering and signature logic
js/preview.js       sheet preview
js/panel.js         UI logic
jsx/main.jsx        ExtendScript that builds the document
js/CSInterface.js   Adobe CEP helper (third-party)
install/            Windows installer
```

## Third-party

`js/CSInterface.js` is Adobe's CEP helper library and stays under Adobe's own terms. Everything else is MIT.

## License

MIT. See `LICENSE`.
