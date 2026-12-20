// 「ヤクミちゃんの麻雀教室」のステップの帯（コーナーごとに色分け）。各ゲームの <div data-mj-step="番号"></div> に描く。
// 名前・順番・リンク先を変えるときは、このファイルを直せば全ゲームに反映される。
(function(){
  "use strict";
  // c=濃い色（ボタン・「いまここ」）、l=うすい枠色、t=文字用の濃い色。各ゲーム・ポータルの色と同じ値にそろえる
  var STEPS = [
    { dir: "015-yakumi-chan", label: "① 役を<br>覚える", here: "① 役を覚える", c: "#3f8a2f", l: "#cfe3c4", t: "#2a5f1f" },
    { dir: "012-mahjong-yomiage", label: "② 点数を<br>答える", here: "② 点数を答える", c: "#27408b", l: "#c5d0ee", t: "#1b2d66" },
    { dir: "014-tenpane-chan", label: "③ テンパネを<br>数える", here: "③ テンパネ", c: "#c73a6b", l: "#f2c9d8", t: "#932a4f" },
    { dir: "016-nanten-mondaishu", label: "④ 何点？<br>問題集", here: "④ 何点？問題集", c: "#5a2d82", l: "#d9c8ea", t: "#3f1d5e" }
  ];
  var style = document.createElement("style");
  style.textContent =
    ".mjs{margin:0 0 12px;text-align:center;}" +
    ".mjs-home{display:inline-block;font-size:.76rem;font-weight:900;color:#4a4130;text-decoration:none;background:#fbf7ea;border:2px solid #8a7c55;border-radius:999px;padding:4px 14px;margin-bottom:6px;line-height:1.6;}" +
    ".mjs-row{display:flex;gap:4px;align-items:stretch;}" +
    ".mjs-row>*{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;border-radius:10px;padding:6px 2px;background:#fff;border:2px solid #ddd;color:#1f2a1c;text-decoration:none;font-size:.68rem;font-weight:900;line-height:1.5;text-align:center;}" +
    ".mjs-row>.mjs-here{color:#fff;}";
  document.head.appendChild(style);

  Array.prototype.forEach.call(document.querySelectorAll("[data-mj-step]"), function(el){
    var now = Number(el.getAttribute("data-mj-step"));
    el.className = "mjs";
    el.innerHTML = '<a class="mjs-home" href="../mahjong-kyoshitsu/">🏫 ヤクミちゃんの麻雀教室</a><div class="mjs-row">' +
      STEPS.map(function(s, i){
        return i + 1 === now
          ? '<span class="mjs-here" style="background:' + s.c + ';border-color:' + s.c + '">' + s.here + '<br>（いまここ）</span>'
          : '<a href="../' + s.dir + '/" style="border-color:' + s.l + ';color:' + s.t + '">' + s.label + '</a>';
      }).join("") + '</div>';
  });
})();
