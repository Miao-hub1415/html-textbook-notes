/* 按章给独立公式自动编号：读取页面上的 .chapter-num 作为章号，
   给每个 div.formula 追加 (章.序)，并支持 .eqref 交叉引用。
   约定：
     <div class="formula" data-eq="energy"> \[ ... \] </div>   -> (3.1)
     <span class="eqref" data-eq="energy"></span>               -> (3.1)，可点击跳转
     <div class="formula" data-noeq> ... </div>                 -> 不编号
   MathJax 渲染完成后再执行，避免被它的 DOM 替换打断。 */
(function () {
  var EQ = {};

  function chapterNumber() {
    var el = document.querySelector('.chapter-num');
    var raw = el ? (el.textContent || '') : (document.body.getAttribute('data-chapter') || '');
    var m = raw.match(/\d+/);
    return m ? String(parseInt(m[0], 10)) : '0';
  }

  function run() {
    var ch = chapterNumber();
    var list = document.querySelectorAll('div.formula');
    var n = 0;

    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el.hasAttribute('data-noeq') || el.classList.contains('no-number')) continue;
      if (el.querySelector(':scope > .eq-num')) continue; /* 已编号，避免重复 */

      n++;
      var label = ch + '.' + n;
      var tag = document.createElement('span');
      tag.className = 'eq-num';
      tag.textContent = '(' + label + ')';
      el.appendChild(tag);

      var id = 'eq-' + label.replace(/\./g, '-');
      el.id = el.id || id;
      var key = el.getAttribute('data-eq');
      if (key) { EQ[key] = label; el.id = 'eq-' + key; }
    }

    var refs = document.querySelectorAll('.eqref');
    for (var j = 0; j < refs.length; j++) {
      var r = refs[j];
      var k = r.getAttribute('data-eq');
      if (!k || !EQ[k]) continue;
      r.textContent = '(' + EQ[k] + ')';
      r.setAttribute('href', '#eq-' + k);
      r.classList.add('eqref-linked');
    }

    window.EQ_NUMBERS = EQ;
    document.documentElement.setAttribute('data-eq-ready', '1');
  }

  function boot() {
    if (window.MathJax && window.MathJax.startup && window.MathJax.startup.promise) {
      window.MathJax.startup.promise.then(run, run);
    } else {
      run();
    }
  }

  if (document.readyState === 'complete') boot();
  else window.addEventListener('load', boot);
})();
