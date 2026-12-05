/* FV Imposition Studio - Illustrator host script (ExtendScript ES3). Original code.
   The panel sends the imposition plan as JS-literal text in chunks (FVI_store), then calls FVI_build. */

var FVI_DATA = (typeof FVI_DATA !== 'undefined') ? FVI_DATA : '';
var FVI_PDF = (typeof FVI_PDF !== 'undefined') ? FVI_PDF : '';

function FVI_reset() { FVI_DATA = ''; return 'ok'; }
function FVI_store(chunk) { FVI_DATA += chunk; return String(FVI_DATA.length); }
function FVI_mm(v) { return v * 2.834645669; }
function FVI_err(e) { return 'ERR|' + String(e && e.message ? e.message : e).replace(/[|\n\r]/g, ' ') + (e && e.line ? ' (line ' + e.line + ')' : ''); }

function FVI_ping() {
  try { return 'OK|illustrator=' + app.version + '|docs=' + app.documents.length; } catch (e) { return FVI_err(e); }
}

/* Pick a PDF and read page count + first page size from the raw file (no Illustrator import). */
function FVI_pickPDF() {
  try {
    var f = File.openDialog('Choose the work PDF', 'PDF:*.pdf');
    if (!f) return 'CANCEL';
    FVI_PDF = f.fsName;
    return FVI_probe(f.fsName);
  } catch (e) { return FVI_err(e); }
}

