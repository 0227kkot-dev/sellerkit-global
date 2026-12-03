/* ============================================================
   Tools 3–5: QR thank-you cards, size & care card, photo sorter
   ============================================================ */
(function(){
  'use strict';
  var $ = SK.$, $$ = SK.$$, t = SK.t, fmtNum = SK.fmtNum;
  var SERIF = '"Instrument Serif", Georgia, "Times New Roman", serif';
  var SANS = 'Inter, "Helvetica Neue", Arial, sans-serif';

  function spaced(ctx, text, x, y, gap){
    var cur = x;
    for (var i = 0; i < text.length; i++){
      ctx.fillText(text[i], cur, y);
      cur += ctx.measureText(text[i]).width + gap;
    }
    return cur;
  }
  function fitLine(ctx, text, maxW){
    var s = String(text || '');
    if (ctx.measureText(s).width <= maxW) return s;
    while (s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
    return s + '…';
  }
  function roundRect(ctx, x, y, w, h, r){
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ========================================================
     TAB 3: QR & thank-you card
     ======================================================== */
  var CARD_W = 1240, CARD_H = 1754;
  var st3 = {
    source: 'single', orders: [], active: 0, fileName: '',
    zoom: 'fit', format: 'a4',
    shop: 'Your Shop Name', msg: '', code: '', url: ''
  };
  function accent3(){ return (SK.brand.get() || {}).accent || '#1E4B3A'; }

  function readForm3(){
    st3.shop = $('#t3Shop').value.trim();
    st3.msg = $('#t3Msg').value.trim();
    st3.code = $('#t3Code').value.trim().toUpperCase();
    st3.url = $('#t3Url').value.trim();
  }

  function currentOrder(){
    if (st3.source === 'csv' && st3.orders.length){
      return st3.orders[Math.min(st3.active, st3.orders.length - 1)];
    }
    return {
      customer: $('#t3Customer').value.trim(),
      item: $('#t3Item').value.trim(),
      memo: $('#t3Memo').value.trim(),
      id: $('#t3OrderId').value.trim()
    };
  }

  /* The QR carries the shop link only. Etsy ignores ?code= parameters, so a
     discount code is printed on the card as text and the buyer types it at checkout. */
  function qrPayload(){
    return st3.url || '';
  }

  /* Etsy's policy: an Etsy seller may not send Etsy buyers off-platform for a
     purchase or an external discount. Warn when the link is not an Etsy page. */
  function offEtsyHost(){
    if (!st3.url) return '';
    var host = '';
    try { host = new URL(st3.url).hostname.toLowerCase(); } catch (e) { return ''; }
    if (!host) return '';
    if (host === 'etsy.com' || /\.etsy\.com$/.test(host)) return '';
    return host;
  }
  function sync3Policy(){
    var el = $('#t3Policy');
    if (!el) return;
    var host = offEtsyHost();
    if (host){
      el.textContent = t('t3.offEtsy', { host: host });
      el.hidden = false;
    } else {
      el.textContent = '';
      el.hidden = true;
    }
  }

  /* 4 x 6 in at 300 DPI: 1200 x 1800 px, monochrome-friendly for thermal printers */
  function draw3Label(cv, order){
    var W = 1200, H = 1800, M = 76;
    if (cv.width !== W || cv.height !== H){ cv.width = W; cv.height = H; }
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.strokeStyle = '#D8D4CC'; ctx.lineWidth = 2;
    ctx.strokeRect(32.5, 32.5, W - 65, H - 65);

    var shopName = st3.shop || (LANG === 'ko' ? '내 스토어' : 'YOUR SHOP NAME');
    ctx.fillStyle = '#000000';
    ctx.font = '400 48px ' + SERIF;
    ctx.fillText(fitLine(ctx, shopName, W - M * 2 - 220), M, 132);
    ctx.textAlign = 'right';
    ctx.font = '600 20px ' + SANS;
    if (order.id) ctx.fillText(fitLine(ctx, t('t3.orderLabel').toUpperCase() + ' ' + order.id, 280), W - M, 126);
    ctx.strokeStyle = '#000000'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(M, 166); ctx.lineTo(W - M, 166); ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = '700 18px ' + SANS;
    spaced(ctx, t('t3.cardLabel'), M, 214, 5.4);

    ctx.fillStyle = '#000000';
    ctx.font = '400 30px ' + SANS;
    var msg = st3.msg || t('t3.msgPh');
    var lines = SK.wrapText(ctx, msg, W - M * 2, 4);
    var y = 258;
    lines.forEach(function(ln){ ctx.fillText(ln, M, y); y += 40; });

    var cursor = Math.max(y + 24, 440);
    if (st3.code){
      var bh = 120;
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = '#000000'; ctx.lineWidth = 2;
      roundRect(ctx, M, cursor, W - M * 2, bh, 10); ctx.stroke();
      ctx.restore();
      ctx.font = '600 16px ' + SANS;
      spaced(ctx, t('t3.codeLabel').toUpperCase(), M + 22, cursor + 36, 2.4);
      ctx.fillStyle = '#000000';
      ctx.font = '700 46px ' + SANS;
      ctx.fillText(fitLine(ctx, st3.code, W - M * 2 - 44), M + 20, cursor + 94);
      cursor += bh + 26;
    }

    var detailTop = Math.max(cursor + 6, 600);
    if (order.customer || order.item){
      ctx.fillStyle = '#000000';
      ctx.font = '700 16px ' + SANS;
      spaced(ctx, t('t3.shipLabel'), M, detailTop, 2.4);
      var ly = detailTop + 44;
      if (order.customer){
        ctx.font = '700 40px ' + SANS;
        ctx.fillText(fitLine(ctx, order.customer, W - M * 2), M, ly);
        ly += 44;
      }
      if (order.item){
        ctx.font = '400 26px ' + SANS;
        ctx.fillText(fitLine(ctx, order.item, W - M * 2), M, ly);
        ly += 36;
      }
      detailTop = ly + 8;
    }
    if (order.memo){
      ctx.font = '700 27px ' + SANS;
      var memoLines = SK.wrapText(ctx, order.memo, W - M * 2 - 36, 3);
      var memoH = 40 + memoLines.length * 34;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#000000'; ctx.lineWidth = 3;
      roundRect(ctx, M, detailTop, W - M * 2, memoH, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#000000';
      ctx.font = '700 14px ' + SANS;
      spaced(ctx, t('t3.memoLabel'), M + 16, detailTop + 26, 2);
      ctx.font = '700 27px ' + SANS;
      var my = detailTop + 60;
      memoLines.forEach(function(ln){ ctx.fillText(ln, M + 16, my); my += 34; });
    }

    /* QR */
    var qrSize = 360, qrX = M, qrY = 1130;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#000000'; ctx.lineWidth = 2;
    roundRect(ctx, qrX - 10, qrY - 10, qrSize + 20, qrSize + 20, 4); ctx.fill(); ctx.stroke();
    var payload = qrPayload();
    if (payload){ SK.drawQR(ctx, payload, qrX, qrY, qrSize, '#000000', '#FFFFFF'); }
    else {
      ctx.strokeStyle = '#999999'; ctx.setLineDash([8, 6]);
      ctx.strokeRect(qrX, qrY, qrSize, qrSize); ctx.setLineDash([]);
      ctx.fillStyle = '#555555'; ctx.font = '500 20px ' + SANS; ctx.textAlign = 'center';
      ctx.fillText(t('t3.noUrl'), qrX + qrSize / 2, qrY + qrSize / 2);
    }
    var capX = qrX + qrSize + 40, capW = W - M - capX;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#000000';
    ctx.font = '700 28px ' + SANS;
    var capLines = SK.wrapText(ctx, t('t3.qrLabel'), capW, 2);
    var cy = qrY + 64;
    capLines.forEach(function(ln){ ctx.fillText(ln, capX, cy); cy += 36; });
    if (st3.code){
      ctx.font = '400 22px ' + SANS;
      ctx.fillText(fitLine(ctx, t('t3.qrLabel2'), capW), capX, cy + 4);
      cy += 34;
    }
    if (st3.url){
      ctx.fillStyle = '#444444';
      ctx.font = '400 18px ' + SANS;
      var ul = SK.wrapText(ctx, st3.url.replace(/^https?:\/\//, ''), capW, 3);
      ul.forEach(function(ln){ ctx.fillText(ln, capX, cy + 26); cy += 24; });
    }
    /* footer */
    ctx.strokeStyle = '#C9C4BA'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(M, 1660); ctx.lineTo(W - M, 1660); ctx.stroke();
    ctx.fillStyle = '#000000';
    ctx.font = '500 18px ' + SANS;
    ctx.textAlign = 'center';
    spacedCenter(ctx, fitLine(ctx, shopName + '  ·  ' + (LANG === 'ko' ? '감사합니다' : 'Thank you for your order'), W - M * 2 - 40), W / 2, 1704, 1.4);
    return cv;
  }

  function draw3Card(cv, order){
    var ctx = cv.getContext('2d');
    var W = CARD_W, H = CARD_H, M = 96;
    ctx.clearRect(0, 0, W, H);
    /* paper */
    ctx.fillStyle = '#FAF7F1'; ctx.fillRect(0, 0, W, H);
    var g = ctx.createRadialGradient(W * .5, H * .16, 40, W * .5, H * .5, H * .85);
    g.addColorStop(0, 'rgba(255,255,255,.8)');
    g.addColorStop(1, 'rgba(232,220,200,.36)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#E3D9C7'; ctx.lineWidth = 2;
    ctx.strokeRect(40.5, 40.5, W - 81, H - 81);

    /* header */
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#1C1B18';
    ctx.font = '400 54px ' + SERIF;
    var shopName = st3.shop || (LANG === 'ko' ? '내 스토어' : 'YOUR SHOP NAME');
    ctx.fillText(fitLine(ctx, shopName, W - M * 2 - 250), M, 140);

    ctx.textAlign = 'right';
    ctx.font = '600 19px ' + SANS;
    ctx.fillStyle = '#9A9384';
    if (order.id) ctx.fillText(fitLine(ctx, t('t3.orderLabel').toUpperCase() + ' ' + order.id, 300), W - M, 132);
    ctx.strokeStyle = '#E5DDCE'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(M, 184); ctx.lineTo(W - M, 184); ctx.stroke();

    /* eyebrow */
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7E5F2A';
    ctx.font = '600 21px ' + SANS;
    spaced(ctx, t('t3.cardLabel'), M, 240, 6.4);

    /* message */
    ctx.fillStyle = '#3E3A33';
    ctx.font = '400 36px ' + SANS;
    var msg = st3.msg || t('t3.msgPh');
    var lines = SK.wrapText(ctx, msg, W - M * 2, 4);
    var y = 298;
    lines.forEach(function(ln){ ctx.fillText(ln, M, y); y += 49; });

    /* discount code */
    if (st3.code){
      var boxY = 486, bx = M, bw = W - M * 2, bh = 138;
      ctx.save();
      ctx.setLineDash([9, 7]);
      ctx.strokeStyle = '#C9B68C'; ctx.lineWidth = 2.5;
      roundRect(ctx, bx, boxY, bw, bh, 14); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#9A9384';
      ctx.font = '600 16px ' + SANS;
      ctx.textAlign = 'left';
      spaced(ctx, t('t3.codeLabel').toUpperCase(), bx + 30, boxY + 40, 2.8);
      ctx.fillStyle = accent3();
      ctx.font = '600 54px ' + SANS;
      ctx.fillText(fitLine(ctx, st3.code, bw - 60), bx + 28, boxY + 104);
    }

    /* packing slip panel */
    var panelY = 700;
    var hasSlip = order.customer || order.item || order.memo;
    if (hasSlip){
      var px = M, pw = W - M * 2, pad = 30;
      var cursor = panelY + pad + 20;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#9A9384';
      ctx.font = '600 16px ' + SANS;
      spaced(ctx, t('t3.shipLabel'), px + pad, cursor, 2.8);
      cursor += 40;
      if (order.customer){
        ctx.fillStyle = '#1C1B18';
        ctx.font = '600 38px ' + SANS;
        ctx.fillText(fitLine(ctx, order.customer, pw - pad * 2), px + pad, cursor);
        cursor += 46;
      }
      if (order.item){
        ctx.fillStyle = '#3E3A33';
        ctx.font = '400 28px ' + SANS;
        ctx.fillText(fitLine(ctx, order.item, pw - pad * 2), px + pad, cursor);
        cursor += 40;
      }
      if (order.memo){
        ctx.font = '600 30px ' + SANS;
        var memoLines = SK.wrapText(ctx, order.memo, pw - pad * 2 - 40, 3);
        var memoH = 46 + memoLines.length * 40;
        ctx.fillStyle = '#FFFCF3';
        ctx.strokeStyle = '#1C1B18'; ctx.lineWidth = 3;
        roundRect(ctx, px + pad, cursor, pw - pad * 2, memoH, 10); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#7E5F2A';
        ctx.font = '700 15px ' + SANS;
        spaced(ctx, t('t3.memoLabel'), px + pad + 18, cursor + 30, 2.2);
        ctx.fillStyle = '#1C1B18';
        ctx.font = '600 30px ' + SANS;
        var my = cursor + 66;
        memoLines.forEach(function(ln){ ctx.fillText(ln, px + pad + 18, my); my += 40; });
        cursor += memoH;
      }
      var panelH = cursor - panelY + pad;
      ctx.strokeStyle = '#E5DDCE'; ctx.lineWidth = 2;
      roundRect(ctx, px, panelY, pw, panelH, 14); ctx.stroke();
    }

    /* QR */
    var qrSize = 360, qrX = Math.round((W - qrSize) / 2), qrY = 1104;
    var payload = qrPayload();
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#E5DDCE'; ctx.lineWidth = 2;
    roundRect(ctx, qrX - 16, qrY - 16, qrSize + 32, qrSize + 32, 8); ctx.fill(); ctx.stroke();
    var qrOk = payload ? SK.drawQR(ctx, payload, qrX, qrY, qrSize, '#1C1B18', '#FFFFFF') : null;
    if (!qrOk){
      ctx.save();
      ctx.strokeStyle = '#CFC4B0'; ctx.setLineDash([8, 6]);
      ctx.strokeRect(qrX, qrY, qrSize, qrSize);
      ctx.setLineDash([]);
      ctx.fillStyle = '#9A9384';
      ctx.font = '500 20px ' + SANS;
      ctx.textAlign = 'center';
      var errMsg = payload ? t('t3.qrLong') : t('t3.noUrl');
      var mlines = SK.wrapText(ctx, errMsg, qrSize - 44, 4);
      mlines.forEach(function(ln, i){ ctx.fillText(ln, qrX + qrSize / 2, qrY + 130 + i * 30); });
      ctx.restore();
    }
    /* caption */
    ctx.textAlign = 'center';
    ctx.fillStyle = accent3();
    ctx.font = '600 30px ' + SANS;
    ctx.fillText(fitLine(ctx, t('t3.qrLabel'), W - M * 2), W / 2, qrY + qrSize + 66);
    if (st3.code){
      ctx.fillStyle = '#736C60';
      ctx.font = '500 23px ' + SANS;
      ctx.fillText(fitLine(ctx, t('t3.qrLabel2'), W - M * 2), W / 2, qrY + qrSize + 100);
    }
    if (st3.url){
      ctx.fillStyle = '#736C60';
      ctx.font = '400 19px ' + SANS;
      ctx.fillText(fitLine(ctx, st3.url.replace(/^https?:\/\//, ''), W - M * 2 - 60), W / 2, qrY + qrSize + 134);
    }

    /* footer */
    ctx.strokeStyle = '#E5DDCE'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(M, 1636); ctx.lineTo(W - M, 1636); ctx.stroke();
    ctx.fillStyle = '#9A9384';
    ctx.font = '500 17px ' + SANS;
    ctx.textAlign = 'center';
    spacedCenter(ctx, fitLine(ctx, shopName + '  ·  ' + (LANG === 'ko' ? '감사합니다' : 'Thank you for your order'), W - M * 2 - 40), W / 2, 1676, 1.6);
    return cv;
  }

  function spacedCenter(ctx, text, cx, y, gap){
    ctx.save();
    ctx.textAlign = 'left';
    var w = 0;
    for (var i = 0; i < text.length; i++) w += ctx.measureText(text[i]).width + gap;
    w -= gap;
    spaced(ctx, text, cx - w / 2, y, gap);
    ctx.restore();
  }

  function sync3Samples(){
    var pairs = [
      ['#t3Shop', ['Your Shop Name', '내 스토어'], 't3.sampleShop'],
      ['#t3Msg', [I18N.en['t3.msgPh'], I18N.ko['t3.msgPh']], 't3.msgPh'],
      ['#t3Customer', ['Sarah M.', '김하나'], 't3.sampleCustomer'],
      ['#t3Item', ['Custom name print, A4', '이름 각인 프린트 A4'], 't3.sampleItem'],
      ['#t3Memo', ['Name: Emma · Font: serif · Colour: sage', '이름: 엠마 / 글꼴: 명조 / 색: 세이지'], 't3.sampleMemo']
    ];
    pairs.forEach(function(row){
      var el = $(row[0]);
      if (!el) return;
      var v = (el.value || '').trim();
      if (!v || row[1].indexOf(v) >= 0) el.value = t(row[2]);
    });
  }

  function render3(){
    readForm3();
    sync3Policy();
    var order = currentOrder();
    var label = st3.format === 'label';
    var full = $('#cardCanvas');
    if (label) draw3Label(full, order); else draw3Card(full, order);
    var prev = $('#t3Preview');
    var pw = 620, ph = label ? 930 : 877;
    if (prev.width !== pw || prev.height !== ph){ prev.width = pw; prev.height = ph; }
    var pctx = prev.getContext('2d');
    pctx.clearRect(0, 0, pw, ph);
    pctx.imageSmoothingQuality = 'high';
    pctx.drawImage(full, 0, 0, pw, ph);
    var frame = prev.parentNode;
    frame.style.maxWidth = label ? '360px' : '392px';
    $('#t3Dims').textContent = label ? t('t3.labelDims') : t('t3.cardDims');
    $('#t3DlOne').textContent = label ? t('t3.dlLabel') : t('t3.dlOne');
    $('#t3DlSheet').textContent = label ? t('t3.dlLabels') : t('t3.dlSheet');
    var note = $('#t3BatchNote');
    if (st3.orders.length && st3.source === 'csv'){
      note.textContent = SK.isPro()
        ? (label ? t('t3.batchLabels', { n: st3.orders.length })
                 : t('t3.batchPro', { n: st3.orders.length, p: Math.ceil(st3.orders.length / 4) }))
        : t('t3.batchFree');
    } else {
      note.textContent = SK.isPro() ? (label ? t('t3.labelNote') : '') : t('t3.batchFree');
    }
  }

  function renderOrders3(){
    var host = $('#t3Orders');
    if (!st3.orders.length){ host.innerHTML = ''; return; }
    host.innerHTML = st3.orders.map(function(o, i){
      return '<button type="button" class="order-card" data-i="' + i + '" style="text-align:left;' + (i === st3.active ? 'border-color:var(--pine);box-shadow:0 0 0 1px var(--pine)' : '') + '">' +
        '<span class="oc-top">#' + (i + 1) + (o.id ? ' · ' + SK.escapeHtml(o.id) : '') + '</span>' +
        '<b>' + SK.escapeHtml(o.customer || o.item || '-') + '</b>' +
        (o.item ? '<span class="oc-top">' + SK.escapeHtml(o.item) + '</span>' : '') +
        (o.memo ? '<span class="memo-box">' + SK.escapeHtml(o.memo) + '</span>' : '') +
        '</button>';
    }).join('');
    $$('.order-card', host).forEach(function(b){
      b.addEventListener('click', function(){
        st3.active = +b.getAttribute('data-i');
        renderOrders3();
        render3();
      });
    });
  }

  function parseOrders3(text){
    var rows = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(function(l){ return l.trim(); });
    if (rows.length < 2) return [];
    function split(line){
      var out = [], cur = '', q = false;
      for (var i = 0; i < line.length; i++){
        var c = line[i];
        if (q){
          if (c === '"' && line[i + 1] === '"'){ cur += '"'; i++; }
          else if (c === '"') q = false;
          else cur += c;
        } else if (c === '"') q = true;
        else if (c === ','){ out.push(cur); cur = ''; }
        else cur += c;
      }
      out.push(cur);
      return out;
    }
    var head = split(rows[0]).map(function(h){ return h.trim().toLowerCase().replace(/[^a-z]/g, ''); });
    function idx(names){
      for (var i = 0; i < names.length; i++){ var k = head.indexOf(names[i]); if (k >= 0) return k; }
      return -1;
    }
    var iName = idx(['customername','name','customer','buyer','recipient']);
    var iItem = idx(['item','itemname','product','productname','title']);
    var iNote = idx(['note','memo','personalization','personalisation','customization','customisation','message']);
    var iId = idx(['order','ordernumber','orderid','orderno','id']);
    return rows.slice(1).map(function(line){
      var c = split(line);
      return {
        customer: iName >= 0 ? (c[iName] || '').trim() : '',
        item: iItem >= 0 ? (c[iItem] || '').trim() : '',
        memo: iNote >= 0 ? (c[iNote] || '').trim() : '',
        id: iId >= 0 ? (c[iId] || '').trim() : ''
      };
    }).filter(function(o){ return o.customer || o.item || o.memo; });
  }

  function download3Card(){
    readForm3();
    var label = st3.format === 'label';
    var order = currentOrder();
    var payload = qrPayload();
    if (payload && !SK.QR.encode(payload)){ SK.toast(t('t3.qrLong'), true); return; }
    var cv = document.createElement('canvas');
    cv.width = label ? 1200 : CARD_W;
    cv.height = label ? 1800 : CARD_H;
    if (label) draw3Label(cv, order); else draw3Card(cv, order);
    SK.canvasToBlob(cv, 'image/png').then(function(blob){
      var base = SK.slugify(order.id || order.customer || 'card', 'card');
      var name = label ? ('label-' + base + '-4x6-300dpi.png') : ('thankyou-' + base + '-a6-300dpi.png');
      SK.saveBlob(blob, name);
      SK.toast(t(label ? 't3.labelSaved' : 't3.cardSaved', { f: name }));
    }).catch(function(e){ console.error(e); SK.toast(t('toast.err'), true); });
  }

  function download3Sheets(){
    readForm3();
    if (!SK.isPro()){ SK.openModal(); return; }
    if (!st3.orders.length){ SK.toast(t('t3.noOrders'), true); return; }
    var payload = qrPayload();
    if (payload && !SK.QR.encode(payload)){ SK.toast(t('t3.qrLong'), true); return; }

    if (st3.format === 'label'){
      var files = [], chainL = Promise.resolve();
      st3.orders.forEach(function(o, i){
        chainL = chainL.then(function(){
          var lc = document.createElement('canvas');
          lc.width = 1200; lc.height = 1800;
          draw3Label(lc, o);
          return SK.canvasToBlob(lc, 'image/png').then(function(b){ return b.arrayBuffer(); });
        }).then(function(buf){
          files.push({
            name: 'label-' + SK.pad2(i + 1) + '-' + SK.slugify(o.id || o.customer || 'order', 'label') + '-4x6-300dpi.png',
            bytes: new Uint8Array(buf)
          });
        });
      });
      chainL.then(function(){
        var name = 'thankyou-labels-' + files.length + '.zip';
        SK.saveBlob(SK.makeZip(files), name);
        SK.toast(t('t3.labelsSaved', { n: files.length, f: name }));
      }).catch(function(e){ console.error(e); SK.toast(t('toast.err'), true); });
      return;
    }

    var card = document.createElement('canvas');
    card.width = CARD_W; card.height = CARD_H;
    var pages = Math.ceil(st3.orders.length / 4);
    var sheets = [], chain = Promise.resolve();
    for (var p = 0; p < pages; p++){
      (function(pi){
        chain = chain.then(function(){
          var sheet = document.createElement('canvas');
          sheet.width = CARD_W * 2; sheet.height = CARD_H * 2;
          var ctx = sheet.getContext('2d');
          ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, sheet.width, sheet.height);
          for (var k = 0; k < 4; k++){
            var oi = pi * 4 + k;
            if (oi >= st3.orders.length) break;
            draw3Card(card, st3.orders[oi]);
            var cx = (k % 2) * CARD_W, cy = Math.floor(k / 2) * CARD_H;
            ctx.drawImage(card, 0, 0, CARD_W, CARD_H, cx, cy, CARD_W, CARD_H);
            ctx.strokeStyle = '#ECE8E0'; ctx.lineWidth = 1;
            ctx.strokeRect(cx + .5, cy + .5, CARD_W - 1, CARD_H - 1);
          }
          return SK.canvasToBlob(sheet, 'image/png').then(function(b){ return b.arrayBuffer(); });
        }).then(function(buf){
          sheets.push({ name: 'thankyou-sheet-' + (pi + 1) + '-a4-300dpi.png', bytes: new Uint8Array(buf) });
        });
      })(p);
    }
    chain.then(function(){
      var name = 'thankyou-sheets-' + pages + '.zip';
      SK.saveBlob(SK.makeZip(sheets), name);
      SK.toast(t('t3.sheetsSaved', { p: pages, n: st3.orders.length, f: name }));
    }).catch(function(e){ console.error(e); SK.toast(t('toast.err'), true); });
  }

  function set3Source(v){
    st3.source = v;
    $$('#t3Source button').forEach(function(b){ b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === v)); });
    $('#t3Single').hidden = v !== 'single';
    $('#t3CsvBox').hidden = v !== 'csv';
    render3();
  }

  function wire3(){
    ['#t3Shop', '#t3Msg', '#t3Code', '#t3Url', '#t3Customer', '#t3Item', '#t3Memo', '#t3OrderId'].forEach(function(sel){
      $(sel).addEventListener('input', function(){ render3(); });
    });
    $$('#t3Source button').forEach(function(b){
      b.addEventListener('click', function(){ set3Source(b.getAttribute('data-v')); });
    });
    $$('#t3Format button').forEach(function(b){
      b.addEventListener('click', function(){
        st3.format = b.getAttribute('data-v');
        $$('#t3Format button').forEach(function(x){ x.setAttribute('aria-pressed', String(x === b)); });
        render3();
      });
    });
    $('#t3DlOne').addEventListener('click', download3Card);
    $('#t3DlSheet').addEventListener('click', download3Sheets);
    var input = $('#t3File');
    $('#t3Pick').addEventListener('click', function(){ input.click(); });
    input.addEventListener('change', function(){
      var f = input.files && input.files[0];
      input.value = '';
      if (!f) return;
      SK.readText(f).then(function(txt){
        st3.orders = parseOrders3(txt);
        st3.active = 0;
        $('#t3CsvState').textContent = st3.orders.length ? t('t3.csvLoaded', { n: st3.orders.length }) : t('t3.csvNone');
        renderOrders3();
        render3();
      });
    });
    var dz = $('#t3Drop');
    ['dragenter', 'dragover'].forEach(function(ev){
      dz.addEventListener(ev, function(e){ e.preventDefault(); dz.classList.add('is-over'); });
    });
    ['dragleave', 'dragend'].forEach(function(ev){
      dz.addEventListener(ev, function(e){ e.preventDefault(); dz.classList.remove('is-over'); });
    });
    dz.addEventListener('drop', function(e){
      e.preventDefault(); dz.classList.remove('is-over');
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (!f) return;
      SK.readText(f).then(function(txt){
        st3.orders = parseOrders3(txt);
        st3.active = 0;
        $('#t3CsvState').textContent = st3.orders.length ? t('t3.csvLoaded', { n: st3.orders.length }) : t('t3.csvNone');
        renderOrders3();
        render3();
      });
    });
    $('#t3Msg').value = t('t3.msgPh');
    $('#t3Shop').value = LANG === 'ko' ? '내 스토어' : 'Your Shop Name';
    $('#t3Code').value = 'THANKYOU10';
    /* sample order so the card is complete on first open; replace with real data */
    $('#t3Customer').value = 'Sarah M.';
    $('#t3Item').value = 'Custom name print, A4';
    $('#t3Memo').value = 'Name: Emma · Font: serif · Colour: sage';
    $('#t3OrderId').value = 'ETSY-1042';
    $('#t3Url').value = 'https://www.etsy.com/shop/YourShopName';
    sync3Samples();
    render3();
  }

  /* ========================================================
     TAB 4: size & care card
     ======================================================== */
  var PRESETS = {
    apparel: [
      { key: 't4.rowChest', inch: 20 },
      { key: 't4.rowLength', inch: 27 },
      { key: 't4.rowShoulder', inch: 17.5 },
      { key: 't4.rowSleeve', inch: 24 }
    ],
    ring: [
      { key: 't4.rowInside', inch: 0.68 },
      { key: 't4.rowBand', inch: 0.1 }
    ],
    poster: [
      { key: 't4.rowA4', inch: 11.69 },
      { key: 't4.rowA3', inch: 16.54 },
      { key: 't4.rowA2', inch: 23.39 }
    ],
    mug: [
      { key: 't4.rowHeight', inch: 3.8 },
      { key: 't4.rowDiameter', inch: 3.2 }
    ]
  };
  var CARE = ['machine30', 'hand', 'noBleach', 'ironLow', 'tumbleLow', 'noTumble', 'dryClean', 'noIron'];
  var st4 = { preset: 'apparel', rows: [], care: { machine30: true, noBleach: true }, theme: 'white', unit: 'in' };
  var DATE_KEY = 'sellerkit.size.day';

  function themeColors(theme){
    if (theme === 'charcoal') return { bg: '#1F1D1A', ink: '#F5EFE3', soft: '#B8AF9D', line: '#3B3732', accent: '#C9B98F' };
    if (theme === 'cream') return { bg: '#FAF7F1', ink: '#1C1B18', soft: '#736C60', line: '#E2D8C6', accent: '#1E4B3A' };
    return { bg: '#FFFFFF', ink: '#1C1B18', soft: '#736C60', line: '#E6E2DA', accent: '#1E4B3A' };
  }

  function build4Rows(){
    st4.rows = PRESETS[st4.preset].map(function(r){
      return { key: r.key, inch: r.inch };
    });
    render4Rows();
    draw4();
  }
  function render4Rows(){
    var host = $('#t4Rows');
    var cmFirst = st4.unit === 'cm';
    var firstU = cmFirst ? 'cm' : 'in';
    var secondU = cmFirst ? 'in' : 'cm';
    var head = $('#t4Head');
    if (head){
      var cells = head.children;
      if (cells[1]) cells[1].textContent = t(firstU === 'in' ? 't4.unitIn' : 't4.unitCm');
      if (cells[3]) cells[3].textContent = t(secondU === 'in' ? 't4.unitIn' : 't4.unitCm');
    }
    function val(inch, u){
      return Math.round(inch * (u === 'cm' ? 254 : 100)) / 100;
    }
    host.innerHTML = st4.rows.map(function(r, i){
      return '<div class="size-row" data-i="' + i + '">' +
        '<span class="sl">' + t(r.key) + '</span>' +
        '<input type="text" inputmode="decimal" data-u="' + firstU + '" class="is-primary" value="' + val(r.inch, firstU) + '" aria-label="' + t(r.key) + ' ' + firstU + '">' +
        '<span class="u">=</span>' +
        '<input type="text" inputmode="decimal" data-u="' + secondU + '" value="' + val(r.inch, secondU) + '" aria-label="' + t(r.key) + ' ' + secondU + '">' +
        '</div>';
    }).join('');
    $$('.size-row input', host).forEach(function(inp){
      inp.addEventListener('input', function(){
        var i = +inp.parentNode.getAttribute('data-i');
        var v = parseFloat(inp.value.replace(',', '.'));
        if (!isFinite(v)) return;
        if (inp.getAttribute('data-u') === 'in'){
          st4.rows[i].inch = v;
          inp.parentNode.querySelector('[data-u="cm"]').value = Math.round(v * 2.54 * 100) / 100;
        } else {
          st4.rows[i].inch = v / 2.54;
          inp.parentNode.querySelector('[data-u="in"]').value = Math.round((v / 2.54) * 100) / 100;
        }
        draw4();
      });
    });
  }

  function render4Care(){
    var host = $('#t4Care');
    host.innerHTML = CARE.map(function(k){
      return '<button type="button" class="care-chip" data-care="' + k + '" aria-pressed="' + !!st4.care[k] + '">' +
        '<svg viewBox="0 0 40 40" aria-hidden="true">' + careSvg(k) + '</svg><span>' + t('t4.care' + k.charAt(0).toUpperCase() + k.slice(1)) + '</span></button>';
    }).join('');
    $$('.care-chip', host).forEach(function(b){
      b.addEventListener('click', function(){
        var k = b.getAttribute('data-care');
        st4.care[k] = !st4.care[k];
        b.setAttribute('aria-pressed', String(!!st4.care[k]));
        draw4();
      });
    });
  }

  /* care symbols as inline SVG paths, used both in the panel and on the canvas */
  function careSvg(k){
    var s = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
    switch (k){
      case 'machine30': return '<path d="M6 14h28v16a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" ' + s + '/><path d="M9 22c3 0 3 3 6 3s3-3 6-3 3 3 6 3 3-3 6-3" ' + s + '/><text x="20" y="18" font-size="9" font-family="Arial" text-anchor="middle" fill="currentColor">30</text>';
      case 'hand': return '<path d="M6 16h28v14a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" ' + s + '/><path d="M15 16V9a2 2 0 0 1 4 0v7M19 16V7.5a2 2 0 0 1 4 0V16M23 16v-5a2 2 0 0 1 4 0v5" ' + s + '/>';
      case 'noBleach': return '<path d="M20 6 34 32H6z" ' + s + '/><path d="M12 12 28 28M28 12 12 28" ' + 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>';
      case 'ironLow': return '<path d="M8 28h24a4 4 0 0 0-4-4H14l3-9h11a4 4 0 0 0-4-4h-9l-2 6" ' + s + '/><circle cx="20" cy="32" r="1.6" fill="currentColor"/>';
      case 'tumbleLow': return '<rect x="8" y="8" width="24" height="24" rx="3" ' + s + '/><circle cx="20" cy="20" r="7" ' + s + '/><circle cx="20" cy="20" r="1.6" fill="currentColor"/>';
      case 'noTumble': return '<rect x="8" y="8" width="24" height="24" rx="3" ' + s + '/><circle cx="20" cy="20" r="7" ' + s + '/><path d="M10 10l20 20" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>';
      case 'dryClean': return '<circle cx="20" cy="20" r="12" ' + s + '/><path d="M17 27V13h3.5a4 4 0 0 1 0 8H17" ' + s + '/>';
      case 'noIron': return '<path d="M8 28h24a4 4 0 0 0-4-4H14l3-9h11a4 4 0 0 0-4-4h-9l-2 6" ' + s + '/><path d="M8 8l24 24" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>';
      default: return '';
    }
  }

  function drawCareIcon(ctx, k, x, y, size, color){
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 40, size / 40);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.2;
    ctx.beginPath();
    switch (k){
      case 'machine30':
        roundRect(ctx, 6, 14, 28, 19, 3); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(9, 23); ctx.bezierCurveTo(12, 23, 12, 26, 15, 26);
        ctx.bezierCurveTo(18, 26, 18, 23, 21, 23); ctx.bezierCurveTo(24, 23, 24, 26, 27, 26);
        ctx.stroke();
        ctx.font = '600 8px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('30', 20, 18.5); break;
      case 'hand':
        roundRect(ctx, 6, 16, 28, 17, 3); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(15, 16); ctx.lineTo(15, 9); ctx.arc(17, 9, 2, Math.PI, 0);
        ctx.lineTo(19, 16); ctx.moveTo(19, 16); ctx.lineTo(19, 7.5); ctx.arc(21, 7.5, 2, Math.PI, 0);
        ctx.lineTo(23, 16); ctx.moveTo(23, 16); ctx.lineTo(23, 11); ctx.arc(25, 11, 2, Math.PI, 0); ctx.lineTo(27, 16);
        ctx.stroke(); break;
      case 'noBleach':
        ctx.moveTo(20, 6); ctx.lineTo(34, 32); ctx.lineTo(6, 32); ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(12, 12); ctx.lineTo(28, 28); ctx.moveTo(28, 12); ctx.lineTo(12, 28); ctx.stroke(); break;
      case 'ironLow':
        ctx.moveTo(8, 28); ctx.lineTo(32, 28); ctx.arc(28, 24, 4, 0, Math.PI, true);
        ctx.lineTo(14, 24); ctx.lineTo(17, 15); ctx.lineTo(28, 15); ctx.arc(24, 11, 4, 0, Math.PI, true);
        ctx.lineTo(15, 11); ctx.lineTo(13, 17); ctx.stroke();
        ctx.beginPath(); ctx.arc(20, 33, 1.6, 0, Math.PI * 2); ctx.fill(); break;
      case 'tumbleLow':
        ctx.rect(8, 8, 24, 24); ctx.stroke();
        ctx.beginPath(); ctx.arc(20, 20, 7, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(20, 20, 1.6, 0, Math.PI * 2); ctx.fill(); break;
      case 'noTumble':
        ctx.rect(8, 8, 24, 24); ctx.stroke();
        ctx.beginPath(); ctx.arc(20, 20, 7, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(10, 10); ctx.lineTo(30, 30); ctx.stroke(); break;
      case 'dryClean':
        ctx.beginPath(); ctx.arc(20, 20, 12, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(17, 27); ctx.lineTo(17, 13); ctx.lineTo(20.5, 13);
        ctx.arc(20.5, 17, 4, -Math.PI / 2, Math.PI / 2); ctx.lineTo(17, 21); ctx.stroke(); break;
      case 'noIron':
        ctx.moveTo(8, 28); ctx.lineTo(32, 28); ctx.arc(28, 24, 4, 0, Math.PI, true);
        ctx.lineTo(14, 24); ctx.lineTo(17, 15); ctx.lineTo(28, 15); ctx.arc(24, 11, 4, 0, Math.PI, true);
        ctx.lineTo(15, 11); ctx.lineTo(13, 17); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(8, 8); ctx.lineTo(32, 32); ctx.stroke(); break;
    }
    ctx.restore();
  }

  function draw4(){
    var cv = $('#t4Canvas');
    var W = 1080, H = 1080;
    if (cv.width !== W){ cv.width = W; cv.height = H; }
    var ctx = cv.getContext('2d');
    var c = themeColors(st4.theme);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = c.bg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = c.line; ctx.lineWidth = 2;
    ctx.strokeRect(48.5, 48.5, W - 97, H - 97);

    var M = 110;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    var bAccent = (SK.brand.get() || {}).accent || '#1E4B3A';
    var shopLine = ($('#t4Shop').value || '').trim() || (LANG === 'ko' ? '내 스토어' : 'YOUR SHOP NAME');
    ctx.fillStyle = st4.theme === 'charcoal' ? c.accent : bAccent;
    ctx.font = '600 21px ' + SANS;
    spaced(ctx, shopLine.toUpperCase().slice(0, 30), M, 132, 3.4);

    ctx.fillStyle = c.ink;
    ctx.font = '400 84px ' + SERIF;
    ctx.fillText(fitLine(ctx, $('#t4Title').value.trim() || t('t4.sizeTitle'), W - M * 2), M, 250);
    ctx.strokeStyle = c.line; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(M, 300); ctx.lineTo(W - M, 300); ctx.stroke();

    /* measurement rows */
    var rows = st4.rows;
    var rowH = rows.length > 4 ? 88 : 104;
    var top = 360;
    var labelW = 420;
    rows.forEach(function(r, i){
      var y = top + i * rowH;
      ctx.fillStyle = c.ink;
      ctx.font = '500 32px ' + SANS;
      ctx.textAlign = 'left';
      ctx.fillText(fitLine(ctx, t(r.key), labelW), M, y + 40);
      ctx.textAlign = 'right';
      ctx.font = '600 32px ' + SANS;
      var prim = st4.unit === 'cm'
        ? { v: (Math.round(r.inch * 254) / 100) + ' cm', v2: (Math.round(r.inch * 100) / 100) + ' in' }
        : { v: (Math.round(r.inch * 100) / 100) + ' in', v2: (Math.round(r.inch * 254) / 100) + ' cm' };
      ctx.fillText(prim.v, W - M - 300, y + 40);
      ctx.fillStyle = c.soft;
      ctx.fillText(prim.v2, W - M, y + 40);
      ctx.strokeStyle = c.line; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(M, y + 64); ctx.lineTo(W - M, y + 64); ctx.stroke();
    });

    /* care icons */
    var active = CARE.filter(function(k){ return st4.care[k]; }).slice(0, 5);
    if (active.length){
      var iconY = Math.min(800, Math.max(600, 360 + rows.length * rowH + 80));
      var gap = (W - M * 2) / Math.max(active.length, 1);
      active.forEach(function(k, i){
        var cx = M + gap * i + gap / 2;
        drawCareIcon(ctx, k, cx - 38, iconY, 76, c.ink);
        ctx.fillStyle = c.soft;
        ctx.font = '500 19px ' + SANS;
        ctx.textAlign = 'center';
        ctx.fillText(fitLine(ctx, t('t4.care' + k.charAt(0).toUpperCase() + k.slice(1)), gap - 10), cx, iconY + 116);
      });
    }

    ctx.fillStyle = c.soft;
    ctx.font = '500 20px ' + SANS;
    ctx.textAlign = 'center';
    spacedCenter(ctx, LANG === 'ko' ? '1인치 = 2.54 cm' : '1 inch = 2.54 cm', W / 2, H - 96, 1.6);
  }

  function todayKey(){
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function sizeUsedToday(){
    try {
      var raw = JSON.parse(localStorage.getItem(DATE_KEY) || '{}');
      if (raw.date === todayKey()) return raw.n || 0;
    } catch (e) {}
    return 0;
  }
  function bumpSizeUse(){
    try { localStorage.setItem(DATE_KEY, JSON.stringify({ date: todayKey(), n: sizeUsedToday() + 1 })); } catch (e) {}
  }
  function refresh4Limit(){
    var el = $('#t4Limit');
    if (!el) return;
    el.querySelector('span').textContent = t('t4.limitFree');
    el.classList.remove('warn');
  }

  function download4(){
    draw4();
    var cv = $('#t4Canvas');
    SK.canvasToBlob(cv, 'image/png').then(function(blob){
      var name = 'size-care-' + SK.slugify(st4.preset, 'card') + '-' + st4.theme + '.png';
      SK.saveBlob(blob, name);
      SK.toast(t('t4.saved', { f: name }));
    }).catch(function(e){ console.error(e); SK.toast(t('toast.err'), true); });
  }

  /* the placeholder shop name follows the interface language until the seller types their own */
  function sync4Shop(){
    var el = $('#t4Shop');
    if (!el) return;
    var cur = (el.value || '').trim();
    if (!cur || cur === 'Your Shop Name' || cur === '내 스토어'){
      el.value = LANG === 'ko' ? '내 스토어' : 'Your Shop Name';
    }
  }

  function sync4Theme(){
    $$('#t4Theme button').forEach(function(x){
      x.setAttribute('aria-pressed', String(x.getAttribute('data-v') === st4.theme));
    });
  }

  function wire4(){
    $$('#t4Preset button, #t4Preset2 button').forEach(function(b){
      b.addEventListener('click', function(){
        st4.preset = b.getAttribute('data-v');
        $$('#t4Preset button, #t4Preset2 button').forEach(function(x){ x.setAttribute('aria-pressed', String(x === b)); });
        build4Rows();
      });
    });
    $$('#t4Unit button').forEach(function(b){
      b.addEventListener('click', function(){
        st4.unit = b.getAttribute('data-v');
        $$('#t4Unit button').forEach(function(x){ x.setAttribute('aria-pressed', String(x === b)); });
        render4Rows();
        draw4();
      });
    });
    $$('#t4Theme button').forEach(function(b){
      b.addEventListener('click', function(){
        var v = b.getAttribute('data-v');
        st4.theme = v;
        $$('#t4Theme button').forEach(function(x){ x.setAttribute('aria-pressed', String(x === b)); });
        draw4();
      });
    });
    $('#t4Shop').addEventListener('input', draw4);
    $('#t4Title').addEventListener('input', draw4);
    $('#t4Dl').addEventListener('click', download4);
    render4Care();
    refresh4Limit();
    sync4Theme();
  }

  /* ========================================================
     TAB 5: batch photo sorter
     ======================================================== */
  var st5 = {
    items: [], activeId: null, brushOn: true, brush: 12,
    prefix: 'item', nextGroup: 1, maxSide: 2000, quality: 92,
    draw: { on: false, last: null, stroke: null }
  };
  function maxPhotos(){ return SK.isPro() ? 30 : 8; }

  function current5(){
    for (var i = 0; i < st5.items.length; i++) if (st5.items[i].id === st5.activeId) return st5.items[i];
    return null;
  }
  function groupOf(item){ return item.group; }
  function nameOf(item){
    var gi = item.group, idx = 0;
    for (var i = 0; i < st5.items.length; i++){
      if (st5.items[i].group === gi) idx++;
      if (st5.items[i] === item) break;
    }
    return (st5.prefix || 'item') + '-' + SK.pad2(gi) + '_' + idx + '.jpg';
  }

  function render5Grid(){
    var host = $('#t5Grid');
    host.innerHTML = st5.items.map(function(it){
      return '<div class="photo-cell' + (it.id === st5.activeId ? ' is-on' : '') + '" data-id="' + it.id + '">' +
        '<img src="' + it.url + '" alt="" style="transform:rotate(' + it.rot + 'deg)">' +
        '<span class="pc-tag">' + SK.pad2(it.group) + '</span>' +
        (it.rot ? '<span class="pc-rot">' + it.rot + '°</span>' : '') +
        '<button type="button" class="pc-x" data-del="' + it.id + '" aria-label="Remove">×</button>' +
        '<span class="pc-name">' + SK.escapeHtml(nameOf(it)) + '</span></div>';
    }).join('');
    $$('.photo-cell', host).forEach(function(cell){
      cell.addEventListener('click', function(ev){
        if (ev.target.hasAttribute('data-del')) return;
        st5.activeId = cell.getAttribute('data-id');
        render5Grid(); render5Canvas(); render5List();
      });
    });
    $$('[data-del]', host).forEach(function(b){
      b.addEventListener('click', function(){ remove5(b.getAttribute('data-del')); });
    });
    $('#t5Work').hidden = st5.items.length === 0;
    $('#t5Drop').classList.toggle('compact', st5.items.length > 0);
  }

  function render5List(){
    var host = $('#t5List');
    host.innerHTML = st5.items.map(function(it){
      return '<div class="order-card" style="' + (it.id === st5.activeId ? 'border-color:var(--pine)' : '') + '">' +
        '<span class="oc-top"><span class="group-chip' + (it.group === st5.nextGroup - 1 ? ' new' : '') + '">' + t('t5.group', { n: it.group }) + '</span>' +
        '<b class="mono" style="margin-left:auto">' + SK.escapeHtml(nameOf(it)) + '</b></span></div>';
    }).join('');
    var groups = st5.items.length ? st5.items[st5.items.length - 1].group : 0;
    $('#t5Count').textContent = groups === 1
      ? t('t5.countOne', { n: st5.items.length, max: maxPhotos() })
      : t('t5.count', { n: st5.items.length, max: maxPhotos(), g: groups });
    $('#t5SampleName').textContent = t('t5.sampleName', { p: st5.prefix || 'item' });
    var zipBtn = $('#t5DlZip');
    if (zipBtn) zipBtn.disabled = st5.items.length === 0;
    var oneBtn = $('#t5DlOne');
    if (oneBtn) oneBtn.disabled = !st5.activeId;
  }

  function canvasFit(cv, it){
    var wrap = cv.parentNode;
    var maxW = wrap.clientWidth - 24 || 600;
    var maxH = 400;
    var iw = (it.rot % 180 === 0) ? it.w : it.h;
    var ih = (it.rot % 180 === 0) ? it.h : it.w;
    var s = Math.min(maxW / iw, maxH / ih, 1);
    cv.width = Math.max(1, Math.round(iw * s));
    cv.height = Math.max(1, Math.round(ih * s));
    cv.style.width = cv.width + 'px';
    cv.style.height = cv.height + 'px';
  }

  function drawRotated(ctx, img, rot, W, H){
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(rot * Math.PI / 180);
    var rw = (rot % 180 === 0) ? iw : ih, rh = (rot % 180 === 0) ? ih : iw;
    var s = Math.max(W / rw, H / rh);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, -iw * s / 2, -ih * s / 2, iw * s, ih * s);
    ctx.restore();
  }

  function dab(ctx, cv, nx, ny, nr){
    var R = Math.max(3, nr * cv.width);
    var cx = nx * cv.width, cy = ny * cv.height;
    var x = Math.max(0, cx - R), y = Math.max(0, cy - R);
    var w = Math.min(cv.width - x, R * 2), h = Math.min(cv.height - y, R * 2);
    if (w < 3 || h < 3) return;
    var tmp = document.createElement('canvas');
    var blocks = Math.max(3, Math.round(R / 3));
    tmp.width = blocks;
    tmp.height = Math.max(2, Math.round(blocks * h / w));
    var tc = tmp.getContext('2d');
    tc.imageSmoothingEnabled = true;
    tc.drawImage(cv, x, y, w, h, 0, 0, tmp.width, tmp.height);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, x, y, w, h);
    ctx.restore();
  }

  function render5Canvas(){
    var it = current5();
    var cv = $('#t5Canvas');
    if (!it){ cv.width = 600; cv.height = 400; cv.getContext('2d').clearRect(0, 0, 600, 400); $('#t5SelName').textContent = '-'; return; }
    canvasFit(cv, it);
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    drawRotated(ctx, it.img, it.rot, cv.width, cv.height);
    it.strokes.forEach(function(stroke){
      stroke.forEach(function(p){ dab(ctx, cv, p.x, p.y, p.r); });
    });
    $('#t5SelName').textContent = nameOf(it);
  }

  function add5Files(files){
    if (!files || !files.length) return;
    var room = maxPhotos() - st5.items.length;
    if (room <= 0){
      if (!SK.isPro()) SK.openModal();
      else SK.toast(t('t5.limitPro'), true);
      return;
    }
    var take = Array.prototype.slice.call(files, 0, room);
    var added = 0;
    var chain = Promise.resolve();
    take.forEach(function(f){
      chain = chain.then(function(){
        if (!/^image\//.test(f.type || '')){ return; }
        return SK.loadImageFromBlob(f).then(function(img){
          var url = img.src;
          var it = {
            id: 'p' + Math.random().toString(36).slice(2, 8),
            url: url, img: img, w: img.naturalWidth, h: img.naturalHeight,
            rot: 0, strokes: [], group: st5.nextGroup
          };
          st5.items.push(it);
          added++;
          if (!st5.activeId) st5.activeId = it.id;
        }).catch(function(){});
      });
    });
    chain.then(function(){
      if (added) SK.toast(added === 1 ? t('t5.addedOne') : t('t5.added', { n: added }));
      if (files.length > take.length){
        if (!SK.isPro()) SK.openModal();
        else SK.toast(t('t5.limitPro'), true);
      }
      render5Grid(); render5List(); render5Canvas();
    });
  }

  function remove5(id){
    for (var i = 0; i < st5.items.length; i++){
      if (st5.items[i].id === id){
        try { URL.revokeObjectURL(st5.items[i].url); } catch (e) {}
        st5.items.splice(i, 1);
        if (st5.activeId === id) st5.activeId = st5.items.length ? st5.items[Math.max(0, i - 1)].id : null;
        break;
      }
    }
    render5Grid(); render5List(); render5Canvas();
  }

  function rotate5(it, dir){
    it.rot = ((it.rot + (dir === 'left' ? 270 : 90)) % 360 + 360) % 360;
    it.strokes = it.strokes.map(function(stroke){
      return stroke.map(function(p){
        return dir === 'left' ? { x: p.y, y: 1 - p.x, r: p.r } : { x: 1 - p.y, y: p.x, r: p.r };
      });
    });
  }

  function make5Sample(){
    function art(seed, w, h){
      var c = document.createElement('canvas');
      c.width = w; c.height = h;
      var x = c.getContext('2d');
      var g = x.createLinearGradient(0, 0, w, h);
      var palettes = [
        ['#F3E7D3', '#D9C6A5', '#1E4B3A'],
        ['#EDE7DA', '#C9D6CB', '#7E5F2A'],
        ['#F6EFE4', '#E2CBB4', '#1C1B18']
      ];
      var p = palettes[seed % 3];
      g.addColorStop(0, p[0]); g.addColorStop(1, p[1]);
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = p[2];
      x.globalAlpha = .18;
      x.beginPath(); x.arc(w * .68, h * .34, Math.min(w, h) * .26, 0, Math.PI * 2); x.fill();
      x.globalAlpha = .35;
      x.fillRect(w * .12, h * .72, w * .76, h * .015);
      x.globalAlpha = 1;
      /* mock price tag to mosaic over */
      x.fillStyle = '#fff'; x.fillRect(w * .62, h * .78, w * .2, h * .1);
      x.strokeStyle = '#999'; x.strokeRect(w * .62, h * .78, w * .2, h * .1);
      x.fillStyle = '#333'; x.font = 'bold ' + Math.round(w * .022) + 'px Arial';
      x.fillText('$' + (18 + seed * 7) + '.00', w * .65, h * .835);
      return c;
    }
    [0, 1, 2].forEach(function(i){
      var c = art(i, 1400, 1050);
      c.toBlob(function(blob){
        var f = new File([blob], 'sample-photo-' + (i + 1) + '.jpg', { type: 'image/jpeg' });
        add5Files([f]);
      }, 'image/jpeg', .92);
    });
  }

  function export5Item(it, maxSide){
    var iw = (it.rot % 180 === 0) ? it.w : it.h;
    var ih = (it.rot % 180 === 0) ? it.h : it.w;
    var limit = maxSide || st5.maxSide || 2000;
    var s = limit >= 100000 ? 1 : Math.min(1, limit / Math.max(iw, ih));
    var W = Math.max(1, Math.round(iw * s)), H = Math.max(1, Math.round(ih * s));
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    drawRotated(ctx, it.img, it.rot, W, H);
    it.strokes.forEach(function(stroke){
      stroke.forEach(function(p){ dab(ctx, cv, p.x, p.y, p.r); });
    });
    return SK.canvasToBlob(cv, 'image/jpeg', (st5.quality || 92) / 100).then(function(blob){ cv.width = cv.height = 1; return blob; });
  }

  function download5One(){
    var it = current5();
    if (!it){ SK.toast(t('t5.noPhoto'), true); return; }
    export5Item(it, st5.maxSide).then(function(blob){
      var name = nameOf(it);
      SK.saveBlob(blob, name);
      SK.toast(t('t5.oneDone', { f: name }));
    }).catch(function(e){ console.error(e); SK.toast(t('toast.err'), true); });
  }

  function download5Zip(){
    if (!st5.items.length){ SK.toast(t('t5.noPhoto'), true); return; }
    if (!SK.isPro()){ SK.openModal(); return; }
    var btn = $('#t5DlZip');
    btn.disabled = true;
    var total = st5.items.length;
    var label = btn.textContent;
    var files = [], chain = Promise.resolve();
    function paintYield(){ return new Promise(function(r){ setTimeout(r, 0); }); }
    st5.items.forEach(function(it, i){
      chain = chain.then(function(){
        /* show which photo is being saved, then let the browser paint it */
        btn.textContent = t('t5.packing', { i: i + 1, n: total });
        return paintYield();
      }).then(function(){ return export5Item(it, st5.maxSide); })
        .then(function(blob){ return blob.arrayBuffer(); })
        .then(function(buf){ files.push({ name: nameOf(it), bytes: new Uint8Array(buf) }); });
    });
    chain.then(function(){
      btn.textContent = t('t5.packing', { i: total, n: total });
      return paintYield();
    }).then(function(){
      var name = 'listing-photos-' + files.length + '.zip';
      SK.saveBlob(SK.makeZip(files), name);
      SK.toast(t('t5.zipDone', { n: files.length, f: name }));
    }).catch(function(e){ console.error(e); SK.toast(t('toast.err'), true); })
      .then(function(){ btn.disabled = false; btn.textContent = label; });
  }

  function wire5(){
    var input = $('#t5File');
    $('#t5Choose').addEventListener('click', function(){ input.click(); });
    input.addEventListener('change', function(){
      var fs = Array.prototype.slice.call(input.files || []);
      input.value = '';
      add5Files(fs);
    });
    $('#t5Sample').addEventListener('click', make5Sample);
    var dz = $('#t5Drop');
    ['dragenter', 'dragover'].forEach(function(ev){
      dz.addEventListener(ev, function(e){ e.preventDefault(); dz.classList.add('is-over'); });
    });
    ['dragleave', 'dragend'].forEach(function(ev){
      dz.addEventListener(ev, function(e){ e.preventDefault(); dz.classList.remove('is-over'); });
    });
    dz.addEventListener('drop', function(e){
      e.preventDefault(); dz.classList.remove('is-over');
      add5Files(e.dataTransfer.files);
    });

    $$('#t5Rot button').forEach(function(b){
      b.addEventListener('click', function(){
        var it = current5();
        if (!it) return;
        rotate5(it, b.getAttribute('data-v'));
        render5Grid(); render5List(); render5Canvas();
      });
    });
    $('#t5RotAll').addEventListener('click', function(){
      st5.items.forEach(function(it){ rotate5(it, 'right'); });
      render5Grid(); render5List(); render5Canvas();
    });
    $('#t5NewGroup').addEventListener('click', function(){
      st5.nextGroup++;
      SK.toast(t('t5.newGroupToast', { n: st5.nextGroup }));
      render5List();
    });
    $('#t5Prefix').addEventListener('input', function(){
      st5.prefix = this.value.replace(/[^\w-]/g, '') || 'item';
      render5Grid(); render5List(); render5Canvas();
    });
    $$('#t5BrushToggle button').forEach(function(b){
      b.addEventListener('click', function(){
        st5.brushOn = b.getAttribute('data-v') === 'on';
        $$('#t5BrushToggle button').forEach(function(x){ x.setAttribute('aria-pressed', String(x === b)); });
      });
    });
    $('#t5Brush').addEventListener('input', function(){
      st5.brush = +this.value;
      $('#t5BrushOut').textContent = this.value;
    });
    $('#t5Undo').addEventListener('click', function(){
      var it = current5();
      if (!it || !it.strokes.length) return;
      it.strokes.pop();
      render5Canvas();
    });
    $('#t5Clear').addEventListener('click', function(){
      var it = current5();
      if (!it) return;
      it.strokes = [];
      render5Canvas();
    });
    $$('#t5Resize button').forEach(function(b){
      b.addEventListener('click', function(){
        var v = b.getAttribute('data-v');
        st5.maxSide = v === 'orig' ? 100000 : parseInt(v, 10);
        $$('#t5Resize button').forEach(function(x){ x.setAttribute('aria-pressed', String(x === b)); });
      });
    });
    $$('#t5Quality button').forEach(function(b){
      b.addEventListener('click', function(){
        st5.quality = parseInt(b.getAttribute('data-v'), 10);
        $$('#t5Quality button').forEach(function(x){ x.setAttribute('aria-pressed', String(x === b)); });
      });
    });
    $('#t5DlOne').addEventListener('click', download5One);
    $('#t5DlZip').addEventListener('click', download5Zip);

    var cv = $('#t5Canvas');
    function pos(ev){
      var r = cv.getBoundingClientRect();
      return { x: SK.clamp((ev.clientX - r.left) / r.width, 0, 1), y: SK.clamp((ev.clientY - r.top) / r.height, 0, 1) };
    }
    function paintDab(p){
      var it = current5();
      if (!it) return;
      var ctx = cv.getContext('2d');
      var nr = st5.brush / Math.max(cv.width, 1);
      dab(ctx, cv, p.x, p.y, nr);
      st5.draw.stroke.push({ x: p.x, y: p.y, r: nr });
    }
    cv.addEventListener('pointerdown', function(ev){
      if (!st5.brushOn) return;
      var it = current5();
      if (!it) return;
      cv.setPointerCapture(ev.pointerId);
      st5.draw.on = true;
      st5.draw.stroke = [];
      var p = pos(ev);
      st5.draw.last = p;
      paintDab(p);
    });
    cv.addEventListener('pointermove', function(ev){
      if (!st5.draw.on) return;
      var p = pos(ev);
      var last = st5.draw.last;
      var dx = (p.x - last.x) * cv.width, dy = (p.y - last.y) * cv.height;
      if (Math.sqrt(dx * dx + dy * dy) < 4) return;
      paintDab(p);
      st5.draw.last = p;
    });
    function endStroke(){
      if (!st5.draw.on) return;
      st5.draw.on = false;
      var it = current5();
      if (it && st5.draw.stroke && st5.draw.stroke.length){
        it.strokes.push(st5.draw.stroke);
        render5List();
      }
      st5.draw.stroke = null;
    }
    cv.addEventListener('pointerup', endStroke);
    cv.addEventListener('pointercancel', endStroke);
    cv.addEventListener('pointerleave', endStroke);

    window.addEventListener('resize', function(){
      if (!$('#t5Work').hidden) render5Canvas();
    });
    document.addEventListener('sk:tab', function(ev){
      if (ev.detail === 'photo' && !$('#t5Work').hidden) render5Canvas();
    });
  }

  /* ========================================================
     boot
     ======================================================== */
  function boot(){
    wire3(); wire4();
    sync4Shop();
    st4.rows = PRESETS[st4.preset].map(function(r){ return { key: r.key, inch: r.inch }; });
    render4Rows(); draw4(); refresh4Limit();
    wire5();
    render5List();

    SK.onLang(function(){
      /* keep user-typed content, refresh derived labels */
      sync3Policy();
      sync4Shop();
      render4Care();
      render4Rows();
      refresh4Limit();
      draw4();
      $('#t3Msg').placeholder = t('t3.msgPh');
      sync3Samples();
      renderOrders3();
      render3();
      render5List();
      render5Grid();
      render5Canvas();
    });
    SK.brand.onChange(function(b, prev){
      [['#t3Shop', 'shop'], ['#t3Url', 'url']].forEach(function(pair){
        var el = $(pair[0]);
        if (!el) return;
        var cur = (el.value || '').trim();
        if (!cur || cur === prev[pair[1]] || cur === t('t3.sampleShop') ||
            cur === 'Your Shop Name' || cur === '내 스토어' || cur === 'https://www.etsy.com/your-shop/reviews' ||
            cur === 'https://www.etsy.com/shop/YourShopName'){
          el.value = b[pair[1]] || '';
        }
      });
      render3();
      var el2 = $('#t4Shop');
      if (!el2) return;
      var cur4 = (el2.value || '').trim();
      if (!cur4 || cur4 === prev.shop || cur4 === 'Your Shop Name' || cur4 === '내 스토어'){
        el2.value = b.shop || t('t3.sampleShop');
      }
      draw4();
    });
    SK.onPro(function(){
      render4Care();
      refresh4Limit();
      sync4Theme();
      draw4();
      render3();
      render5List();
    });
    if (document.fonts && document.fonts.ready){
      document.fonts.ready.then(function(){
        draw4();
        render3();
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
