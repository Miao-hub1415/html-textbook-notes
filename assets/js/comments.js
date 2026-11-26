/* 段落批注试验 v6：批注的「看」和「写」都在段落右侧的气泡卡片里。
   点段落 -> 卡片展开（引文 + 已有批注 + 输入框）；Ctrl+Enter 加入待发。
   右下角只留一条窄 dock 显示待发数与「发送全部」。 */
(function () {
  var VERSION = 'v6';
  var PORT = 8767;
  var BASE = 'http://127.0.0.1:' + PORT;
  var FILE = decodeURIComponent((location.pathname.split('/').pop() || 'page.html'));
  var SKEY = 'cmt:' + FILE;
  var OKEY = 'cmt:outbox';
  var PKEY = 'cmt:pending:' + FILE;
  var MKEY = 'cmt:mtime:' + FILE;

  var store = read(SKEY, {});
  var outbox = read(OKEY, []);
  var pending = read(PKEY, []);
  var processed = {};
  var drafts = {};          /* pid -> 正在输入、还没暂存的文字 */
  var cardPid = null;
  var cardAnchor = null;
  var online = false;
  var banner = null;

  function read(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function save() { write(SKEY, store); write(OKEY, outbox); write(PKEY, pending); }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* ---------- dock ---------- */
  var dock = document.createElement('div');
  dock.className = 'cmt-dock';
  dock.innerHTML =
    '<span class="cmt-dot"></span>' +
    '<span class="cmt-state">检测中…</span>' +
    '<span class="cmt-ver">' + VERSION + '</span>' +
    '<span class="cmt-n">待发 0</span>' +
    '<button data-act="send">发送全部</button>' +
    '<button data-act="copy">复制</button>' +
    '<button data-act="clear">清空</button>' +
    '<span class="cmt-toast"></span>';
  var dot = dock.querySelector('.cmt-dot');
  var stateEl = dock.querySelector('.cmt-state');
  var nEl = dock.querySelector('.cmt-n');
  var toastEl = dock.querySelector('.cmt-toast');
  var sendBtn = dock.querySelector('[data-act="send"]');

  function toast(msg, bad) {
    toastEl.textContent = msg || '';
    toastEl.className = 'cmt-toast' + (bad ? ' err' : '');
    if (msg) setTimeout(function () { if (toastEl.textContent === msg) toastEl.textContent = ''; }, 4000);
  }

  function setOnline(ok) {
    online = ok;
    dot.className = 'cmt-dot ' + (ok ? 'ok' : 'off');
    stateEl.textContent = ok ? '已连接 ' + PORT : '未连接';
  }

  /* ---------- 卡片（构建一次，局部更新） ---------- */
  var card = document.createElement('div');
  card.className = 'cmt-card';
  card.style.visibility = 'hidden';
  card.innerHTML =
    '<div class="c-head"><span class="c-title">#</span><button class="c-close" title="关闭">×</button></div>' +
    '<div class="c-quote"></div>' +
    '<div class="c-list"></div>' +
    '<div class="c-compose">' +
      '<textarea placeholder="写批注… Ctrl+Enter 加入待发"></textarea>' +
      '<div class="c-actions">' +
        '<button class="c-send primary" data-act="send">发送</button>' +
        '<button class="c-stage" data-act="stage">加入待发</button>' +
      '</div>' +
    '</div>';
  var cTitle = card.querySelector('.c-title');
  var cQuote = card.querySelector('.c-quote');
  var cList = card.querySelector('.c-list');
  var cTa = card.querySelector('textarea');

  /* ---------- 打开 / 定位 ---------- */
  function excerptOf(el) {
    var c = el.cloneNode(true);
    var b = c.querySelector('.cmt-bubble');
    if (b) b.parentNode.removeChild(b);
    return (c.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function openCard(pid, anchor) {
    cardPid = pid;
    cardAnchor = anchor;
    cTa.value = drafts[pid] || '';
    updateCard();
    positionCard();
    card.style.visibility = 'visible';
    cTa.focus();
  }

  function closeCard() {
    if (cardPid && cTa.value) drafts[cardPid] = cTa.value;
    cardPid = null;
    cardAnchor = null;
    card.style.visibility = 'hidden';
  }

  function positionCard() {
    if (!cardPid || !cardAnchor) return;
    var r = cardAnchor.getBoundingClientRect();
    var w = 300, pad = 12;
    var left = r.right + 12;
    if (left + w > window.innerWidth - pad) left = r.left - w - 12;
    if (left < pad) left = Math.max(pad, window.innerWidth - w - pad);
    var top = Math.max(pad, Math.min(r.top - 6, window.innerHeight - 260));
    card.style.left = left + 'px';
    card.style.top = top + 'px';
  }

  function updateCard() {
    if (!cardPid) return;
    var el = document.querySelector('[data-pid="' + cardPid + '"]');
    var arr = store[cardPid] || [];
    cTitle.textContent = '#' + cardPid + (arr.length ? ' · ' + arr.length + ' 条' : '');
    cQuote.textContent = el ? excerptOf(el).slice(0, 54) + '…' : '';

    var html = '';
    arr.slice().reverse().forEach(function (c) {
      var st = stateOf(c);
      var label = st === 'done' ? '已处理' : st === 'sent' ? '已送达' : '待发';
      html += '<div class="c-item"><div class="c-meta"><span class="c-st ' + st + '">' + label + '</span></div>' +
              '<div class="c-text">' + esc(c.text) + '</div></div>';
    });
    if (!arr.length) html = '<div class="c-empty">这一段还没有批注</div>';
    cList.innerHTML = html;

    var extra = cTa.value.trim() ? 1 : 0;
    card.querySelector('[data-act="send"]').textContent =
      '发送' + (pending.length + extra > 0 ? '（待发 ' + (pending.length + extra) + '）' : '');
    card.querySelector('[data-act="stage"]').disabled = !extra;
  }

  /* ---------- 选中段落 ---------- */
  function select(el) {
    var prev = document.querySelector('[data-pid].cmt-target');
    if (prev) prev.classList.remove('cmt-target');
    if (!el) { closeCard(); return; }
    el.classList.add('cmt-target');
    openCard(el.getAttribute('data-pid'), el);
  }

  document.addEventListener('click', function (e) {
    if (dock.contains(e.target) || card.contains(e.target)) return;
    if (e.target.closest && e.target.closest('.cmt-bubble')) return;
    var t = e.target;
    while (t && t !== document.body) {
      if (t.getAttribute && t.getAttribute('data-pid')) { select(t); return; }
      t = t.parentNode;
    }
    select(null);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') select(null);
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && cardPid) { e.preventDefault(); stage(); }
  });

  window.addEventListener('scroll', positionCard, true);
  window.addEventListener('resize', positionCard);

  /* ---------- 暂存 / 发送 ---------- */
  function newTs() {
    return new Date().toISOString() + '-' + Math.random().toString(36).slice(2, 5);
  }

  function stage() {
    if (!cardPid) { toast('先点选一个段落', true); return; }
    var text = (cTa.value || '').trim();
    if (!text) { toast('批注是空的', true); return; }
    var ts = newTs();
    store[cardPid] = store[cardPid] || [];
    store[cardPid].push({ text: text, ts: ts, sent: false });
    pending.push({ pid: cardPid, ts: ts });
    drafts[cardPid] = '';
    cTa.value = '';
    save(); renderAll();
    toast('已加入待发（共 ' + pending.length + ' 条）');
  }

  function sendAll() {
    if (cardPid && (cTa.value || '').trim()) stage();
    if (!pending.length) { toast('没有待发的批注', true); return; }

    var items = [];
    pending.forEach(function (p) {
      var arr = store[p.pid] || [];
      var hit = null;
      for (var i = 0; i < arr.length; i++) if (arr[i].ts === p.ts) hit = arr[i];
      if (!hit) return;
      var el = document.querySelector('[data-pid="' + p.pid + '"]');
      items.push({
        id: p.ts, file: FILE, pid: p.pid,
        excerpt: el ? excerptOf(el).slice(0, 80) : '',
        text: hit.text, ts: p.ts
      });
    });
    pending = [];
    for (var i = 0; i < items.length; i++) outbox.push(items[i]);
    save(); renderAll();
    toast('已提交 ' + items.length + ' 条');
    flush();
  }

  function post(path, body) {
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 2000) : null;
    return fetch(BASE + path, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(body),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }, function (e) { if (timer) clearTimeout(timer); throw e; });
  }

  function flush() {
    if (!outbox.length) return;
    var item = outbox[0];
    post('/comments', { file: item.file, pid: item.pid, excerpt: item.excerpt, text: item.text, ts: item.ts })
      .then(function () {
        outbox.shift();
        markSent(item.pid, item.ts);
        save(); setOnline(true); renderAll();
        if (outbox.length) setTimeout(flush, 200);
      }, function () {
        setOnline(false);
        toast('发送失败，' + outbox.length + ' 条已暂存，会自动重发', true);
      });
  }

  function markSent(pid, ts) {
    var arr = store[pid] || [];
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].ts === ts) { arr[i].sent = true; return; }
    }
  }

  /* ---------- 状态轮询 ---------- */
  function canReload() {
    if (outbox.length || pending.length) return false;
    for (var k in drafts) if (drafts[k] && drafts[k].trim()) return false;
    return !(cTa.value || '').trim();
  }

  function showBanner() {
    if (banner) return;
    banner = document.createElement('div');
    banner.className = 'cmt-banner';
    banner.textContent = '文档已被修改 · 点击刷新';
    banner.onclick = function () { location.reload(); };
    document.body.appendChild(banner);
  }

  function checkStatus() {
    fetch(BASE + '/status', { mode: 'cors' }).then(function (r) { return r.json(); }).then(function (s) {
      setOnline(true);
      var changed = false;
      (s.processed || []).forEach(function (p) {
        if (p && p.ts && !processed[p.ts]) { processed[p.ts] = true; changed = true; }
      });
      if (changed) renderAll();

      var stored = Number(sessionStorage.getItem(MKEY) || 0);
      if (s.mtime && stored && Math.abs(s.mtime - stored) > 0.5) {
        if (canReload()) { sessionStorage.setItem(MKEY, String(s.mtime)); location.reload(); }
        else showBanner();
      } else if (s.mtime && !stored) {
        sessionStorage.setItem(MKEY, String(s.mtime));
      }
    }).catch(function () { setOnline(false); });
  }

  /* ---------- 气泡 ---------- */
  function stateOf(c) {
    if (processed[c.ts]) return 'done';
    if (c.sent) return 'sent';
    return 'pending';
  }
  function bubbleState(arr) {
    var st = arr.map(stateOf);
    if (st.every(function (x) { return x === 'done'; })) return 'done';
    if (st.indexOf('pending') >= 0) return 'pending';
    return 'sent';
  }

  function ensureBubbles() {
    var nodes = document.querySelectorAll('[data-pid]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var pid = el.getAttribute('data-pid');
      var arr = store[pid] || [];
      var b = el.querySelector(':scope > .cmt-bubble');
      if (!arr.length) { if (b) b.remove(); continue; }
      if (!b) {
        b = document.createElement('button');
        b.className = 'cmt-bubble';
        b.type = 'button';
        b.addEventListener('click', function (ev) {
          ev.stopPropagation();
          var pid2 = this.getAttribute('data-bubble');
          var anchor = this.parentNode;
          if (cardPid === pid2) { closeCard(); } else { select(anchor); }
        });
        el.appendChild(b);
      }
      b.setAttribute('data-bubble', pid);
      b.textContent = String(arr.length);
      b.className = 'cmt-bubble ' + bubbleState(arr);
      b.title = arr.length + ' 条批注';
    }
  }

  /* ---------- 渲染 ---------- */
  function renderAll() {
    var nodes = document.querySelectorAll('[data-pid]');
    var total = 0, done = 0;
    for (var i = 0; i < nodes.length; i++) {
      var arr = store[nodes[i].getAttribute('data-pid')] || [];
      total += arr.length;
      if (arr.length && arr.every(function (c) { return stateOf(c) === 'done'; })) done++;
    }
    ensureBubbles();
    nEl.textContent = '待发 ' + pending.length;
    sendBtn.textContent = '发送全部' + (pending.length ? ' (' + pending.length + ')' : '');
    var nav = document.querySelector('.book-footer .nav');
    if (nav) nav.textContent = '段落数 ' + nodes.length + ' · 批注 ' + total + ' · 待发 ' + pending.length + ' · 已处理 ' + done;
    if (cardPid) updateCard();
  }

  /* ---------- 复制（降级通道） ---------- */
  function copyAll() {
    var pids = Array.prototype.map.call(document.querySelectorAll('[data-pid]'), function (n) {
      return n.getAttribute('data-pid');
    });
    var lines = ['【批注】' + FILE];
    var n = 0;
    pids.forEach(function (pid) {
      (store[pid] || []).forEach(function (c) {
        n++;
        var el = document.querySelector('[data-pid="' + pid + '"]');
        var ex = el ? excerptOf(el).slice(0, 50) : '';
        lines.push(n + '. #' + pid + '  原文：' + ex);
        lines.push('   批注：' + c.text);
      });
    });
    if (!n) { toast('本地还没有批注', true); return; }
    var text = lines.join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('已复制 ' + n + ' 条'); },
        function () { window.prompt('复制批注：', text); });
    } else {
      window.prompt('复制批注：', text);
    }
  }

  /* ---------- 启动 ---------- */
  document.body.appendChild(dock);
  document.body.appendChild(card);

  cTa.addEventListener('input', function () {
    if (cardPid) drafts[cardPid] = cTa.value;
    var extra = cTa.value.trim() ? 1 : 0;
    card.querySelector('[data-act="send"]').textContent =
      '发送' + (pending.length + extra > 0 ? '（待发 ' + (pending.length + extra) + '）' : '');
    card.querySelector('[data-act="stage"]').disabled = !extra;
  });
  card.querySelector('.c-close').onclick = function (e) { e.stopPropagation(); select(null); };
  card.querySelector('[data-act="send"]').onclick = function (e) { e.stopPropagation(); sendAll(); };
  card.querySelector('[data-act="stage"]').onclick = function (e) { e.stopPropagation(); stage(); };
  sendBtn.onclick = sendAll;
  dock.querySelector('[data-act="copy"]').onclick = copyAll;
  dock.querySelector('[data-act="clear"]').onclick = function () {
    if (!window.confirm('清空本地批注记录？（不影响已写进 comments.jsonl 的内容）')) return;
    store = {}; outbox = []; pending = []; drafts = {}; save(); renderAll(); toast('已清空');
  };

  renderAll();
  checkStatus();
  setInterval(checkStatus, 2000);
  setInterval(function () { if (outbox.length) flush(); }, 5000);
})();
