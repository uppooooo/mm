/* =========================================================
   uppo tools 共通スクリプト（各計算ページで読み込む）
   - 入力欄 .fld の保存・復元（localStorage）
   - Enter / Shift+Enter で次・前の入力欄へ移動（PC）
   - フォーカス時に全選択（上書き入力しやすくする）
   - クリアボタン（#clearBtn）
   ========================================================= */
(function () {
  'use strict';

  /** 空欄・不正値は NaN にして数値化する（Number('') が 0 になるのを防ぐ） */
  function toNum(v) {
    if (v == null) return NaN;
    var s = String(v).trim();
    if (s === '') return NaN;
    var n = Number(s);
    return Number.isFinite(n) ? n : NaN;
  }

  /** id の入力欄の値を数値で返す（空欄は NaN） */
  function num(id) {
    var el = document.getElementById(id);
    return el ? toNum(el.value) : NaN;
  }

  /** 入力欄（.fld）を文書順で返す */
  function fields() {
    return Array.prototype.slice.call(document.querySelectorAll('.fld'));
  }

  function load(key) {
    try {
      var v = JSON.parse(localStorage.getItem(key));
      return v && typeof v === 'object' ? v : null;
    } catch (e) {
      return null;
    }
  }

  function save(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      /* 保存できない環境（プライベートモード等）では何もしない */
    }
  }

  function remove(key) {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      /* 同上 */
    }
  }

  function isUsable(el) {
    return !el.disabled && el.offsetParent !== null;
  }

  /** マウス操作が主の端末（PC）か */
  function isPointerFine() {
    return !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches);
  }

  /** PC のときだけ最初の入力欄にフォーカスする（iPhone で勝手にキーボードを出さない） */
  function focusFirst() {
    if (!isPointerFine()) return;
    var list = fields().filter(isUsable);
    if (list.length) list[0].focus();
  }

  /* ---- Enter / Shift+Enter で入力欄を移動（PC） ---- */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
    var t = e.target;
    if (!t || !t.classList || !t.classList.contains('fld')) return;
    var list = fields().filter(isUsable);
    var i = list.indexOf(t);
    if (i < 0) return;
    e.preventDefault();
    var next = list[e.shiftKey ? i - 1 : i + 1];
    if (next) next.focus();
  });

  /* ---- フォーカス時に全選択 ---- */
  document.addEventListener('focusin', function (e) {
    var t = e.target;
    if (!t || !t.classList || !t.classList.contains('fld')) return;
    if (typeof t.select !== 'function') return;
    setTimeout(function () {
      try { t.select(); } catch (err) { /* 選択できない型は無視 */ }
    }, 0);
  });

  /* ---- フォームは送信しない（Enter でページが再読み込みされるのを防ぐ） ---- */
  document.addEventListener('submit', function (e) {
    e.preventDefault();
  });

  /**
   * 計算ページの共通セットアップ
   * @param {Object}   opt
   * @param {string}   [opt.key]      保存キー（省略時は保存しない）
   * @param {Function} opt.calc       再計算関数
   * @param {string}   [opt.watch]    .fld 以外で変更を監視する要素のセレクタ
   * @param {Function} [opt.getExtra] 追加で保存する値をオブジェクトで返す関数
   * @param {Function} [opt.setExtra] 保存データから追加の値を復元する関数
   * @param {Function} [opt.onClear]  クリア時の追加処理
   * @returns {{update: Function, store: Function}}
   */
  function setup(opt) {
    var key = opt.key || null;
    var calc = opt.calc || function () {};
    var flds = fields();

    /* 前回入力の復元 */
    if (key) {
      var d = load(key);
      if (d) {
        flds.forEach(function (f) {
          if (d[f.id] != null) f.value = d[f.id];
        });
        if (opt.setExtra) opt.setExtra(d);
      }
    }

    function store() {
      if (!key) return;
      var o = {};
      flds.forEach(function (f) { o[f.id] = f.value; });
      if (opt.getExtra) {
        var extra = opt.getExtra();
        Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
      }
      save(key, o);
    }

    function update() {
      calc();
      store();
    }

    var watched = flds.slice();
    if (opt.watch) {
      Array.prototype.push.apply(watched, document.querySelectorAll(opt.watch));
    }
    watched.forEach(function (el) {
      el.addEventListener('input', update);
      el.addEventListener('change', update);
    });

    /* クリアボタン（確認してから初期値に戻す） */
    var clearBtn = document.getElementById('clearBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (!window.confirm('入力内容をすべてクリアしますか？')) return;
        document.querySelectorAll('form').forEach(function (f) { f.reset(); });
        if (opt.onClear) opt.onClear();
        if (key) remove(key);
        calc();
        focusFirst();
      });
    }

    calc();
    focusFirst();
    return { update: update, store: store };
  }

  window.MM = {
    toNum: toNum,
    num: num,
    fields: fields,
    load: load,
    save: save,
    setup: setup
  };
})();
