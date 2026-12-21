// 「ヤクミちゃんの麻雀教室」用の“自作広告”。問題の合間に、シリーズの別ゲームの宣伝を全画面で出す（外部の広告は使わない）。
// 使い方：各ゲームで <script src="../mahjong-kyoshitsu/ads.js"></script> を読み込み、「新しい問題へ進む直前」に
//   SeriesAd.gate(function(){ 次の問題へ進む処理 });
// を呼ぶ。数問ごと（EVERY回に1回）だけ広告が出て、閉じたあとに処理が走る。広告を消した人は常にそのまま処理が走る。
// 広告を消す合言葉は、全ゲーム共通の「金ドブ全開放」（広告の中の入力欄、または各ゲームの合言葉欄から入れた時に保存される）。
// 宣伝するゲームを足す・文言を変える時は、このファイルの GAMES を直せば全ゲームに反映される。
(function(){
  "use strict";
  var EVERY = 5;            // 何回「次の問題へ」を押すごとに1回出すか
  var WAIT = 3;             // 閉じるボタンが押せるようになるまでの秒数
  var OFF_KEY = "syomona_ads_off";
  var MASTER = "金ドブ全開放";
  var MASTER_NOTE = "https://note.com/kanae_project/n/n68e522d159ee";

  // dir=フォルダ名、title=ゲーム名、copy=宣伝文（各ゲームの紹介文に沿った内容だけ書く）、color=ボタン色
  var GAMES = [
    { dir: "015-yakumi-chan", title: "ヤクミちゃん", copy: "麻雀の役を、カードで覚えてクイズで確かめる初心者向けゲーム", color: "#3f8a2f" },
    { dir: "012-mahjong-yomiage", title: "麻雀 読み上げ点数計算", copy: "牌なし！読み上げられた役だけで点数を答える、耳と暗算の点数計算ゲーム", color: "#27408b" },
    { dir: "014-tenpane-chan", title: "テンパネちゃん", copy: "アガリ手牌を見て、はい・いいえで符を数える。何段階テンパネしたかを当てよう", color: "#c73a6b" },
    { dir: "016-nanten-mondaishu", title: "何点？問題集", copy: "アガリ手と場の情報だけで「何点？」を答える、本番と同じ形式の問題集", color: "#5a2d82" },
    { dir: "rifujin-okazu-obachan", title: "理不尽献立おばちゃん", copy: "昨日のおかずを教えると、今日のメニューを勝手に決められる、しょーもないジョークゲーム", color: "#d9822b" },
    { dir: "yonda-aibou", title: "呼んだ？相棒！", copy: "スパーク200を見つけてタップする、しょーもない反射神経ゲーム", color: "#d9822b" },
    { dir: "kaihou-no-gi", title: "解放の儀", copy: "30秒でどこまで板を破壊できる？連打（＆爆弾）のタイムアタック", color: "#d9822b" },
    { dir: "obento-tsumetsume", title: "おべんとパズル つめつめチャレンジ", copy: "30秒でお弁当箱におかずを何個詰められるか！テトリス風パズル", color: "#d9822b" },
    { dir: "hyper-max", title: "ハイパーMAX", copy: "よけるだけの弾幕シューティング。自機はほとんど死なない、全4ステージ", color: "#d9822b" },
    { dir: "007-rifujin-uranai", title: "みんな大好き！理不尽うらない", copy: "名前を入れるとタロットや水晶玉で占ってくれる…けど結果はやたら地味", color: "#d9822b" },
    { dir: "009-card-battler-ken", title: "カードバトラー★ケン", copy: "カードを選び続けるだけ。ハズレを引くまで、仲間に効果を上乗せしていくジョークカードゲーム", color: "#d9822b" }
  ];

  function get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
  function set(k, v){ try { localStorage.setItem(k, v); } catch(e){} }
  function isOff(){ return get(OFF_KEY) === "1"; }

  var here = (location.pathname.match(/\/games\/([^\/]+)\//) || [])[1] || "";
  var count = 0, showing = false, lastIdx = -1;

  var style = document.createElement("style");
  style.textContent =
    ".sad-wrap{position:fixed;inset:0;z-index:9999;background:rgba(20,18,12,.72);display:flex;align-items:center;justify-content:center;padding:14px;overflow-y:auto;}" +
    ".sad-card{position:relative;width:100%;max-width:360px;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,.45);font-family:inherit;color:#2a2518;}" +
    ".sad-tag{position:absolute;left:8px;top:8px;z-index:2;background:rgba(0,0,0,.62);color:#fff;font-size:.68rem;font-weight:900;padding:2px 7px;border-radius:6px;letter-spacing:.04em;}" +
    ".sad-img{display:block;width:100%;aspect-ratio:1200/630;object-fit:cover;background:#eee4cc;}" +
    ".sad-body{padding:12px 14px 6px;}" +
    ".sad-title{font-size:1.12rem;font-weight:900;line-height:1.3;margin:0 0 4px;}" +
    ".sad-copy{font-size:.85rem;line-height:1.5;margin:0;color:#4a4130;}" +
    ".sad-cta{display:block;margin:10px 14px 0;text-align:center;text-decoration:none;color:#fff;font-weight:900;font-size:1rem;padding:11px 8px;border-radius:12px;}" +
    ".sad-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px 12px;}" +
    ".sad-close{font:inherit;font-weight:900;font-size:.85rem;padding:7px 12px;border-radius:999px;border:2px solid #8a7c55;background:#fbf7ea;color:#4a4130;cursor:pointer;touch-action:manipulation;}" +
    ".sad-close[disabled]{opacity:.55;cursor:default;}" +
    ".sad-off{font:inherit;font-size:.74rem;color:#6b5d3a;background:none;border:0;text-decoration:underline;cursor:pointer;padding:6px 2px;touch-action:manipulation;}" +
    ".sad-pane{padding:0 14px 14px;font-size:.78rem;line-height:1.55;color:#4a4130;}" +
    ".sad-pane input{font:inherit;font-size:16px;width:100%;box-sizing:border-box;padding:8px;border:2px solid #cfc3a0;border-radius:8px;margin:6px 0;}" +
    ".sad-pane button{font:inherit;font-weight:900;padding:7px 12px;border-radius:8px;border:0;background:#6b5d3a;color:#fff;cursor:pointer;touch-action:manipulation;}" +
    ".sad-pane a{color:#2a5f1f;font-weight:900;}" +
    ".sad-msg{color:#d64545;min-height:1.2em;}";
  document.head.appendChild(style);

  function pick(){
    var list = GAMES.filter(function(g){ return g.dir !== here; });
    var i;
    do { i = Math.floor(Math.random() * list.length); } while (list.length > 1 && i === lastIdx);
    lastIdx = i;
    return list[i];
  }
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]; }); }

  function show(done){
    if (showing) { return; }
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
        '<img class="sad-img" src="../' + g.dir + '/og-image.png" alt="" onerror="this.style.display=\'none\'">' +
        '<div class="sad-body"><p class="sad-title">' + esc(g.title) + '</p><p class="sad-copy">' + esc(g.copy) + '</p></div>' +
        '<a class="sad-cta" href="../' + g.dir + '/" target="_blank" rel="noopener" style="background:' + g.color + '">▶ 無料で遊ぶ</a>' +
        '<div class="sad-foot"><button type="button" class="sad-off">広告をなくすには？</button>' +
        '<button type="button" class="sad-close" disabled>あと' + WAIT + '秒</button></div>' +
        '<div class="sad-pane" hidden>' +
          '全ゲーム共通の合言葉（1,980円）を入れると、広告が出なくなります。合言葉はnoteの有料部分に書いてあります。<br>' +
          '<a href="' + MASTER_NOTE + '" target="_blank" rel="noopener">📝 noteで合言葉をゲットする</a>' +
          '<input type="text" class="sad-pw" placeholder="合言葉" autocomplete="off" autocapitalize="off">' +
          '<button type="button" class="sad-ok">広告をなくす</button><div class="sad-msg" aria-live="polite"></div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(wrap);
    var prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    var closeBtn = wrap.querySelector(".sad-close");
    var left = WAIT, ready = false;
    var timer = setInterval(function(){
      left--;
      if (left <= 0) { clearInterval(timer); ready = true; closeBtn.disabled = false; closeBtn.textContent = "✕ とじる"; }
      else { closeBtn.textContent = "あと" + left + "秒"; }
    }, 1000);

    function close(){
      clearInterval(timer);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      wrap.remove();
      showing = false;
      if (done) done();
    }
    function onKey(e){ if (e.key === "Escape" && ready) close(); }
    document.addEventListener("keydown", onKey);
    closeBtn.addEventListener("click", function(){ if (ready) close(); });
    wrap.querySelector(".sad-off").addEventListener("click", function(){
      var p = wrap.querySelector(".sad-pane"); p.hidden = !p.hidden;
    });
    wrap.querySelector(".sad-ok").addEventListener("click", function(){
      var v = wrap.querySelector(".sad-pw").value.trim();
      if (v === MASTER) { set(OFF_KEY, "1"); close(); }
      else { wrap.querySelector(".sad-msg").textContent = "違います、もう一度確認してください。"; }
    });
    closeBtn.focus();
  }

  window.SeriesAd = {
    // 新しい問題へ進む直前に呼ぶ。出す回なら広告を出し、閉じたあとに next を実行する
    gate: function(next){
      if (isOff()) { next(); return; }
      count++;
      if (count % EVERY === 0) { show(next); } else { next(); }
    },
    show: show,                                   // 確認用：すぐ出す
    off: function(){ set(OFF_KEY, "1"); },        // 各ゲームの合言葉欄で「金ドブ全開放」が通った時に呼ぶ
    on: function(){ try { localStorage.removeItem(OFF_KEY); } catch(e){} }
  };
})();
