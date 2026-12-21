// 「ヤクミちゃんの麻雀教室」の学習の記録（連続正解・通算・グラフ）。この端末の localStorage に保存する（キー mj_stats_v1）。
// 使い方：各ゲームで <script src="../mahjong-kyoshitsu/stats.js"></script> を読み込み、
//   ・1問の正誤が決まった所で   MjStats.record("015", 正解ならtrue)
//   ・プレイ中に連続正解を出す所に  <div data-mj-streak="015"></div>
//   ・結果画面に通算を出す所に    <div data-mj-result="015"></div>
//   ・ポータルに記録とグラフを出す所に <div data-mj-dash></div>
// を置く。表示は自動で更新される。ゲームの番号（"015" など）は GAMES の id。名前・色を変える時はここを直す。
// 保存の形：{ v:1, g:{ id:{ n:解いた数, ok:正解数, cur:今の連続, best:最高連続 } }, d:{ "YYYY-MM-DD":{ id:[解いた数, 正解数] } }, b:{ バッジid:"獲得した日" } }
// バッジは CATS（種類と条件）と BADGES（一覧）で決まる。条件を満たすと b に入り、record() の時に新しく獲得したものをお知らせする。
(function(){
  "use strict";
  var KEY = "mj_stats_v1";
  var GAMES = [
    { id: "015", no: "①", name: "役を覚える", c: "#3f8a2f" },
    { id: "012", no: "②", name: "点数を答える", c: "#27408b" },
    { id: "014", no: "③", name: "テンパネを数える", c: "#c73a6b" },
    { id: "016", no: "④", name: "何点？問題集", c: "#5a2d82" },
    { id: "017", no: "○", name: "5枚麻雀（符の入口）", c: "#c73a6b" }
  ];
  // 通算（全ゲームの合計）の問題数が、ちょうどこの数になった時にコメントを出す。ポータルの「次の節目」もこの一覧を使う
  var MILESTONES = [50, 100, 200, 300, 500, 1000, 2000, 5000, 10000];
  // 案内役：ゲームの番号 → キャラ。コメントはそのゲームの案内役がしゃべる
  var BASE = (document.currentScript && document.currentScript.src || "").replace(/stats\.js.*$/, "");
  var CAST = {
    "015": "y", "012": "y", "014": "t", "016": "a", "017": "t",
    y: { name: "ヤクミちゃん", img: "images/yakumi-happy.webp", w: 209, h: 350 },
    t: { name: "テンパネちゃん", img: "images/tenpane-happy.webp", w: 250, h: 314 },
    a: { name: "アンザン先生", img: "images/anzan-happy.webp", w: 241, h: 335 }
  };
  // 10問ごとの褒め。直近10問の正解数で段階を分ける（どの段階でも、ちゃんと褒める）。キャラ別に2通りからランダム
  var PRAISE = {
    perfect: { // 10問中10問
      y: ["全問正解！ 完ぺきだよ、すごい！", "10問ぜんぶ正解！ 今日の主役はあなただね！"],
      t: ["ぜ、全問正解！？ びっくりして符を落としちゃった！", "パーフェクトだよ〜！ 拍手、拍手！"],
      a: ["全問正解です。お見事ですね。", "10問、満点です。実に見事な集中力でした。"]
    },
    great: { // 8〜9問
      y: ["ほとんど正解！ いい調子だよ！", "8割以上できてるよ、えらいえらい！"],
      t: ["すごい、ほとんど合ってるよ！ その調子〜！", "いい感じ！ だんだんコツがつかめてきたね！"],
      a: ["たいへん良い出来です。この調子で続けましょう。", "着実に身についていますね。"]
    },
    good: { // 5〜7問
      y: ["半分以上は正解！ 続けるのがいちばんだよ！", "いいペース！ 間違えたところも、きっと力になるよ！"],
      t: ["半分以上できたね！ ちゃんと進んでるよ〜！", "うんうん、いい感じ！ 焦らず行こうね！"],
      a: ["悪くありませんよ。間違いは上達の種です。", "半分以上は正解です。着実に進んでいますね。"]
    },
    keep: { // 0〜4問
      y: ["10問やりきったのがえらい！ 次はもっと取れるよ！", "難しかったよね。でも続けてる時点で、すごいんだよ！"],
      t: ["10問もがんばったね！ えらいよ〜！ 次いってみよう！", "むずかしい時もあるよ。でも、やめないのが一番えらい！"],
      a: ["10問、最後まで取り組みました。それが何よりの力になります。", "難しい日もあります。続けていれば、必ず上達しますよ。"]
    }
  };
  var COMMENTS = {
    50:    { y: "もう50問！ いいペースだよ、その調子！", t: "えっ、もう50問！？ すごいよ、その調子！", a: "50問、お疲れさまです。積み重ねが力になりますよ。" },
    100:   { y: "100問クリア！ もう立派な教室の生徒だね！", t: "ひゃ、100問！？ 数えてたら符を忘れちゃった！ おめでとう！", a: "100問達成ですね。続けることが、いちばんの上達です。" },
    200:   { y: "200問！ 役を見る目が、だいぶ育ってきたんじゃない？", t: "200問だって！ テンパネのコツ、つかめてきたかな？", a: "200問。そろそろ暗算が、手になじんできた頃でしょう。" },
    300:   { y: "300問、突破！ まだまだ行けるよ、どんどん積み重ねよう！", t: "300問！ 目が回るくらいやったね〜！ えらい！", a: "300問ですか。ずいぶん積み重ねましたね。" },
    500:   { y: "500問達成〜！！ もうベテランだよ、すごい！", t: "ご、500問！？ 慌てすぎて言葉が出ないよ…！ おめでとう！！", a: "500問。素晴らしい積み重ねです。点数は、もう体に入っているのでは？" },
    1000:  { y: "1000問！！ 麻雀教室の主みたいになってきたよ！", t: "せ、せ、1000問ーっ！？ 大ニュースだよ、みんなに言いたい！", a: "1000問達成です。もう教える側に回れるレベルですね。" },
    2000:  { y: "2000問…！ もう教室の名物生徒だね！", t: "2000問！ 数えるのが追いつかないよ〜！", a: "2000問。継続は力なり、を体現していますね。" },
    5000:  { y: "5000問！？ 先生よりやってるかも！ すごすぎる！", t: "5000問って…！ 慌てるどころか、尊敬だよ〜！", a: "5000問。私も脱帽です。" },
    10000: { y: "1万問！！ ほんとに、おめでとう！ 教室の伝説だよ！", t: "いちまん……！ もう言葉がないよ、ありがとう〜！", a: "1万問。見事です。卒業証書を差し上げたいくらいです。" }
  };

  // バッジ。種類ごとに [条件の数, 絵文字, 名前]。メダルの色は、種類の中の順番で 銅→銀→金→紫 に変わる
  var CATS = [
    { id: "n", icon: "📚", name: "通算の問題数",
      val: function(st){ return st.n; },
      label: function(v){ return v >= 10000 ? v / 10000 + "万問" : num(v) + "問"; },
      left: function(b, st){ return "次のバッジまで、あと " + num(b.v - st.n) + "問"; },
      list: [[1, "🌱", "はじめの一歩"], [10, "🐣", "ひよこ生徒"], [50, "📝", "見習い雀士"], [100, "💯", "百問ノック"], [300, "🀄", "コツコツ生徒"],
             [500, "🎓", "教室の優等生"], [1000, "👑", "千問の達人"], [2000, "💎", "鉄の継続力"], [5000, "🌟", "五千問の星"], [10000, "🏯", "教室の伝説"]] },
    { id: "s", icon: "🔥", name: "連続正解",
      val: function(st){ return st.best; },
      label: function(v){ return v + "連続"; },
      left: function(b, st){ return "次のバッジまで、最高 " + st.best + "連続 → あと " + (b.v - st.best) + "問"; },
      list: [[5, "✨", "いい流れ"], [10, "🔥", "絶好調"], [20, "⚡", "ノリノリ"], [30, "🚀", "止まらない"], [50, "🌈", "神がかり"], [100, "☄️", "伝説の連勝"]] },
    { id: "d", icon: "📅", name: "学習した日の連続",
      val: function(st){ return st.longest; },
      label: function(v){ return v + "日連続"; },
      left: function(b, st){ return "次のバッジまで、最長 " + st.longest + "日 → あと " + (b.v - st.longest) + "日"; },
      list: [[3, "🗓️", "三日坊主卒業"], [7, "📆", "一週間継続"], [14, "🌙", "二週間継続"], [30, "🗻", "一か月継続"], [60, "🌸", "二か月継続"], [100, "🏔️", "百日の道"]] }
  ];
  var BADGES = [];
  CATS.forEach(function(c){
    c.list.forEach(function(a, i){
      BADGES.push({ id: c.id + a[0], cat: c.id, v: a[0], emoji: a[1], name: a[2], tier: Math.min(3, Math.floor(i * 4 / c.list.length)), val: c.val, label: c.label(a[0]) });
    });
  });

  var mem = null; // localStorage が使えない時の、このページの間だけの記録
  function empty(){ return { v: 1, g: {}, d: {}, b: {} }; }
  function load(){
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) { var s = JSON.parse(raw); if (s && s.v === 1 && s.g && s.d) { if (!s.b) s.b = {}; return s; } }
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
    var before = totals(s).n;
    var g = gameOf(s, id);
    g.n++;
    if (ok) { g.ok++; g.cur++; if (g.cur > g.best) g.best = g.cur; } else { g.cur = 0; }
    s.g[id] = g;
    var day = keyOf(new Date());
    var d = s.d[day] || (s.d[day] = {});
    var a = d[id] || (d[id] = [0, 0]);
    a[0]++; if (ok) a[1]++;
    s.r = ((s.r || "") + (ok ? "1" : "0")).slice(-10);
    var nb = sync(s); // 今回あたらしく獲得したバッジ
    save(s);
    refresh();
    var after = before + 1;
    // お知らせは1つだけ。節目・10問ごとの褒めと同時なら、その中にバッジも添える
    if (MILESTONES.indexOf(after) >= 0) setTimeout(function(){ showMilestone(id, after, nb); }, 500);
    else if (after % 10 === 0) setTimeout(function(){ showPraise(id, after, s.r, nb); }, 500);
    else if (nb.length) setTimeout(function(){ showBadge(id, nb); }, 500);
    return g;
  }

  // ==== バッジの判定 ====
  function shift(k, n){ var d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); }
  function stat(s){
    var best = 0, set = s.d, longest = 0, cur = 0;
    GAMES.forEach(function(x){ var g = gameOf(s, x.id); if (g.best > best) best = g.best; });
    Object.keys(set).forEach(function(k){
      if (set[shift(k, -1)]) return; // 連続の途中は数えない（始まりの日から数える）
      var len = 1, nk = shift(k, 1);
      while (set[nk] && len < 5000) { len++; nk = shift(nk, 1); }
      if (len > longest) longest = len;
    });
    var today = keyOf(new Date()), end = set[today] ? today : (set[shift(today, -1)] ? shift(today, -1) : "");
    if (end) { cur = 1; var pk = shift(end, -1); while (set[pk] && cur < 5000) { cur++; pk = shift(pk, -1); } }
    return { n: totals(s).n, best: best, longest: longest, cur: cur, today: !!set[today] };
  }
  // 条件を満たしたのにまだ記録していないバッジを記録して、そのバッジを返す（記録は呼んだ側が save する）
  function sync(s){
    var st = stat(s), out = [], day = keyOf(new Date());
    if (!s.b) s.b = {};
    BADGES.forEach(function(b){
      if (!s.b[b.id] && b.val(st) >= b.v) { s.b[b.id] = day; out.push(b); }
    });
    return out;
  }
  function reset(){ save(empty()); try { localStorage.removeItem(KEY); } catch(e) {} refresh(); }

  // ==== 表示 ====
  var style = document.createElement("style");
  style.textContent =
    "@keyframes mjstPop{0%{transform:translate(-50%,-30px);opacity:0}100%{transform:translate(-50%,0);opacity:1}}" +
    ".mjst-toast{position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:9000;width:min(94vw,380px);box-sizing:border-box;display:flex;align-items:center;gap:10px;" +
      "background:#fffdf3;border:3px solid #d9a52a;border-radius:16px;padding:8px 34px 8px 10px;box-shadow:0 8px 28px rgba(0,0,0,.35);color:#2a2518;cursor:pointer;animation:mjstPop .35s ease-out;}" +
    ".mjst-toast img{flex:none;height:64px;width:auto;}" +
    ".mjst-toast .tx{font-size:.82rem;line-height:1.55;}" +
    ".mjst-toast .tx b{display:block;font-size:.9rem;color:#9a6b00;}" +
    ".mjst-toast .tx .who{display:block;font-size:.7rem;font-weight:900;opacity:.7;margin-top:2px;}" +
    ".mjst-toast .x{position:absolute;right:4px;top:2px;font:inherit;font-size:.9rem;border:0;background:none;color:#6b5d3a;padding:6px 8px;cursor:pointer;}" +
    ".mjst-toast .tx .bg{display:block;margin-top:4px;font-weight:900;font-size:.78rem;color:#9a6b00;}" +
    ".mjst-toast.badge{border-color:#7b4fc4;}" +
    ".mjst-toast.badge .tx b{color:#5a2d82;}" +
    ".mjst-toast.praise{border-color:#6aa84f;}" +
    ".mjst-toast.praise .tx b{color:#2a5f1f;}" +
    "@media (prefers-reduced-motion:reduce){.mjst-toast{animation:none;}}" +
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
    ".mjst-cat{margin-top:10px;}" +
    ".mjst-cat .ct{font-weight:900;font-size:.84rem;}" +
    ".mjst-cat .ct small{font-weight:700;opacity:.7;margin-left:4px;}" +
    ".mjst-nextg{font-size:.74rem;color:#6b5d3a;margin:2px 0 8px;line-height:1.5;}" +
    ".mjst-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:10px 4px;}" +
    ".mjst-bd{text-align:center;line-height:1.35;}" +
    ".mjst-medal{box-sizing:border-box;width:50px;height:50px;border-radius:50%;margin:0 auto 3px;display:flex;align-items:center;justify-content:center;font-size:1.5rem;font-weight:900;" +
      "border:4px solid #cfc6aa;background:#eee9d8;color:#b5ab8a;}" +
    ".mjst-bd.on .mjst-medal{box-shadow:0 2px 6px rgba(0,0,0,.28),inset 0 0 0 2px rgba(255,255,255,.75);}" +
    ".mjst-bd.t0 .mjst-medal{border-color:#b87333;background:radial-gradient(circle at 35% 30%,#fff4e6,#efcfa9);}" +
    ".mjst-bd.t1 .mjst-medal{border-color:#8f9aa6;background:radial-gradient(circle at 35% 30%,#fff,#d8dee6);}" +
    ".mjst-bd.t2 .mjst-medal{border-color:#d9a52a;background:radial-gradient(circle at 35% 30%,#fffbe0,#f5d462);}" +
    ".mjst-bd.t3 .mjst-medal{border-color:#7b4fc4;background:radial-gradient(circle at 35% 30%,#fff,#e0ceff);box-shadow:0 0 12px rgba(123,79,196,.65),inset 0 0 0 2px rgba(255,255,255,.75);}" +
    ".mjst-bd .bn{font-size:.68rem;font-weight:900;}" +
    ".mjst-bd .bc{font-size:.62rem;opacity:.7;}" +
    ".mjst-bd:not(.on) .bn{opacity:.45;}" +
    ".mjst-note{font-size:.72rem;line-height:1.6;color:#6b5d3a;margin-top:8px;}" +
    ".mjst-reset{font:inherit;font-size:.74rem;font-weight:700;color:#6b5d3a;background:none;border:0;text-decoration:underline;cursor:pointer;padding:6px 0;touch-action:manipulation;}" +
    ".mjst-confirm{font-size:.78rem;line-height:1.7;background:#fbf7ea;border-radius:10px;padding:8px 10px;margin-top:6px;}" +
    ".mjst-confirm button{font:inherit;font-weight:900;font-size:.8rem;border-radius:8px;padding:6px 12px;margin:4px 6px 0 0;cursor:pointer;border:2px solid #8a7c55;background:#fff;color:#4a4130;touch-action:manipulation;}" +
    ".mjst-confirm button.danger{background:#d64545;border-color:#d64545;color:#fff;}";
  document.head.appendChild(style);

  var toast = null, toastTimer = 0;
  function closeToast(){
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = 0; }
    if (toast) { toast.remove(); toast = null; }
  }
  function openToast(who, head, text, cls, ms){
    if (!document.body) return;
    closeToast();
    toast = document.createElement("div");
    toast.className = "mjst-toast" + (cls ? " " + cls : "");
    toast.setAttribute("role", "status");
    toast.innerHTML =
      '<img src="' + BASE + who.img + '" alt="" width="' + who.w + '" height="' + who.h + '">' +
      '<div class="tx"><b>' + head + "</b><span class=\"who\">" + who.name + "</span>" + text + "</div>" +
      '<button type="button" class="x" aria-label="とじる">✕</button>';
    toast.addEventListener("click", closeToast);
    document.body.appendChild(toast);
    toastTimer = setTimeout(closeToast, ms);
  }
  // 獲得したバッジの名前（絵文字つき）。3つ以上なら「ほかN個」にまとめる
  function badgeNames(nb){
    var t = nb.slice(0, 2).map(function(b){ return b.emoji + " " + b.name; }).join("、");
    return nb.length > 2 ? t + " ほか" + (nb.length - 2) + "個" : t;
  }
  function badgeLine(nb){
    return nb && nb.length ? '<span class="bg">🏅 バッジ獲得：' + badgeNames(nb) + "</span>" : "";
  }
  var BADGE_SAY = { y: "やったね、新しいバッジだよ！", t: "バッジ獲得だよ〜！ おめでとう！", a: "バッジ獲得です。おめでとうございます。" };
  function showBadge(id, nb){
    if (!nb || !nb.length) return;
    var key = CAST[id] || "y";
    openToast(CAST[key], "🏅 バッジ獲得！", BADGE_SAY[key] + '<span class="bg">' + badgeNames(nb) + "</span>" +
      '<span class="who" style="font-weight:700">ポータルの「学習の記録」でならびを見られます</span>', "badge", 8000);
  }
  function showMilestone(id, n, nb){
    var key = CAST[id] || "y", text = (COMMENTS[n] || {})[key];
    if (!text) return;
    openToast(CAST[key], "🎉 教室で通算 " + num(n) + "問 達成！", text + badgeLine(nb), "", 9000 + (nb && nb.length ? 2500 : 0));
  }
  function showPraise(id, n, r, nb){
    var key = CAST[id] || "y", k = 0, len = (r || "").length;
    for (var i = 0; i < len; i++) { if (r.charAt(i) === "1") k++; }
    var tier = k >= 10 ? "perfect" : k >= 8 ? "great" : k >= 5 ? "good" : "keep";
    var list = PRAISE[tier][key];
    openToast(CAST[key], "👏 ここ" + len + "問で " + k + "問正解！", list[Math.floor(Math.random() * list.length)] + badgeLine(nb), "praise", 6500 + (nb && nb.length ? 2500 : 0));
  }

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
  function doneHtml(n){
    var d = 0;
    for (var i = 0; i < MILESTONES.length; i++) { if (MILESTONES[i] <= n) d = MILESTONES[i]; }
    return d ? "<br>🏅 節目クリア：" + num(d) + "問" : "";
  }
  // バッジ棚。獲得済みはメダル、まだのものは「？」で条件だけ見える
  function shelfHtml(s, st){
    var got = 0, html = CATS.map(function(c){
      var have = 0, next = null, items = BADGES.filter(function(b){ return b.cat === c.id; });
      var cells = items.map(function(b){
        var on = !!s.b[b.id];
        if (on) have++; else if (!next) next = b;
        return '<div class="mjst-bd' + (on ? " on t" + b.tier : "") + '"><div class="mjst-medal">' + (on ? b.emoji : "？") + "</div>" +
          '<div class="bn">' + (on ? b.name : "？？？") + '</div><div class="bc">' + b.label + "</div></div>";
      }).join("");
      got += have;
      return '<div class="mjst-cat"><div class="ct">' + c.icon + " " + c.name + "<small>" + have + "/" + items.length + "</small></div>" +
        '<div class="mjst-nextg">' + (next ? c.left(next, st) : "ぜんぶそろいました！🎉") + "</div>" +
        '<div class="mjst-grid">' + cells + "</div></div>";
    }).join("");
    return { got: got, html: "<details><summary>🏅 バッジ棚（" + got + "/" + BADGES.length + "個）</summary>" + html + "</details>" };
  }
  function dashHtml(s){
    var tt = totals(s), st = stat(s), shelf = shelfHtml(s, st);
    var head = "<h2>📊 学習の記録</h2>";
    var bd = "<br>🏅 バッジ " + shelf.got + "/" + BADGES.length + "個";
    if (!tt.n) {
      return head + '<div class="mjst-sum">まだ記録がありません。問題を解くと、ここに積み重なっていきます。' + bd + "</div>" +
        shelf.html + '<div class="mjst-note">記録はこの端末に保存されます。</div>';
    }
    var run = st.cur >= 2 ? "<br>📅 いま " + st.cur + "日連続" + (st.today ? "" : "（今日あそぶと " + (st.cur + 1) + "日目！）") : "";
    return head + '<div class="mjst-sum"><b>' + num(tt.n) + "</b>問中 <b>" + num(tt.ok) + "</b>問正解（" + pct(tt.ok, tt.n) + "%）<br>" +
      "学習した日 " + tt.days + "日" + run + doneHtml(tt.n) + bd + "</div>" +
      shelf.html +
      "<details><summary>📈 累計のグラフを見る</summary>" + graphHtml(s) + "</details>" +
      "<details><summary>🎯 ゲームごとの記録を見る</summary>" + gamesHtml(s) + "</details>" +
      '<div class="mjst-note">記録はこの端末に保存されます（ほかの端末とは共有されません）。</div>' +
      '<button type="button" class="mjst-reset" data-mjst="ask">記録を消す</button>';
  }

  var openKeys = { 0: true }; // 再描画しても、開いているところが閉じないように覚える（0番目＝バッジ棚は、最初から開いておく）
  function refresh(){
    var s = load();
    // すでに条件を満たしていたバッジ（バッジ機能より前の記録ぶん）は、お知らせなしでそっと棚に入れる
    if (sync(s).length) save(s);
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
      b.insertAdjacentHTML("afterend", '<div class="mjst-confirm">記録とバッジをすべて消します。元に戻せません。よろしいですか？<br>' +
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

  window.MjStats = { record: record, reset: reset, get: load, refresh: refresh, milestone: showMilestone, praise: showPraise, badge: showBadge, badges: BADGES };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", refresh); else refresh();
  window.addEventListener("pageshow", refresh);
})();
