// 「ヤクミちゃんの麻雀教室」の学習の記録（連続正解・通算・グラフ）。この端末の localStorage に保存する（キー mj_stats_v1）。
// 使い方：各ゲームで <script src="../mahjong-kyoshitsu/stats.js"></script> を読み込み、
//   ・1問の正誤が決まった所で   MjStats.record("015", 正解ならtrue)
//   ・プレイ中に連続正解を出す所に  <div data-mj-streak="015"></div>
//   ・結果画面に通算を出す所に    <div data-mj-result="015"></div>
//   ・ポータルに記録とグラフを出す所に <div data-mj-dash></div>
// を置く。表示は自動で更新される。ゲームの番号（"015" など）は GAMES の id。名前・色を変える時はここを直す。
// 保存の形：{ v:1, g:{ id:{ n:解いた数, ok:正解数, cur:今の連続, best:最高連続 } }, d:{ "YYYY-MM-DD":{ id:[解いた数, 正解数] } } }
(function(){
  "use strict";
  var KEY = "mj_stats_v1";
  var GAMES = [
    { id: "015", no: "①", name: "役を覚える", c: "#3f8a2f" },
    { id: "012", no: "②", name: "点数を答える", c: "#27408b" },
    { id: "014", no: "③", name: "テンパネを数える", c: "#c73a6b" },
    { id: "016", no: "④", name: "何点？問題集", c: "#5a2d82" }
  ];
  var MILESTONES = [10, 50, 100, 200, 300, 500, 1000, 2000, 3000, 5000, 10000];

  var mem = null; // localStorage が使えない時の、このページの間だけの記録
  function empty(){ return { v: 1, g: {}, d: {} }; }
  function load(){
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) { var s = JSON.parse(raw); if (s && s.v === 1 && s.g && s.d) return s; }
      else if (mem) { return mem; }
    } catch(e) { if (mem) return mem; }
    return empty();
  }
  function save(s){
    mem = s;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch(e) {}
  }
  function pad(n){ return (n < 10 ? "0" : "") + n; }
  function keyOf(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function parseKey(k){ var p = k.split("-"); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); }
  function md(k){ var p = k.split("-"); return Number(p[1]) + "/" + Number(p[2]); }
  function num(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function pct(ok, n){ return n ? Math.round(ok * 100 / n) : 0; }
  function gameOf(s, id){ return s.g[id] || { n: 0, ok: 0, cur: 0, best: 0 }; }

  // ==== 記録する ====
  function record(id, ok){
    ok = !!ok;
    var s = load();
    var g = gameOf(s, id);
    g.n++;
    if (ok) { g.ok++; g.cur++; if (g.cur > g.best) g.best = g.cur; } else { g.cur = 0; }
    s.g[id] = g;
    var day = keyOf(new Date());
    var d = s.d[day] || (s.d[day] = {});
    var a = d[id] || (d[id] = [0, 0]);
    a[0]++; if (ok) a[1]++;
    save(s);
    refresh();
    return g;
  }
  function reset(){ save(empty()); try { localStorage.removeItem(KEY); } catch(e) {} refresh(); }

  // ==== 表示 ====
  var style = document.createElement("style");
  style.textContent =
    ".mjst-streak{text-align:center;font-size:.84rem;font-weight:900;margin:6px 0 2px;line-height:1.5;}" +
    ".mjst-streak b{font-size:1.05rem;}" +
    ".mjst-streak small{font-size:.74rem;font-weight:700;opacity:.7;margin-left:6px;}" +
    ".mjst-box{margin:10px auto;max-width:360px;background:rgba(0,0,0,.045);border-radius:12px;padding:8px 12px;font-size:.84rem;line-height:1.75;text-align:center;}" +
    ".mjst-dash{background:#fff;border:3px solid #d9cfae;border-radius:16px;padding:12px 14px;margin:14px 0 4px;color:#2a2518;}" +
    ".mjst-dash h2{font-size:1.05rem;margin:0 0 6px;}" +
    ".mjst-sum{font-size:.86rem;line-height:1.8;}" +
    ".mjst-sum b{font-size:1.25rem;}" +
    ".mjst-dash details{margin-top:8px;border-top:1px dashed #d9cfae;padding-top:4px;}" +
    ".mjst-dash summary{cursor:pointer;font-weight:900;font-size:.84rem;color:#6b5d3a;padding:8px 0;}" +
    ".mjst-graph{width:100%;height:auto;display:block;}" +
    ".mjst-legend{font-size:.74rem;display:flex;gap:12px;justify-content:center;margin:2px 0 6px;flex-wrap:wrap;}" +
    ".mjst-legend i{display:inline-block;width:14px;height:4px;border-radius:2px;vertical-align:middle;margin-right:4px;}" +
    ".mjst-next{font-size:.8rem;text-align:center;font-weight:700;color:#6b5d3a;margin:4px 0 8px;}" +
    ".mjst-row{margin:10px 0;font-size:.8rem;line-height:1.55;}" +
    ".mjst-row .top{display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;}" +
    ".mjst-row .nm{font-weight:900;}" +
    ".mjst-bar{height:10px;background:#eee4cc;border-radius:6px;overflow:hidden;margin-top:3px;}" +
    ".mjst-bar i{display:block;height:100%;border-radius:6px;}" +
    ".mjst-note{font-size:.72rem;line-height:1.6;color:#6b5d3a;margin-top:8px;}" +
    ".mjst-reset{font:inherit;font-size:.74rem;font-weight:700;color:#6b5d3a;background:none;border:0;text-decoration:underline;cursor:pointer;padding:6px 0;touch-action:manipulation;}" +
    ".mjst-confirm{font-size:.78rem;line-height:1.7;background:#fbf7ea;border-radius:10px;padding:8px 10px;margin-top:6px;}" +
    ".mjst-confirm button{font:inherit;font-weight:900;font-size:.8rem;border-radius:8px;padding:6px 12px;margin:4px 6px 0 0;cursor:pointer;border:2px solid #8a7c55;background:#fff;color:#4a4130;touch-action:manipulation;}" +
    ".mjst-confirm button.danger{background:#d64545;border-color:#d64545;color:#fff;}";
  document.head.appendChild(style);

  function streakHtml(g){
    return (g.cur >= 3 ? "🔥 " : "") + "連続正解 <b>" + g.cur + "</b>" + '<small>最高 ' + g.best + "</small>";
  }
  function resultHtml(g){
    if (!g.n) return "";
    return "<b>📊 このゲームの通算</b><br>" + num(g.n) + "問中 " + num(g.ok) + "問正解（" + pct(g.ok, g.n) + "%）<br>" +
      "いまの連続正解 " + g.cur + "（最高 " + g.best + "）";
  }

  function totals(s){
    var n = 0, ok = 0;
    GAMES.forEach(function(x){ var g = gameOf(s, x.id); n += g.n; ok += g.ok; });
    return { n: n, ok: ok, days: Object.keys(s.d).length };
  }
  function niceMax(v){
    var steps = [10, 20, 50, 100, 200, 500];
    for (var m = 1; m <= 1000000; m *= 10) {
      for (var i = 0; i < steps.length; i++) { if (steps[i] * m >= v && steps[i] * m >= 10) return steps[i] * m; }
    }
    return v;
  }
  function graphHtml(s){
    var days = Object.keys(s.d).sort();
    if (!days.length) return "";
    var first = parseKey(days[0]);
    var endKey = keyOf(new Date());
    if (days[days.length - 1] > endKey) endKey = days[days.length - 1];
    var end = parseKey(endKey);
    var list = [], dt = new Date(first.getFullYear(), first.getMonth(), first.getDate() - 1);
    while (dt <= end && list.length < 800) { list.push(keyOf(dt)); dt.setDate(dt.getDate() + 1); }
    var T = [], K = [], t = 0, k = 0;
    list.forEach(function(day){
      var d = s.d[day];
      if (d) Object.keys(d).forEach(function(id){ t += d[id][0]; k += d[id][1]; });
      T.push(t); K.push(k);
    });
    var W = 320, H = 176, pl = 38, pr = 12, pt = 12, pb = 26;
    var max = niceMax(t), L = list.length;
    function X(i){ return pl + (W - pl - pr) * (L > 1 ? i / (L - 1) : 1); }
    function Y(v){ return pt + (H - pt - pb) * (1 - v / max); }
    function line(arr, color){
      return '<polyline fill="none" stroke="' + color + '" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" points="' +
        arr.map(function(v, i){ return X(i).toFixed(1) + "," + Y(v).toFixed(1); }).join(" ") + '"/>' +
        '<circle cx="' + X(L - 1).toFixed(1) + '" cy="' + Y(arr[L - 1]).toFixed(1) + '" r="3.4" fill="' + color + '"/>';
    }
    var svg = '<svg class="mjst-graph" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="累計の問題数のグラフ。いままでに' + t + "問、そのうち" + k + '問正解">';
    [0, 0.5, 1].forEach(function(f){
      var v = Math.round(max * f), y = Y(v).toFixed(1);
      svg += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" stroke="#e4dabb" stroke-width="1"/>' +
        '<text x="' + (pl - 5) + '" y="' + (Number(y) + 3.5) + '" font-size="10" text-anchor="end" fill="#6b5d3a">' + num(v) + "</text>";
    });
    svg += line(T, "#2a2518") + line(K, "#3f8a2f");
    if (L <= 2) {
      svg += '<text x="' + X(L - 1) + '" y="' + (H - 7) + '" font-size="10" text-anchor="end" fill="#6b5d3a">' + md(list[L - 1]) + "（はじめた日）</text>";
    } else {
      svg += '<text x="' + X(1) + '" y="' + (H - 7) + '" font-size="10" text-anchor="start" fill="#6b5d3a">' + md(list[1]) + "</text>" +
        '<text x="' + X(L - 1) + '" y="' + (H - 7) + '" font-size="10" text-anchor="end" fill="#6b5d3a">' + md(list[L - 1]) + "</text>";
    }
    svg += "</svg>";
    var next = 0;
    for (var i = 0; i < MILESTONES.length; i++) { if (MILESTONES[i] > t) { next = MILESTONES[i]; break; } }
    return svg +
      '<div class="mjst-legend"><span><i style="background:#2a2518"></i>解いた問題（累計）</span><span><i style="background:#3f8a2f"></i>正解（累計）</span></div>' +
      (next ? '<div class="mjst-next">次の節目 ' + num(next) + "問まで、あと " + num(next - t) + "問！</div>" : '<div class="mjst-next">1万問を超えました。もう先生です。</div>') +
      (L <= 2 ? '<div class="mjst-note">いまは1日分だけです。日がたつにつれて、折れ線が右にのびていきます。</div>' : "");
  }
  function gamesHtml(s){
    return GAMES.map(function(x){
      var g = gameOf(s, x.id);
      return '<div class="mjst-row"><div class="top"><span class="nm" style="color:' + x.c + '">' + x.no + " " + x.name + "</span>" +
        "<span>" + (g.n ? num(g.n) + "問中 " + num(g.ok) + "問（" + pct(g.ok, g.n) + "%）" : "まだ0問") + "</span></div>" +
        '<div class="mjst-bar"><i style="width:' + pct(g.ok, g.n) + "%;background:" + x.c + '"></i></div>' +
        '<div style="opacity:.8">いまの連続 ' + g.cur + "／最高の連続 " + g.best + "</div></div>";
    }).join("");
  }
  function dashHtml(s){
    var tt = totals(s);
    var head = "<h2>📊 学習の記録</h2>";
    if (!tt.n) {
      return head + '<div class="mjst-sum">まだ記録がありません。問題を解くと、ここに積み重なっていきます。</div>' +
        '<div class="mjst-note">記録はこの端末に保存されます。</div>';
    }
    return head + '<div class="mjst-sum"><b>' + num(tt.n) + "</b>問中 <b>" + num(tt.ok) + "</b>問正解（" + pct(tt.ok, tt.n) + "%）<br>" +
      "学習した日 " + tt.days + "日</div>" +
      "<details><summary>📈 累計のグラフを見る</summary>" + graphHtml(s) + "</details>" +
      "<details><summary>🎯 ゲームごとの記録を見る</summary>" + gamesHtml(s) + "</details>" +
      '<div class="mjst-note">記録はこの端末に保存されます（ほかの端末とは共有されません）。</div>' +
      '<button type="button" class="mjst-reset" data-mjst="ask">記録を消す</button>';
  }

  var openKeys = {}; // 再描画しても、開いているところが閉じないように覚える
  function refresh(){
    var s = load();
    Array.prototype.forEach.call(document.querySelectorAll("[data-mj-streak]"), function(el){
      el.className = "mjst-streak";
      el.innerHTML = streakHtml(gameOf(s, el.getAttribute("data-mj-streak")));
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-mj-result]"), function(el){
      var h = resultHtml(gameOf(s, el.getAttribute("data-mj-result")));
      el.className = h ? "mjst-box" : "";
      el.innerHTML = h;
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-mj-dash]"), function(el){
      var det = el.querySelectorAll("details");
      Array.prototype.forEach.call(det, function(d, i){ openKeys[i] = d.open; });
      el.className = "mjst-dash";
      el.innerHTML = dashHtml(s);
      Array.prototype.forEach.call(el.querySelectorAll("details"), function(d, i){ if (openKeys[i]) d.open = true; });
    });
  }

  document.addEventListener("click", function(e){
    var b = e.target.closest && e.target.closest("[data-mjst]");
    if (!b) return;
    var a = b.getAttribute("data-mjst");
    if (a === "ask") {
      b.insertAdjacentHTML("afterend", '<div class="mjst-confirm">記録をすべて消します。元に戻せません。よろしいですか？<br>' +
        '<button type="button" class="danger" data-mjst="yes">消す</button><button type="button" data-mjst="no">やめる</button></div>');
      b.style.display = "none";
    } else if (a === "no") {
      var box = b.closest(".mjst-confirm"), prev = box.previousElementSibling;
      if (prev) prev.style.display = "";
      box.remove();
    } else if (a === "yes") {
      reset();
    }
  });

  window.MjStats = { record: record, reset: reset, get: load, refresh: refresh };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", refresh); else refresh();
  window.addEventListener("pageshow", refresh);
})();