function FVI_probe(path) {
  try {
    var f = new File(path);
    if (!f.exists) return 'ERR|file not found';
    f.encoding = 'BINARY';
    if (!f.open('r')) return 'ERR|cannot open';
    var data = f.read();
    f.close();
    var count = 0, m, re = /\/Type\s*\/Pages[^>]*?\/Count\s+(\d+)/g;
    while ((m = re.exec(data)) !== null) { if (Number(m[1]) > count) count = Number(m[1]); }
    var re2 = /\/Count\s+(\d+)[^>]*?\/Type\s*\/Pages/g;
    while ((m = re2.exec(data)) !== null) { if (Number(m[1]) > count) count = Number(m[1]); }
    var pc = 0, re3 = /\/Type\s*\/Page[^s]/g;
    while ((m = re3.exec(data)) !== null) pc++;
    if (pc > count) count = pc;
    var w = 0, h = 0;
    var mb = /\/MediaBox\s*\[\s*(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s*\]/.exec(data);
    if (mb) { w = (Number(mb[3]) - Number(mb[1])) / 2.834645669; h = (Number(mb[4]) - Number(mb[2])) / 2.834645669; }
    var tb = /\/TrimBox\s*\[\s*(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s*\]/.exec(data);
    var tw = 0, th = 0;
    if (tb) { tw = (Number(tb[3]) - Number(tb[1])) / 2.834645669; th = (Number(tb[4]) - Number(tb[2])) / 2.834645669; }
    return 'OK|' + f.fsName + '|' + count + '|' + (Math.round(w * 10) / 10) + '|' + (Math.round(h * 10) / 10) + '|' + (Math.round(tw * 10) / 10) + '|' + (Math.round(th * 10) / 10);
  } catch (e) { return FVI_err(e); }
}

function FVI_setPDF(path) { FVI_PDF = path; return 'ok'; }

function FVI_saveText(defName, filter) {
  try {
    if (!FVI_DATA || !FVI_DATA.length) return 'ERR|no data';
    var f = File.saveDialog('Save', filter || 'JSON:*.json');
    if (!f) return 'CANCEL';
    f.encoding = 'UTF-8';
    if (!f.open('w')) return 'ERR|cannot open ' + f.fsName;
    f.write(FVI_DATA); f.close();
    return 'OK|saved=' + f.fsName;
  } catch (e) { return FVI_err(e); }
}

function FVI_openText() {
  try {
    var f = File.openDialog('Open template', 'JSON:*.json');
    if (!f) return 'CANCEL';
    f.encoding = 'UTF-8';
    if (!f.open('r')) return 'ERR|cannot open';
    var t = f.read(); f.close();
    return 'OK|' + t;
  } catch (e) { return FVI_err(e); }
}

function FVI_black() { var c = new CMYKColor(); c.cyan = 0; c.magenta = 0; c.yellow = 0; c.black = 100; return c; }
function FVI_reg() { var c = new CMYKColor(); c.cyan = 100; c.magenta = 100; c.yellow = 100; c.black = 100; return c; }

function FVI_setPage(n) {
  try { app.preferences.setIntegerPreference('plugin/PDFImport/PageNumber', n); } catch (e) { }
}

function FVI_drawMarks(doc, layer, ab, marks) {
  var L = ab[0], B = ab[3], i, m;
  for (i = 0; i < marks.length; i++) {
    m = marks[i];
    if (m.t === 'line') {
      var p = layer.pathItems.add();
      p.setEntirePath([[L + FVI_mm(m.x1), B + FVI_mm(m.y1)], [L + FVI_mm(m.x2), B + FVI_mm(m.y2)]]);
      p.filled = false; p.stroked = true; p.strokeWidth = (m.kind === 'fold') ? 0.35 : 0.25;
      p.strokeColor = (m.kind === 'crop' || m.kind === 'fold' || m.kind === 'center') ? FVI_reg() : FVI_black();
      if (m.kind === 'fold') p.strokeDashes = [3, 2];
    } else if (m.t === 'reg') {
      var r = FVI_mm(m.r), cx = L + FVI_mm(m.x), cy = B + FVI_mm(m.y);
      var e = layer.pathItems.ellipse(cy + r, cx - r, 2 * r, 2 * r);
      e.filled = false; e.stroked = true; e.strokeWidth = 0.25; e.strokeColor = FVI_reg();
      var h = layer.pathItems.add(); h.setEntirePath([[cx - r * 1.6, cy], [cx + r * 1.6, cy]]); h.filled = false; h.stroked = true; h.strokeWidth = 0.25; h.strokeColor = FVI_reg();
      var v = layer.pathItems.add(); v.setEntirePath([[cx, cy - r * 1.6], [cx, cy + r * 1.6]]); v.filled = false; v.stroked = true; v.strokeWidth = 0.25; v.strokeColor = FVI_reg();
    } else if (m.t === 'rect') {
      var rc = layer.pathItems.rectangle(B + FVI_mm(m.y + m.h), L + FVI_mm(m.x), FVI_mm(m.w), FVI_mm(m.h));
      rc.filled = true; rc.stroked = false; rc.fillColor = FVI_black();
    } else if (m.t === 'text') {
      var tf = layer.textFrames.add();
      tf.contents = m.s; tf.left = L + FVI_mm(m.x); tf.top = B + FVI_mm(m.y);
      try { tf.textRange.characterAttributes.size = m.size || 6; tf.textRange.characterAttributes.fillColor = FVI_black(); } catch (e2) { }
    }
  }
}

function FVI_placeCell(doc, layer, ab, c, pdfPath, redCount) {
  var L = ab[0], B = ab[3];
  var cx = L + FVI_mm(c.trim.x + c.trim.w / 2), cy = B + FVI_mm(c.trim.y + c.trim.h / 2);
  var clipX = L + FVI_mm(c.clip.x), clipTop = B + FVI_mm(c.clip.y + c.clip.h);
  var grp = layer.groupItems.add();
  grp.name = 'p' + c.srcPage;
  FVI_setPage(c.srcPage);
  var it = grp.placedItems.add();
  it.file = new File(pdfPath);
  // centre the placed page on the trim box
  var b = it.geometricBounds; // [l, t, r, b]
  var pcx = (b[0] + b[2]) / 2, pcy = (b[1] + b[3]) / 2;
  it.translate(cx - pcx, cy - pcy);
  if (c.rot === 180) it.rotate(180);
  var rc = grp.pathItems.rectangle(clipTop, clipX, FVI_mm(c.clip.w), FVI_mm(c.clip.h));
  rc.filled = false; rc.stroked = false;
  rc.clipping = true;
  grp.clipped = true;
  return grp;
}

/* Build the imposed document: one artboard per sheet side. Plan = global FVI_PLAN, set by FVI_build. */
function FVI_build(pdfPath) {
  try {
    if (!FVI_DATA || !FVI_DATA.length) return 'ERR|no plan';
    var plan = eval('(' + FVI_DATA + ')');
    var pdf = pdfPath && pdfPath.length ? pdfPath : FVI_PDF;
    if (!pdf) return 'ERR|no pdf chosen';
    if (!(new File(pdf)).exists) return 'ERR|pdf not found: ' + pdf;
    var W = plan.sheet.w, H = plan.sheet.h;
    var doc = app.documents.add(DocumentColorSpace.CMYK, FVI_mm(W), FVI_mm(H));
    var layer = doc.layers[0];
    layer.name = 'FV Imposition';
    // list of artboards to create: [sheet name, side, cells, marks]
    var jobs = [], i, j, s, sd;
    for (i = 0; i < plan.sheets.length; i++) {
      s = plan.sheets[i];
      for (j = 0; j < s.sides.length; j++) jobs.push({ name: s.name + ' - ' + s.sides[j].side, side: s.sides[j] });
    }
    if (plan.cover) {
      // cover handled as extra jobs below (placed from pdf pages)
    }
    var gap = FVI_mm(20), placed = 0, miss = 0, firstErr = '';
    for (i = 0; i < jobs.length; i++) {
      var ab;
      if (i === 0) { ab = doc.artboards[0].artboardRect; }
      else {
        var prev = doc.artboards[i - 1].artboardRect;
        var left = prev[2] + gap;
        doc.artboards.add([left, prev[1], left + FVI_mm(W), prev[3]]);
        ab = doc.artboards[i].artboardRect;
      }
      try { doc.artboards[i].name = jobs[i].name; } catch (e1) { }
      var cells = jobs[i].side.cells;
      for (j = 0; j < cells.length; j++) {
        var c = cells[j];
        if (c.blank || !c.srcPage) continue;
        try { FVI_placeCell(doc, layer, ab, c, pdf); placed++; }
        catch (e2) { miss++; if (!firstErr) firstErr = String(e2.message || e2); }
      }
      try { FVI_drawMarks(doc, layer, ab, jobs[i].side.marks || []); } catch (e3) { if (!firstErr) firstErr = 'marks: ' + String(e3.message || e3); }
      var lbl = layer.textFrames.add();
      lbl.contents = jobs[i].name; lbl.left = ab[0] + FVI_mm(3); lbl.top = ab[3] - FVI_mm(2) + FVI_mm(0);
    }
    var out = 'OK|artboards=' + jobs.length + '|placed=' + placed + '|failed=' + miss;
    if (firstErr) out += '|firstError=' + firstErr;
    return out;
  } catch (e) { return FVI_err(e); }
}

function FVI_exportPDF() {
  try {
    if (!app.documents.length) return 'ERR|no open document';
    var doc = app.activeDocument;
    var f = File.saveDialog('Save imposed PDF', 'PDF:*.pdf');
    if (!f) return 'CANCEL';
    if (!/\.pdf$/i.test(f.name)) f = new File(f.fsName + '.pdf');
    var o = new PDFSaveOptions();
    try { o.saveMultipleArtboards = true; o.artboardRange = ''; } catch (e1) { }
    try { o.compatibility = PDFCompatibility.ACROBAT5; } catch (e2) { }
    doc.saveAs(f, o);
    return 'OK|saved=' + f.fsName;
  } catch (e) { return FVI_err(e); }
}
