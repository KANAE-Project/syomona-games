// しょーもなゲームズ共通：「1つの合言葉で全部開放」＋「自作の広告」
// 合言葉・広告の文言・宣伝するゲーム（GAMES）を変える時は、このファイルだけ直せば全作品に反映される。
//
// 合言葉：SyomonaPass
//   SyomonaPass.isOpen()        開放済みなら true（同じブラウザなら全ゲーム共通）
//   SyomonaPass.submit(文字)     合言葉が合っていれば開放して true
//   SyomonaPass.onChange(関数)   開放された時に呼ばれる（広告の中や別のタブで入れた時も）
// 広告：SeriesAd
//   SeriesAd.gate(次の処理, {every: 2})  every回に1回だけ広告を出し、閉じたあとに次の処理をする。開放済みなら出さない
(function(){
  "use strict";
  var PASSWORD = "ハッピーアワー";
  var PASS_KEY = "syomona_ads_off";   // 麻雀の広告外しで使っている保存名を引き継ぐ
  var NOTE_URL = "https://note.com/kanae_project/n/n68e522d159ee";
  var EVERY = 5;                      // every を指定しない時の回数
  var WAIT = 3;                       // 閉じるボタンが押せるようになるまでの秒数

  // dir=フォルダ名、title=ゲーム名、copy=宣伝文、color=ボタン色
  var GAMES = [
    { dir: "015-yakumi-chan", title: "ヤクミちゃん", copy: "麻雀の役を、カードで覚えてクイズで確かめる初心者向けゲーム", color: "#3f8a2f" },
    { dir: "012-mahjong-yomiage", title: "麻雀 読み上げ点数計算", copy: "牌なし！読み上げられた役だけで点数を答える、耳と暗算の点数計算ゲーム", color: "#27408b" },
    { dir: "014-tenpane-chan", title: "テンパネちゃん", copy: "アガリ手牌を見て、はい・いいえで符を数える。何段階テンパネしたかを当てよう", color: "#c73a6b" },
    { dir: "016-nanten-mondaishu", title: "何点？問題集", copy: "アガリ手と場の情報だけで「何点？」を答える、本番と同じ形式の問題集", color: "#5a2d82" },
    { dir: "rifujin-okazu-obachan", title: "理不尽献立おばちゃん", copy: "昨日のおかずを教えると、今日のメニューを勝手に決められる、しょーもないジョークゲーム", color: "#b5651d" },
    { dir: "yonda-aibou", title: "呼んだ？相棒！", copy: "スパーク200を見つけてタップする、しょーもない反射神経ゲーム", color: "#b5651d" },
    { dir: "kaihou-no-gi", title: "解放の儀", copy: "30秒でどこまで板を破壊できる？連打（＆爆弾）のタイムアタック", color: "#b5651d" },
    { dir: "obento-tsumetsume", title: "おべんとパズル つめつめチャレンジ", copy: "30秒でお弁当箱におかずを何個詰められるか！テトリス風パズル", color: "#b5651d" },
    { dir: "hyper-max", title: "ハイパーMAX", copy: "よけるだけの弾幕シューティング。自機はほとんど死なない、全4ステージ", color: "#b5651d" },
    { dir: "007-rifujin-uranai", title: "みんな大好き！理不尽うらない", copy: "名前を入れるとタロットや水晶玉で占ってくれる…けど結果はやたら地味", color: "#b5651d" },
    { dir: "009-card-battler-ken", title: "カードバトラー★ケン", copy: "カードを選び続けるだけ。ハズレを引くまで、仲間に効果を上乗せしていくジョークカードゲーム", color: "#b5651d" }
  ];
  // 便利ツール（apps/）から読み込まれた時も games/ の下を指すように、このファイルの場所から決める
  var BASE = ((document.currentScript && document.currentScript.src) || "").replace(/common\/syomona-pass\.js.*$/, "") || "../";
  function imgOf(g){ return BASE + g.dir + "/og-image.png"; }
  function urlOf(g){ return BASE + g.dir + "/"; }
  var here = (location.pathname.match(/\/games\/([^\/]+)\//) || [])[1] || "";

  // ---- 合言葉 ----
  // 表記の揺れをそろえる：半角カナ→全角、ひらがな→カタカナ、空白と伸ばし棒は無視
  function norm(v){
    return String(v || "").normalize("NFKC")
      .replace(/[ぁ-ゖ]/g, function(c){ return String.fromCharCode(c.charCodeAt(0) + 0x60); })
      .replace(/[\sー―—–‐−〜~-]/g, "");
  }
  var listeners = [];
  var open = false;
  try { open = localStorage.getItem(PASS_KEY) === "1"; } catch(e){}
  function notify(){ listeners.forEach(function(f){ f(open); }); }
  function setOpen(v){
    open = v;   // 保存できない環境でも、開いている間は有効にする
    try { if (v) localStorage.setItem(PASS_KEY, "1"); else localStorage.removeItem(PASS_KEY); } catch(e){}
    notify();
  }
  window.addEventListener("storage", function(e){
    if (e.key === PASS_KEY) { open = e.newValue === "1"; notify(); }
  });
  window.SyomonaPass = {
    noteUrl: NOTE_URL,
    isOpen: function(){ return open; },
    submit: function(v){
      if (norm(v) !== norm(PASSWORD)) return false;
      setOpen(true);
      return true;
    },
    onChange: function(f){ listeners.push(f); },
    reset: function(){ setOpen(false); }   // 確認用
  };

  // ---- 広告 ----
  var count = 0, showing = false, lastIdx = -1;
  var style = document.createElement("style");
  style.textContent =
    ".sad-wrap{position:fixed;inset:0;z-index:9999;background:rgba(20,18,12,.72);display:flex;padding:14px;overflow-y:auto;}" +
    ".sad-card{position:relative;margin:auto;width:100%;max-width:360px;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,.45);font-family:inherit;color:#2a2518;}" +
    ".sad-tag{position:absolute;left:8px;top:8px;z-index:2;background:rgba(0,0,0,.62);color:#fff;font-size:.68rem;font-weight:900;padding:2px 7px;border-radius:6px;}" +
    ".sad-img{display:block;width:100%;aspect-ratio:1200/630;object-fit:cover;background:#eee4cc;}" +
    ".sad-body{padding:12px 14px 6px;}" +
    ".sad-title{font-size:1.12rem;font-weight:900;line-height:1.3;margin:0 0 4px;}" +
    ".sad-copy{font-size:.85rem;line-height:1.5;margin:0;color:#4a4130;}" +
    ".sad-cta{display:block;margin:10px 14px 0;text-align:center;text-decoration:none;color:#fff;font-weight:900;font-size:1rem;padding:11px 8px;border-radius:12px;}" +
    ".sad-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px 12px;}" +
    ".sad-close{font:inherit;font-weight:900;font-size:.9rem;min-height:44px;padding:7px 16px;border-radius:999px;border:2px solid #8a7c55;background:#fbf7ea;color:#4a4130;cursor:pointer;touch-action:manipulation;}" +
    ".sad-close[disabled]{opacity:.55;cursor:default;}" +
    ".sad-off{font:inherit;font-size:.78rem;min-height:44px;color:#6b5d3a;background:none;border:0;text-decoration:underline;cursor:pointer;padding:6px 2px;touch-action:manipulation;}" +
    ".sad-pane{padding:0 14px 14px;font-size:.82rem;line-height:1.6;color:#4a4130;}" +
    ".sad-pane input{font:inherit;font-size:16px;width:100%;box-sizing:border-box;padding:10px;border:2px solid #cfc3a0;border-radius:8px;margin:8px 0;}" +
    ".sad-pane button{font:inherit;font-weight:900;width:100%;min-height:44px;border-radius:8px;border:0;background:#6b5d3a;color:#fff;cursor:pointer;touch-action:manipulation;}" +
    ".sad-pane a{color:#2a5f1f;font-weight:900;}" +
    ".sad-msg{color:#c43333;min-height:1.2em;}" +
    ".sad-done{font-weight:900;font-size:.95rem;color:#1f7a4d;margin:0;}";
  document.head.appendChild(style);

  function pick(){
    var list = GAMES.filter(function(g){ return g.dir !== here; });
    var i;
    do { i = Math.floor(Math.random() * list.length); } while (list.length > 1 && i === lastIdx);
    lastIdx = i;
    return list[i];
  }

  function show(done){
    if (showing) return;
    showing = true;
    var g = pick();
    var wrap = document.createElement("div");
    wrap.className = "sad-wrap";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-label", "広告");
    wrap.innerHTML =
      '<div class="sad-card">' +
        '<span class="sad-tag">広告（しょーもなゲームズの宣伝）</span>' +
        '<img class="sad-img" src="' + imgOf(g) + '" alt="" onerror="this.style.display=\'none\'">' +
        '<div class="sad-body"><p class="sad-title">' + g.title + '</p><p class="sad-copy">' + g.copy + '</p></div>' +
        '<a class="sad-cta" href="' + urlOf(g) + '" target="_blank" rel="noopener" style="background:' + g.color + '">▶ 無料で遊ぶ</a>' +
        '<div class="sad-foot"><button type="button" class="sad-off">広告をなくすには？</button>' +
        '<button type="button" class="sad-close" disabled>あと' + WAIT + '秒</button></div>' +
        '<div class="sad-pane" hidden>' +
          '合言葉（500円）を1回入れると、<b>広告が全部消えて、グレードアップも全部開きます</b>。合言葉はnoteの有料部分に書いてあります。<br>' +
          '<a href="' + NOTE_URL + '" target="_blank" rel="noopener">📝 noteで合言葉をゲットする</a>' +
          '<input type="text" class="sad-pw" placeholder="合言葉を入力" aria-label="合言葉" autocomplete="off" autocapitalize="off">' +
          '<button type="button" class="sad-ok">全部開放する</button><div class="sad-msg" aria-live="polite"></div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(wrap);
    var prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    var closeBtn = wrap.querySelector(".sad-close");
    var pane = wrap.querySelector(".sad-pane");
    var left = WAIT, ready = false;
    function setReady(){ clearInterval(timer); ready = true; closeBtn.disabled = false; closeBtn.textContent = "✕ とじる"; }
    var timer = setInterval(function(){
      left--;
      if (left <= 0) setReady(); else closeBtn.textContent = "あと" + left + "秒";
    }, 1000);

    function close(){
      if (!ready) return;
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      wrap.remove();
      showing = false;
      if (done) done();
    }
    function onKey(e){ if (e.key === "Escape") close(); }
    document.addEventListener("keydown", onKey);
    closeBtn.addEventListener("click", close);
    wrap.querySelector(".sad-off").addEventListener("click", function(){
      pane.hidden = !pane.hidden;
      if (!pane.hidden) pane.scrollIntoView({ block: "end" });
    });
    wrap.querySelector(".sad-ok").addEventListener("click", function(){
      if (window.SyomonaPass.submit(wrap.querySelector(".sad-pw").value)) {
        pane.innerHTML = '<p class="sad-done">🔓 全部開放しました！もう広告は出ません。</p>';
        wrap.querySelector(".sad-off").style.visibility = "hidden";
        setReady();
      } else {
        wrap.querySelector(".sad-msg").textContent = "合言葉が違うみたいです…";
      }
    });
  }

  // ---- グレードアップのないゲーム用の課金欄：<div data-syomona-pass></div> を置いた所に出す ----
  function banner(box){
    style.textContent += ".syp{margin:22px 0;padding:16px;border:2px solid #d9a75c;border-radius:16px;background:#fff8ea;color:#4a4130;text-align:center;font-size:.85rem;line-height:1.7}" +
      ".syp h3{margin:0 0 6px;font-size:1.05rem}.syp p{margin:8px 0}.syp-price{display:inline-block;background:#8a5a12;color:#fff;font-weight:900;padding:3px 14px;border-radius:999px}" +
      ".syp a{display:block;margin:10px 0;padding:11px;border-radius:12px;background:#2a7d45;color:#fff;font-weight:900;text-decoration:none}" +
      ".syp-form{display:flex;gap:8px}.syp-form input{flex:1;min-width:0;font:inherit;font-size:16px;padding:10px;border:2px solid #cfc3a0;border-radius:10px;background:#fff;color:#2a2518}" +
      ".syp-form button{font:inherit;font-weight:900;min-height:44px;padding:8px 14px;border:0;border-radius:10px;background:#6b5d3a;color:#fff;white-space:nowrap}.syp-msg{color:#c43333;font-weight:900}";
    function draw(){
      if (open) { box.innerHTML = '<div class="syp"><b>🔓 全部開放済み（広告なし）</b></div>'; return; }
      box.innerHTML = '<div class="syp"><h3>損しかない課金はこちら💁</h3><span class="syp-price">🪙 ワンコイン500円で全部開放</span>' +
        '<p>合言葉は<b>全ゲーム共通で1つだけ</b>。1回入れると、どのゲームの広告も消えて、グレードアップも全部開きます。</p>' +
        '<p>このゲームにはグレードアップはありません。広告が消えるだけです。</p>' +
        '<a href="' + NOTE_URL + '" target="_blank" rel="noopener">📝 noteで合言葉をゲットする</a>' +
        '<div class="syp-form"><input type="text" placeholder="合言葉" aria-label="合言葉" autocomplete="off" autocapitalize="off"><button type="button">解放する</button></div><div class="syp-msg" aria-live="polite"></div></div>';
      box.querySelector("button").addEventListener("click", function(){
        if (!window.SyomonaPass.submit(box.querySelector("input").value)) box.querySelector(".syp-msg").textContent = "合言葉が違うみたいです…";
      });
    }
    draw(); listeners.push(draw);
  }
  function banners(){ Array.prototype.forEach.call(document.querySelectorAll("[data-syomona-pass]"), banner); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", banners); else banners();

  window.SeriesAd = {
    gate: function(next, opt){
      if (open) { next(); return; }
      count++;
      if (count % ((opt && opt.every) || EVERY) === 0) show(next); else next();
    },
    show: show
  };
})();
