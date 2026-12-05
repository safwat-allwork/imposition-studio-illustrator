/* FV Imposition Studio - panel UI (ES5). Original code. */
(function () {
  'use strict';
  var csInterface = null;
  try { if (typeof CSInterface !== 'undefined' && window.__adobe_cep__) csInterface = new CSInterface(); } catch (e) { csInterface = null; }

  var SHEETS = [
    ['35x52 (ماكينة الطباعة)', 350, 520], ['50x70', 500, 700], ['70x100', 700, 1000],
    ['66x88 (جاير)', 660, 880], ['88x66 (جاير مقلوب)', 880, 660], ['61x86', 610, 860], ['مخصص', 0, 0]
  ];

  var TABS = [['job', 'الشغل'], ['sheet', 'الفرخ والمقاسات'], ['sig', 'الملازم'], ['marks', 'العلامات']];

  // type: n number, t text, s select, c checkbox
  var FIELDS = {
    job: [
      ['sub', 'الملف والصفحات'],
      { id: 'machine', l: 'الماكينة', t: 't', def: 'Heidelberg GTO 52', wide: 1 },
      { id: 'pdfName', l: 'ملف الشغل (PDF)', t: 'file' },
      { id: 'pageCount', l: 'عدد صفحات الـPDF', t: 'n', def: 64, note: 'بيتقرا من الملف لو أمكن. لو غلط اكتبه بإيدك.' },
      { id: 'firstPage', l: 'أول صفحة', t: 'n', def: 1 },
      { id: 'lastPage', l: 'آخر صفحة', t: 'n', def: 64, note: 'حدد جزء من الملف بس: من أول صفحة لآخر صفحة.' },
      ['sub', 'اتجاه الكتاب والتجليد'],
      { id: 'direction', l: 'الاتجاه', t: 's', def: 'E', opts: [['E', 'E إنجليزي (الغلاف يمين، الصفحة 1 على اليمين)'], ['A', 'A عربي (الصفحة 1 على الشمال)']] },
      { id: 'binding', l: 'طريقة التجليد', t: 's', def: 'glue', opts: [['glue', 'غراء (الكعب بيتقص)'], ['sewn', 'خياطة (من غير قص كعب)'], ['saddle', 'دبوس (ورق متداخل)']] },
      { id: 'spineTrim', l: 'قص الكعب (مم لكل صفحة)', t: 'n', def: 3, step: 0.5, note: 'قيمة مؤقتة 3 مم لحد ما تحدد المعتاد عندك. بتتحسب للغراء بس.' },
      { id: 'style', l: 'نظام التوضيب', t: 's', def: 'perfect', opts: [['perfect', 'ملازم (تتابع)'], ['saddle', 'دبوس (ورق متداخل)'], ['comego', 'روحة وجاية'], ['cutstack', 'قص وتجميع'], ['flat', 'فلات: تكرار صفحة (كروت)']] },
      ['sub', 'الغلاف'],
      { id: 'coverOn', l: 'فيه غلاف', t: 'c', def: false },
      { id: 'coverPages', l: 'صفحات الغلاف', t: 's', def: '4', opts: [['4', '4 (وش وضهر + داخل)'], ['2', '2 (وش وضهر بس)']] },
      { id: 'coverWhere', l: 'مكان الغلاف في الـPDF', t: 's', def: 'ends', opts: [['ends', 'أول صفحتين + آخر صفحتين'], ['start', 'أول صفحات الملف']] },
      { id: 'coverSpine', l: 'سمك الكعب (مم)', t: 'n', def: 5, step: 0.5 },
      { id: 'autoSpine', l: 'احسب الكعب من سمك الورقة', t: 'c', def: false },
      { id: 'caliper', l: 'سمك الورقة (مم)', t: 'n', def: 0.1, step: 0.01 }
    ],
    sheet: [
      ['sub', 'الفرخ'],
      { id: 'sheetPreset', l: 'مقاس الفرخ', t: 'sheet' },
      { id: 'sheetW', l: 'عرض الفرخ (مم)', t: 'n', def: 700 },
      { id: 'sheetH', l: 'طول الفرخ (مم)', t: 'n', def: 1000 },
      { id: 'gripper', l: 'البنسة (مم)', t: 'n', def: 10, note: 'من تحت. 10 مم زي الهايدلبرج عندك.' },
      { id: 'workStyle', l: 'نوع الطباعة', t: 's', def: 'sheetwise', opts: [['sheetwise', 'وش وضهر بزنكات منفصلة'], ['workturn', 'قلب (زنكة واحدة)'], ['single', 'وش بس']] },
      ['sub', 'الصفحة'],
      { id: 'trimW', l: 'عرض الصفحة بعد القص', t: 'n', def: 148 },
      { id: 'trimH', l: 'طول الصفحة بعد القص', t: 'n', def: 210 },
      { id: 'bleed', l: 'البليد (مم)', t: 'n', def: 3, step: 0.5 },
      { id: 'beforeInfo', l: 'قبل القص (محسوب)', t: 'info' },
      { id: 'gutterX', l: 'مسافة بين الصفحات أفقي', t: 'n', def: '', note: 'سيبها فاضية = تلقائي (ضعف البليد).' },
      { id: 'gutterY', l: 'مسافة بين الصفحات رأسي', t: 'n', def: '' }
    ],
    sig: [
      ['sub', 'الملازم'],
      { id: 'sigSizes', l: 'أحجام الملازم', t: 't', def: '', note: 'مثال: 16,16,16,8,4. فاضي = تلقائي. 12 بتتقسم 8+4 و32 بتتقسم 16+16.' },
      { id: 'maxSigSize', l: 'أكبر ملزمة تلقائي', t: 's', def: '16', opts: [['16', '16'], ['8', '8'], ['4', '4']] },
      { id: 'cutStackUp', l: 'قص وتجميع: صفحات على الفرخ', t: 'n', def: 2 },
      ['sub', 'تكرار الصفحة (فلات)'],
      { id: 'repCols', l: 'أعمدة (صفر = تلقائي)', t: 'n', def: 0 },
      { id: 'repRows', l: 'صفوف (صفر = تلقائي)', t: 'n', def: 0 },
      ['sub', 'تعويض التجليد (creep)'],
      { id: 'creepOn', l: 'تشغيل', t: 'c', def: false },
      { id: 'creepPer', l: 'إزاحة لكل ورقة (مم)', t: 'n', def: 0.1, step: 0.05, note: 'الورقة الخارجية صفر، الداخلية بتتحرك ناحية الكعب. للدبوس.' }
    ],
    marks: [
      ['sub', 'العلامات'],
      { id: 'mCrop', l: 'علامات القص', t: 'c', def: true },
      { id: 'mFold', l: 'علامات الطي (مع أسهم)', t: 'c', def: true },
      { id: 'mColl', l: 'علامة تجميع الملازم', t: 'c', def: true },
      { id: 'mReg', l: 'علامات التسجيل', t: 'c', def: true },
      { id: 'mCenter', l: 'علامات المنتصف', t: 'c', def: true },
      { id: 'mSlug', l: 'سطر اسم الشغل', t: 'c', def: true },
      { id: 'slugText', l: 'اسم الشغل', t: 't', def: 'FV', wide: 1 },
      { id: 'cropLen', l: 'طول علامة القص (مم)', t: 'n', def: 5 },
      { id: 'cropGap', l: 'بُعد العلامة عن البليد (مم)', t: 'n', def: 1.5, step: 0.5 }
    ]
  };

  var S = { tab: 'job', zoom: false, sheetIdx: 0, sideIdx: 0, pdfPath: '', pdfInfo: null, res: null, v: {} };

  function el(id) { return document.getElementById(id); }
  function status(msg, cls) { var s = el('status'); s.className = cls || ''; s.textContent = msg; }

  function defaults() {
    var d = {}; Object.keys(FIELDS).forEach(function (t) { FIELDS[t].forEach(function (f) { if (f.id) d[f.id] = f.def; }); });
    d.sheetPreset = '2'; return d;
  }
  function load() {
    S.v = defaults();
    try { var raw = window.localStorage.getItem('fvimp.v1'); if (raw) { var o = JSON.parse(raw); for (var k in o) if (S.v.hasOwnProperty(k)) S.v[k] = o[k]; } } catch (e) { }
  }
  function persist() { try { window.localStorage.setItem('fvimp.v1', JSON.stringify(S.v)); } catch (e) { } }

  /* ---------- build UI ---------- */
  function buildTabs() {
    var t = el('tabs'); t.innerHTML = '';
    TABS.forEach(function (tb) {
      var d = document.createElement('div'); d.className = 'tab' + (S.tab === tb[0] ? ' on' : ''); d.textContent = tb[1];
      d.onclick = function () { S.tab = tb[0]; buildTabs(); showPane(); };
      t.appendChild(d);
    });
  }
  function showPane() { TABS.forEach(function (tb) { el('p-' + tb[0]).className = 'pane' + (S.tab === tb[0] ? ' on' : ''); }); }

  function buildPane(name) {
    var p = el('p-' + name); p.innerHTML = '';
    FIELDS[name].forEach(function (f) {
      if (f instanceof Array) { var h = document.createElement('div'); h.className = 'sub'; h.textContent = f[1]; p.appendChild(h); return; }
      var row = document.createElement('div'); row.className = 'row';
      var lab = document.createElement('label'); lab.textContent = f.l; row.appendChild(lab);
      var inp;
      if (f.t === 'file') {
        inp = document.createElement('span'); inp.id = 'f-pdfName'; inp.style.color = '#8cc0f2'; inp.textContent = S.pdfPath ? shortName(S.pdfPath) : 'لسه مختارتش ملف';
        row.appendChild(inp);
        var b = document.createElement('button'); b.className = 'ghost'; b.textContent = 'اختار PDF'; b.onclick = pickPDF; row.appendChild(b);
        var b2 = document.createElement('button'); b2.className = 'ghost'; b2.textContent = 'خد المقاس من الملف'; b2.onclick = takeSize; row.appendChild(b2);
      } else if (f.t === 'info') {
        inp = document.createElement('span'); inp.id = 'f-beforeInfo'; row.appendChild(inp);
      } else if (f.t === 'sheet') {
        inp = document.createElement('select'); inp.id = 'f-' + f.id;
        SHEETS.forEach(function (s, i) { var o = document.createElement('option'); o.value = String(i); o.textContent = s[0]; inp.appendChild(o); });
        inp.value = String(S.v.sheetPreset);
        inp.onchange = function () {
          S.v.sheetPreset = inp.value; var s = SHEETS[parseInt(inp.value, 10)];
          if (s[1]) { S.v.sheetW = s[1]; S.v.sheetH = s[2]; el('f-sheetW').value = s[1]; el('f-sheetH').value = s[2]; }
          changed();
        };
        row.appendChild(inp);
      } else if (f.t === 's') {
        inp = document.createElement('select'); inp.id = 'f-' + f.id;
        f.opts.forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; inp.appendChild(op); });
        inp.value = String(S.v[f.id]); inp.onchange = function () { S.v[f.id] = inp.value; changed(); }; row.appendChild(inp);
      } else if (f.t === 'c') {
        inp = document.createElement('input'); inp.type = 'checkbox'; inp.id = 'f-' + f.id; inp.checked = !!S.v[f.id];
        inp.onchange = function () { S.v[f.id] = inp.checked; changed(); }; row.appendChild(inp);
      } else {
        inp = document.createElement('input'); inp.type = f.t === 'n' ? 'number' : 'text'; inp.id = 'f-' + f.id;
        if (f.step) inp.step = String(f.step); else if (f.t === 'n') inp.step = 'any';
        if (f.wide) inp.className = 'wide';
        inp.value = S.v[f.id] === undefined ? '' : S.v[f.id];
        inp.oninput = function () { S.v[f.id] = (f.t === 'n') ? (inp.value === '' ? '' : parseFloat(inp.value)) : inp.value; changed(); };
        row.appendChild(inp);
      }
      if (f.note) { var n = document.createElement('span'); n.className = 'note'; n.textContent = f.note; row.appendChild(n); }
      p.appendChild(row);
    });
  }

  function shortName(p) { var i = Math.max(p.lastIndexOf('\\'), p.lastIndexOf('/')); return p.substr(i + 1); }

  /* ---------- options and plan ---------- */
  function num(v, d) { v = parseFloat(v); return isFinite(v) ? v : d; }

  function options() {
    var v = S.v;
    var sizes = String(v.sigSizes || '').split(/[,\s،]+/).map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x > 0; });
    return {
      direction: v.direction, binding: v.binding, style: (v.binding === 'saddle') ? 'saddle' : v.style, workStyle: v.workStyle,
      trimW: num(v.trimW, 148), trimH: num(v.trimH, 210), bleed: num(v.bleed, 3), spineTrim: num(v.spineTrim, 3),
      sheetW: num(v.sheetW, 700), sheetH: num(v.sheetH, 1000), gripper: num(v.gripper, 10),
      gutterX: v.gutterX, gutterY: v.gutterY,
      pageCount: num(v.pageCount, 0), firstPage: num(v.firstPage, 1), lastPage: num(v.lastPage, num(v.pageCount, 0)),
      cover: { enabled: !!v.coverOn, pages: parseInt(v.coverPages, 10), where: v.coverWhere, spine: num(v.coverSpine, 0), autoSpine: !!v.autoSpine, paperCaliper: num(v.caliper, 0.1) },
      sigSizes: sizes, maxSigSize: parseInt(v.maxSigSize, 10), cutStackUp: num(v.cutStackUp, 2),
      repCols: num(v.repCols, 0), repRows: num(v.repRows, 0),
      creep: { on: !!v.creepOn, perSheet: num(v.creepPer, 0.1) },
      marks: { crop: !!v.mCrop, fold: !!v.mFold, collation: !!v.mColl, registration: !!v.mReg, center: !!v.mCenter, slug: !!v.mSlug },
      cropLen: num(v.cropLen, 5), cropGap: num(v.cropGap, 1.5), slug: v.slugText
    };
  }

  var STYLE_AR = { perfect: 'ملازم', saddle: 'دبوس', comego: 'روحة وجاية', cutstack: 'قص وتجميع', flat: 'فلات (تكرار)' };
  var WORK_AR = { sheetwise: 'وش وضهر', workturn: 'قلب', single: 'وش بس' };

  function recompute() {
    var o = options(), bi = el('f-beforeInfo');
    if (bi) { bi.textContent = (o.trimW + 2 * o.bleed) + ' × ' + (o.trimH + 2 * o.bleed) + ' مم (الصفحة + البليد)'; }
    try { S.res = FVImp.impose(o); } catch (e) { S.res = null; status('خطأ في الحساب: ' + e.message, 'bad'); return; }
    var res = S.res, nSheets = res.sheets.length;
    if (S.sheetIdx >= nSheets) S.sheetIdx = Math.max(0, nSheets - 1);
    var sh = res.sheets[S.sheetIdx];
    if (sh && S.sideIdx >= sh.sides.length) S.sideIdx = 0;
    renderBar(); FVPreview.draw(el('cv'), res, S.sheetIdx, S.sideIdx, S.zoom);
  }

  function renderBar() {
    var res = S.res, bar = el('pvbar'), sm = res.summary, sh = res.sheets[S.sheetIdx];
    var sideName = function (sd) { return sd.side === 'face' ? 'وش' : (sd.side === 'back' ? 'ضهر' : 'زنكة (قلب)'); };
    var html = '<div>';
    html += '<button id="pv-prev">&#9654;</button> <b>' + (sh ? sh.name : '') + '</b> (' + (S.sheetIdx + 1) + ' من ' + res.sheets.length + ') <button id="pv-next">&#9664;</button> &nbsp; ';
    if (sh) sh.sides.forEach(function (sd, i) { html += '<button class="' + (i === S.sideIdx ? '' : 'ghost') + '" data-side="' + i + '">' + sideName(sd) + '</button>'; });
    html += ' <label style="margin-right:10px"><input type="checkbox" id="pv-zoom"' + (S.zoom ? ' checked' : '') + '> قرّب على الشغل</label>';
    html += '</div><div id="sum" style="margin-top:6px"></div>';
    bar.innerHTML = html;
    var lines = [];
    lines.push('النظام: ' + STYLE_AR[sm.style] + ' | الطباعة: ' + WORK_AR[sm.workStyle] + ' | اتجاه: ' + (S.v.direction === 'E' ? 'E' : 'A'));
    lines.push('صفحات في النطاق: ' + sm.totalInRange + (sm.coverPages ? ' (منها غلاف ' + sm.coverPages + ')' : '') + ' | داخلي: ' + sm.interior + ' | بعد الضبط على 4: ' + sm.padded + (sm.blanks ? ' (فاضي ' + sm.blanks + ')' : ''));
    if (sm.style === 'perfect' || sm.style === 'comego') lines.push('ملازم: ' + sm.signatures.join(' + ') + ' | عدد الملازم (على 16): ' + (Math.round(sm.signatureCountFrac * 100) / 100));
    if (sm.style === 'saddle') lines.push('دبوس: ' + (sm.padded / 4) + ' ورقة متداخلة');
    lines.push('أفرخ طباعة: ' + sm.pressSheets + ' | زنكات للون الواحد: ' + sm.platesPerColour + ' | مرات تشغيل: ' + sm.passes + ' | استغلال الفرخ: ' + sm.usedPercent + '%');
    if (res.cover) lines.push('الغلاف: ' + res.cover.width + '×' + res.cover.height + ' مم (كعب ' + res.cover.spine + ' مم)');
    el('sum').textContent = lines.join('\n');
    el('sum').style.whiteSpace = 'pre-wrap';
    if (res.warnings.length) {
      var w = document.createElement('div'); w.className = 'warn'; w.style.whiteSpace = 'pre-wrap'; w.textContent = res.warnings.join('\n'); el('sum').appendChild(w);
    }
    el('pv-zoom').onchange = function () { S.zoom = this.checked; recompute(); };
    el('pv-prev').onclick = function () { if (S.sheetIdx > 0) { S.sheetIdx--; recompute(); } };
    el('pv-next').onclick = function () { if (S.sheetIdx < res.sheets.length - 1) { S.sheetIdx++; recompute(); } };
    var bs = bar.querySelectorAll('button[data-side]');
    for (var i = 0; i < bs.length; i++) bs[i].onclick = function () { S.sideIdx = parseInt(this.getAttribute('data-side'), 10); recompute(); };
  }

  var timer = null;
  function changed() { persist(); clearTimeout(timer); timer = setTimeout(recompute, 60); }

  /* ---------- host calls ---------- */
  function host(script, cb) {
    if (!csInterface) { cb('ERR|مفيش اتصال بالإليستريتور (البانل مفتوح برا الإليستريتور)'); return; }
    var fired = false, t = setTimeout(function () { if (!fired) { fired = true; cb('ERR|timeout'); } }, 600000);
    csInterface.evalScript(script, function (r) { if (fired) return; fired = true; clearTimeout(t); cb(String(r)); });
  }
  function lit(s) { return JSON.stringify(String(s)).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029'); }

  function applyProbe(r) {
    var p = r.split('|');
    if (p[0] !== 'OK') { status(r === 'CANCEL' ? 'اتلغى' : 'تعذر قراءة الملف: ' + r, r === 'CANCEL' ? '' : 'bad'); return; }
    S.pdfPath = p[1]; S.pdfInfo = { count: parseInt(p[2], 10), w: parseFloat(p[3]), h: parseFloat(p[4]), tw: parseFloat(p[5]), th: parseFloat(p[6]) };
    if (S.pdfInfo.count > 0) { S.v.pageCount = S.pdfInfo.count; S.v.lastPage = S.pdfInfo.count; S.v.firstPage = 1; }
    buildPane('job'); buildPane('sheet'); persist();
    var msg = 'الملف: ' + shortName(S.pdfPath) + ' | صفحات: ' + (S.pdfInfo.count || 'مش واضح، اكتبها') + ' | مقاس أول صفحة: ' + S.pdfInfo.w + '×' + S.pdfInfo.h + ' مم';
    if (S.pdfInfo.tw) msg += ' | TrimBox: ' + S.pdfInfo.tw + '×' + S.pdfInfo.th;
    status(msg, 'okc'); recompute();
  }
  function pickPDF() { host('FVI_pickPDF()', applyProbe); }
  function takeSize() {
    var i = S.pdfInfo; if (!i || !i.w) { status('اختار ملف الأول', 'warn'); return; }
    if (i.tw) { S.v.trimW = i.tw; S.v.trimH = i.th; S.v.bleed = Math.max(0, Math.round(((i.w - i.tw) / 2) * 10) / 10); }
    else { S.v.trimW = Math.round((i.w - 2 * num(S.v.bleed, 3)) * 10) / 10; S.v.trimH = Math.round((i.h - 2 * num(S.v.bleed, 3)) * 10) / 10; }
    buildPane('sheet'); persist(); recompute(); status('اتاخد المقاس: بعد القص ' + S.v.trimW + '×' + S.v.trimH + ' والبليد ' + S.v.bleed, 'okc');
  }

  function sendPlan(plan, done) {
    var data = JSON.stringify(plan), i = 0, CH = 6000;
    host('FVI_reset()', function () {
      (function next() {
        if (i >= data.length) { done(); return; }
        var chunk = data.substr(i, CH); i += CH;
        host('FVI_store(' + lit(chunk) + ')', function (r) { if (r.indexOf('ERR') === 0) { status('فشل إرسال الخطة: ' + r, 'bad'); return; } next(); });
      })();
    });
  }

  function build() {
    if (!S.res) return;
    if (!S.pdfPath) { status('اختار ملف PDF الأول.', 'warn'); return; }
    var bad = S.res.sheets.filter(function (s) { return !s.fits; });
    if (bad.length) { status('الأفرخ مش داخلة في الفرخ. صلّح المقاسات الأول (شوف التحذيرات).', 'bad'); return; }
    status('بابعت الخطة للإليستريتور...');
    var plan = { sheet: S.res.sheet, sheets: S.res.sheets, cover: S.res.cover };
    sendPlan(plan, function () {
      status('بيبني المستند... (ممكن ياخد دقيقة)');
      host('FVI_build(' + lit(S.pdfPath) + ')', function (r) {
        if (r.indexOf('OK|') === 0) status('تم: ' + r.substr(3) + '. لو الأرقام مش زي المتوقع ابعتلي الرسالة دي.', r.indexOf('failed=0') > 0 ? 'okc' : 'warn');
        else status('فشل: ' + r, 'bad');
      });
    });
  }
  function exportPdf() { host('FVI_exportPDF()', function (r) { status(r.indexOf('OK|') === 0 ? 'اتحفظ: ' + r.substr(3) : (r === 'CANCEL' ? 'اتلغى' : 'فشل: ' + r), r.indexOf('OK|') === 0 ? 'okc' : 'bad'); }); }
  function ping() {
    host('FVI_ping()', function (r) { status(r.indexOf('OK|') === 0 ? 'الإضافة شايفة Illustrator: ' + r.substr(3) : 'مش شايفة Illustrator: ' + r, r.indexOf('OK|') === 0 ? 'okc' : 'bad'); });
  }
  function saveTpl() {
    var data = JSON.stringify({ app: 'FVImposition', v: S.v });
    host('FVI_reset()', function () { host('FVI_store(' + lit(data) + ')', function () { host('FVI_saveText()', function (r) { status(r.indexOf('OK|') === 0 ? 'القالب اتحفظ: ' + r.substr(3) : (r === 'CANCEL' ? 'اتلغى' : 'فشل: ' + r), r.indexOf('OK|') === 0 ? 'okc' : 'bad'); }); }); });
  }
  function openTpl() {
    host('FVI_openText()', function (r) {
      if (r.indexOf('OK|') !== 0) { status(r === 'CANCEL' ? 'اتلغى' : 'فشل: ' + r, r === 'CANCEL' ? '' : 'bad'); return; }
      try { var o = JSON.parse(r.substr(3)); for (var k in o.v) if (S.v.hasOwnProperty(k)) S.v[k] = o.v[k]; Object.keys(FIELDS).forEach(buildPane); persist(); recompute(); status('القالب اتفتح', 'okc'); }
      catch (e) { status('ملف القالب مش سليم', 'bad'); }
    });
  }

  function init() {
    load(); buildTabs();
    Object.keys(FIELDS).forEach(buildPane); showPane();
    el('b-build').onclick = build; el('b-pdf').onclick = exportPdf; el('b-ping').onclick = ping; el('b-save').onclick = saveTpl; el('b-open').onclick = openTpl;
    window.onresize = function () { recompute(); };
    recompute();
    status(csInterface ? 'جاهز. اضغط "فحص الاتصال" للتأكد إن الإضافة شايفة Illustrator.' : 'وضع المعاينة بس (برا Illustrator).');
  }
  window.FVI_TEST = { S: S, options: options, recompute: recompute, setV: function (o) { for (var k in o) S.v[k] = o[k]; Object.keys(FIELDS).forEach(buildPane); recompute(); } };
  init();
})();
