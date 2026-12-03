/* ============================================================
   SellerKit Global core: helpers, i18n plumbing, ZIP, QR encoder,
   plan/licence, tabs. Tools live in the next file.
   ============================================================ */
var SK = (function(){
  'use strict';

  var $ = function(sel, root){ return (root || document).querySelector(sel); };
  var $$ = function(sel, root){ return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var PRO_CODE = 'SELLER-PRO-26';
  var CHECKOUT_URL = 'https://kkotthreads.gumroad.com/l/sellerkit-global';
  var STORE_PRO = 'sellerkit.pro';
  var DEMO = new URLSearchParams(location.search).get('demo') === '1';
  var DATE_KEY = 'sellerkit.size.day';
  var state = { pro: false, tab: 'print' };
  var langHooks = [], proHooks = [];

  /* ---------------------------------------------------------- basics */
  function clamp(n, a, b){ return Math.max(a, Math.min(b, n)); }
  function escapeHtml(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];
    });
  }
  function byteFmt(n){
    if (n >= 1048576) return (n / 1048576).toFixed(1) + ' ' + t('common.mb');
    return Math.max(1, Math.round(n / 1024)) + ' ' + t('common.kb');
  }
  function slugify(s, fallback){
    var base = String(s || fallback || 'file').replace(/\.[^.]+$/, '');
    base = base.replace(/[^\w.\- ]+/g, '-').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').toLowerCase();
    return base.slice(0, 48) || (fallback || 'file');
  }
  function money(n, dec){
    var v = Number(n) || 0;
    return v.toFixed(dec == null ? 2 : dec);
  }
  function pad2(n){ return (n < 10 ? '0' : '') + n; }

  var toastEl = $('#toast'), toastTimer = null;
  function toast(msg, isErr){
    toastEl.textContent = msg;
    toastEl.classList.toggle('err', !!isErr);
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ toastEl.classList.remove('show'); }, 3600);
  }

  function saveBlob(blob, name){
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 30000);
  }

  function canvasToBlob(canvas, type, q){
    return new Promise(function(res, rej){
      canvas.toBlob(function(b){ b ? res(b) : rej(new Error('encode failed')); }, type || 'image/png', q);
    });
  }

  function readText(file){
    return new Promise(function(res, rej){
      var fr = new FileReader();
      fr.onload = function(){ res(String(fr.result || '')); };
      fr.onerror = function(){ rej(new Error('read failed')); };
      fr.readAsText(file, 'UTF-8');
    });
  }

  function loadImageFromBlob(blob){
    return new Promise(function(res, rej){
      var url = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function(){ res(img); };
      img.onerror = function(){ URL.revokeObjectURL(url); rej(new Error('decode')); };
      img.src = url;
    });
  }

  /* ---------------------------------------------------------- text helpers */
  /* break a single word that is wider than the line into character chunks,
     so long links, codes and CJK text without spaces never run past the margin */
  function breakWord(ctx, word, maxW){
    var out = [], cur = '';
    for (var i = 0; i < word.length; i++){
      var test = cur + word[i];
      if (cur && ctx.measureText(test).width > maxW){ out.push(cur); cur = word[i]; }
      else cur = test;
    }
    if (cur) out.push(cur);
    return out;
  }
  function wrapText(ctx, text, maxW, maxLines){
    var paras = String(text || '').split(/\n/);
    var lines = [];
    for (var p = 0; p < paras.length; p++){
      var words = paras[p].split(/\s+/).filter(Boolean);
      if (!words.length){ lines.push(''); continue; }
      var line = '';
      for (var i = 0; i < words.length; i++){
        var w = words[i];
        var test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width <= maxW){ line = test; continue; }
        if (line){ lines.push(line); line = ''; }
        if (ctx.measureText(w).width <= maxW){ line = w; continue; }
        var chunks = breakWord(ctx, w, maxW);
        for (var c = 0; c < chunks.length - 1; c++) lines.push(chunks[c]);
        line = chunks[chunks.length - 1];
      }
      if (line) lines.push(line);
    }
    if (lines.length > maxLines){
      var cut = lines.slice(0, maxLines);
      var last = cut[maxLines - 1];
      while (ctx.measureText(last + '…').width > maxW && last.length > 1) last = last.slice(0, -1);
      cut[maxLines - 1] = last + '…';
      return cut;
    }
    return lines;
  }

  /* ---------------------------------------------------------- ZIP (store, no compression) */
  var CRC_TABLE = (function(){
    var t32 = new Uint32Array(256);
    for (var n = 0; n < 256; n++){
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t32[n] = c >>> 0;
    }
    return t32;
  })();
  function crc32(bytes){
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function makeZip(files){
    var enc = new TextEncoder();
    var chunks = [], central = [], offset = 0;
    var now = new Date();
    var dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xFFFF;
    var dosDate = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;
    files.forEach(function(f){
      var name = enc.encode(f.name);
      var crc = crc32(f.bytes);
      var size = f.bytes.length;
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true);
      lh.setUint16(4, 20, true);
      lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, 0, true);
      lh.setUint16(10, dosTime, true);
      lh.setUint16(12, dosDate, true);
      lh.setUint32(14, crc, true);
      lh.setUint32(18, size, true);
      lh.setUint32(22, size, true);
      lh.setUint16(26, name.length, true);
      lh.setUint16(28, 0, true);
      chunks.push(new Uint8Array(lh.buffer), name, f.bytes);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true);
      ch.setUint16(4, 20, true);
      ch.setUint16(6, 20, true);
      ch.setUint16(8, 0x0800, true);
      ch.setUint16(10, 0, true);
      ch.setUint16(12, dosTime, true);
      ch.setUint16(14, dosDate, true);
      ch.setUint32(16, crc, true);
      ch.setUint32(20, size, true);
      ch.setUint32(24, size, true);
      ch.setUint16(28, name.length, true);
      ch.setUint16(30, 0, true);
      ch.setUint16(32, 0, true);
      ch.setUint16(34, 0, true);
      ch.setUint16(36, 0, true);
      ch.setUint32(38, 0, true);
      ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + size;
    });
    var cdSize = central.reduce(function(a, b){ return a + b.length; }, 0);
    var eocd = new DataView(new ArrayBuffer(22));
    eocd.setUint32(0, 0x06054b50, true);
    eocd.setUint16(4, 0, true);
    eocd.setUint16(6, 0, true);
    eocd.setUint16(8, files.length, true);
    eocd.setUint16(10, files.length, true);
    eocd.setUint32(12, cdSize, true);
    eocd.setUint32(16, offset, true);
    eocd.setUint16(20, 0, true);
    return new Blob(chunks.concat(central, [new Uint8Array(eocd.buffer)]), { type: 'application/zip' });
  }

  /* ---------------------------------------------------------- QR encoder (byte mode, ECC M) */
  var QR = (function(){
    var ECC = [0, 10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26];
    var BLK = [null,
      [1,16,0,0],[1,28,0,0],[1,44,0,0],[2,32,0,0],[2,43,0,0],
      [4,27,0,0],[4,31,0,0],[2,38,2,39],[3,36,2,37],[4,43,1,44],
      [1,50,4,51],[6,36,2,37],[8,37,1,38],[4,40,5,41],[5,41,5,42],
      [7,45,3,46],[10,46,1,47],[9,43,4,44],[3,44,11,45],[3,41,13,42]];
    var ALIGN = [null,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],
      [6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],
      [6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90]];

    var EXP = new Uint8Array(512), LOG = new Uint8Array(256);
    (function(){
      var x = 1;
      for (var i = 0; i < 255; i++){ EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11D; }
      for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
    })();
    function mul(a, b){ return (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]]; }
    function rsDivisor(degree){
      var r = new Uint8Array(degree); r[degree - 1] = 1;
      var root = 1;
      for (var i = 0; i < degree; i++){
        for (var j = 0; j < degree; j++){
          r[j] = mul(r[j], root);
          if (j + 1 < degree) r[j] ^= r[j + 1];
        }
        root = mul(root, 0x02);
      }
      return r;
    }
    function rsRemainder(data, div){
      var res = new Uint8Array(div.length);
      for (var i = 0; i < data.length; i++){
        var factor = data[i] ^ res[0];
        res.copyWithin(0, 1);
        res[res.length - 1] = 0;
        for (var j = 0; j < div.length; j++) res[j] ^= mul(div[j], factor);
      }
      return res;
    }
    function maskBit(mask, x, y){
      switch (mask){
        case 0: return (x + y) % 2 === 0;
        case 1: return y % 2 === 0;
        case 2: return x % 3 === 0;
        case 3: return (x + y) % 3 === 0;
        case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
        case 5: return (x * y) % 2 + (x * y) % 3 === 0;
        case 6: return ((x * y) % 2 + (x * y) % 3) % 2 === 0;
        default: return ((x + y) % 2 + (x * y) % 3) % 2 === 0;
      }
    }
    function build(ver, codewords, mask){
      var size = ver * 4 + 17;
      var mod = [], fn = [];
      for (var y0 = 0; y0 < size; y0++){ mod.push(new Uint8Array(size)); fn.push(new Uint8Array(size)); }
      function set(x, y, v){ if (x < 0 || y < 0 || x >= size || y >= size) return; mod[y][x] = v ? 1 : 0; fn[y][x] = 1; }
      function finder(cx, cy){
        for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++){
          var d = Math.max(Math.abs(dx), Math.abs(dy));
          set(cx + dx, cy + dy, d !== 2 && d !== 4);
        }
      }
      finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
      for (var i = 0; i < size; i++){
        if (!fn[6][i]) set(i, 6, i % 2 === 0);
        if (!fn[i][6]) set(6, i, i % 2 === 0);
      }
      var pos = ALIGN[ver];
      for (var a = 0; a < pos.length; a++) for (var c = 0; c < pos.length; c++){
        var px = pos[c], py = pos[a];
        if (fn[py][px]) continue;
        for (var dy2 = -2; dy2 <= 2; dy2++) for (var dx2 = -2; dx2 <= 2; dx2++){
          var d2 = Math.max(Math.abs(dx2), Math.abs(dy2));
          set(px + dx2, py + dy2, d2 !== 1);
        }
      }
      /* reserve format + version areas */
      for (var i2 = 0; i2 <= 8; i2++){
        if (i2 !== 6){ if (!fn[i2][8]) { mod[i2][8] = 0; fn[i2][8] = 1; }
                       if (!fn[8][i2]) { mod[8][i2] = 0; fn[8][i2] = 1; } }
      }
      for (var i3 = 0; i3 < 8; i3++){ if (!fn[8][size - 1 - i3]) { mod[8][size - 1 - i3] = 0; fn[8][size - 1 - i3] = 1; } }
      for (var i4 = 0; i4 < 7; i4++){ if (!fn[size - 1 - i4][8]) { mod[size - 1 - i4][8] = 0; fn[size - 1 - i4][8] = 1; } }
      if (ver >= 7){
        for (var i5 = 0; i5 < 18; i5++){
          var a2 = size - 11 + (i5 % 3), b2 = Math.floor(i5 / 3);
          mod[b2][a2] = 0; fn[b2][a2] = 1;
          mod[a2][b2] = 0; fn[a2][b2] = 1;
        }
      }
      /* place data */
      var totalBits = codewords.length * 8, idx = 0;
      function bitAt(i){ return (codewords[i >> 3] >> (7 - (i & 7))) & 1; }
      for (var right = size - 1; right >= 1; right -= 2){
        if (right === 6) right = 5;
        for (var vert = 0; vert < size; vert++){
          for (var j = 0; j < 2; j++){
            var x = right - j;
            var upward = ((right + 1) & 2) === 0;
            var yy = upward ? size - 1 - vert : vert;
            if (!fn[yy][x]){
              var bit = idx < totalBits ? bitAt(idx) : 0;
              mod[yy][x] = bit ^ (maskBit(mask, x, yy) ? 1 : 0);
              idx++;
            }
          }
        }
      }
      /* format info: ECC level M (00) */
      var data = (0 << 3) | mask;
      var rem = data;
      for (var i6 = 0; i6 < 10; i6++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      var bits = ((data << 10) | rem) ^ 0x5412;
      function fbit(i){ return (bits >> i) & 1; }
      for (var i7 = 0; i7 <= 5; i7++) mod[i7][8] = fbit(i7);
      mod[7][8] = fbit(6);
      mod[8][8] = fbit(7);
      mod[8][7] = fbit(8);
      for (var i8 = 9; i8 <= 14; i8++) mod[8][14 - i8] = fbit(i8);
      for (var i9 = 0; i9 <= 7; i9++) mod[8][size - 1 - i9] = fbit(i9);
      for (var i10 = 8; i10 <= 14; i10++) mod[size - 15 + i10][8] = fbit(i10);
      mod[size - 8][8] = 1;
      /* version info */
      if (ver >= 7){
        var vrem = ver;
        for (var i11 = 0; i11 < 12; i11++) vrem = (vrem << 1) ^ ((vrem >>> 11) * 0x1F25);
        var vbits = (ver << 12) | vrem;
        for (var i12 = 0; i12 < 18; i12++){
          var b3 = (vbits >> i12) & 1;
          var a3 = size - 11 + (i12 % 3), c3 = Math.floor(i12 / 3);
          mod[c3][a3] = b3; mod[a3][c3] = b3;
        }
      }
      return mod;
    }
    function penalty(mod){
      var n = mod.length, score = 0, x, y, i;
      /* runs */
      for (y = 0; y < n; y++){
        var run = 1;
        for (x = 1; x < n; x++){
          if (mod[y][x] === mod[y][x - 1]) run++;
          else { if (run >= 5) score += 3 + (run - 5); run = 1; }
        }
        if (run >= 5) score += 3 + (run - 5);
      }
      for (x = 0; x < n; x++){
        var runV = 1;
        for (y = 1; y < n; y++){
          if (mod[y][x] === mod[y - 1][x]) runV++;
          else { if (runV >= 5) score += 3 + (runV - 5); runV = 1; }
        }
        if (runV >= 5) score += 3 + (runV - 5);
      }
      /* 2x2 blocks */
      for (y = 0; y < n - 1; y++) for (x = 0; x < n - 1; x++){
        var v = mod[y][x];
        if (v === mod[y][x + 1] && v === mod[y + 1][x] && v === mod[y + 1][x + 1]) score += 3;
      }
      /* finder-like 1:1:3:1:1 patterns */
      var pat = [1,0,1,1,1,0,1];
      function match(line, start){
        for (var k = 0; k < 7; k++) if (line[start + k] !== pat[k]) return false;
        return true;
      }
      function clear4(line, start, end){
        var a = Math.max(0, start - 4), b = Math.min(n, end + 4);
        for (var k = a; k < b; k++) if (line[k] !== 0) return false;
        return true;
      }
      for (y = 0; y < n; y++){
        var row = mod[y];
        for (x = 0; x + 7 <= n; x++){
          if (match(row, x) && (clear4(row, x, x + 7))) score += 40;
        }
      }
      for (x = 0; x < n; x++){
        var col = new Uint8Array(n);
        for (y = 0; y < n; y++) col[y] = mod[y][x];
        for (y = 0; y + 7 <= n; y++){
          if (match(col, y) && (clear4(col, y, y + 7))) score += 40;
        }
      }
      /* dark ratio */
      var dark = 0;
      for (y = 0; y < n; y++) for (x = 0; x < n; x++) dark += mod[y][x];
      var ratio = dark * 100 / (n * n);
      score += Math.floor(Math.abs(ratio - 50) / 5) * 10;
      return score;
    }
    function encode(text){
      var bytes = new TextEncoder().encode(String(text));
      var ver = 0, ccBits = 0, dataCw = 0;
      for (var v = 1; v <= 20; v++){
        var b = BLK[v];
        var dc = b[0] * b[1] + b[2] * b[3];
        var ccb = v < 10 ? 8 : 16;
        if (4 + ccb + bytes.length * 8 <= dc * 8){ ver = v; ccBits = ccb; dataCw = dc; break; }
      }
      if (!ver) return null;
      var bitsArr = [];
      function push(val, len){ for (var i = len - 1; i >= 0; i--) bitsArr.push((val >>> i) & 1); }
      push(4, 4);
      push(bytes.length, ccBits);
      for (var i = 0; i < bytes.length; i++) push(bytes[i], 8);
      var cap = dataCw * 8;
      push(0, Math.min(4, Math.max(0, cap - bitsArr.length)));
      while (bitsArr.length % 8 !== 0) bitsArr.push(0);
      var cw = [];
      for (var i2 = 0; i2 < bitsArr.length; i2 += 8){
        var x = 0;
        for (var j = 0; j < 8; j++) x = (x << 1) | bitsArr[i2 + j];
        cw.push(x);
      }
      var padByte = 0xEC;
      while (cw.length < dataCw){ cw.push(padByte); padByte = padByte === 0xEC ? 0x11 : 0xEC; }
      var blk = BLK[ver], eccLen = ECC[ver], blocks = [], k = 0;
      for (var g = 0; g < 2; g++){
        var count = blk[g * 2], dlen = blk[g * 2 + 1];
        for (var i3 = 0; i3 < count; i3++){
          var d = cw.slice(k, k + dlen); k += dlen;
          blocks.push({ data: d, ecc: rsRemainder(Uint8Array.from(d), rsDivisor(eccLen)) });
        }
      }
      var maxD = 0;
      for (var i4 = 0; i4 < blocks.length; i4++) maxD = Math.max(maxD, blocks[i4].data.length);
      var inter = [];
      for (var i5 = 0; i5 < maxD; i5++) for (var bi = 0; bi < blocks.length; bi++) if (i5 < blocks[bi].data.length) inter.push(blocks[bi].data[i5]);
      for (var i6 = 0; i6 < eccLen; i6++) for (var bi2 = 0; bi2 < blocks.length; bi2++) inter.push(blocks[bi2].ecc[i6]);
      var best = null, bestScore = Infinity;
      for (var m = 0; m < 8; m++){
        var mod = build(ver, inter, m);
        var sc = penalty(mod);
        if (sc < bestScore){ bestScore = sc; best = mod; }
      }
      return { size: best.length, modules: best, version: ver, mask: 0 };
    }
    return { encode: encode };
  })();

  function drawQR(ctx, text, x, y, size, dark, light){
    var qr = QR.encode(text);
    if (!qr) return null;
    var quiet = 4, total = qr.size + quiet * 2;
    var scale = size / total;
    ctx.save();
    ctx.fillStyle = light || '#FFFFFF';
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = dark || '#1C1B18';
    for (var r = 0; r < qr.size; r++){
      for (var c = 0; c < qr.size; c++){
        if (qr.modules[r][c]){
          ctx.fillRect(Math.round(x + (c + quiet) * scale), Math.round(y + (r + quiet) * scale), Math.ceil(scale), Math.ceil(scale));
        }
      }
    }
    ctx.restore();
    return qr;
  }

  /* ---------------------------------------------------------- plan / licence */
  function setPro(on, quiet){
    state.pro = !!on;
    document.body.classList.toggle('is-pro', state.pro);
    try {
      if (state.pro) localStorage.setItem(STORE_PRO, '1');
      else localStorage.removeItem(STORE_PRO);
    } catch (e) {}
    refreshPlanUI();
    proHooks.forEach(function(fn){ try { fn(state.pro); } catch (e) { console.error(e); } });
    if (!quiet) toast(t('modal.proOn'));
  }
  function refreshPlanUI(){
    var label = t(state.pro ? 'head.planPro' : 'head.planFree');
    $('#headPlan').textContent = label;
    $('#appPlan').textContent = label;
    $('#headPro').hidden = state.pro;
    var hl = $('#headPro .hide-sm'), hs = $('#headPro .only-sm');
    if (hl) hl.textContent = t('head.getPro');
    if (hs) hs.textContent = t('head.getProShort');
    $('#buyBtn').disabled = state.pro;
    $('#buyBtn').textContent = state.pro ? t('head.planPro') : t('price.proCta');
    var t3b = $('#t3BatchNote');
    if (t3b && !state.pro) t3b.textContent = t('t3.batchFree');
  }
  function isPro(){ return state.pro; }
  function requirePro(reason){
    if (state.pro) return true;
    openModal(reason);
    return false;
  }

  var modal = $('#modal'), lastFocus = null;
  function openModal(){
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    var msg = $('#licenseMsg');
    msg.textContent = ''; msg.className = 'msg';
    $('#licenseInput').value = '';
    $('#checkoutNote').textContent = '';
    $('#demoHint').hidden = !DEMO;
    setTimeout(function(){ $('#modalCard').focus(); }, 30);
  }
  function closeModal(){
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function tryUnlock(){
    var raw = $('#licenseInput').value.trim().toUpperCase().replace(/\s+/g, '');
    var msg = $('#licenseMsg');
    if (!raw){ msg.className = 'msg err'; msg.textContent = t('modal.keyEmpty'); return; }
    if (raw === PRO_CODE){
      msg.className = 'msg ok';
      msg.textContent = t('modal.keyOk');
      setPro(true, true);
      setTimeout(function(){ closeModal(); toast(t('modal.proOn')); }, 600);
      return;
    }
    msg.className = 'msg err';
    msg.textContent = t('modal.keyBad');
    $('#licenseInput').focus();
  }

  /* ---------------------------------------------------------- language */
  function applyLang(lang, remember){
    LANG = (lang === 'ko') ? 'ko' : 'en';
    document.documentElement.lang = LANG;
    document.title = LANG === 'ko'
      ? 'SellerKit Global | 셀러를 위한 다섯 가지 도구'
      : 'SellerKit Global | Five tools for marketplace sellers';
    $$('[data-i18n]').forEach(function(el){ el.textContent = t(el.getAttribute('data-i18n')); });
    $$('[data-i18n-html]').forEach(function(el){ el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    $$('[data-i18n-ph]').forEach(function(el){ el.placeholder = t(el.getAttribute('data-i18n-ph')); });
    $$('[data-i18n-aria]').forEach(function(el){ el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    $$('#langToggle button').forEach(function(b){ b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === LANG)); });
    /* price strings that change with the market */
    var en = LANG !== 'ko';
    var was = '$39';
    var now = '$19';
    if ($('#priceFree')) $('#priceFree').textContent = en ? '$0' : '0원';
    if ($('#priceWas')) $('#priceWas').textContent = was;
    if ($('#priceNow')) $('#priceNow').textContent = now;
    if ($('#modalWas')) $('#modalWas').textContent = was;
    if ($('#modalNow')) $('#modalNow').textContent = now;
    if ($('#cmpProPrice')) $('#cmpProPrice').textContent = now;
    refreshPlanUI();
    langHooks.forEach(function(fn){ try { fn(); } catch (e) { console.error(e); } });
    if (remember !== false){
      try { localStorage.setItem(LANG_KEY, LANG); } catch (e) {}
    }
  }

  /* ---------------------------------------------------------- tabs */
  function selectTab(name, focus){
    var tabs = $$('.tab');
    state.tab = name;
    tabs.forEach(function(b){
      var on = b.getAttribute('data-tab') === name;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    $$('[data-panel]').forEach(function(p){ p.hidden = p.getAttribute('data-panel') !== name; });
    try { document.dispatchEvent(new CustomEvent('sk:tab', { detail: name })); } catch (e) {}
  }

  /* ---------------------------------------------------------- init */
  /* ---------------------------------------------------------- brand preset */
  var STORE_BRAND = 'sellerkit.brand';
  var brand = { shop: '', url: '', accent: '#1E4B3A' };
  var brandHooks = [];
  function readBrand(){
    try {
      var raw = JSON.parse(localStorage.getItem(STORE_BRAND) || '{}');
      if (raw && typeof raw === 'object'){
        brand.shop = String(raw.shop || '');
        brand.url = String(raw.url || '');
        brand.accent = /^#[0-9a-fA-F]{6}$/.test(String(raw.accent || '')) ? raw.accent : '#1E4B3A';
      }
    } catch (e) {}
    return brand;
  }
  function saveBrand(patch){
    var prev = { shop: brand.shop, url: brand.url, accent: brand.accent };
    if (patch){
      if (patch.shop !== undefined) brand.shop = String(patch.shop);
      if (patch.url !== undefined) brand.url = String(patch.url);
      if (patch.accent !== undefined) brand.accent = String(patch.accent);
    }
    try { localStorage.setItem(STORE_BRAND, JSON.stringify(brand)); } catch (e) {}
    brandHooks.forEach(function(fn){ try { fn(brand, prev); } catch (e) { console.error(e); } });
    return brand;
  }

  /* ---------------------------------------------------------- JPEG DPI */
  function jpegDpi(buffer, dpi){
    var b = new Uint8Array(buffer.slice(0));
    if (b.length < 18 || b[0] !== 0xFF || b[1] !== 0xD8) return b;
    var i = 2;
    while (i + 4 < b.length && b[i] === 0xFF){
      var marker = b[i + 1], len = (b[i + 2] << 8) | b[i + 3];
      if (marker === 0xE0 && b[i + 4] === 0x4A && b[i + 5] === 0x46 && b[i + 6] === 0x49 && b[i + 7] === 0x46){
        b[i + 11] = 1;
        b[i + 12] = (dpi >> 8) & 0xFF; b[i + 13] = dpi & 0xFF;
        b[i + 14] = (dpi >> 8) & 0xFF; b[i + 15] = dpi & 0xFF;
        return b;
      }
      if (marker === 0xDA) break;
      if (!len) break;
      i += 2 + len;
    }
    return b;
  }

  function init(){
    try {
      var savedLang = localStorage.getItem(LANG_KEY);
      if (savedLang === 'ko' || savedLang === 'en') LANG = savedLang;
      if (localStorage.getItem(STORE_PRO) === '1') state.pro = true;
    } catch (e) {}
    if (DEMO) document.body.classList.add('demo');

    $$('.tab').forEach(function(b){
      b.addEventListener('click', function(){ selectTab(b.getAttribute('data-tab')); });
      b.addEventListener('keydown', function(ev){
        var i = $$('.tab').indexOf(b), next = -1;
        if (ev.key === 'ArrowRight') next = (i + 1) % 5;
        if (ev.key === 'ArrowLeft') next = (i + 4) % 5;
        if (ev.key === 'Home') next = 0;
        if (ev.key === 'End') next = 4;
        if (next >= 0){
          ev.preventDefault();
          var nb = $$('.tab')[next];
          selectTab(nb.getAttribute('data-tab'), true);
        }
      });
    });

    $$('#langToggle button').forEach(function(b){
      b.addEventListener('click', function(){ applyLang(b.getAttribute('data-lang')); });
    });

    $$('[data-go]').forEach(function(b){
      b.addEventListener('click', function(){
        var name = b.getAttribute('data-go');
        selectTab(name);
        var app = $('#app');
        if (app) app.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    $$('[data-pro-open]').forEach(function(b){ b.addEventListener('click', function(){ openModal(); }); });

    /* brand preset bar */
    var bs = $('#brandShop'), bu = $('#brandUrl'), bstat = $('#brandStatus');
    function fillBrandBar(){
      var b = readBrand();
      if (bs) bs.value = b.shop;
      if (bu) bu.value = b.url;
      $$('#brandAccent button').forEach(function(x){
        x.setAttribute('aria-pressed', String(x.getAttribute('data-c').toLowerCase() === b.accent.toLowerCase()));
      });
    }
    function brandInput(commit){
      var patch = {
        shop: bs ? bs.value.trim() : '',
        url: bu ? bu.value.trim() : ''
      };
      saveBrand(patch);
      if (commit && bstat){
        bstat.textContent = t('brand.saved');
        setTimeout(function(){ bstat.textContent = ''; }, 2600);
      }
    }
    if (bs){
      bs.addEventListener('input', function(){ brandInput(false); });
      bu.addEventListener('input', function(){ brandInput(false); });
      $('#brandSave').addEventListener('click', function(){ brandInput(true); });
      $$('#brandAccent button').forEach(function(x){
        x.addEventListener('click', function(){
          $$('#brandAccent button').forEach(function(y){ y.setAttribute('aria-pressed', String(y === x)); });
          saveBrand({ accent: x.getAttribute('data-c') });
        });
      });
      fillBrandBar();
    }

    $('#headPro').addEventListener('click', function(){ openModal(); });
    $('#buyBtn').addEventListener('click', function(){ openModal(); });
    $('#modal').addEventListener('click', function(ev){
      var hit = ev.target.closest ? ev.target.closest('[data-close]') : null;
      if (hit) closeModal();
    });
    $('#licenseBtn').addEventListener('click', tryUnlock);
    $('#licenseInput').addEventListener('keydown', function(ev){ if (ev.key === 'Enter') tryUnlock(); });
    document.addEventListener('keydown', function(ev){
      if (ev.key === 'Escape' && !modal.hidden) closeModal();
    });
    $('#checkoutBtn').addEventListener('click', function(){
      var note = $('#checkoutNote');
      var b = $('#checkoutBtn');
      var was = b.textContent;
      b.textContent = t('modal.checkoutBtnOpening');
      setTimeout(function(){ b.textContent = was; }, 2600);
      var win = null;
      try { win = window.open(CHECKOUT_URL, '_blank', 'noopener'); } catch (e) { win = null; }
      note.innerHTML = escapeHtml(t('modal.checkoutOpening')) +
        ' <a href="' + CHECKOUT_URL + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(CHECKOUT_URL) + '</a>';
      if (!win) note.setAttribute('data-fallback', '1'); else note.removeAttribute('data-fallback');
    });

    document.body.classList.toggle('is-pro', state.pro);
    applyLang(LANG, false);
    selectTab('print');
    /* decorative QR in the hero mock: real QR, drawn locally */
    var mockQr = document.getElementById('mockQr');
    if (mockQr) try { drawQR(mockQr.getContext('2d'), 'SellerKit Global', 0, 0, 140, '#1C1B18', '#FFFFFF'); } catch (e) {}
  }

  return {
    $: $, $$: $$, t: t, fmtNum: fmtNum,
    state: state,
    toast: toast, saveBlob: saveBlob, canvasToBlob: canvasToBlob,
    readText: readText, loadImageFromBlob: loadImageFromBlob,
    makeZip: makeZip, QR: QR, drawQR: drawQR,
    escapeHtml: escapeHtml, byteFmt: byteFmt, slugify: slugify,
    money: money, pad2: pad2, clamp: clamp, wrapText: wrapText,
    setPro: setPro, isPro: isPro, requirePro: requirePro,
    brand: { get: readBrand, save: saveBrand, onChange: function(fn){ brandHooks.push(fn); } },
    jpegDpi: jpegDpi,
    openModal: openModal, closeModal: closeModal,
    applyLang: applyLang, selectTab: selectTab,
    onLang: function(fn){ langHooks.push(fn); },
    onPro: function(fn){ proHooks.push(fn); },
    init: init, DEMO: DEMO
  };
})();
