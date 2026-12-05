/* FV Imposition engine. Original code. Pure ES5, no DOM, no Node-only calls.
   Units: millimetres. Sheet origin = bottom-left, y up. Gripper (pinsa) strip at the bottom. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FVImp = factory();
})(this, function () {
  'use strict';

  // fold patterns, E direction. Rows listed top to bottom. Cell = [localPage, rotation]
  var FOLD = {
    4: { cols: 2, rows: 1,
      face: [[[4, 0], [1, 0]]],
      back: [[[2, 0], [3, 0]]] },
    8: { cols: 2, rows: 2,
      face: [[[5, 180], [4, 180]], [[8, 0], [1, 0]]],
      back: [[[3, 180], [6, 180]], [[2, 0], [7, 0]]] },
    16: { cols: 4, rows: 2,
      face: [[[5, 180], [12, 180], [9, 180], [8, 180]], [[4, 0], [13, 0], [16, 0], [1, 0]]],
      back: [[[7, 180], [10, 180], [11, 180], [6, 180]], [[2, 0], [15, 0], [14, 0], [3, 0]]] }
  };

  function num(v, d) { v = parseFloat(v); return isFinite(v) ? v : d; }
  function int(v, d) { v = parseInt(v, 10); return isFinite(v) ? v : d; }
  function r1(x) { return Math.round(x * 10) / 10; }
  function mirrorRow(row) { return row.slice().reverse(); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function signaturePattern(n, dir) {
    var f = FOLD[n];
    if (!f) return null;
    var face = clone(f.face), back = clone(f.back);
    if (dir === 'A') { face = face.map(mirrorRow); back = back.map(mirrorRow); }
    return { cols: f.cols, rows: f.rows, face: face, back: back };
  }

  function saddlePattern(N, k, dir) {
    var face = [[[N - 2 * k + 2, 0], [2 * k - 1, 0]]];
    var back = [[[2 * k, 0], [N - 2 * k + 1, 0]]];
    if (dir === 'A') { face = face.map(mirrorRow); back = back.map(mirrorRow); }
    return { cols: 2, rows: 1, face: face, back: back };
  }

  function autoSizes(n, maxSize) {
    var m = maxSize === 8 ? 8 : (maxSize === 4 ? 4 : 16), out = [];
    while (n >= m) { out.push(m); n -= m; }
    if (n >= 8) { out.push(8); n -= 8; }
    if (n >= 4) { out.push(4); n -= 4; }
    return out;
  }

  function planSignatures(n, o) {
    var out = [], warn = [], sizes = o.sizes || [], i, sum = 0;
    if (sizes.length) {
      for (i = 0; i < sizes.length; i++) {
        var s = sizes[i];
        if (s === 32) { out.push(16, 16); warn.push('ملزمة 32 اتقسمت 16+16'); sum += 32; }
        else if (s === 12) { out.push(8, 4); warn.push('ملزمة 12 اتقسمت 8+4'); sum += 12; }
        else if (FOLD[s]) { out.push(s); sum += s; }
        else warn.push('حجم ملزمة مش مدعوم: ' + s);
      }
      if (sum < n) {
        var r2 = autoSizes(n - sum, o.maxSize);
        out = out.concat(r2);
        warn.push('الملازم المكتوبة أقل من الصفحات، زوّدت ' + r2.join('+'));
      } else if (sum > n) {
        warn.push('الملازم المكتوبة (' + sum + ') أكتر من الصفحات (' + n + '): الباقي صفحات فاضية');
      }
      return { sizes: out, warnings: warn };
    }
    return { sizes: autoSizes(n, o.maxSize), warnings: warn };
  }

  // spine side of a page cell as seen on the sheet. Odd page = right-hand page in E (spine on its left).
  function spineSide(page, dir, rot) {
    var odd = (page % 2) === 1;
    var left = (dir === 'E') ? odd : !odd;
    if (rot === 180) left = !left;
    return left ? 'L' : 'R';
  }

  function makeCells(pattern, sideKey, g) {
    var rowsArr = pattern[sideKey], rows = rowsArr.length, cols = rowsArr[0].length, cells = [], r, c;
    for (r = 0; r < rows; r++) {
      var yRow = rows - 1 - r;
      for (c = 0; c < cols; c++) {
        var cp = rowsArr[r][c], spread = Math.floor(c / 2), second = c % 2;
        cells.push({ local: cp[0], rot: cp[1], col: c, row: yRow,
          x: spread * (2 * g.cw + g.gx) + second * g.cw, y: yRow * (g.ch + g.gy), w: g.cw, h: g.ch });
      }
    }
    return cells;
  }

  function blockSize(cols, rows, g) {
    return { w: (cols / 2) * (2 * g.cw) + (cols / 2 - 1) * g.gx, h: rows * g.ch + (rows - 1) * g.gy };
  }

  function impose(o) {
    var warnings = [], res = { warnings: warnings };
    var dir = o.direction === 'A' ? 'A' : 'E';
    var style = o.style || 'perfect';
    var binding = o.binding || 'glue';
    var workStyle = o.workStyle || 'sheetwise';
    var tw = num(o.trimW, 148), th = num(o.trimH, 210), bleed = num(o.bleed, 3);
    var spineTrim = (binding === 'glue' && style !== 'saddle' && style !== 'flat') ? num(o.spineTrim, 3) : 0;
    var sheetW = num(o.sheetW, 700), sheetH = num(o.sheetH, 1000), grip = num(o.gripper, 10);
    var gx = (o.gutterX === '' || o.gutterX == null) ? 2 * bleed : num(o.gutterX, 2 * bleed);
    var gy = (o.gutterY === '' || o.gutterY == null) ? 2 * bleed : num(o.gutterY, 2 * bleed);
    var first = int(o.firstPage, 1), last = int(o.lastPage, int(o.pageCount, 0));
    if (!(last >= first)) { warnings.push('آخر صفحة لازم تكون أكبر من أو تساوي أول صفحة'); last = first; }
    var total = last - first + 1;
    var coverPages = (o.cover && o.cover.enabled) ? (int(o.cover.pages, 4) === 2 ? 2 : 4) : 0;
    var interior = total - coverPages;
    if (interior < 1) { warnings.push('عدد الصفحات أقل من صفحات الغلاف'); interior = 1; }
    if (style === 'saddle' || binding === 'saddle') style = (style === 'flat' ? 'flat' : 'saddle');
    var padded = (style === 'flat') ? interior : Math.ceil(interior / 4) * 4;
    res.summary = { totalInRange: total, coverPages: coverPages, interior: interior, padded: padded, blanks: padded - interior };

    var cw = tw + spineTrim, ch = th, g = { cw: cw, ch: ch, gx: gx, gy: gy };
    var sheets = [], creepPer = (o.creep && o.creep.on) ? num(o.creep.perSheet, 0.1) : 0;
    var coverWhere = (o.cover && o.cover.where === 'start') ? 'start' : 'ends';
    var interiorStart = first + (coverWhere === 'start' ? coverPages : (coverPages === 4 ? 2 : (coverPages === 2 ? 1 : 0)));
    function src(p) { return (p < 1 || p > interior) ? null : interiorStart + p - 1; }

    function finishCells(cs, depth, pageOffset) {
      cs.forEach(function (c) {
        c.page = pageOffset + c.local; c.srcPage = src(c.page); c.blank = c.srcPage == null;
        c.spine = spineSide(c.page, dir, c.rot);
        c.creepDx = (creepPer && c.spine) ? ((c.spine === 'L' ? -1 : 1) * depth * creepPer) || 0 : 0;
      });
    }

    function pushSheet(name, sigIdx, sheetIdx, pattern, depth, pageOffset) {
      var fc = makeCells(pattern, 'face', g), bc = makeCells(pattern, 'back', g);
      finishCells(fc, depth, pageOffset); finishCells(bc, depth, pageOffset);
      var cols = pattern.face[0].length, rows = pattern.face.length;
      sheets.push({ name: name, sig: sigIdx, sheet: sheetIdx, cols: cols, rows: rows, block: blockSize(cols, rows, g),
        sides: [{ side: 'face', cells: fc }, { side: 'back', cells: bc }], depth: depth });
    }

    var sigs = [], planWarn = [], i;
    if (style === 'saddle') {
      var ns = padded / 4;
      for (var k = 1; k <= ns; k++) pushSheet('ورقة ' + k, 1, k, saddlePattern(padded, k, dir), k - 1, 0);
      sigs = [padded];
    } else if (style === 'flat') {
      var rep = repeatLayout(o, tw, th, bleed, sheetW, sheetH, grip, warnings, interiorStart);
      sheets = rep; sigs = [padded];
    } else if (style === 'cutstack') {
      var perSide = Math.max(2, int(o.cutStackUp, 2)), leaves = Math.ceil(padded / 2), S = Math.ceil(leaves / perSide);
      for (var s = 0; s < S; s++) {
        var fc = [], bc = [];
        for (var j = 0; j < perSide; j++) {
          var leaf = j * S + s, pf = 2 * leaf + 1, pb = 2 * leaf + 2, x = j * (cw + gx);
          fc.push({ local: pf, rot: 0, col: j, row: 0, x: x, y: 0, w: cw, h: ch });
          bc.push({ local: pb, rot: 0, col: perSide - 1 - j, row: 0, x: (perSide - 1 - j) * (cw + gx), y: 0, w: cw, h: ch });
        }
        finishCells(fc, 0, 0); finishCells(bc, 0, 0);
        sheets.push({ name: 'ورقة ' + (s + 1) + ' من ' + S, sig: 1, sheet: s + 1, cols: perSide, rows: 1,
          block: { w: perSide * cw + (perSide - 1) * gx, h: ch },
          sides: [{ side: 'face', cells: fc }, { side: 'back', cells: bc }], depth: 0, noSpread: true });
      }
      sigs = [padded];
    } else {
      var plan = planSignatures(padded, { sizes: o.sigSizes, maxSize: int(o.maxSigSize, 16) });
      sigs = plan.sizes; planWarn = plan.warnings;
      var off = 0;
      for (i = 0; i < sigs.length; i++) {
        pushSheet('ملزمة ' + (i + 1) + ' (' + sigs[i] + ')', i + 1, 1, signaturePattern(sigs[i], dir), 0, off);
        off += sigs[i];
      }
      if (style === 'comego') {
        sheets.forEach(function (sh) {
          sh.sides.forEach(function (sd) {
            var W2 = sh.block.w * 2 + gx;
            var dup = sd.cells.map(function (c) {
              var d = clone(c); d.copyOf = true;
              d.x = W2 - (c.x + c.w); d.y = sh.block.h - (c.y + c.h);
              d.rot = (c.rot + 180) % 360; d.spine = spineSide(c.page, dir, d.rot);
              d.col = c.col + sh.cols; return d;
            });
            // the copy sits on the right: shift cells that were placed relative to left origin
            sd.cells = sd.cells.concat(dup);
          });
          sh.block = { w: sh.block.w * 2 + gx, h: sh.block.h };
          sh.comego = true;
        });
      }
    }

    if (style !== 'flat') {
      sheets.forEach(function (sh) {
        if (sh.cover) return;
        if (workStyle === 'workturn') {
          var f = sh.sides[0], b = sh.sides[1], shift = sh.block.w + gx;
          b.cells.forEach(function (c) { c.x += shift; });
          sh.sides = [{ side: 'plate', cells: f.cells.concat(b.cells) }];
          sh.block = { w: sh.block.w * 2 + gx, h: sh.block.h }; sh.turn = true;
        } else if (workStyle === 'single') {
          sh.sides = [sh.sides[0]];
        }
      });
    }

    var coverInfo = null, pressCount = sheets.length;
    if (o.cover && o.cover.enabled) {
      coverInfo = buildCover(o, tw, th, dir, first, last, coverPages, padded, coverWhere);
      var sp = coverInfo.spine, cc = [], cs2 = [];
      function cell(pg, x, side) { return { local: 0, rot: 0, col: 0, row: 0, x: x, y: 0, w: tw, h: th, page: pg, srcPage: pg, blank: pg == null, spine: null, creepDx: 0, cover: true }; }
      var xs = [0, tw + sp];
      [['face', coverInfo.face], ['back', coverInfo.back]].forEach(function (pair) {
        var arr = [];
        if (pair[1][0] != null) arr.push(cell(pair[1][0], xs[0]));
        if (pair[1][2] != null) arr.push(cell(pair[1][2], xs[1]));
        if (pair[0] === 'face') cc = arr; else cs2 = arr;
      });
      sheets.push({ name: 'غلاف', sig: 0, sheet: 1, cols: 2, rows: 1, block: { w: 2 * tw + sp, h: th }, cover: true, spineW: sp,
        sides: [{ side: 'face', cells: cc }, { side: 'back', cells: cs2 }], depth: 0, noSpread: true });
    }

    var cropLen = num(o.cropLen, 5), cropOff = bleed + num(o.cropGap, 1.5);
    var marksOpt = o.marks || { crop: true, fold: true, collation: true, registration: true, center: true, slug: true };
    var usableH = sheetH - grip, usedArea = 0, areaSides = 0;
    sheets.forEach(function (sh) {
      var bw = sh.block.w, bh = sh.block.h, margin = cropOff + cropLen;
      sh.fits = !(bw + 2 * margin > sheetW || bh + 2 * margin > usableH);
      if (!sh.fits) warnings.push('"' + sh.name + '" مش داخلة في الفرخ ' + sheetW + 'x' + sheetH + ' (محتاجة ' + r1(bw + 2 * margin) + 'x' + r1(bh + 2 * margin) + ' بعد علامات القص ومن غير البنسة)');
      sh.ox = (sheetW - bw) / 2; sh.oy = grip + (usableH - bh) / 2;
      sh.sides.forEach(function (sd) {
        areaSides++;
        sd.cells.forEach(function (c) {
          c.ax = sh.ox + c.x; c.ay = sh.oy + c.y;
          var tx = c.ax;
          if (spineTrim && c.spine === 'L') tx = c.ax + spineTrim;
          c.trim = { x: tx + (c.creepDx || 0), y: c.ay, w: tw, h: th };
          c.clip = { x: c.trim.x - bleed, y: c.trim.y - bleed, w: tw + 2 * bleed, h: th + 2 * bleed };
          if (spineTrim && c.spine) {
            if (c.spine === 'L') { c.clip.x -= spineTrim; c.clip.w += spineTrim; } else { c.clip.w += spineTrim; }
          }
          usedArea += tw * th;
        });
        sd.marks = buildMarks(sh, sd, { sheetW: sheetW, sheetH: sheetH, grip: grip, bleed: bleed, cropLen: cropLen, cropOff: cropOff, opt: marksOpt, nSigs: sigs.length, style: style, slug: o.slug });
      });
    });

    var plateSides = (workStyle === 'sheetwise') ? 2 : 1;
    res.sheets = sheets; res.sheet = { w: sheetW, h: sheetH, gripper: grip };
    var sm = res.summary;
    sm.signatureCountFrac = padded / 16; sm.signatures = sigs; sm.workStyle = workStyle; sm.style = style; sm.pressSheets = pressCount;
    sm.platesPerColour = pressCount * plateSides; sm.passes = (workStyle === 'single') ? 1 : 2;
    sm.cellsPerSheetSide = pressCount ? sheets[0].sides[0].cells.length : 0;
    sm.usedPercent = areaSides ? Math.round(1000 * usedArea / (sheetW * sheetH * areaSides)) / 10 : 0;
    sm.spineTrim = spineTrim;
    warnings.push.apply(warnings, planWarn);
    res.cover = coverInfo;
    return res;
  }

  function repeatLayout(o, tw, th, bleed, sheetW, sheetH, grip, warnings, firstSrc) {
    var gx = (o.gutterX === '' || o.gutterX == null) ? 2 * bleed : num(o.gutterX, 2 * bleed);
    var gy = (o.gutterY === '' || o.gutterY == null) ? 2 * bleed : num(o.gutterY, 2 * bleed);
    var usableH = sheetH - grip, m = num(o.cropLen, 5) + bleed + num(o.cropGap, 1.5);
    var cols = int(o.repCols, 0), rows = int(o.repRows, 0), auto = 0;
    if (!cols || !rows) {
      cols = Math.max(1, Math.floor((sheetW - 2 * m + gx) / (tw + gx)));
      rows = Math.max(1, Math.floor((usableH - 2 * m + gy) / (th + gy)));
      auto = 1;
    }
    var bw = cols * tw + (cols - 1) * gx, bh = rows * th + (rows - 1) * gy, fc = [], bc = [];
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var y = r * (th + gy);
      fc.push({ local: 1, rot: 0, col: c, row: r, x: c * (tw + gx), y: y, w: tw, h: th, page: 1, srcPage: firstSrc, spine: null, blank: false, creepDx: 0 });
      bc.push({ local: 2, rot: 0, col: cols - 1 - c, row: r, x: (cols - 1 - c) * (tw + gx), y: y, w: tw, h: th, page: 2, srcPage: firstSrc + 1, spine: null, blank: false, creepDx: 0 });
    }
    var sd = [{ side: 'face', cells: fc }];
    if (int(o.lastPage, firstSrc) > firstSrc && (o.workStyle || 'sheetwise') === 'sheetwise') sd.push({ side: 'back', cells: bc });
    if (bw + 2 * m > sheetW || bh + 2 * m > usableH) warnings.push('التكرار مش داخل في الفرخ');
    return [{ name: 'تكرار ' + cols + 'x' + rows, sig: 1, sheet: 1, cols: cols, rows: rows, block: { w: bw, h: bh }, sides: sd, depth: 0, repeat: true, auto: auto }];
  }

  function buildMarks(sh, sd, k) {
    var out = [], o = k.opt || {}, cells = sd.cells;
    function line(x1, y1, x2, y2, kind) { out.push({ t: 'line', x1: r1(x1), y1: r1(y1), x2: r1(x2), y2: r1(y2), kind: kind }); }
    function inside(px, py, self) {
      for (var i = 0; i < cells.length; i++) {
        var c = cells[i]; if (c === self) continue; var cl = c.clip;
        if (px > cl.x + 0.01 && px < cl.x + cl.w - 0.01 && py > cl.y + 0.01 && py < cl.y + cl.h - 0.01) return true;
      }
      return false;
    }
    var bx = sh.ox, by = sh.oy, bw = sh.block.w, bh = sh.block.h;
    if (o.crop !== false) {
      cells.forEach(function (c) {
        var t = c.trim, off = k.cropOff, len = k.cropLen;
        [t.x, t.x + t.w].forEach(function (x, xi) {
          [t.y, t.y + t.h].forEach(function (y, yi) {
            var sx = xi === 0 ? -1 : 1, sy = yi === 0 ? -1 : 1;
            var hx1 = x + sx * off, hx2 = x + sx * (off + len);
            if (!inside(hx2, y, c) && !inside((hx1 + hx2) / 2, y, c)) line(hx1, y, hx2, y, 'crop');
            var vy1 = y + sy * off, vy2 = y + sy * (off + len);
            if (!inside(x, vy2, c) && !inside(x, (vy1 + vy2) / 2, c)) line(x, vy1, x, vy2, 'crop');
          });
        });
      });
    }
    if (o.fold !== false && !sh.repeat && !sh.noSpread) {
      cells.forEach(function (c) {
        if (c.row === sh.rows - 1 && (c.col % 2) === 1 && !c.copyOf) {
          line(c.ax, by + bh + k.cropOff, c.ax, by + bh + k.cropOff + k.cropLen, 'fold');
          line(c.ax, by - k.cropOff, c.ax, by - k.cropOff - k.cropLen, 'fold');
        }
      });
      if (sh.rows > 1) {
        var ch = cells[0].h, gy = (bh - sh.rows * ch) / (sh.rows - 1);
        for (var r = 1; r < sh.rows; r++) {
          var fy = by + r * ch + (r - 1) * gy + gy / 2;
          line(bx - k.cropOff, fy, bx - k.cropOff - k.cropLen, fy, 'fold');
          line(bx + bw + k.cropOff, fy, bx + bw + k.cropOff + k.cropLen, fy, 'fold');
        }
      }
    }
    if (o.center !== false) {
      var cx = k.sheetW / 2, cyy = k.grip + (k.sheetH - k.grip) / 2;
      line(cx, k.grip + 1, cx, k.grip + 8, 'center'); line(cx, k.sheetH - 1, cx, k.sheetH - 8, 'center');
      line(1, cyy, 8, cyy, 'center'); line(k.sheetW - 1, cyy, k.sheetW - 8, cyy, 'center');
    }
    if (o.registration !== false) {
      [by - k.cropOff - k.cropLen - 4, by + bh + k.cropOff + k.cropLen + 4].forEach(function (y) {
        if (y > k.grip + 1 && y < k.sheetH - 1) out.push({ t: 'reg', x: r1(k.sheetW / 2), y: r1(y), r: 2.5 });
      });
    }
    if (o.collation !== false && !sh.repeat && k.nSigs > 1 && k.style === 'perfect') {
      var c0 = cells.filter(function (c) { return c.row === 0 && (c.col % 2) === 1; })[0];
      if (c0) out.push({ t: 'rect', x: r1(c0.ax - 0.5), y: r1(by - k.cropOff - 5 - ((sh.sig - 1) % Math.max(1, k.nSigs)) * 4), w: 1, h: 3, kind: 'collation' });
    }
    if (o.slug !== false) {
      out.push({ t: 'text', x: r1(bx), y: r1(Math.min(k.sheetH - 4, by + bh + k.cropOff + k.cropLen + 3)),
        s: (k.slug || 'FV') + ' | ' + sh.name + ' | ' + (sd.side === 'face' ? 'وش' : (sd.side === 'back' ? 'ضهر' : 'زنكة')), size: 6 });
    }
    return out;
  }

  function buildCover(o, tw, th, dir, first, rangeLast, cp, interiorPadded, where) {
    var spine = num(o.cover.spine, 0);
    if (o.cover.autoSpine) spine = r1((interiorPadded / 2) * num(o.cover.paperCaliper, 0.1));
    var last = (where === 'start') ? first + cp - 1 : rangeLast, inF = cp === 4 ? first + 1 : null, inB = cp === 4 ? last - 1 : null, face, back;
    if (dir === 'E') { face = [last, 'spine', first]; back = [inF, 'spine', inB]; }
    else { face = [first, 'spine', last]; back = [inB, 'spine', inF]; }
    return { width: r1(2 * tw + spine), height: th, spine: spine, face: face, back: back };
  }

  return { impose: impose, FOLD: FOLD, signaturePattern: signaturePattern, saddlePattern: saddlePattern, planSignatures: planSignatures, autoSizes: autoSizes };
});
