/* FV Imposition Studio - sheet preview renderer (canvas 2D, ES5). Original code. */
var FVPreview = (function () {
  'use strict';

  function arrow(ctx, x1, y1, x2, y2, head) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    var a = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(a - 0.45), y2 - head * Math.sin(a - 0.45));
    ctx.lineTo(x2 - head * Math.cos(a + 0.45), y2 - head * Math.sin(a + 0.45));
    ctx.closePath(); ctx.fill();
  }

  /* draw(canvas, res, sheetIndex, sideIndex) */
  function draw(cv, res, si, di, zoom) {
    var ctx = cv.getContext('2d');
    var sh = res.sheets[si]; if (!sh) { ctx.clearRect(0, 0, cv.width, cv.height); return; }
    var sd = sh.sides[Math.min(di, sh.sides.length - 1)];
    var SW = res.sheet.w, SH = res.sheet.h;
    var pad = 24, pv = cv.parentNode, bar = document.getElementById('pvbar');
    var maxW = pv.clientWidth - 24, maxH = Math.max(300, pv.clientHeight - (bar ? bar.offsetHeight : 0) - 24);
    // view window in mm: whole sheet, or just the imposed block with its marks
    var vx0 = 0, vy0 = 0, vw = SW, vh = SH;
    if (zoom) { var m = 22; vx0 = Math.max(0, sh.ox - m); vy0 = Math.max(0, sh.oy - m); vw = Math.min(SW - vx0, sh.block.w + 2 * m); vh = Math.min(SH - vy0, sh.block.h + 2 * m); }
    var k = Math.min((maxW - 2 * pad) / vw, (maxH - 2 * pad) / vh);
    if (!(k > 0)) k = 0.5;
    cv.width = Math.round(vw * k + 2 * pad); cv.height = Math.round(vh * k + 2 * pad);
    function X(x) { return pad + (x - vx0) * k; }
    function Y(y) { return pad + (vy0 + vh - y) * k; }
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#e9ecef'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.save(); ctx.beginPath(); ctx.rect(pad, pad, vw * k, vh * k); ctx.clip();
    ctx.fillStyle = '#fff'; ctx.fillRect(X(0), Y(SH), SW * k, SH * k);
    ctx.strokeStyle = '#222'; ctx.lineWidth = 1.2; ctx.strokeRect(X(0), Y(SH), SW * k, SH * k);
    // gripper strip
    var g = res.sheet.gripper;
    ctx.fillStyle = '#d7dbe0'; ctx.fillRect(X(0), Y(g), SW * k, g * k);
    ctx.strokeStyle = '#8a93a0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(0), Y(g)); ctx.lineTo(X(SW), Y(g)); ctx.stroke();
    ctx.fillStyle = '#4a525c'; ctx.font = 'bold 11px Tahoma, Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('البنسة ' + g + ' مم (جهة الاتجاه)', X(SW / 2), Y(g / 2));
    // feed arrow
    ctx.strokeStyle = '#c0392b'; ctx.fillStyle = '#c0392b'; ctx.lineWidth = 2;
    arrow(ctx, X(SW - 14), Y(g + 2), X(SW - 14), Y(g + 70), 9);
    ctx.save(); ctx.translate(X(SW - 24), Y(g + 36)); ctx.rotate(-Math.PI / 2); ctx.fillStyle = '#c0392b'; ctx.font = '10px Tahoma'; ctx.fillText('اتجاه التغذية', 0, 0); ctx.restore();

    // spine strip for cover
    if (sh.cover && sh.spineW > 0) {
      var tw0 = sd.cells.length ? sd.cells[0].trim.w : 0;
      ctx.fillStyle = 'rgba(120,130,140,0.35)'; ctx.fillRect(X(sh.ox + tw0), Y(sh.oy + sh.block.h), sh.spineW * k, sh.block.h * k);
      ctx.save(); ctx.translate(X(sh.ox + tw0 + sh.spineW / 2), Y(sh.oy + sh.block.h / 2)); ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#333'; ctx.font = '11px Tahoma'; ctx.textAlign = 'center'; ctx.fillText('كعب ' + sh.spineW + ' مم', 0, 0); ctx.restore();
    }

    // cells
    sd.cells.forEach(function (c) {
      var cl = c.clip, tr = c.trim;
      // bleed rect
      ctx.setLineDash([3, 3]); ctx.strokeStyle = '#6aa9e0'; ctx.lineWidth = 1;
      ctx.strokeRect(X(cl.x), Y(cl.y + cl.h), cl.w * k, cl.h * k); ctx.setLineDash([]);
      // trim rect
      ctx.fillStyle = c.blank ? '#f1f1f1' : 'rgba(255,244,214,0.75)';
      ctx.fillRect(X(tr.x), Y(tr.y + tr.h), tr.w * k, tr.h * k);
      ctx.strokeStyle = '#222'; ctx.lineWidth = 1.3; ctx.strokeRect(X(tr.x), Y(tr.y + tr.h), tr.w * k, tr.h * k);
      // spine edge (thick) and glue-trim strip
      if (c.spine) {
        ctx.strokeStyle = '#1e8e3e'; ctx.lineWidth = 3; ctx.beginPath();
        if (c.spine === 'L') { ctx.moveTo(X(tr.x), Y(tr.y)); ctx.lineTo(X(tr.x), Y(tr.y + tr.h)); }
        else { ctx.moveTo(X(tr.x + tr.w), Y(tr.y)); ctx.lineTo(X(tr.x + tr.w), Y(tr.y + tr.h)); }
        ctx.stroke();
      }
      // page number (rotated with the cell)
      var cx = X(tr.x + tr.w / 2), cy = Y(tr.y + tr.h / 2);
      ctx.save(); ctx.translate(cx, cy); if (c.rot === 180) ctx.rotate(Math.PI);
      var fs = Math.max(10, Math.min(tr.w * k * 0.55, tr.h * k * 0.35, 64));
      ctx.fillStyle = c.blank ? '#9aa0a6' : '#1a3f8f'; ctx.font = 'bold ' + Math.round(fs) + 'px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(c.blank ? (c.cover ? '' : String(c.page)) : String(c.cover ? 'غلاف ' + c.page : c.page), 0, 0);
      if (!c.blank && !c.cover && (c.page === 6 || c.page === 9 || c.page % 10 === 6 || c.page % 10 === 9)) { var uw = ctx.measureText(String(c.page)).width / 2; ctx.fillRect(-uw, fs * 0.5, uw * 2, Math.max(1.5, fs * 0.06)); }
      if (c.blank) { ctx.font = Math.round(fs * 0.3) + 'px Tahoma'; ctx.fillText('فاضي', 0, fs * 0.7); }
      if (c.srcPage && !c.cover && c.srcPage !== c.page) { ctx.font = Math.round(Math.max(8, fs * 0.28)) + 'px Arial'; ctx.fillStyle = '#6b7280'; ctx.fillText('PDF ' + c.srcPage, 0, fs * 0.75); }
      // head marker (triangle at the head of the page)
      var hh = tr.h * k / 2 - 4, tw = Math.min(10, tr.w * k * 0.1);
      ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(0, -hh); ctx.lineTo(-tw, -hh + tw * 1.6); ctx.lineTo(tw, -hh + tw * 1.6); ctx.closePath(); ctx.fill();
      ctx.restore();
    });

    // marks
    (sd.marks || []).forEach(function (m) {
      if (m.t === 'line') {
        ctx.strokeStyle = m.kind === 'fold' ? '#d35400' : '#000'; ctx.lineWidth = m.kind === 'fold' ? 1.4 : 0.9;
        ctx.setLineDash(m.kind === 'fold' ? [4, 3] : []);
        ctx.beginPath(); ctx.moveTo(X(m.x1), Y(m.y1)); ctx.lineTo(X(m.x2), Y(m.y2)); ctx.stroke(); ctx.setLineDash([]);
        if (m.kind === 'fold') { // small arrow pointing toward the fold line
          ctx.fillStyle = '#d35400'; ctx.strokeStyle = '#d35400'; ctx.lineWidth = 1;
          var dx = m.x2 - m.x1, dy = m.y2 - m.y1, L = Math.sqrt(dx * dx + dy * dy) || 1;
          var nx = -dy / L, ny = dx / L; // normal
          arrow(ctx, X(m.x1 + nx * 7), Y(m.y1 + ny * 7), X(m.x1 + nx * 1.5), Y(m.y1 + ny * 1.5), 5);
          arrow(ctx, X(m.x1 - nx * 7), Y(m.y1 - ny * 7), X(m.x1 - nx * 1.5), Y(m.y1 - ny * 1.5), 5);
        }
      } else if (m.t === 'reg') {
        ctx.strokeStyle = '#000'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(X(m.x), Y(m.y), m.r * k, 0, 6.2832); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(X(m.x - m.r * 1.6), Y(m.y)); ctx.lineTo(X(m.x + m.r * 1.6), Y(m.y)); ctx.moveTo(X(m.x), Y(m.y - m.r * 1.6)); ctx.lineTo(X(m.x), Y(m.y + m.r * 1.6)); ctx.stroke();
      } else if (m.t === 'rect') {
        ctx.fillStyle = '#000'; ctx.fillRect(X(m.x), Y(m.y + m.h), m.w * k, m.h * k);
      } else if (m.t === 'text') {
        ctx.fillStyle = '#333'; ctx.font = '10px Tahoma, Arial'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(m.s, X(m.x), Y(m.y));
      }
    });
    ctx.restore();
  }

  return { draw: draw };
})();
