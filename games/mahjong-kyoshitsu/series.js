// 「ヤクミちゃんの麻雀教室」の3ステップの帯。各ゲームの <div data-mj-step="番号"></div> に描く。
// 名前・順番・リンク先を変えるときは、このファイルを直せば3つのゲーム全部に反映される。
(function(){
  "use strict";
  var STEPS = [
    { dir: "015-yakumi-chan", label: "① 役を<br>覚える", here: "① 役を覚える" },
    { dir: "012-mahjong-yomiage", label: "② 点数を<br>答える", here: "② 点数を答える" },
    { dir: "014-tenpane-chan", label: "③ テンパネを<br>数える", here: "③ テンパネ" }
  ];
  var style = document.createElement("style");
  style.textContent =
    ".mjs{margin:0 0 12px;text-align:center;}" +
    ".mjs-home{display:inline-block;font-size:.76rem;font-weight:900;color:#2a5f1f;text-decoration:none;background:#fff;border:2px solid #3f8a2f;border-radius:999px;padding:4px 14px;margin-bottom:6px;line-height:1.6;}" +
    ".mjs-row{display:flex;gap:4px;align-items:stretch;}" +
    ".mjs-row>*{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;border-radius:10px;padding:6px 2px;background:#fff;border:2px solid #cfe3c4;color:#1f2a1c;text-decoration:none;font-size:.68rem;font-weight:900;line-height:1.5;text-align:center;}" +
    ".mjs-row>.mjs-here{background:#3f8a2f;border-color:#3f8a2f;color:#fff;}";
  document.head.appendChild(style);

  Array.prototype.forEach.call(document.querySelectorAll("[data-mj-step]"), function(el){
    var now = Number(el.getAttribute("data-mj-step"));
    el.className = "mjs";
    el.innerHTML = '<a class="mjs-home" href="../mahjong-kyoshitsu/">🏫 ヤクミちゃんの麻雀教室</a><div class="mjs-row">' +
      STEPS.map(function(s, i){
        return i + 1 === now
          ? '<span class="mjs-here">' + s.here + '<br>（いまここ）</span>'
          : '<a href="../' + s.dir + '/">' + s.label + '</a>';
      }).join("") + '</div>';
  });
})();
