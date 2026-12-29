// しょーもなゲームズ共通：「Xでシェア」「LINEで送る」「画像でシェア」
// ボタン・文章の形・画像の見た目を変える時は、このファイルだけ直せば全作品に反映される。
//
// SyomonaShare.setup({
//   title: "作品名", emoji: "🎮", color: "#b5651d", copy: "紹介文（結果がない時の画像に入る）",
//   text:  "結果がない時の文章",
//   result: function(){ return null か {text:"文章", lead:"小見出し", big:"大きな文字", msg:"ひとこと"} },
//   og: true,                 共有用の画像 og-image.png を、画像の上の方に入れる
//   tool: true,               便利ツール（「ゲーム」と書かない）
//   before: "セレクタ",        #xShareBtn がない作品で、この要素の前に「拡散！」の枠を作る
//   x: ["#bragBtn"],          #xShareBtn のほかに、Xを開くボタンにするもの
//   picture: 関数, ready: 関数  画像を自分で描く時（canvasを返す）／画像を作る前の確認（falseで中止）
// })
// 【約束】合言葉・遊ぶ人が入力した文字・写真は、文章にも画像にも入れない。画像は端末の中で作り、送信しない。
(function(){
  "use strict";
  var SITE = "https://kanae-project.github.io/syomona-games/";
  var SITE_NAME = "しょーもなゲームズ", SITE_SHOW = "kanae-project.github.io/syomona-games";
  var SLOGAN = "突撃！0秒ブラウザゲーム！", TOOL_SLOGAN = "基本無料の、ブラウザで使える便利ツール！";
  var INK = "#2a2518", W = 1080, H = 1920;
  var FONT = '"Hiragino Maru Gothic ProN","M PLUS Rounded 1c","Yu Gothic","Meiryo",sans-serif';
  var o = null, box = null, file = null, objUrl = "";

  function pageUrl(){
    var m = location.pathname.match(/\/((?:games|apps)\/[^\/]+\/)/);
    return SITE + (m ? m[1] : "");
  }
  function result(){ try { return (o.result && o.result()) || null; } catch(e){ return null; } }
  function bodyText(){ var r = result(); return (r && r.text) || (typeof o.text === "function" ? o.text() : o.text); }
  function slogan(){ return o.tool ? TOOL_SLOGAN : SLOGAN; }

  // 静的なリンクにせず window.open で開く（広告ブロックに「SNSボタン」とみなされて消えるのを避ける）
  function openX(){
    window.open("https://x.com/intent/tweet?text=" + encodeURIComponent(bodyText() + "\n" + slogan() + "\n#しょーもなゲームズ\n" + pageUrl()), "_blank");
  }
  function openLine(){
    window.open("https://line.me/R/share?text=" + encodeURIComponent(bodyText() + "\n" + pageUrl()), "_blank");
  }

  // ---- 画像（1080×1920。インスタのストーリーズの大きさ） ----
  function font(px){ return "900 " + px + "px " + FONT; }
  function lines(g, text, max){
    var out = [], cur = "";
    Array.from(String(text)).forEach(function(c){
      if (c === "\n") { out.push(cur); cur = ""; return; }
      if (cur && g.measureText(cur + c).width > max && !/[、。！？!?）」』…ー～]/.test(c)) { out.push(cur); cur = c === " " || c === "　" ? "" : c; }
      else cur += c;
    });
    if (cur) out.push(cur);
    return out;
  }
  // 幅と行数に収まる大きさまで縮めて書き、次の位置を返す
  function write(g, text, y, px, min, maxLines, color){
    var ls;
    for (;; px -= 4) { g.font = font(px); ls = lines(g, text, 840); if (ls.length <= maxLines || px <= min) break; }
    // 最後の行だけ1〜2文字になるのを避けて、行の長さをそろえる
    for (var m = 800, t; ls.length > 1 && m >= 400; m -= 40) { t = lines(g, text, m); if (t.length > ls.length) break; ls = t; }
    g.fillStyle = color;
    ls.forEach(function(l, i){ g.fillText(l, W/2, y + px*0.65 + i*px*1.3, 880); });
    return y + ls.length*px*1.3;
  }
  function rr(g, x, y, w, h, r){
    g.beginPath(); g.moveTo(x+r, y);
    g.arcTo(x+w, y, x+w, y+h, r); g.arcTo(x+w, y+h, x, y+h, r); g.arcTo(x, y+h, x, y, r); g.arcTo(x, y, x+w, y, r); g.closePath();
  }
  function loadOg(){
    return new Promise(function(done){
      if (!o.og) return done(null);
      var im = new Image(), t = setTimeout(function(){ done(null); }, 5000);
      im.onload = function(){ clearTimeout(t); done(im); };
      im.onerror = function(){ clearTimeout(t); done(null); };
      im.src = "og-image.png";
    });
  }
  function draw(){
    return loadOg().then(function(im){
      var c = document.createElement("canvas"), g = c.getContext("2d"), r = result(), y;
      c.width = W; c.height = H;
      g.fillStyle = o.color; g.fillRect(0, 0, W, H);
      g.fillStyle = "#fffdf6"; rr(g, 60, 190, 960, 1350, 56); g.fill();
      g.textAlign = "center"; g.textBaseline = "middle";
      if (im) {
        g.save(); rr(g, 95, 225, 890, 467, 32); g.clip(); g.drawImage(im, 95, 225, 890, 467); g.restore();
        y = 745;
      } else {
        g.font = "250px " + FONT; g.fillStyle = INK; g.fillText(o.emoji, W/2, 430);
        y = 625;
      }
      y = write(g, o.title, y, 68, 44, 2, INK) + 26;
      g.fillStyle = o.color; g.fillRect(W/2-60, y, 120, 8); y += 60;
      if (r && r.big) {
        if (r.lead) y = write(g, r.lead, y, 50, 36, 2, INK) + 24;
        g.font = font(92);   // 少し小さくすれば1行に入るなら、1行にする
        y = write(g, r.big, y, 150, 72, g.measureText(r.big).width <= 840 ? 1 : 2, o.color) + 28;
        if (r.msg) write(g, r.msg, y, 50, 36, 3, INK);
      } else {
        y = write(g, o.copy, y + 20, 62, 44, 5, INK) + 60;
        write(g, o.tool ? "基本無料で使えます" : "無料で遊べます", y, 56, 42, 1, o.color);
      }
      g.fillStyle = "#fff";
      g.font = font(88); g.fillText(SITE_NAME, W/2, 1655, 960);
      g.font = font(42); g.fillText(SITE_SHOW, W/2, 1750, 960);
      return c;
    });
  }

  // ---- 画像を見せて、共有か保存をしてもらう画面 ----
  // 先に作って見せるのは、iPhoneの共有画面が「押した直後」でないと開かないため
  function buildBox(){
    var st = document.createElement("style");
    st.textContent =
      "#sysShareBox{position:fixed;inset:0;z-index:9990;background:rgba(20,18,12,.78);display:none;overflow-y:auto;padding:14px;}" +
      "#sysShareBox .sys-in{margin:auto;width:100%;max-width:340px;box-sizing:border-box;background:#fff;color:" + INK + ";border-radius:20px;padding:14px;text-align:center;}" +
      "#sysShareBox img{display:block;height:min(52vh,480px);width:auto;max-width:100%;aspect-ratio:9/16;object-fit:contain;margin:0 auto 10px;border-radius:12px;box-shadow:0 0 0 1px rgba(0,0,0,.2);}" +
      "#sysShareBox p{font-size:.85rem;line-height:1.6;margin:0 0 4px;color:" + INK + ";}" +
      "#sysShareBox .sys-btn{display:block;width:100%;box-sizing:border-box;margin:8px 0 0;padding:13px 8px;border:2px solid " + INK + ";border-radius:14px;background:#fff;color:" + INK + ";font-family:inherit;font-size:1rem;font-weight:900;line-height:1.3;text-align:center;text-decoration:none;box-shadow:none;cursor:pointer;}" +
      "#sysShareBox .sys-main{background:#ffd93d;}" +
      "#sysShareBox .sys-save{background:" + INK + ";color:#fff;}";
    document.head.appendChild(st);
    box = document.createElement("div");
    box.id = "sysShareBox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "画像でシェア");
    box.innerHTML = '<div class="sys-in"><img alt="シェア用の画像"><p role="status"></p>' +
      '<button type="button" class="sys-btn sys-main">共有する</button>' +
      '<a class="sys-btn sys-save" download="syomona-share.png">画像を保存する</a>' +
      '<button type="button" class="sys-btn sys-close">とじる</button></div>';
    document.body.appendChild(box);
    box.querySelector(".sys-main").addEventListener("click", function(){
      navigator.share({files: [file]}).catch(function(e){
        if (e.name !== "AbortError") say("共有画面を開けませんでした。画像を長押しするか「画像を保存する」で保存して、投稿してください。");
      });
    });
    box.querySelector(".sys-close").addEventListener("click", closeBox);
    document.addEventListener("keydown", function(e){ if (e.key === "Escape" && box.style.display === "flex") closeBox(); });
  }
  function say(t){ box.querySelector("p").textContent = t; }
  var oldOverflow = "", picBtn = null;
  function closeBox(){ box.style.display = "none"; document.body.style.overflow = oldOverflow; if (picBtn) picBtn.focus(); }
  function openPicture(){
    if (o.ready && o.ready() === false) return;
    picBtn.disabled = true;
    Promise.resolve().then(o.picture || draw).then(function(c){
      return new Promise(function(ok, ng){ c.toBlob(function(b){ if (b) ok(b); else ng(new Error("toBlob")); }, "image/png"); });
    }).then(function(blob){
      if (!box) buildBox();
      if (objUrl) URL.revokeObjectURL(objUrl);
      objUrl = URL.createObjectURL(blob);
      var im = box.querySelector("img");
      im.src = objUrl; box.querySelector(".sys-save").href = objUrl;
      var can = false;
      try { file = new File([blob], "syomona-share.png", {type: "image/png"}); can = !!(navigator.canShare && navigator.canShare({files: [file]})); } catch(e){}
      box.querySelector(".sys-main").style.display = can ? "" : "none";
      say(can ? "「共有する」を押して、インスタなどを選んでください。" : "画像を保存して、インスタなどに投稿してください。スマホでは、画像の長押しでも保存できます。");
      // 画像の準備ができてから画面を出す（空の枠が見えるのを防ぐ）
      return (im.decode ? im.decode().catch(function(){}) : Promise.resolve()).then(function(){
        oldOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";
        box.style.display = "flex"; box.scrollTop = 0;
      });
    }).catch(function(){ alert("画像を作れませんでした。もう一度試してください。"); })
      .then(function(){ picBtn.disabled = false; });
  }

  // ---- ボタン ----
  function button(like, id, label, bg, shadow, fn){
    var b = document.createElement("button");
    b.type = "button"; b.id = id; b.className = like.className; b.textContent = label;
    b.style.background = bg; b.style.color = "#1d2417"; b.style.marginTop = "12px";
    if (shadow && getComputedStyle(like).boxShadow !== "none") b.style.boxShadow = "0 4px 0 " + shadow;
    b.addEventListener("click", fn);
    return b;
  }
  function makeZone(){
    var at = document.querySelector(o.before); if (!at) return null;
    var st = document.createElement("style");
    st.textContent = "#sysShareZone{margin:22px auto;text-align:center;}#sysShareZone .sys-t{font-size:1rem;font-weight:bold;margin:0 0 12px;}" +
      "#sysShareZone button{display:block;width:100%;max-width:320px;margin:0 auto;padding:14px;border:none;border-radius:14px;background:#000;color:#fff;font-family:inherit;font-size:1rem;font-weight:900;line-height:1.3;text-align:center;box-shadow:0 4px 0 #444;cursor:pointer;}";
    document.head.appendChild(st);
    var z = document.createElement("div"); z.id = "sysShareZone";
    z.innerHTML = '<div class="sys-t">' + (o.tool ? "このツールを拡散！" : "このゲームを拡散！") + '</div><button type="button" id="xShareBtn">🐦 Xでシェアする</button>';
    at.parentNode.insertBefore(z, at);
    return z.querySelector("button");
  }
  window.SyomonaShare = {
    setup: function(opt){
      o = opt;
      var x = document.getElementById("xShareBtn") || makeZone();
      (o.x || []).forEach(function(s){ var b = document.querySelector(s); if (b) b.addEventListener("click", openX); });
      if (!x) return;
      x.addEventListener("click", openX);
      var line = button(x, "lineShareBtn", "💬 LINEで送る", "#06c755", "#04913e", openLine);
      picBtn = button(x, "picShareBtn", "📸 画像でシェア（インスタなど）", "#ffd93d", "#c49f0c", openPicture);
      x.insertAdjacentElement("afterend", line);
      line.insertAdjacentElement("afterend", picBtn);
    }
  };
})();
