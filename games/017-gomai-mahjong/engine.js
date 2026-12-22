// テンパネちゃんの5枚麻雀：符の計算と対局の進行（画面は持たない）
// 検証: node test-engine.js
var GmEngine = (function(){
  "use strict";

  // 牌ID: 0-8 萬子 / 9-17 筒子 / 18-26 索子 / 27-30 東南西北 / 31-33 白發中
  const EAST = 27, SOUTH = 28;
  const HONOR_NAMES = ["東", "南", "西", "北", "白", "發", "中"];
  const SUIT_NAMES = ["萬", "筒", "索"];

  // ==== 対局の調整値（test-engine.js で和了率を測って決めた） ====
  const RULES = {
    turns: 7,          // 自分がツモる回数。使い切ると流局
    opponents: 3,      // 1巡の相手の捨て牌の枚数（下家・対面・上家の順）
    assistTsumo: 0.05, // テンパイ中、ツモが待ち牌になる上乗せ確率
    assistRon: 0.02,   // テンパイ中、相手の捨て牌が待ち牌になる上乗せ確率（1枚ごと）
    assistDraw: 0.35,  // テンパイ前、ツモがテンパイできる牌になる上乗せ確率
    dealPair: 0.7      // 配牌に練習向きの対子（役牌・么九牌を多め）を入れる確率
  };

  const tileName = t => t >= 27 ? HONOR_NAMES[t - 27] : (t % 9 + 1) + SUIT_NAMES[Math.floor(t / 9)];
  const isYao = t => t >= 27 || t % 9 === 0 || t % 9 === 8;
  const isYakuhai = (t, r) => t >= 31 || t === r.bakaze || t === r.jikaze;
  const sorted = a => a.slice().sort((x, y) => x - y);

  // ==== 和了の形 ====
  // 手の内5枚 → [雀頭, 面子] の分け方すべて
  function decompose(tiles){
    const s = sorted(tiles), out = [], tried = {};
    for(let i = 0; i + 1 < s.length; i++){
      const p = s[i];
      if(s[i + 1] !== p || tried[p]) continue;
      tried[p] = true;
      const rest = s.slice(0, i).concat(s.slice(i + 2));
      const [a, b, c] = rest;
      if(a === b && b === c) out.push({ pair: p, meld: { kind: "koutsu", tile: a } });
      else if(a < 27 && a % 9 <= 6 && b === a + 1 && c === a + 2) out.push({ pair: p, meld: { kind: "shuntsu", tile: a } });
    }
    return out;
  }

  // 手の内（和了り牌を含む）が完成しているか。鳴いた後は雀頭の2枚だけ
  function isComplete(tiles, meld){
    if(meld) return tiles.length === 2 && tiles[0] === tiles[1];
    return tiles.length === 5 && decompose(tiles).length > 0;
  }

  // 待ち牌の一覧（手の内4枚、鳴いた後は1枚）
  const waitCache = new Map(); // 同じ4枚は何度も調べるので覚えておく
  function waitsOf(concealed, meld){
    if(meld) return concealed.length === 1 ? [concealed[0]] : [];
    const key = sorted(concealed).join();
    let out = waitCache.get(key);
    if(!out){
      out = [];
      for(let t = 0; t < 34; t++){
        if(concealed.filter(x => x === t).length >= 4) continue;
        if(isComplete(concealed.concat(t), null)) out.push(t);
      }
      waitCache.set(key, out);
    }
    return out.slice();
  }

  // ==== 符 ====
  function pairItem(t, r){
    let why;
    if(t >= 31) why = tileName(t) + "は三元牌（役牌）";
    else if(t === r.bakaze && t === r.jikaze) why = tileName(t) + "は連風牌（このゲームは2符。4符とするルールもあります）";
    else if(t === r.bakaze) why = tileName(t) + "は場風（役牌）";
    else if(t === r.jikaze) why = tileName(t) + "は自風（役牌）";
    else why = tileName(t) + "の雀頭は役牌ではない";
    return { key: "pair", label: "雀頭", fu: isYakuhai(t, r) ? 2 : 0, why };
  }

  function meldItem(kind, tile, concealed){
    if(kind === "shuntsu") return { key: "meld", label: "面子", fu: 0, why: "順子は0符" };
    const yao = isYao(tile);
    return {
      key: "meld", label: "面子", fu: (yao ? 4 : 2) * (concealed ? 2 : 1),
      why: (yao ? "么九牌" : "中張牌") + "の" + (concealed ? "暗刻" : "明刻")
    };
  }

  const WAIT_NAMES = { tanki: "単騎", kanchan: "カンチャン", penchan: "ペンチャン", ryanmen: "両面", shabo: "シャンポン" };

  function build(hand, pair, meld, wait, meldConcealed){
    const menzen = !hand.meld;
    const agari = hand.tsumo ? { fu: 2, why: "ツモは2符" }
      : menzen ? { fu: 10, why: "鳴いていないロン（門前ロン）は10符" }
      : { fu: 0, why: "鳴いた手のロンは0符" };
    const mi = meldItem(meld.kind, meld.tile, meldConcealed);
    if(wait === "shabo") mi.why += hand.tsumo ? "（シャンポンをツモったので暗刻）" : "（シャンポンをロンしたので明刻）";
    if(hand.meld && meld.kind === "koutsu") mi.why += "（ポン）";
    const waitFu = (wait === "tanki" || wait === "kanchan" || wait === "penchan") ? 2 : 0;
    const items = [
      { key: "base", label: "副底", fu: 20, why: "和了すると必ず20符" },
      { key: "agari", label: "アガり方", fu: agari.fu, why: agari.why },
      pairItem(pair, hand),
      mi,
      { key: "wait", label: "待ち", fu: waitFu, why: WAIT_NAMES[wait] + "待ちは" + waitFu + "符" }
    ];
    const raw = items.reduce((a, x) => a + x.fu, 0);
    return { items, raw, fu: Math.ceil(raw / 10) * 10, wait, waitName: WAIT_NAMES[wait], pair, meld: { kind: meld.kind, tile: meld.tile } };
  }

  // hand = { concealed, meld: null | {type:"pon"|"chi", tiles:[3]}, win, tsumo, bakaze, jikaze }
  // concealed は和了り牌を除いた手の内。いちばん符が高い取り方を返す。和了していなければ null
  function analyze(hand){
    const full = hand.concealed.concat(hand.win);
    const list = [];
    if(hand.meld){
      if(!isComplete(full, hand.meld)) return null;
      const m = hand.meld.type === "chi"
        ? { kind: "shuntsu", tile: Math.min.apply(null, hand.meld.tiles) }
        : { kind: "koutsu", tile: hand.meld.tiles[0] };
      list.push(build(hand, hand.win, m, "tanki", false));
    }else{
      if(full.length !== 5) return null;
      for(const d of decompose(full)){
        const k = d.meld.tile;
        if(d.pair === hand.win) list.push(build(hand, d.pair, d.meld, "tanki", true));
        if(d.meld.kind === "koutsu"){
          if(k === hand.win) list.push(build(hand, d.pair, d.meld, "shabo", hand.tsumo));
        }else{
          const pos = hand.win - k;
          if(pos < 0 || pos > 2) continue;
          const wait = pos === 1 ? "kanchan"
            : (pos === 2 && k % 9 === 0) || (pos === 0 && k % 9 === 6) ? "penchan" : "ryanmen";
          list.push(build(hand, d.pair, d.meld, wait, true));
        }
      }
    }
    if(!list.length) return null;
    list.sort((a, b) => b.raw - a.raw);
    const best = list[0];
    // この和了り牌が、どの待ちの形として読めるか（符が同じでも低くても全部。高い取り方が先頭）
    best.types = list.map(x => x.waitName).filter((n, i, arr) => arr.indexOf(n) === i);
    best.others = list.slice(1).filter(x => x.raw < best.raw); // 符が低くなる取り方（解説用）
    return best;
  }

  // 今のテンパイの待ち牌ごとに、どんな待ちの形か（画面の「何待ち？」表示用）。[{ tile, types:["両面", …] }]
  function waitInfo(concealed, meld){
    return waitsOf(concealed, meld).map(t => {
      const a = analyze({ concealed, meld, win: t, tsumo: false, bakaze: EAST, jikaze: SOUTH });
      return { tile: t, types: a.types };
    });
  }

  // やさしめコースの選択肢
  const ITEM_OPTIONS = { agari: [0, 2, 10], pair: [0, 2, 4], meld: [0, 2, 4, 8], wait: [0, 2] };

  function shuffle(a, rng){
    for(let i = a.length - 1; i > 0; i--){
      const j = Math.floor(rng() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // 難しめコースの4択（切り上げ前の符）。ありがちな数え間違いを優先して並べる
  function rawChoices(result, rng){
    const get = k => result.items.find(x => x.key === k).fu;
    const raw = result.raw, mistakes = [];
    const wait = get("wait"), meld = get("meld"), pair = get("pair"), agari = get("agari");
    mistakes.push(wait ? raw - 2 : raw + 2);                 // 待ちの符
    if(meld) mistakes.push(raw + meld, raw - meld / 2);      // 明刻と暗刻・中張と么九
    if(agari) mistakes.push(raw - agari);                    // 和了り方の付け忘れ
    mistakes.push(agari === 10 ? raw - 8 : raw + 8);         // ツモ2と門前ロン10
    mistakes.push(pair ? raw - pair : raw + 2);              // 雀頭
    mistakes.push(result.fu);                                // 切り上げた後の数
    const ok = v => v >= 20 && v % 2 === 0 && v !== raw;
    const wrong = shuffle(mistakes.filter((v, i) => ok(v) && mistakes.indexOf(v) === i), rng).slice(0, 3);
    for(let d = 2; wrong.length < 3; d += 2){
      for(const v of [raw + d, raw - d]){
        if(wrong.length < 3 && ok(v) && wrong.indexOf(v) < 0) wrong.push(v);
      }
    }
    return sorted(wrong.concat(raw));
  }

  // ==== 対局 ====
  // phase: "discard"（自分が捨てる番） / "opp"（相手の番。next で進める） / "react"（ロン・ポン・チーできる）
  //        "win"（和了） / "ryukyoku"（流局）

  function takeFromWall(s, t){ s.wall[t]--; return t; }

  function randomTile(s){
    let n = 0;
    for(let t = 0; t < 34; t++) n += s.wall[t];
    let k = Math.floor(s.rng() * n);
    for(let t = 0; t < 34; t++){
      k -= s.wall[t];
      if(k < 0) return takeFromWall(s, t);
    }
    throw new Error("山が空です");
  }

  // 確率 p で wanted の中から引く。それ以外は山から普通に引く
  function assistedTile(s, wanted, p){
    const left = wanted.filter(t => s.wall[t] > 0);
    if(left.length && s.rng() < p){
      let n = 0;
      for(const t of left) n += s.wall[t];
      let k = Math.floor(s.rng() * n);
      for(const t of left){
        k -= s.wall[t];
        if(k < 0) return takeFromWall(s, t);
      }
    }
    return randomTile(s);
  }

  // 引けば（1枚捨てて）テンパイできる牌
  function tenpaiDraws(hand){
    const out = [];
    for(let t = 0; t < 34; t++){
      const h = hand.concat(t);
      if(h.some((x, i) => waitsOf(h.slice(0, i).concat(h.slice(i + 1)), null).length)) out.push(t);
    }
    return out;
  }

  // 配牌は、完成しておらず、対子かつながった2枚があるもの
  function goodDeal(h){
    if(isComplete(h, null)) return false;
    const s = sorted(h);
    return s.some((t, i) => i + 1 < s.length && (s[i + 1] === t ||
      (t < 27 && s[i + 1] < 27 && Math.floor(t / 9) === Math.floor(s[i + 1] / 9) && s[i + 1] - t <= 2)));
  }

  // 対子にする牌。刻子の符や役牌の雀頭が出やすいように、役牌と么九牌を多めに選ぶ
  function pairSeed(s){
    const list = [];
    for(let t = 0; t < 34; t++){
      const w = isYakuhai(t, s) ? 6 : isYao(t) ? 2 : 1;
      for(let i = 0; i < w; i++) list.push(t);
    }
    return list[Math.floor(s.rng() * list.length)];
  }

  function newRound(rng, rules){
    const s = {
      rng: rng || Math.random,
      rules: Object.assign({}, RULES, rules || {}),
      bakaze: null, jikaze: null, wall: null, hand: null, meld: null,
      drawn: null, draws: 0, turn: 0, last: null, from: null,
      passed: false, forbidden: [], notice: null,
      river: { me: [], opp: [], seat: [], taken: -1 }, phase: "discard", result: null
    };
    s.bakaze = s.rng() < 0.5 ? EAST : SOUTH;
    s.jikaze = EAST + Math.floor(s.rng() * 4);
    for(;;){
      s.wall = new Array(34).fill(4);
      const h = [];
      if(s.rng() < s.rules.dealPair){
        const t = pairSeed(s);
        h.push(takeFromWall(s, t), takeFromWall(s, t));
      }
      while(h.length < 5) h.push(randomTile(s));
      if(goodDeal(h)){ s.hand = sorted(h); return s; }
    }
  }

  function need(s, phase){ if(s.phase !== phase) throw new Error("今はその操作はできません: " + s.phase + " / " + phase); }

  function canTsumo(s){ return s.phase === "discard" && s.drawn !== null && isComplete(s.hand, s.meld); }

  function discard(s, tile){
    need(s, "discard");
    const i = s.hand.indexOf(tile);
    if(i < 0) throw new Error("手にない牌です: " + tile);
    if(s.forbidden.indexOf(tile) >= 0) throw new Error("喰い替えになる牌は捨てられません: " + tile);
    s.forbidden = [];
    s.passed = false; // 見逃しのフリテンは、自分が捨てたら解ける
    s.notice = null;
    s.hand.splice(i, 1);
    s.river.me.push(tile);
    s.drawn = null;
    s.turn = 0;
    s.phase = "opp";
  }

  // ==== フリテン・喰い替え ====
  // "river"（待ち牌を自分で捨てている） / "pass"（和了り牌を見逃した） / null。どちらもツモはできる
  function furiten(s){
    const waits = waitsOf(s.hand, s.meld);
    if(!waits.length) return null;
    if(waits.some(t => s.river.me.indexOf(t) >= 0)) return "river";
    return s.passed ? "pass" : null;
  }

  // 鳴いた直後に捨てられない牌：鳴いた牌そのもの。両面で鳴いたチーは反対側の牌も
  function forbiddenAfter(type, called, use){
    const out = [called];
    if(type === "chi"){
      const [x, y] = sorted(use);
      if(y - x === 1){
        const other = called < x ? y + 1 : x - 1;
        if(other >= 0 && other < 27 && Math.floor(other / 9) === Math.floor(called / 9)) out.push(other);
      }
    }
    return sorted(out);
  }

  // 鳴いたあと、捨てられる牌が1枚も残らないなら鳴けない
  function canDiscardAfter(s, type, use){
    const rest = s.hand.slice();
    for(const t of use) rest.splice(rest.indexOf(t), 1);
    const no = forbiddenAfter(type, s.last, use);
    return rest.some(t => no.indexOf(t) < 0);
  }

  // 直前の相手の捨て牌にできること
  function actions(s){
    const t = s.last, count = x => s.hand.filter(y => y === x).length;
    const shape = waitsOf(s.hand, s.meld).indexOf(t) >= 0, f = shape ? furiten(s) : null;
    // blockedRon：和了の形だがフリテン。kuikae：喰い替えになるので鳴けない
    const a = { ron: shape && !f, blockedRon: f, pon: false, chi: [], kuikae: false };
    if(!s.meld){
      if(count(t) >= 2){
        if(canDiscardAfter(s, "pon", [t, t])) a.pon = true; else a.kuikae = true;
      }
      // チーは上家（相手の3人目）からだけ
      if(s.from === s.rules.opponents - 1 && t < 27){
        for(const [x, y] of [[t - 2, t - 1], [t - 1, t + 1], [t + 1, t + 2]]){
          const suit = Math.floor(t / 9);
          if(x >= 0 && Math.floor(x / 9) === suit && Math.floor(y / 9) === suit && count(x) && count(y)){
            if(canDiscardAfter(s, "chi", [x, y])) a.chi.push([x, y]); else a.kuikae = true;
          }
        }
      }
    }
    return a;
  }

  // 相手の捨て牌を1枚進める。3人分終わったら自分のツモ
  function next(s){
    need(s, "opp");
    const waits = waitsOf(s.hand, s.meld);
    s.notice = null; // 画面で知らせること（フリテンでロンできない・喰い替えで鳴けない）
    if(s.turn < s.rules.opponents){
      s.from = s.turn++;
      s.last = assistedTile(s, waits, waits.length && !furiten(s) ? s.rules.assistRon : 0);
      s.river.opp.push(s.last);
      s.river.seat.push(s.from); // 0=下家 1=対面 2=上家（鳴きで順番が飛ぶので記録しておく）
      const a = actions(s);
      if(a.blockedRon) s.notice = { type: "furiten", reason: a.blockedRon, tile: s.last };
      else if(a.kuikae) s.notice = { type: "kuikae", tile: s.last };
      if(a.ron || a.pon || a.chi.length) s.phase = "react";
    }else if(s.draws >= s.rules.turns){
      s.phase = "ryukyoku";
    }else{
      let wanted = waits, p = s.rules.assistTsumo;
      if(!waits.length && !s.meld){ wanted = tenpaiDraws(s.hand); p = s.rules.assistDraw; }
      s.drawn = assistedTile(s, wanted, p);
      s.draws++;
      s.hand = sorted(s.hand.concat(s.drawn));
      s.phase = "discard";
    }
  }

  function pass(s){
    need(s, "react");
    if(actions(s).ron) s.passed = true;
    s.phase = "opp";
  }

  function finish(s, concealed, win, tsumo){
    const hand = { concealed, meld: s.meld, win, tsumo, bakaze: s.bakaze, jikaze: s.jikaze };
    s.result = { hand, fu: analyze(hand) };
    s.phase = "win";
  }

  function ron(s){
    need(s, "react");
    if(!actions(s).ron) throw new Error("ロンできません");
    finish(s, s.hand.slice(), s.last, false);
  }

  function tsumo(s){
    if(!canTsumo(s)) throw new Error("ツモできません");
    const c = s.hand.slice();
    c.splice(c.indexOf(s.drawn), 1);
    finish(s, c, s.drawn, true);
  }

  // type = "pon" | "chi"。use = 手から出す2枚
  function call(s, type, use){
    need(s, "react");
    const a = actions(s);
    const pair = type === "pon" ? [s.last, s.last] : sorted(use || []);
    const allowed = type === "pon" ? a.pon : a.chi.some(c => c[0] === pair[0] && c[1] === pair[1]);
    if(!allowed) throw new Error("鳴けません: " + type);
    for(const t of pair) s.hand.splice(s.hand.indexOf(t), 1);
    s.forbidden = forbiddenAfter(type, s.last, pair);
    s.river.taken = s.river.opp.length - 1; // 鳴かれた牌は捨て牌の欄から副露へ移る（画面用）
    s.notice = null;
    s.meld = { type, tiles: sorted(pair.concat(s.last)), called: s.last, from: s.from };
    s.drawn = null;
    s.phase = "discard";
  }

  return {
    EAST, SOUTH, RULES, ITEM_OPTIONS,
    tileName, isYao, isYakuhai, decompose, isComplete, waitsOf,
    analyze, rawChoices, waitInfo,
    newRound, discard, next, actions, pass, ron, tsumo, call, canTsumo,
    furiten, forbiddenAfter
  };
})();

if(typeof module !== "undefined") module.exports = GmEngine;
