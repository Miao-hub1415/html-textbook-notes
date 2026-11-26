/* 审阅条：给页面里的修订标记（.tc-ins / .tc-del）编号、点选、复制引用。 */
(function () {
  var INS = 'tc-ins', DEL = 'tc-del';

  function changes() {
    return Array.prototype.slice.call(
      document.querySelectorAll('.' + INS + ', .' + DEL)
    );
  }

  function fileRef() {
    var parts = location.pathname.split('/');
    return parts.slice(-2).join('/');
  }

  function init() {
    var items = changes();
    if (!items.length) return;

    items.forEach(function (el, i) {
      el.setAttribute('data-tc-index', i + 1);
      var badge = document.createElement('sup');
      badge.className = 'tc-badge';
      badge.textContent = i + 1;
      el.insertBefore(badge, el.firstChild);
    });

    var selected = 0;
    var bar = document.createElement('div');
    bar.className = 'review-bar';
    bar.innerHTML =
      '<span><span class="rb-dot rb-ins"></span>新增　' +
      '<span class="rb-dot rb-del"></span>删除</span>' +
      '<span class="rb-count"></span>' +
      '<button data-act="prev" title="上一处">▲</button>' +
      '<button data-act="next" title="下一处">▼</button>' +
      '<button data-act="isolate" title="只显示有改动的段落">只看改动</button>' +
      '<span class="rb-sel"></span>' +
      '<button data-act="copy" title="复制该处的引用，直接发给 AI">复制引用</button>' +
      '<button data-act="close" class="rb-close" title="隐藏此浮层">×</button>';
    document.body.appendChild(bar);

    var countEl = bar.querySelector('.rb-count');
    var selEl = bar.querySelector('.rb-sel');

    function refresh() {
      items = changes();
      countEl.textContent = items.length + ' 处';
    }
    refresh();

    function select(n, scroll) {
      selected = n;
      items.forEach(function (el) {
        el.classList.toggle('tc-selected', Number(el.getAttribute('data-tc-index')) === n);
      });
      selEl.textContent = '已选 #' + n;
      if (scroll) {
        var el = items[n - 1];
        el.classList.add('tc-flash');
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(function () { el.classList.remove('tc-flash'); }, 1200);
      }
    }

    function step(d) {
      var n = selected + d;
      if (n < 1) n = items.length;
      if (n > items.length) n = 1;
      select(n, true);
    }

    document.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== document.body) {
        if (t.classList && (t.classList.contains(INS) || t.classList.contains(DEL))) {
          select(Number(t.getAttribute('data-tc-index')), false);
          break;
        }
        t = t.parentNode;
      }
    });

    bar.querySelector('[data-act="prev"]').onclick = function () { step(-1); };
    bar.querySelector('[data-act="next"]').onclick = function () { step(1); };
    bar.querySelector('[data-act="close"]').onclick = function () { bar.remove(); };

    bar.querySelector('[data-act="copy"]').onclick = function () {
      if (!selected) { selEl.textContent = '先点选一处'; return; }
      var ref = fileRef() + ' #' + selected;
      var done = function () { selEl.textContent = '已复制：' + ref; };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(ref).then(done, function () { window.prompt('复制引用：', ref); });
      } else {
        window.prompt('复制引用：', ref);
      }
    };

    var isolated = false;
    bar.querySelector('[data-act="isolate"]').onclick = function (e) {
      isolated = !isolated;
      e.target.textContent = isolated ? '显示全文' : '只看改动';
      var keep = ['book-header', 'chapter-head', 'chapter-rule', 'book-footer'];
      Array.prototype.forEach.call(document.querySelectorAll('.page > *'), function (node) {
        if (keep.some(function (c) { return node.classList.contains(c); })) return;
        var has = node.querySelector('.' + INS + ', .' + DEL) ||
                  node.classList.contains(INS) || node.classList.contains(DEL);
        node.style.display = (!isolated || has) ? '' : 'none';
      });
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
