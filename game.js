"use strict";
// V0.2 角色、職業、寵物養成。
// Experience is derived from saved records and claimed quests, so deleting a
// record also removes the experience it gave. Coins, gems and pet bond are stored.
const ROLE = {
  戰士: { emoji: "⚔️", type: "sport", perk: "訓練經驗 +20%" },
  遊俠: { emoji: "🏹", type: "water", perk: "飲水經驗 +20%" },
  法師: { emoji: "🪄", type: "sleep", perk: "睡眠經驗 +20%" },
  聖騎士: { emoji: "🛡️", type: "meal", perk: "飲食經驗 +20%" },
  牧師: { emoji: "✨", type: "pet", perk: "夥伴親密度 +20%" },
  格鬥家: { emoji: "🥊", type: "coin", perk: "任務金幣 +20%" },
};
// Daily caps keep repeated tiny records from farming experience.
const XP_CAP = { meal: 60, water: 30, sport: 90, sleep: 20 };
const QUEST_XP = 25,
  QUEST_COIN = 20;
const STAGES = [
  [0, "幼年期", "🌱"],
  [120, "成長期", "🌿"],
  [350, "成熟期", "🌸"],
  [700, "完全體", "🌳"],
];
const role = () => ROLE[player.role] || ROLE.戰士;
function recordXP(r) {
  if (r.type === "meal") return 15;
  if (r.type === "water") return Math.min(10, Math.round((r.water || 0) / 50));
  if (r.type === "sport") return 10 + Math.min(80, Math.round(r.sport || 0));
  if (r.type === "sleep") return (r.sleep || 0) >= 6 ? 20 : 10;
  return 0;
}
function dayXP(list) {
  const by = {};
  for (const r of list) by[r.type] = (by[r.type] || 0) + recordXP(r);
  let t = 0;
  for (const [k, v] of Object.entries(by)) {
    const x = Math.min(XP_CAP[k] || 0, v);
    t += role().type === k ? Math.round(x * 1.2) : x;
  }
  return t;
}
function totalXP() {
  let t = 0;
  for (const list of Object.values(player.days)) t += dayXP(list);
  for (const ids of Object.values(player.claimed))
    t += ids.filter((i) => i !== "all").length * QUEST_XP;
  return t;
}
// Level n to n+1 costs 100 + 50 × (n − 1) experience.
function levelInfo(xp = totalXP()) {
  let lv = 1,
    need = 100;
  while (xp >= need && lv < 99) {
    xp -= need;
    lv++;
    need = 100 + 50 * (lv - 1);
  }
  return { lv, cur: xp, need };
}
const daySum = (d, k) =>
  Math.round((player.days[d] || []).reduce((s, x) => s + (x[k] || 0), 0) * 10) /
  10;
