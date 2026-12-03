/* ============================================================
   Tools 1–2: Print pack & CSV Bridge
   ============================================================ */
(function(){
  'use strict';
  var $ = SK.$, $$ = SK.$$, t = SK.t, T = SK.t;
  var fmtNum = SK.fmtNum;

  /* ========================================================
     TAB 1: PrintPacker (5 ratios, watermark, ZIP)
     ======================================================== */
  var RATIOS = [
    { id:'2x3',   label:'2:3',        short:'2:3',   sizes:['4 × 6','8 × 12','16 × 24','24 × 36'],
      inLabel:'24 × 36 in', px:[7200,10800], tag:'24x36in', free:true },
    { id:'3x4',   label:'3:4',        short:'3:4',   sizes:['6 × 8','9 × 12','12 × 16','18 × 24'],
      inLabel:'18 × 24 in', px:[5400,7200], tag:'18x24in', free:false },
    { id:'4x5',   label:'4:5',        short:'4:5',   sizes:['4 × 5','8 × 10','16 × 20'],
      inLabel:'16 × 20 in', px:[4800,6000], tag:'16x20in', free:false },
    { id:'iso',   label:'5:7 ISO',    short:'ISO',   sizes:['5 × 7','A4','A3','A2'],
      inLabel:'A2 · 420 × 594 mm', px:[4961,7016], tag:'a2_420x594mm', free:false },
    { id:'11x14', label:'11:14',      short:'11:14', sizes:['11 × 14'],
      inLabel:'11 × 14 in', px:[3300,4200], tag:'11x14in', free:false }
  ];

  var st1 = { img:null, name:'', size:0, ratio:'2x3', mode:'fill', frame:'wood',
              wmText:'', wmStyle:'tile', wmInk:'light', wmOp:30, busy:false, offset:{} };
  function offOf(id){
    if (!st1.offset[id]) st1.offset[id] = { x: .5, y: .5 };
    return st1.offset[id];
  }

  function byId1(id){ for (var i = 0; i < RATIOS.length; i++) if (RATIOS[i].id === id) return RATIOS[i]; return RATIOS[0]; }

  function paintInto(canvas, r, mode, img, off){
    var w = canvas.width, h = canvas.height, ctx = canvas.getContext('2d');
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    var src = img || st1.img;
    if (src){
      var iw = src.width, ih = src.height;
      var scale = mode === 'fit' ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih);
      var dw = iw * scale, dh = ih * scale;
      var o = (mode === 'fit') ? { x: .5, y: .5 } : (off || offOf(r.id));
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if ('imageOrientation' in ctx) ctx.imageOrientation = 'from-image';
      ctx.drawImage(src, (w - dw) * o.x, (h - dh) * o.y, dw, dh);
    }
    ctx.restore();
  }

  function build1RatioList(){
    var host = $('#t1Ratios');
    host.innerHTML = RATIOS.map(function(r){
      return '<button class="ratio-card" type="button" data-ratio="' + r.id + '" aria-pressed="' + (r.id === st1.ratio) + '">' +
        '<span class="ratio-thumb-wrap"><canvas class="ratio-thumb" width="2" height="2" aria-hidden="true"></canvas></span>' +
        '<span class="ratio-meta"><span class="ratio-label">' + r.label + '</span>' +
        '<span class="ratio-sizes">' + r.sizes.join(' · ') + '</span></span>' +
        '<span class="ratio-flag" data-flag="' + r.id + '"></span></button>';
    }).join('');
    $$('.ratio-card', host).forEach(function(card){
      card.addEventListener('click', function(){ select1Ratio(card.getAttribute('data-ratio')); });
    });
    paint1Thumbs();
    update1Flags();
  }

  function paint1Thumbs(){
    $$('.ratio-card').forEach(function(card){
      var r = byId1(card.getAttribute('data-ratio'));
      var c = $('canvas', card);
      var ar = r.px[1] / r.px[0];
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var cssW = 40;
      c.width = Math.round(cssW * dpr);
      c.height = Math.round(cssW * ar * dpr);
      c.style.width = cssW + 'px';
      c.style.height = Math.round(cssW * ar) + 'px';
      paintInto(c, r, st1.mode);
    });
  }

  function update1Flags(){
    $$('.ratio-flag').forEach(function(el){
      var r = byId1(el.getAttribute('data-flag'));
      el.classList.remove('flag-free', 'flag-ok');
      if (SK.isPro()){
        el.className = 'ratio-flag flag-ok';
        el.textContent = '✓';
      } else if (r.free){
        el.className = 'ratio-flag flag-free';
        el.textContent = t('common.free');
      } else {
        el.className = 'ratio-flag';
        el.innerHTML = '<svg aria-hidden="true"><use href="#i-lock"/></svg>PRO';
      }
    });
    var r = byId1(st1.ratio);
    var locked = !SK.isPro() && !r.free;
    var btn = $('#t1DlOne');
    if (btn){
      btn.textContent = locked
        ? t('t1.unlock', { r: r.label, price: '$19' })
        : t('t1.dlOne', { r: r.label });
      btn.classList.toggle('btn-outline', locked);
      btn.classList.toggle('btn-primary', !locked);
    }
    var zip = $('#t1DlZip');
    if (zip) zip.textContent = t('t1.dlZip') + (SK.isPro() ? '' : ' · PRO');
    var mock = $('#t1DlMock');
    if (mock){
      mock.textContent = SK.isPro() ? t('t1.mockDl') : t('t1.mockDlFree');
      mock.classList.toggle('btn-outline', true);
    }
    var frame = $('#t1Frame');
    if (frame) frame.classList.toggle('is-locked', !SK.isPro());
  }

  function render1Stage(){
    var r = byId1(st1.ratio);
    var stageEl = $('#t1Canvas').parentNode;
    var availW = stageEl.clientWidth - 36;
    if (availW < 80) availW = 520;
    var availH = Math.max(220, Math.min(window.innerHeight * 0.56, 560));
    var ratio = r.px[0] / r.px[1];
    var cssW = availW, cssH = cssW / ratio;
    if (cssH > availH){ cssH = availH; cssW = cssH * ratio; }
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var c = $('#t1Canvas');
    c.width = Math.round(cssW * dpr);
    c.height = Math.round(cssH * dpr);
    c.style.width = Math.round(cssW) + 'px';
    c.style.height = Math.round(cssH) + 'px';
    paintInto(c, r, st1.mode);
    $('#t1StageTitle').textContent = t('t1.ratioName', { r: r.label });
    $('#t1StageDims').textContent = r.inLabel + ' · ' + fmtNum(r.px[0]) + ' × ' + fmtNum(r.px[1]) + ' px · 300 DPI';
    $('#t1Badge').textContent = t('t1.badgePct', { p: Math.round(100 * cssW / r.px[0]) });
    var note = $('#t1Note');
    if (!st1.img){
      note.querySelector('span').textContent = t(st1.mode === 'fit' ? 't1.noteFit' : 't1.noteFill');
    } else {
      var iw = st1.img.width;
      note.querySelector('span').textContent = iw < r.px[0]
        ? t('t1.noteUpscale', { w: fmtNum(iw), x: (r.px[0] / iw).toFixed(1), t: fmtNum(r.px[0]), size: r.inLabel.split(' · ')[0] })
        : t('t1.noteNative', { w: fmtNum(iw) });
    }
  }

  function sync1OffsetUI(){
    var o = offOf(st1.ratio);
    var sx = $('#t1OffX'), sy = $('#t1OffY');
    if (!sx) return;
    sx.value = Math.round(o.x * 100);
    sy.value = Math.round(o.y * 100);
    $('#t1OffXOut').textContent = Math.round(o.x * 100) + '%';
    $('#t1OffYOut').textContent = Math.round(o.y * 100) + '%';
    var fill = st1.mode === 'fill';
    sx.disabled = !fill; sy.disabled = !fill;
    $('#t1OffReset').disabled = !fill;
  }

  function select1Ratio(id){
    st1.ratio = id;
    sync1OffsetUI();
    $$('#t1Ratios .ratio-card').forEach(function(card){
      card.setAttribute('aria-pressed', String(card.getAttribute('data-ratio') === id));
    });
    render1Stage();
    update1Flags();
  }

  function set1Mode(mode){
    st1.mode = mode;
    $$('#t1Mode button').forEach(function(b){ b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === mode)); });
    paint1Thumbs();
    render1Stage();
  }

  function render1SourceThumb(){
    var c = $('#t1Thumb');
    if (!c || !st1.img) return;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    var iw = st1.img.width, ih = st1.img.height;
    var s = Math.max(c.width / iw, c.height / ih);
    ctx.drawImage(st1.img, (c.width - iw * s) / 2, (c.height - ih * s) / 2, iw * s, ih * s);
  }

  function show1Work(){
    $('#t1Drop').hidden = true;
    $('#t1Work').hidden = false;
    $('#t1Name').textContent = st1.name;
    $('#t1Meta').textContent = st1.img.width + ' × ' + st1.img.height + ' px · ' + SK.byteFmt(st1.size);
    render1SourceThumb();
    paint1Thumbs();
    render1Stage();
    render1Mock();
    update1Flags();
    sync1OffsetUI();
  }

  function load1File(file){
    if (!file) return;
    var okType = /^image\/(jpeg|png|webp)$/i.test(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name || '');
    if (!okType){ SK.toast(t('toast.badImageType'), true); return; }
    if (file.size > 60 * 1024 * 1024){ SK.toast(t('toast.overSize'), true); return; }
    $('#t1Drop').classList.add('is-busy');
    SK.loadImageFromBlob(file).then(function(img){
      if (!img.width || img.width < 600) throw new Error('tiny');
      st1.img = img;
      st1.name = file.name || 'artwork.jpg';
      st1.size = file.size;
      show1Work();
      SK.toast(t('t1.loaded', { f: st1.name }));
    }).catch(function(err){
      SK.toast(err && err.message === 'tiny' ? t('toast.tinyImage') : t('toast.badImage'), true);
    }).then(function(){
      $('#t1Drop').classList.remove('is-busy');
    });
  }

  /* procedural sample artwork: no network, no bundled photo */
  function make1Sample(){
    var W = 2400, H = 3600;
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var x = c.getContext('2d');

    /* warm paper */
    var bg = x.createLinearGradient(0, 0, W * .4, H);
    bg.addColorStop(0, '#F9F3E6');
    bg.addColorStop(.55, '#F2E8D5');
    bg.addColorStop(1, '#E8DAC0');
    x.fillStyle = bg; x.fillRect(0, 0, W, H);

    /* arched panel */
    var aw = 1720, ax = (W - aw) / 2, aTop = 470, aBot = H - 320;
    x.save();
    x.beginPath();
    x.moveTo(ax, aBot);
    x.lineTo(ax, aTop + aw / 2);
    x.arc(W / 2, aTop + aw / 2, aw / 2, Math.PI, 0);
    x.lineTo(ax + aw, aBot);
    x.closePath();
    var ag = x.createLinearGradient(0, aTop, 0, aBot);
    ag.addColorStop(0, '#F5EBD8');
    ag.addColorStop(.55, '#EFE2C8');
    ag.addColorStop(1, '#E4D3B4');
    x.fillStyle = ag; x.fill();
    x.strokeStyle = 'rgba(96,86,62,.20)'; x.lineWidth = 3; x.stroke();
    x.restore();

    /* low sun */
    x.save();
    x.beginPath(); x.arc(W / 2, 1270, 300, 0, Math.PI * 2);
    var sg = x.createRadialGradient(W / 2, 1240, 24, W / 2, 1270, 300);
    sg.addColorStop(0, 'rgba(204,148,72,.60)');
    sg.addColorStop(.62, 'rgba(198,144,70,.34)');
    sg.addColorStop(1, 'rgba(198,144,70,.10)');
    x.fillStyle = sg; x.fill();
    x.restore();

    /* pale horizon inside the arch */
    var hz = x.createLinearGradient(0, 2100, 0, 2660);
    hz.addColorStop(0, 'rgba(255,252,244,0)');
    hz.addColorStop(1, 'rgba(255,252,244,.62)');
    x.fillStyle = hz; x.fillRect(ax, 2100, aw, 560);

    /* botanical stems */
    var stems = [
      { x0: 1215, y0: 3140, cx: 1120, cy: 2440, x1: 960,  y1: 1540, w: 9, n: 9 },
      { x0: 1290, y0: 3140, cx: 1410, cy: 2390, x1: 1530, y1: 1700, w: 8, n: 8 },
      { x0: 1080, y0: 3120, cx: 890,  cy: 2500, x1: 720,  y1: 1900, w: 7, n: 7 },
      { x0: 1340, y0: 3120, cx: 1510, cy: 2560, x1: 1660, y1: 2070, w: 6, n: 6 }
    ];
    var leafCols = ['rgba(58,86,66,.94)', 'rgba(88,116,86,.90)', 'rgba(118,137,102,.82)', 'rgba(146,158,118,.74)'];
    function ptOn(s, t){
      var mt = 1 - t;
      return { x: mt*mt*s.x0 + 2*mt*t*s.cx + t*t*s.x1,
               y: mt*mt*s.y0 + 2*mt*t*s.cy + t*t*s.y1,
               dx: 2*mt*(s.cx - s.x0) + 2*t*(s.x1 - s.cx),
               dy: 2*mt*(s.cy - s.y0) + 2*t*(s.y1 - s.cy) };
    }
    stems.forEach(function(s, si){
      x.save();
      x.strokeStyle = 'rgba(56,78,60,.78)';
      x.lineWidth = s.w; x.lineCap = 'round';
      x.beginPath(); x.moveTo(s.x0, s.y0); x.quadraticCurveTo(s.cx, s.cy, s.x1, s.y1); x.stroke();
      for (var i = 1; i <= s.n; i++){
        var tt = i / (s.n + 1);
        var p = ptOn(s, tt);
        var ang = Math.atan2(p.dy, p.dx) + (i % 2 ? -1 : 1) * .82;
        var len = 150 + (i % 3) * 34, wid = 44 + (i % 2) * 12;
        x.save();
        x.translate(p.x, p.y); x.rotate(ang);
        x.beginPath();
        x.moveTo(0, 0);
        x.quadraticCurveTo(len * .45, -wid, len, 2);
        x.quadraticCurveTo(len * .42, wid * .92, 0, 0);
        x.fillStyle = leafCols[(si + i) % leafCols.length];
        x.fill();
        x.strokeStyle = 'rgba(46,64,48,.32)'; x.lineWidth = 1.6;
        x.beginPath(); x.moveTo(5, 0); x.quadraticCurveTo(len * .45, 0, len * .95, 1.6); x.stroke();
        x.restore();
      }
      x.restore();
    });

    /* paper grain */
    x.globalAlpha = .045;
    for (var i = 0; i < 14000; i++){
      x.fillStyle = i % 2 ? '#1C1B18' : '#FFFFFF';
      x.fillRect(Math.random() * W, Math.random() * H, 3, 3);
    }
    x.globalAlpha = 1;
    return c;
  }

  function load1Sample(){
    var c = make1Sample();
    st1.img = c;
    st1.name = 'sample-artwork.jpg';
    var d = c.toDataURL('image/jpeg', .9);
    st1.size = Math.round(d.length * 0.75);
    show1Work();
    SK.toast(t('toast.sampleMade'));
  }

  /* ========================================================
     Framed room mockup: 2000 × 2000 listing image
     ======================================================== */
  var FRAME_STYLES = {
    wood:  { a:'#C1996D', b:'#8D6742', dark:'#6B4C2F', light:'#DCC098', grain:true },
    black: { a:'#35312B', b:'#15130F', dark:'#0B0A08', light:'#4C473E', grain:false },
    white: { a:'#FBFAF5', b:'#E7E0D2', dark:'#CFC5B1', light:'#FFFFFF', grain:false }
  };

  function coverInto(ctx, img, x0, y0, w, h){
    var iw = img.width || 1, ih = img.height || 1;
    var s = Math.max(w / iw, h / ih);
    var dw = iw * s, dh = ih * s;
    ctx.drawImage(img, x0 + (w - dw) / 2, y0 + (h - dh) / 2, dw, dh);
  }

  function draw1Mockup(canvas){
    var S = 2000;
    if (!canvas) canvas = document.createElement('canvas');
    canvas.width = S; canvas.height = S;
    var ctx = canvas.getContext('2d');
    var F = FRAME_STYLES[st1.frame] || FRAME_STYLES.wood;

    /* wall */
    var wg = ctx.createLinearGradient(0, 0, S * .55, S);
    wg.addColorStop(0, '#F2E9DA');
    wg.addColorStop(.45, '#E9DCC8');
    wg.addColorStop(1, '#DAC8AD');
    ctx.fillStyle = wg; ctx.fillRect(0, 0, S, S);

    /* warm daylight from the upper left */
    var lt = ctx.createRadialGradient(S * .2, S * .1, S * .02, S * .28, S * .2, S * .95);
    lt.addColorStop(0, 'rgba(255,251,238,.58)');
    lt.addColorStop(.55, 'rgba(255,248,232,.18)');
    lt.addColorStop(1, 'rgba(255,248,232,0)');
    ctx.fillStyle = lt; ctx.fillRect(0, 0, S, S);

    /* plaster texture */
    ctx.globalAlpha = .05;
    for (var i = 0; i < 7000; i++){
      ctx.fillStyle = i % 3 ? '#6B5A42' : '#FFFFFF';
      ctx.fillRect(Math.random() * S, Math.random() * S, 2, 2);
    }
    ctx.globalAlpha = 1;

    /* floor shadow at the bottom of the wall */
    var fg = ctx.createLinearGradient(0, S * .88, 0, S);
    fg.addColorStop(0, 'rgba(120,98,70,0)');
    fg.addColorStop(1, 'rgba(102,82,56,.20)');
    ctx.fillStyle = fg; ctx.fillRect(0, S * .88, S, S * .12);

    /* floating wooden shelf */
    var sy = 1690, sx0 = 96, sx1 = S - 96, sth = 28;
    ctx.save();
    ctx.shadowColor = 'rgba(74,56,36,.36)';
    ctx.shadowBlur = 34; ctx.shadowOffsetY = 22;
    ctx.fillStyle = '#96714C';
    ctx.fillRect(sx0 + 12, sy + sth - 6, (sx1 - sx0) - 24, 20);
    ctx.restore();
    var shg = ctx.createLinearGradient(0, sy, 0, sy + sth);
    shg.addColorStop(0, '#CDAC82');
    shg.addColorStop(.45, '#BB966E');
    shg.addColorStop(1, '#9B7650');
    ctx.fillStyle = shg;
    ctx.fillRect(sx0, sy, sx1 - sx0, sth);
    ctx.fillStyle = 'rgba(255,249,235,.55)';
    ctx.fillRect(sx0, sy, sx1 - sx0, 3);
    ctx.save();
    ctx.globalAlpha = .10; ctx.strokeStyle = '#4E3A22'; ctx.lineWidth = 1.6;
    for (var gy = sy + 6; gy < sy + sth; gy += 7){
      ctx.beginPath(); ctx.moveTo(sx0 + 6, gy); ctx.lineTo(sx1 - 6, gy + 1); ctx.stroke();
    }
    ctx.restore();

    /* stacked books on the left */
    function book(bx, by, bw, bh, c1, c2){
      var g = ctx.createLinearGradient(bx, by, bx, by + bh);
      g.addColorStop(0, c1); g.addColorStop(1, c2);
      ctx.fillStyle = g; ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = 'rgba(252,248,238,.92)';
      ctx.fillRect(bx + 7, by + 5, bw - 20, bh - 10);
      ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(bx + bw - 11, by + 5, 4, bh - 10);
      ctx.fillStyle = 'rgba(255,255,255,.30)'; ctx.fillRect(bx, by, bw, 2);
    }
    book(216, sy - 34, 254, 34, '#B4725A', '#8C5340');
    book(242, sy - 62, 202, 28, '#6E7F63', '#4E5E48');

    /* contact shadows on the shelf */
    ctx.save();
    ctx.fillStyle = 'rgba(70,52,32,.20)';
    ctx.beginPath(); ctx.ellipse(345, sy + 2, 150, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(vx + vw * .5, sy + 2, 88, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    /* ceramic vase with dried stems on the right */
    var vw = 128, vh = 252, vx = 1602, vb = sy;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(vx + vw * .5 - 26, vb - vh);
    ctx.quadraticCurveTo(vx - 2, vb - vh * .55, vx + 9, vb - 18);
    ctx.quadraticCurveTo(vx + vw * .5, vb + 13, vx + vw - 9, vb - 18);
    ctx.quadraticCurveTo(vx + vw + 2, vb - vh * .55, vx + vw * .5 + 26, vb - vh);
    ctx.closePath();
    var vg = ctx.createLinearGradient(vx, 0, vx + vw, 0);
    vg.addColorStop(0, '#FCF8F0');
    vg.addColorStop(.6, '#F0E8D9');
    vg.addColorStop(1, '#D2C6AF');
    ctx.fillStyle = vg; ctx.fill();
    ctx.strokeStyle = 'rgba(118,102,76,.18)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();

    /* dried pampas stems */
    ctx.save();
    ctx.lineCap = 'round';
    [[44, -340, .30], [62, -386, -.16], [80, -318, .12], [56, -300, -.34]].forEach(function(d){
      ctx.strokeStyle = 'rgba(138,116,84,.85)';
      ctx.lineWidth = 4;
      var mx = vx + d[0] + d[2] * 90;
      ctx.beginPath();
      ctx.moveTo(vx + d[0], vb - vh + 8);
      ctx.quadraticCurveTo(mx, vb - vh + d[1] * .55, vx + d[0] + d[2] * 150, vb - vh + d[1]);
      ctx.stroke();
      ctx.fillStyle = 'rgba(206,190,158,.75)';
      ctx.beginPath();
      ctx.ellipse(vx + d[0] + d[2] * 150, vb - vh + d[1], 17, 40, d[2], 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    /* frame geometry: 780 × 1170 art, 48 mat, 42 moulding */
    var fw = 960, fh = 1350, fx = (S - fw) / 2, fy = 92;
    var ft = 42, mt = 48;

    ctx.save();
    ctx.shadowColor = 'rgba(64,48,28,.42)';
    ctx.shadowBlur = 82; ctx.shadowOffsetX = 18; ctx.shadowOffsetY = 34;
    ctx.fillStyle = F.b;
    ctx.fillRect(fx, fy, fw, fh);
    ctx.restore();

    var fgm = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
    fgm.addColorStop(0, F.light);
    fgm.addColorStop(.34, F.a);
    fgm.addColorStop(.7, F.b);
    fgm.addColorStop(1, F.dark);
    ctx.fillStyle = fgm; ctx.fillRect(fx, fy, fw, fh);

    if (F.grain){
      ctx.save();
      ctx.globalAlpha = .10; ctx.strokeStyle = '#4E3A22'; ctx.lineWidth = 2;
      for (var gy2 = fy + 9; gy2 < fy + fh; gy2 += 14){
        ctx.beginPath();
        ctx.moveTo(fx + 3, gy2);
        ctx.bezierCurveTo(fx + fw * .35, gy2 + 3, fx + fw * .62, gy2 - 3, fx + fw - 3, gy2 + 1);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(255,255,255,.24)'; ctx.lineWidth = 2;
    ctx.strokeRect(fx + 1, fy + 1, fw - 2, fh - 2);

    /* mat and art opening */
    var ox = fx + ft, oy = fy + ft, ow = fw - ft * 2, oh = fh - ft * 2;
    ctx.fillStyle = '#FBF7EF';
    ctx.fillRect(ox, oy, ow, oh);
    ctx.strokeStyle = 'rgba(120,104,78,.20)'; ctx.lineWidth = 3;
    ctx.strokeRect(ox + 1.5, oy + 1.5, ow - 3, oh - 3);
    var ix = ox + mt, iy = oy + mt, iw = ow - mt * 2, ih = oh - mt * 2;

    ctx.save();
    ctx.shadowColor = 'rgba(40,30,18,.50)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#EFE6D4';
    ctx.fillRect(ix, iy, iw, ih);
    ctx.restore();

    if (st1.img){
      ctx.save();
      ctx.beginPath(); ctx.rect(ix, iy, iw, ih); ctx.clip();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if ('imageOrientation' in ctx) ctx.imageOrientation = 'from-image';
      coverInto(ctx, st1.img, ix, iy, iw, ih);
      /* glass */
      var gl = ctx.createLinearGradient(ix, iy, ix + iw * .85, iy + ih * .6);
      gl.addColorStop(0, 'rgba(255,255,255,.17)');
      gl.addColorStop(.42, 'rgba(255,255,255,.04)');
      gl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gl; ctx.fillRect(ix, iy, iw, ih);
      var isg = ctx.createLinearGradient(ix, iy, ix, iy + 42);
      isg.addColorStop(0, 'rgba(30,22,12,.26)');
      isg.addColorStop(1, 'rgba(30,22,12,0)');
      ctx.fillStyle = isg; ctx.fillRect(ix, iy, iw, 42);
      ctx.restore();
    }

    /* soft vignette to sit the scene in a room */
    var vg2 = ctx.createRadialGradient(S * .5, S * .44, S * .34, S * .5, S * .5, S * .86);
    vg2.addColorStop(0, 'rgba(60,44,26,0)');
    vg2.addColorStop(1, 'rgba(60,44,26,.16)');
    ctx.fillStyle = vg2; ctx.fillRect(0, 0, S, S);
    return canvas;
  }

  function render1Mock(){
    var c = $('#t1Mock');
    if (!c || !st1.img) return;
    draw1Mockup(c);
    var badge = $('#t1MockBadge');
    if (badge) badge.textContent = t('t1.mockBadge');
  }

  function download1Mock(){
    if (!st1.img) return;
    if (!SK.isPro()){ SK.openModal(); return; }
    var btn = $('#t1DlMock');
    btn.disabled = true;
    var canvas = draw1Mockup(null);
    var slug = SK.slugify(st1.name, 'artwork');
    SK.canvasToBlob(canvas, 'image/jpeg', .92).then(function(blob){
      var name = slug + '_framed_mockup_2000x2000.jpg';
      SK.saveBlob(blob, name);
      SK.toast(t('toast.saved', { f: name }));
    }).catch(function(e){
      console.error(e);
      SK.toast(t('toast.encodeFail'), true);
    }).then(function(){ btn.disabled = false; update1Flags(); });
  }

  /* listing preview (watermarked) */
  function roundRect(ctx, x, y, w, h, r){
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function draw1Preview(canvas, forExport){
    var S = 2000;
    if (!canvas) canvas = document.createElement('canvas');
    canvas.width = S; canvas.height = S;
    var ctx = canvas.getContext('2d');
    var shop = (st1.wmText || '').trim() || (LANG === 'ko' ? '내 스토어' : 'YOUR SHOP NAME');
    var alpha = st1.wmOp / 100;
    ctx.fillStyle = '#F7F2E8'; ctx.fillRect(0, 0, S, S);
    var grad = ctx.createRadialGradient(S * .5, S * .28, S * .1, S * .5, S * .5, S * .85);
    grad.addColorStop(0, 'rgba(255,255,255,.55)');
    grad.addColorStop(1, 'rgba(214,203,184,.35)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, S, S);
    var pad = 132, box = S - pad * 2;
    var iw = st1.img ? st1.img.width : 1200, ih = st1.img ? st1.img.height : 1800;
    var sc = Math.min(box / iw, box / ih);
    var w = iw * sc, h = ih * sc, x0 = (S - w) / 2, y0 = (S - h) / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(48,40,28,.24)'; ctx.shadowBlur = 46; ctx.shadowOffsetY = 16;
    ctx.fillStyle = '#fff'; roundRect(ctx, x0 - 16, y0 - 16, w + 32, h + 32, 3); ctx.fill();
    ctx.restore();
    if (st1.img){
      ctx.save(); roundRect(ctx, x0, y0, w, h, 2); ctx.clip();
      ctx.drawImage(st1.img, x0, y0, w, h);
      ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
      var light = st1.wmInk === 'light';
      if (st1.wmStyle === 'tile'){
        var fs = Math.max(30, Math.min(120, Math.round(Math.min(w, h) * 0.075)));
        ctx.font = '600 ' + fs + 'px Inter, Arial, sans-serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillStyle = light ? 'rgba(255,255,255,' + Math.min(.92, alpha * 1.4) + ')' : 'rgba(28,25,20,' + Math.min(.92, alpha * 1.4) + ')';
        ctx.strokeStyle = light ? 'rgba(38,32,22,' + (alpha * .95) + ')' : 'rgba(255,255,255,' + (alpha * 1.05) + ')';
        ctx.lineWidth = Math.max(1, fs * .055); ctx.lineJoin = 'round';
        ctx.shadowColor = light ? 'rgba(0,0,0,.22)' : 'rgba(255,255,255,.3)';
        ctx.shadowBlur = Math.max(2, fs * .05);
        var tw = ctx.measureText(shop).width + fs * 3.4, th = fs * 2.5;
        var diag = Math.sqrt(w * w + h * h);
        ctx.translate(x0 + w / 2, y0 + h / 2);
        ctx.rotate(-Math.PI / 6);
        var row = 0;
        for (var yy = -diag / 2; yy < diag / 2; yy += th){
          var shift = (row % 2) ? tw / 2 : 0;
          for (var xx = -diag / 2 - tw; xx < diag / 2 + tw; xx += tw){
            ctx.strokeText(shop, xx + shift, yy);
            ctx.fillText(shop, xx + shift, yy);
          }
          row++;
        }
      } else {
        var barH = Math.max(84, Math.min(190, Math.round(Math.min(w, h) * .15)));
        ctx.fillStyle = 'rgba(255,255,255,.94)';
        ctx.fillRect(x0, y0 + h - barH, w, barH);
        ctx.fillStyle = 'rgba(28,27,24,.92)';
        var fs2 = Math.max(26, Math.min(64, Math.round(Math.min(w, h) * .052)));
        ctx.font = '600 ' + fs2 + 'px Inter, Arial, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        var label = shop.length > 30 ? shop.slice(0, 29) + '…' : shop;
        ctx.fillText(label, x0 + w / 2, y0 + h - barH / 2 - fs2 * .36);
        ctx.font = '500 ' + Math.round(fs2 * .5) + 'px Inter, Arial, sans-serif';
        ctx.fillStyle = 'rgba(28,27,24,.55)';
        ctx.fillText(LANG === 'ko' ? '미리보기, 인쇄용 아님' : 'PREVIEW · NOT FOR PRINT', x0 + w / 2, y0 + h - barH / 2 + fs2 * .62);
      }
      ctx.restore(); ctx.restore();
    }
    ctx.fillStyle = 'rgba(60,55,46,.48)';
    ctx.font = '500 27px Inter, Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(LANG === 'ko' ? '인쇄용 아트, 바로 내려받기' : 'PRINTABLE ART  ·  INSTANT DOWNLOAD', S / 2, Math.min(S - 34, y0 + h + 62));
    return canvas;
  }

  function exportName(r){
    return SK.slugify(st1.name, 'artwork') + '_' + r.id + '_' + r.tag + '_300dpi.jpg';
  }

  function export1Ratio(r){
    var canvas = document.createElement('canvas');
    canvas.width = r.px[0]; canvas.height = r.px[1];
    paintInto(canvas, r, st1.mode);
    return SK.canvasToBlob(canvas, 'image/jpeg', .92)
      .then(function(blob){
        canvas.width = canvas.height = 1;
        return blob.arrayBuffer();
      })
      .then(function(buf){
        /* write JFIF density so print shops see 300 DPI, not 72 */
        return new Blob([SK.jpegDpi(buf, 300)], { type: 'image/jpeg' });
      });
  }

  function download1One(){
    if (!st1.img) return;
    var r = byId1(st1.ratio);
    if (!SK.isPro() && !r.free){ SK.openModal(); return; }
    var btn = $('#t1DlOne');
    btn.disabled = true;
    export1Ratio(r).then(function(blob){
      var name = exportName(r);
      SK.saveBlob(blob, name);
      SK.toast(t('toast.saved', { f: name }));
    }).catch(function(e){ console.error(e); SK.toast(t('toast.encodeFail'), true); })
      .then(function(){ btn.disabled = false; update1Flags(); });
  }

  function download1Zip(){
    if (!st1.img) return;
    if (!SK.isPro()){ SK.openModal(); return; }
    var btn = $('#t1DlZip');
    if (btn.disabled) return;
    btn.disabled = true;
    var slug = SK.slugify(st1.name, 'artwork');
    var files = [], chain = Promise.resolve();
    var TOTAL = 7;
    /* setting the button text is not enough: the page has to get a frame before the
       next canvas is drawn, or the browser shows nothing until the whole ZIP is done */
    function paintYield(){ return new Promise(function(r){ setTimeout(r, 0); }); }
    function step(i){
      btn.textContent = t('t1.packing', { i: i, n: TOTAL });
      return paintYield();
    }
    RATIOS.forEach(function(r, i){
      chain = chain.then(function(){ return step(i + 1); })
      .then(function(){ return export1Ratio(r); })
      .then(function(blob){ return blob.arrayBuffer(); })
      .then(function(buf){ files.push({ name: exportName(r), bytes: new Uint8Array(buf) }); });
    });
    chain.then(function(){ return step(6); })
    .then(function(){
      var prev = draw1Preview(null, true);
      return SK.canvasToBlob(prev, 'image/jpeg', .9);
    }).then(function(blob){ return blob.arrayBuffer(); })
    .then(function(buf){ return SK.jpegDpi(buf, 300).buffer; })
    .then(function(buf){
      files.push({ name: slug + '_preview_2000x2000_300dpi.jpg', bytes: new Uint8Array(buf) });
      return step(7);
    }).then(function(){
      var mock = draw1Mockup(null);
      return SK.canvasToBlob(mock, 'image/jpeg', .92);
    }).then(function(blob){ return blob.arrayBuffer(); })
    .then(function(buf){
      files.push({ name: slug + '_framed_mockup_2000x2000.jpg', bytes: new Uint8Array(buf) });
      var zip = SK.makeZip(files);
      var name = slug + '_printpack_300dpi.zip';
      SK.saveBlob(zip, name);
      SK.toast(t('toast.saved', { f: name }));
    }).catch(function(e){
      console.error(e);
      SK.toast(t('toast.encodeFail'), true);
    }).then(function(){
      btn.disabled = false;
      btn.textContent = t('t1.dlZip');
      update1Flags();
    });
  }

  function wire1(){
    var input = $('#t1File');
    function pick(){ input.click(); }
    $('#t1Choose').addEventListener('click', pick);
    $('#t1Replace').addEventListener('click', pick);
    $('#t1Sample').addEventListener('click', load1Sample);
    input.addEventListener('change', function(){
      var f = input.files && input.files[0];
      input.value = '';
      if (f) load1File(f);
    });
    var dz = $('#t1Drop');
    ['dragenter', 'dragover'].forEach(function(ev){
      dz.addEventListener(ev, function(e){ e.preventDefault(); e.stopPropagation(); dz.classList.add('is-over'); });
    });
    ['dragleave', 'dragend'].forEach(function(ev){
      dz.addEventListener(ev, function(e){ e.preventDefault(); dz.classList.remove('is-over'); });
    });
    dz.addEventListener('drop', function(e){
      e.preventDefault(); e.stopPropagation(); dz.classList.remove('is-over');
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) load1File(f);
    });
    $('#t1DlOne').addEventListener('click', download1One);
    $('#t1DlZip').addEventListener('click', download1Zip);
    $('#t1DlMock').addEventListener('click', download1Mock);
    $$('#t1Frame button').forEach(function(b){
      b.addEventListener('click', function(){
        st1.frame = b.getAttribute('data-v');
        $$('#t1Frame button').forEach(function(x){ x.setAttribute('aria-pressed', String(x === b)); });
        render1Mock();
      });
    });
    $$('#t1Mode button').forEach(function(b){
      b.addEventListener('click', function(){ set1Mode(b.getAttribute('data-v')); });
    });
    $$('#t1WmStyle button').forEach(function(b){
      b.addEventListener('click', function(){
        st1.wmStyle = b.getAttribute('data-v');
        $$('#t1WmStyle button').forEach(function(x){ x.setAttribute('aria-pressed', String(x === b)); });
        if (!st1.img) return;
      });
    });
    $$('#t1WmInk button').forEach(function(b){
      b.addEventListener('click', function(){
        st1.wmInk = b.getAttribute('data-v');
        $$('#t1WmInk button').forEach(function(x){ x.setAttribute('aria-pressed', String(x === b)); });
      });
    });
    $('#t1WmOp').addEventListener('input', function(){
      st1.wmOp = +this.value;
      $('#t1WmOpOut').textContent = st1.wmOp + '%';
    });
    $('#t1WmText').addEventListener('input', function(){
      st1.wmText = this.value;
    });
    ['#t1OffX', '#t1OffY'].forEach(function(sel){
      $(sel).addEventListener('input', function(){
        var o = offOf(st1.ratio);
        if (sel === '#t1OffX') o.x = (+this.value) / 100;
        else o.y = (+this.value) / 100;
        $(sel + 'Out').textContent = this.value + '%';
        paint1Thumbs();
        render1Stage();
      });
    });
    $('#t1OffReset').addEventListener('click', function(){
      var o = offOf(st1.ratio);
      o.x = .5; o.y = .5;
      sync1OffsetUI();
      paint1Thumbs();
      render1Stage();
    });
    var timer = null;
    window.addEventListener('resize', function(){
      clearTimeout(timer);
      timer = setTimeout(function(){ if (!$('#t1Work').hidden) render1Stage(); }, 120);
    });
    document.addEventListener('sk:tab', function(ev){
      if (ev.detail === 'print' && !$('#t1Work').hidden) render1Stage();
    });
  }

  SK.registerT1Lang = function(){
    build1RatioList();
    if (st1.img) render1Stage();
    if (st1.img) render1Mock();
  };
  SK.registerT1Pro = function(){ update1Flags(); };
  SK.build1RatioList = build1RatioList;

  /* ========================================================
     TAB 2: CSV Bridge
     ======================================================== */
  var SHOPIFY_HEADER = [
    'Handle','Title','Body (HTML)','Vendor','Product Category','Type','Tags','Published',
    'Option1 Name','Option1 Value','Option2 Name','Option2 Value','Option3 Name','Option3 Value',
    'Variant SKU','Variant Grams','Variant Inventory Tracker','Variant Inventory Qty',
    'Variant Inventory Policy','Variant Fulfillment Service','Variant Price','Variant Compare At Price',
    'Variant Requires Shipping','Variant Taxable','Variant Barcode','Image Src','Image Position',
    'Image Alt Text','Gift Card','SEO Title','SEO Description','Status','Variant Weight Unit'
  ];

  var ALIAS = {
    title: ['title','listingtitle','itemtitle','productname','name','itemname'],
    sku: ['customlabelsku','customlabel','sku','listingsku','variantsku','partnumber'],
    price: ['currentprice','price','listingprice','startprice','buyitnowprice','unitprice'],
    qty: ['availablequantity','quantity','availableqty','qty','stock','inventory','stockquantity'],
    description: ['description','itemdescription','listingdescription','bodyhtml','body','productdescription'],
    tags: ['tags','listingtags','itemkeywords','keywords'],
    image: ['itemphotourl','imageurls','imageurl','imagesrc','pictureurl','photourl','mainimage','image'],
    category: ['categoryname','productcategory','category','itemcategory','type'],
    variation: ['variationdetails','variationname','variations','options'],
    vendor: ['vendor','brand','brandname'],
    url: ['url','listingurl','itemurl','link'],
    barcode: ['barcode','gtin','ean','upc','isbn'],
    weight: ['weight','itemweight']
  };

  var st2 = { rows: [], source: '', products: [], variants: 0, skipped: 0, mapped: 0, cols: 0, headers: [], order: [], pv: 'shopify', fileName: '' };

  function canon(s){
    return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  function detectDelim(text){
    var counts = { ',': 0, ';': 0, '\t': 0 }, inQ = false;
    for (var i = 0; i < text.length && i < 4000; i++){
      var c = text[i];
      if (c === '"'){ inQ = !inQ; continue; }
      if (inQ) continue;
      if (c === '\n') break;
      if (counts[c] !== undefined) counts[c]++;
    }
    return counts['\t'] > counts[','] && counts['\t'] > counts[';'] ? '\t'
         : counts[';'] > counts[','] ? ';' : ',';
  }

  function parseCSV(text){
    text = String(text || '').replace(/^\uFEFF/, '');
    var delim = detectDelim(text);
    var rows = [], row = [], field = '', i = 0, inQ = false;
    while (i < text.length){
      var c = text[i];
      if (inQ){
        if (c === '"'){
          if (text[i + 1] === '"'){ field += '"'; i += 2; continue; }
          inQ = false; i++; continue;
        }
        field += c; i++; continue;
      }
      if (c === '"'){ inQ = true; i++; continue; }
      if (c === delim){ row.push(field); field = ''; i++; continue; }
      if (c === '\r'){ i++; continue; }
      if (c === '\n'){ row.push(field); rows.push(row); row = []; field = ''; i++; continue; }
      field += c; i++;
    }
    if (field.length || row.length){ row.push(field); rows.push(row); }
    /* drop wholly empty rows */
    return rows.filter(function(r){ return r.some(function(v){ return String(v).trim() !== ''; }); });
  }

  function mapHeaders(headers){
    var map = {}, matched = 0;
    var canonical = headers.map(canon);
    Object.keys(ALIAS).forEach(function(key){
      for (var i = 0; i < canonical.length; i++){
        if (ALIAS[key].indexOf(canonical[i]) >= 0){ map[key] = i; matched++; break; }
      }
    });
    return { map: map, matched: matched };
  }

  function detectSource(headers){
    var c = headers.map(canon);
    if (c.indexOf('customlabel') >= 0 || c.indexOf('currentprice') >= 0) return 'ebay';
    if (c.some(function(h){ return /^listingid$/.test(h) || /^listingurl$/.test(h); })) return 'etsy';
    return 'generic';
  }

  function cleanText(v){
    return String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  }
  function stripHtml(html){
    var s = String(html || '');
    s = s.replace(/<\s*(br|\/p|\/div|li)\s*\/?>/gi, '\n');
    s = s.replace(/<[^>]+>/g, ' ');
    s = s.replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<')
         .replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&#39;/gi, "'");
    return s.split('\n').map(function(l){ return l.replace(/[ \t]+/g, ' ').trim(); })
            .filter(Boolean).join('\n');
  }
  function toShopifyHtml(text){
    if (!text) return '';
    return text.split(/\n+/).map(function(p){ return '<p>' + p.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</p>'; }).join('');
  }
  function parseNum(v){
    var s = String(v == null ? '' : v).replace(/[^\d.,-]/g, '').trim();
    if (!s) return 0;
    if (/^-?\d{1,3}(\.\d{3})+,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else s = s.replace(/,/g, '');
    var n = parseFloat(s);
    return isFinite(n) ? n : 0;
  }
  function parseOptions(v){
    var out = [];
    String(v || '').split(/[;|]|\s,\s|,(?=\s*[A-Za-z가-힣]+\s*[:=])/).forEach(function(part){
      var m = part.match(/^\s*([^:=]{1,30})\s*[:=]\s*(.+?)\s*$/);
      if (m) out.push({ name: m[1].trim(), value: m[2].trim() });
    });
    return out;
  }
  function firstImage(v){
    var s = String(v || '').trim();
    if (!s) return '';
    if (s.charAt(0) === '['){
      try { var arr = JSON.parse(s); if (Array.isArray(arr) && arr.length) return String(arr[0]); } catch (e) {}
    }
    var parts = s.split(/[,\s]+/).filter(function(x){ return /^https?:\/\//i.test(x); });
    return parts.length ? parts[0].replace(/["']/g, '') : (/^https?:\/\//i.test(s) ? s : '');
  }

  function buildProducts(){
    var head = st2.headers, map = st2.map, strip = $('#t2Strip').checked;
    var adj = parseFloat($('#t2Adj').value) || 0;
    var vendor = ($('#t2Vendor').value || '').trim() || t('t2.vendorDefault');
    var extraTags = ($('#t2Tags').value || '').trim();
    var products = [], skipped = 0, variantCount = 0;
    var handles = {};

    for (var i = 1; i < st2.rows.length; i++){
      var r = st2.rows[i];
      function cell(key){ return map[key] !== undefined ? String(r[map[key]] == null ? '' : r[map[key]]) : ''; }
      var title = cleanText(cell('title'));
      if (!title){ skipped++; continue; }
      var opts = parseOptions(cell('variation'));
      var rawDesc = cell('description');
      var desc = strip ? toShopifyHtml(stripHtml(rawDesc)) : rawDesc;
      var tagsSrc = cell('tags').split(/[;,]/).map(cleanText).filter(Boolean);
      if (extraTags) tagsSrc = tagsSrc.concat(extraTags.split(',').map(cleanText).filter(Boolean));
      var tags = tagsSrc.join(', ');
      var variant = {
        sku: cleanText(cell('sku')),
        price: parseNum(cell('price')) * (1 + adj / 100),
        qty: Math.max(0, Math.round(parseNum(cell('qty')))),
        opts: opts,
        image: firstImage(cell('image')),
        barcode: cleanText(cell('barcode'))
      };
      var last = products[products.length - 1];
      if (last && last.title === title){
        last.variants.push(variant);
      } else {
        var base = SK.slugify(title, 'product');
        /* every generated handle goes into the map, so "Tote bag", "tote bag" and
           "Tote bag 2" end up as tote-bag, tote-bag-2 and tote-bag-3, never twice */
        var handle = base;
        if (handles[handle]){
          var stem = base.replace(/-\d+$/, '') || base;
          var n = 2;
          handle = stem + '-' + n;
          while (handles[handle]){ n++; handle = stem + '-' + n; }
        }
        handles[handle] = 1;
        products.push({
          title: title, handle: handle, desc: desc, vendor: vendor,
          category: cleanText(cell('category')), type: cleanText(cell('category')),
          tags: tags, image: variant.image, variants: [variant]
        });
      }
      variantCount++;
    }
    st2.products = products;
    st2.skipped = skipped;
    st2.variants = variantCount;
  }

  var MAP_TARGET = {
    title: 'Title', sku: 'Variant SKU', price: 'Variant Price', qty: 'Variant Inventory Qty',
    description: 'Body (HTML)', tags: 'Tags', image: 'Image Src', category: 'Type', variation: 'Option1'
  };
  function render2Map(){
    var host = $('#t2Map');
    if (!host) return;
    if (!st2.headers.length){ host.innerHTML = ''; return; }
    host.innerHTML = Object.keys(MAP_TARGET).map(function(key){
      var i = st2.map[key];
      if (i === undefined) return '';
      return '<span class="map-chip"><b>' + SK.escapeHtml(st2.headers[i]) + '</b>' +
        '<svg aria-hidden="true"><use href="#i-check"/></svg>' + MAP_TARGET[key] + '</span>';
    }).join('');
  }

  function productsForExport(){
    /* CSV Bridge is free for everyone: every row, every variant */
    return st2.products;
  }

  function csvCell(v){
    var s = String(v == null ? '' : v);
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function buildShopifyCSV(){
    var rows = [SHOPIFY_HEADER.slice()];
    var products = productsForExport();
    products.forEach(function(p){
      p.variants.forEach(function(v, vi){
        var o1 = v.opts[0] || { name: 'Title', value: 'Default Title' };
        var o2 = v.opts[1] || { name: '', value: '' };
        var line = [
          p.handle, p.title, p.desc, p.vendor, p.category, p.type, p.tags, 'TRUE',
          o1.name, o1.value, o2.name, o2.value, '', '',
          v.sku, '', 'shopify', v.qty, 'deny', 'manual',
          SK.money(v.price), '', 'TRUE', 'TRUE', v.barcode,
          (v.image || p.image || ''), 1, p.title, 'FALSE',
          p.title, '', 'draft', 'kg'
        ];
        rows.push(line.map(csvCell));
      });
    });
    return rows.map(function(r){ return r.join(','); }).join('\r\n') + '\r\n';
  }

  function render2(){
    var has = st2.rows.length > 1 && st2.products.length > 0;
    $('#t2Empty').hidden = has;
    $$('.preview-tabs').forEach(function(el){ el.hidden = !has; });
    $$('.pv-pane').forEach(function(el){ el.hidden = !has || el.getAttribute('data-pvpane') !== st2.pv; });
    $$('.csv-stats').forEach(function(el){ el.hidden = !has; });

    if (!has){
      $('#t2StatProducts').textContent = st2.products.length ? String(st2.products.length) : '0';
      $('#t2Dl').disabled = true;
      $('#t2Rows').innerHTML = '';
      $('#t2SrcRows').innerHTML = '';
      $('#t2Raw').textContent = '';
      $('#t2Detect').textContent = st2.fileName ? t('t2.noTitle') : t('t2.noFile');
      $('#t2Dl').textContent = t('t2.dl');
      return;
    }

    $('#t2StatProducts').textContent = fmtNum(st2.products.length);
    $('#t2StatVariants').textContent = fmtNum(st2.variants);
    $('#t2StatSkipped').textContent = fmtNum(st2.skipped);
    $('#t2StatCols').textContent = st2.mapped + '/' + 9;

    var srcLabel = st2.source === 'ebay' ? 't2.detectEbay' : st2.source === 'etsy' ? 't2.detectEtsy' : 't2.detectGeneric';
    $('#t2Detect').textContent = t(srcLabel, { rows: st2.rows.length - 1, cols: st2.headers.length, m: st2.mapped });

    var shown = st2.products.slice(0, 5);
    $('#t2Rows').innerHTML = shown.map(function(p){
      return p.variants.slice(0, 3).map(function(v, i){
        var opt = v.opts.length ? v.opts.map(function(o){ return o.name + ': ' + o.value; }).join(' · ') : '-';
        return '<tr>' +
          (i === 0 ? '<td><span class="mono cell-h">' + SK.escapeHtml(p.handle) + '</span></td>' +
                     '<td><span class="cell-title">' + SK.escapeHtml(p.title) + '</span></td>' : '<td></td><td></td>') +
          '<td><span class="mono">' + SK.escapeHtml(v.sku || '-') + '</span></td>' +
          '<td class="num">' + SK.money(v.price) + '</td>' +
          '<td class="num">' + v.qty + '</td>' +
          '<td>' + SK.escapeHtml(opt) + '</td></tr>';
      }).join('');
    }).join('');

    render2Map();
    var exportsN = productsForExport().length;
    $('#t2TableNote').textContent = t('t2.tableNote', { shown: shown.length, total: st2.products.length, dl: exportsN }) +
      (st2.skipped ? ' ' + t('t2.skippedNote', { n: st2.skipped }) : '');

    $('#t2SrcRows').innerHTML = st2.rows.slice(1, 6).map(function(r, i){
      function c(key){ return st2.map[key] !== undefined ? (r[st2.map[key]] || '') : ''; }
      return '<tr><td class="num">' + (i + 1) + '</td><td><span class="cell-title">' + SK.escapeHtml(cleanText(c('title'))) + '</span></td>' +
        '<td class="num">' + SK.escapeHtml(c('price')) + '</td><td class="num">' + SK.escapeHtml(c('qty')) + '</td>' +
        '<td><span class="mono">' + SK.escapeHtml(c('sku')) + '</span></td></tr>';
    }).join('');

    var csv = buildShopifyCSV();
    var lines = csv.split('\r\n');
    $('#t2Raw').textContent = lines.slice(0, 24).join('\n') + (lines.length > 24 ? '\n…' : '');

    $('#t2Dl').disabled = false;
    $('#t2Dl').textContent = t('t2.dlPro', { n: st2.products.length });
  }

  function load2Text(text, name){
    var rows;
    try { rows = parseCSV(text); } catch (e){ SK.toast(t('t2.badCsv'), true); return; }
    if (rows.length < 2){ SK.toast(t('t2.badCsv'), true); return; }
    var headers = rows[0].map(function(h){ return String(h).replace(/^\uFEFF/, '').trim(); });
    var m = mapHeaders(headers);
    if (m.map.title === undefined){
      st2.rows = rows; st2.headers = headers; st2.map = {}; st2.products = []; st2.fileName = name || '';
      render2();
      SK.toast(t('t2.noTitle'), true);
      return;
    }
    st2.rows = rows;
    st2.headers = headers;
    st2.map = m.map;
    st2.matched = m.matched;
    st2.mapped = m.matched;
    st2.source = detectSource(headers);
    st2.fileName = name || '';
    buildProducts();
    render2();
    SK.toast(t('t2.sampleLoaded', { rows: rows.length - 1, cols: headers.length }));
  }

  var SAMPLE_EBAY = [
    'Item number,Title,Custom label (SKU),Current price,Available quantity,Variation details,Description,Item photo URL,Category name,Condition,Currency',
    '2001,Linen tote bag (natural canvas),TOTE-NAT,24.00,12,Colour: Natural,"<p>Hand-sewn 12 oz linen tote. <b>Machine wash cold.</b></p>",https://example.com/img/tote-natural.jpg,Bags & Accessories,New,USD',
    '2002,Linen tote bag (natural canvas),TOTE-SAGE,24.00,8,Colour: Sage,"<p>Hand-sewn 12 oz linen tote. <b>Machine wash cold.</b></p>",https://example.com/img/tote-sage.jpg,Bags & Accessories,New,USD',
    '2003,Ceramic mug 11 oz (speckled glaze),MUG-SPK-11,18.50,24,,"<div>Stoneware mug, <b>dishwasher safe</b>.</div>",https://example.com/img/mug-speckled.jpg,Kitchen & Dining,New,USD',
    '2004,Botanical poster set (A4),POSTER-A4-BOT,32.00,6,Size: A4,"<p>Three archival prints, <i>unframed</i>.</p>",https://example.com/img/poster-a4.jpg,Home Decor,New,USD',
    '2005,Botanical poster set (A4),POSTER-A3-BOT,42.00,4,Size: A3,"<p>Three archival prints, <i>unframed</i>.</p>",https://example.com/img/poster-a3.jpg,Home Decor,New,USD',
    '2006,Cotton apron (oat),APRON-OAT,28.00,15,,"<p>Heavy cotton apron with two pockets.</p>",https://example.com/img/apron-oat.jpg,Kitchen & Dining,New,USD',
    '2007,Enamel pin (leaf),PIN-LEAF,9.00,40,,"<p>Hard enamel pin, gold plated.</p>",https://example.com/img/pin-leaf.jpg,Accessories,New,USD',
    '2008,Kraft gift wrap sheet,WRAP-KRAFT,4.50,100,,"<p>50 × 70 cm sheet, recyclable.</p>",https://example.com/img/wrap-kraft.jpg,Packaging,New,USD'
  ].join('\n');

  var SAMPLE_ETSY = [
    'Listing ID,Title,Description,Price,Currency Code,Quantity,Tags,SKU,Image URLs,URL',
    '3101,Personalized name print (oak frame option),Name print on 200 gsm matte paper. Made to order.,38.00,USD,9,boho;gift;custom,NAME-PRINT-A4,https://example.com/img/name-print.jpg,https://example.com/listing/3101',
    '3102,Sage green linen napkin set of 4,Washed linen napkins. Machine washable.,44.00,USD,5,table;linen;wedding,NAP-SAGE-4,https://example.com/img/napkin-sage.jpg,https://example.com/listing/3102',
    '3103,Ceramic ring dish (speckled),Dishwasher safe stoneware dish.,22.00,USD,14,ceramic;gift,RING-DISH-SPK,https://example.com/img/ring-dish.jpg,https://example.com/listing/3103',
    '3104,A5 dot grid notebook,96 pages, 120 gsm.,16.00,USD,30,stationery;planner,NOTE-A5-DOT,https://example.com/img/notebook-a5.jpg,https://example.com/listing/3104',
    '3105,Soy candle (cedar & moss),40 hour burn time.,26.00,USD,18,home;candle,CANDLE-CEDAR,https://example.com/img/candle.jpg,https://example.com/listing/3105'
  ].join('\n');

  function download2(){
    if (!st2.products.length) return;
    var csv = '\uFEFF' + buildShopifyCSV();
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    var n = productsForExport().length;
    var name = 'shopify-products-' + n + '.csv';
    SK.saveBlob(blob, name);
    SK.toast(t('t2.savedPro', { n: n, f: name }));
  }

  function wire2(){
    var input = $('#t2File');
    $('#t2Pick').addEventListener('click', function(){ input.click(); });
    input.addEventListener('change', function(){
      var f = input.files && input.files[0];
      input.value = '';
      if (f) SK.readText(f).then(function(txt){ load2Text(txt, f.name); }).catch(function(){ SK.toast(t('t2.badCsv'), true); });
    });
    var dz = $('#t2Drop');
    ['dragenter', 'dragover'].forEach(function(ev){
      dz.addEventListener(ev, function(e){ e.preventDefault(); e.stopPropagation(); dz.classList.add('is-over'); });
    });
    ['dragleave', 'dragend'].forEach(function(ev){
      dz.addEventListener(ev, function(e){ e.preventDefault(); dz.classList.remove('is-over'); });
    });
    dz.addEventListener('drop', function(e){
      e.preventDefault(); e.stopPropagation(); dz.classList.remove('is-over');
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) SK.readText(f).then(function(txt){ load2Text(txt, f.name); });
    });
    $('#t2SampleEbay').addEventListener('click', function(){ load2Text(SAMPLE_EBAY, 'ebay-export-sample.csv'); });
    $('#t2SampleEtsy').addEventListener('click', function(){ load2Text(SAMPLE_ETSY, 'etsy-export-sample.csv'); });
    $('#t2Dl').addEventListener('click', download2);
    ['#t2Strip', '#t2Adj', '#t2Vendor', '#t2Tags'].forEach(function(sel){
      $(sel).addEventListener('input', function(){
        if (!st2.rows.length || !st2.map || st2.map.title === undefined) return;
        buildProducts();
        render2();
      });
    });
    $$('.preview-tabs button').forEach(function(b){
      b.addEventListener('click', function(){
        st2.pv = b.getAttribute('data-pv');
        $$('.preview-tabs button').forEach(function(x){ x.setAttribute('aria-selected', String(x === b)); });
        render2();
      });
    });
  }

  SK.registerT2Lang = render2;
  SK.registerT2Pro = render2;

  /* ========================================================
     wire everything
     ======================================================== */
  function boot(){
    st1.wmText = $('#t1WmText').value;
    sync1OffsetUI();
    wire1();
    build1RatioList();
    wire2();
    SK.onLang(function(){ SK.registerT1Lang(); render2(); });
    SK.onPro(function(){ update1Flags(); render2(); });
    SK.brand.onChange(function(b, prev){
      var wm = $('#t1WmText');
      if (!wm) return;
      var cur = (wm.value || '').trim();
      if (!cur || cur === prev.shop || cur === 'Your Shop Name' || cur === '내 스토어'){
        wm.value = b.shop || t('t3.sampleShop');
        st1.wmText = wm.value;
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