function shiftDay(d, n) {
  const [y, m, dd] = d.split("-").map(Number),
    t = new Date(y, m - 1, dd + n);
  return [
    t.getFullYear(),
    String(t.getMonth() + 1).padStart(2, "0"),
    String(t.getDate()).padStart(2, "0"),
  ].join("-");
}
function streak() {
  let d = player.days[day]?.length ? day : shiftDay(day, -1),
    n = 0;
  while (player.days[d]?.length) {
    n++;
    d = shiftDay(d, -1);
  }
  return n;
}
function waterGoal() {
  if (player.targets?.water) return player.targets.water;
  return player.weight ? Math.round((player.weight * 35) / 50) * 50 : 2000;
}
const QUESTS = [
  ["meal", "🍱", () => "記錄一餐", () => data().some((x) => x.type === "meal"), () => ""],
  ["water", "💧", () => "喝水 " + waterGoal() + " ml", () => sum("water") >= waterGoal(), () => sum("water") + " / " + waterGoal()],
  ["sport", "🏋️", () => "運動 20 分鐘", () => sum("sport") >= 20, () => sum("sport") + " / 20 分"],
  ["sleep", "🌙", () => "睡滿 7 小時", () => sum("sleep") >= 7, () => sum("sleep") + " / 7 小時"],
];
const claimedToday = () => player.claimed[day] || [];
const questCoin = () => Math.round(QUEST_COIN * (role().type === "coin" ? 1.2 : 1));
function claimable() {
  const c = claimedToday();
  let n = QUESTS.filter(([id, , , done]) => done() && !c.includes(id)).length;
  if (!c.includes("all") && QUESTS.every(([id]) => c.includes(id))) n++;
  return n;
}
function questBoard() {
  const c = claimedToday(),
    all = QUESTS.every(([id]) => c.includes(id));
  modal(
    "任務公告欄",
    "<p>完成生活紀錄就能領取獎勵：每項 +" +
      QUEST_XP +
      " 經驗、🪙 " +
      questCoin() +
      "。全部完成再送 💎 1。</p>" +
      '<div class="list">' +
      QUESTS.map(([id, e, text, done, prog]) => {
        const got = c.includes(id),
          ok = done();
        return (
          '<div class="quest' +
          (got ? " got" : "") +
          '"><b>' +
          e +
          "</b><span>" +
          text() +
          "<small>" +
          (prog() || (ok ? "已完成" : "尚未完成")) +
          "</small></span>" +
          (got
            ? '<span class="tag">已領取</span>'
            : ok
              ? btn("claim:" + id, "領取", "medal", "green pill")
              : btn(id, "去完成", "chevron-right", "pill")) +
          "</div>"
        );
      }).join("") +
      '<div class="quest bonus' +
      (c.includes("all") ? " got" : "") +
      '"><b>🏆</b><span>全部完成<small>💎 1 + 🪙 30</small></span>' +
      (c.includes("all")
        ? '<span class="tag">已領取</span>'
        : all
          ? btn("claim:all", "領取", "medal", "green pill")
          : '<span class="tag">' + c.filter((i) => i !== "all").length + " / 4</span>") +
      "</div></div><p><small>任務每天以裝置當地日期重置。職業「" +
      esc(player.role) +
      "」：" +
      role().perk +
      "。</small></p>",
  );
}
function claim(id) {
  const c = claimedToday(),
    q = QUESTS.find((x) => x[0] === id);
  if (c.includes(id)) return questBoard();
  if (id === "all") {
    if (!QUESTS.every(([k]) => c.includes(k))) return questBoard();
    player.gems += 1;
    player.coins += 30;
  } else {
    if (!q || !q[3]()) return questBoard();
    player.coins += questCoin();
  }
  player.claimed[day] = c.concat(id);
  save();
  draw();
  toast(id === "all" ? "全部完成！獲得 💎 1、🪙 30" : "獲得 " + QUEST_XP + " 經驗、🪙 " + questCoin());
  if (!checkLevel()) questBoard();
}
// Level rewards are paid once per new level, even if a record is deleted later.
function checkLevel() {
  const { lv } = levelInfo();
  if (lv <= player.lvSeen) return false;
  const gained = lv - player.lvSeen;
  player.lvSeen = lv;
  player.gems += gained;
  player.coins += 50 * gained;
  save();
  draw();
  modal(
    "升級了！",
    '<div class="levelup"><i class="sprite"></i><i class="sprite spr"></i><strong>Lv.' +
      lv +
      "</strong></div><p>" +
      esc(player.name) +
      " 升到 Lv." +
      lv +
      "，獲得 💎 " +
      gained +
      "、🪙 " +
      50 * gained +
      "。芽芽在旁邊開心地轉圈圈！</p>" +
      btn("close", "太棒了", "check", "green pill"),
  );
  return true;
}
function stage(b = player.pet.bond) {
  let s = STAGES[0],
    i = 0;
  STAGES.forEach((x, j) => {
    if (b >= x[0]) {
      s = x;
      i = j;
    }
  });
  const next = STAGES[i + 1];
  return { i, name: s[1], emoji: s[2], next: next && next[0], from: s[0] };
}
function care() {
  if (player.pet.care.date !== day)
    player.pet.care = { date: day, pat: 0, feed: 0, play: 0 };
  return player.pet.care;
}
function mood() {
  const n = QUESTS.filter((q) => q[3]()).length;
  return [
    ["😴", "有點想睡，陪我記錄點什麼吧"],
    ["🙂", "今天開始動起來了"],
    ["😊", "心情不錯，繼續加油"],
    ["😄", "好開心，只差一點點"],
    ["🤩", "今天超完美！"],
  ][n];
}
function petHome() {
  const s = stage(),
    c = care(),
    [face, say] = mood(),
    span = s.next ? s.next - s.from : 1,
    p = s.next ? Math.min(100, ((player.pet.bond - s.from) / span) * 100) : 100,
    played = data().some((x) => x.type === "sport");
  modal(
    "夥伴之家",
    '<div class="row"><i class="sprite spr pet' +
      s.i +
      '"></i><p><b>' +
      esc(player.pet.name) +
      " " +
      s.emoji +
      " " +
      s.name +
      "</b><br>" +
      face +
      " " +
      say +
      "<br><small>親密度 " +
      player.pet.bond +
      (s.next ? " / " + s.next + "（下一階段）" : "（已完全成長）") +
      '</small></p></div><span class="track"><i style="--color:#82c431;width:' +
      p +
      '%"></i></span><div class="tiles care">' +
      btn("pat", "摸摸頭<small>+5・每日 1 次</small>", "", c.pat ? "done" : "") +
      btn("feed", "餵點心<small>🪙 10・+12・每日 3 次</small>", "", c.feed >= 3 ? "done" : "") +
      btn("play", "一起運動<small>" + (played ? "+20・每日 1 次" : "今天先記錄運動") + "</small>", "", c.play || !played ? "done" : "") +
      btn("rename", "改名字<small>幫夥伴取名</small>", "") +
      "</div><p><small>目前 🪙 " +
      player.coins +
      (role().type === "pet" ? "。牧師加成：親密度 +20%。" : "。") +
      "親密度提升會讓夥伴成長外觀變大。</small></p>" +
      '<div class="actions">' +
      btn("ai", "和" + esc(player.pet.name) + "聊天", "sprout", "green") +
      "</div>",
  );
}
function petCare(a) {
  const c = care(),
    bonus = (n) => Math.round(n * (role().type === "pet" ? 1.2 : 1));
  const before = stage().i;
  if (a === "pat") {
    if (c.pat) return toast("今天已經摸過囉，明天再來");
    c.pat = 1;
    player.pet.bond += bonus(5);
  }
  if (a === "feed") {
    if (c.feed >= 3) return toast("今天吃飽了，明天再餵吧");
    if (player.coins < 10) return toast("金幣不夠，完成任務可以賺金幣");
    c.feed++;
    player.coins -= 10;
    player.pet.bond += bonus(12);
  }
  if (a === "play") {
    if (!data().some((x) => x.type === "sport"))
      return toast("先在訓練廣場記錄一次運動吧");
    if (c.play) return toast("今天已經一起運動過了");
    c.play = 1;
    player.pet.bond += bonus(20);
  }
  save();
  draw();
  petHome();
  const s = stage();
  if (s.i > before)
    modal(
      "夥伴成長了！",
      '<div class="levelup"><i class="sprite spr pet' +
        s.i +
        '"></i><strong>' +
        s.emoji +
        "</strong></div><p>" +
        esc(player.pet.name) +
        " 進化到「" +
        s.name +
        "」！謝謝你每天的照顧。</p>" +
        btn("pet", "回到夥伴之家", "paw-print", "green pill"),
    );
  else toast(player.pet.name + "：嘿嘿，好開心！");
}
function renamePet() {
  modal(
    "幫夥伴取名",
    '<form id="petname"><label>名字<input name="name" maxlength="12" required value="' +
      esc(player.pet.name) +
      '"></label><button class="green pill">確定</button></form>',
  );
}
function house() {
  const L = levelInfo(),
    s = stage(),
    days = Object.keys(player.days).length;
  modal(
    "個人小屋",
    '<div class="row"><i class="sprite"></i><p><b>' +
      esc(player.name) +
      "　Lv." +
      L.lv +
      "</b><br>" +
      role().emoji +
      " " +
      esc(player.role) +
      "・" +
      role().perk +
      "<br>健身目標：" +
      esc(player.goal) +
      '</p></div><span class="track"><i style="--color:#ffad32;width:' +
      (L.cur / L.need) * 100 +
      '%"></i></span><small>經驗 ' +
      L.cur +
      " / " +
      L.need +
      '</small><div class="tiles stat">' +
      "<div><b>🔥 " +
      streak() +
      "</b><small>連續紀錄天數</small></div>" +
      "<div><b>📅 " +
      days +
      "</b><small>累計紀錄天數</small></div>" +
      "<div><b>🪙 " +
      player.coins +
      "　💎 " +
      player.gems +
      "</b><small>金幣・星鑽</small></div>" +
      "<div><b>" +
      s.emoji +
      " " +
      s.name +
      "</b><small>" +
      esc(player.pet.name) +
      "</small></div></div>" +
      '<div class="actions">' +
      btn("profile", "個人資料", "pencil") +
      btn("pet", "夥伴之家", "paw-print") +
      btn("settings", "設定與存檔", "settings") +
      "</div>",
  );
}
