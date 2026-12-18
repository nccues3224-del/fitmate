"use strict";
// V0.3 芽芽夥伴：本機規則式對話及長期記憶。
// Replies are built on this device from keywords and the player's own records;
// nothing is sent to any server. Memory notes and recent chats live in the save.
const MEM_NOTES = 30,
  MEM_CHATS = 60;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const pn = () => esc(player.pet.name);
function remember(t) {
  t = t.trim().replace(/[。！!～~]+$/, "").slice(0, 60);
  if (!t) return false;
  const m = player.memory;
  m.notes = m.notes.filter((n) => n.t !== t).concat({ d: day, t });
  if (m.notes.length > MEM_NOTES) m.notes = m.notes.slice(-MEM_NOTES);
  return true;
}
const notes = (re) => player.memory.notes.filter((n) => re.test(n.t)).map((n) => n.t);
function dislikes() {
  return notes(/^不(喜歡|吃|能吃|要)/).map((t) => t.replace(/^不(喜歡|吃|能吃|要)/, "").trim());
}
function weakest() {
  const q = QUESTS.find((x) => !x[3]());
  return q && q[0];
}
const go = (a, t) => ({ a, t });
function todayReport() {
  const miss = QUESTS.filter((q) => !q[3]()).map((q) => q[2]());
  const lines = [
    "今天的紀錄：🍱 " + data().filter((x) => x.type === "meal").length + " 餐・🔥 " + sum("kcal") + " kcal",
    "💧 " + sum("water") + " / " + waterGoal() + " ml・🏋️ " + sum("sport") + " 分鐘・🌙 " + sum("sleep") + " 小時",
  ];
  lines.push(miss.length ? "還差：" + miss.join("、") + "。" : "四項任務全部達成，你今天超棒！");
  const w = weakest();
  return { t: lines.join("<br>"), go: w ? [go(w, "去記錄")] : [go("tasks", "領取獎勵")] };
}
function weekTalk() {
  const ds = Array.from({ length: 7 }, (_, i) => shiftDay(day, i - 6)),
    sport = ds.reduce((s, d) => s + daySum(d, "sport"), 0),
    water = Math.round(ds.reduce((s, d) => s + daySum(d, "water"), 0) / 7),
    sl = ds.filter((d) => daySum(d, "sleep")),
    sleep = sl.length ? Math.round((sl.reduce((s, d) => s + daySum(d, "sleep"), 0) / sl.length) * 10) / 10 : 0,
    act = ds.filter((d) => player.days[d]?.length).length;
  return {
    t:
      "這 7 天你有 " + act + " 天留下紀錄，運動共 " + sport + " 分鐘，平均每天喝水 " + water + " ml" +
      (sleep ? "，平均睡 " + sleep + " 小時" : "") + "。" +
      (sport >= 150 ? "<br>已經達到每週 150 分鐘的運動建議量，太厲害了！" : "<br>每週運動 150 分鐘是常見的建議目標，還差 " + Math.max(0, 150 - sport) + " 分鐘，一起加油！"),
    go: [go("week", "看飲食週報")],
  };
}
function mealIdea() {
  const no = dislikes(),
    pool = FOODS.filter((f) => !no.some((x) => x && f[0].includes(x)))
      .filter((f) => (player.goal === "減脂" ? f[2] <= 450 : true))
      .sort((a, b) => b[3] / b[2] - a[3] / a[2])
      .slice(0, 14),
    a = pick(pool),
    b = pick(pool.filter((f) => f !== a));
  if (!a) return { t: "我一時想不到適合的餐點，試試看雞胸肉、豆腐配燙青菜吧！" };
  return {
    t:
      "想不到吃什麼的話，可以試試「" + a[0] + "」（" + a[2] + " kcal・蛋白質 " + a[3] + " g）" +
      (b ? "，或是「" + b[0] + "」" : "") + "。" +
      (no.length ? "<br>我記得你不吃 " + no.map(esc).join("、") + "，已經幫你避開了。" : "") +
      (player.goal === "增肌" ? "<br>增肌期記得每餐都要有蛋白質！" : player.goal === "減脂" ? "<br>減脂期優先挑高蛋白、低熱量的選擇。" : ""),
    go: [go("photo", "記錄這餐")],
  };
}
function intro() {
  const m = player.memory,
    h = new Date().getHours(),
    hi = h < 11 ? "早安" : h < 18 ? "午安" : "晚安",
    last = m.chats.length ? m.last : "",
    gap = last ? Math.round((new Date(day) - new Date(last)) / 864e5) : 0;
  let t = hi + "，" + esc(player.name) + "！";
  if (!last) t += "我是" + pn() + "，會在你的裝置上陪你聊天。想讓我記住什麼，就說「記住……」。";
  else if (gap >= 3) t += "好久不見，" + gap + " 天沒聊天了，我好想你！";
  else {
    const y = shiftDay(day, -1),
      ys = daySum(y, "sport");
    t += ys ? "昨天你運動了 " + ys + " 分鐘，今天也一起動一動嗎？" : pick(["今天想聊什麼呢？", "今天過得怎麼樣？"]);
  }
  const like = notes(/^喜歡/);
  if (like.length && Math.random() < 0.5) t += "<br>對了，我記得你" + esc(pick(like)) + "。";
  return { t };
}
// Each rule is [pattern, reply]. The first match wins, so memory commands come first.
const RULES = [
  [/^(請)?(幫我記住|記住|幫我記)[：:，,\s]*(.+)/, (m) => (remember(m[3]) ? { t: "好，我記住了：「" + esc(m[3].trim()) + "」📝" } : null)],
  [/我(很|最|超|蠻|滿)?喜歡(.+)/, (m) => (remember("喜歡" + m[2]), { t: "原來你喜歡" + esc(m[2]) + "！我會記得的 💚" })],
  [/我不(喜歡|吃|能吃|要)(.+)/, (m) => (remember("不" + m[1] + m[2]), { t: "收到，你不" + m[1] + esc(m[2]) + "，之後推薦餐點會避開。" })],
  [/(忘記|忘掉|清除)(全部|所有|記憶)/, () => ((player.memory.notes = []), { t: "好，我把筆記都忘掉了。我們重新認識吧！" })],
  [/(你記得|記得什麼|記憶|你知道我|關於我)/, () => {
    const n = player.memory.notes.map((x) => "・" + esc(x.t) + "<small>（" + x.d + "）</small>");
    return { t: "我記得你叫 " + esc(player.name) + "，是" + esc(player.role) + "，目標是「" + esc(player.goal) + "」。" + (player.weight ? "體重 " + player.weight + " kg。" : "") + (n.length ? "<br>你還告訴過我：<br>" + n.join("<br>") : "<br>你還沒讓我記住其他事，試試說「記住我每天早上跑步」。") + "<br><small>和我聊過 " + player.memory.count + " 句話，第一次見面是 " + player.memory.first + "。</small>" };
  }],
  [/^(嗨|哈囉|你好|妳好|hi|hello|安安|早安|午安|晚安)/i, () => intro()],
  [/(你是誰|你叫什麼|自我介紹)/, () => ({ t: "我是" + pn() + "，冒險村的森林精靈，現在是" + stage().name + " " + stage().emoji + "。你照顧我、完成任務，我就會長大喔！", go: [go("pet", "去夥伴之家")] })],
  [/(週|一週|這禮拜|七天)/, () => weekTalk()],
  [/(吃什麼|推薦|菜單|吃啥|餓)/, () => mealIdea()],
  [/(水|喝)/, () => {
    const left = waterGoal() - sum("water");
    return { t: left > 0 ? "今天喝了 " + sum("water") + " ml，還差 " + left + " ml。每小時喝一小杯最輕鬆 💧" : "今天的水量達標了，精靈泉水為你閃閃發光 ✨", go: [go("water", "記錄喝水")] };
  }],
  [/(熱量|卡路里|大卡|蛋白|碳水|脂肪|營養|飲食|減脂|增肌|瘦|胖)/, () => {
    const T = player.targets || {};
    return { t: "今天吃了 " + sum("kcal") + (T.kcal ? " / " + T.kcal : "") + " kcal，蛋白質 " + sum("protein") + (T.protein ? " / " + T.protein : "") + " g。" + (T.kcal ? "" : "<br>還沒設定目標的話，我可以依你的體重幫忙估算。"), go: [go("smart", "目標建議"), go("week", "飲食週報")] };
  }],
  [/(運動|訓練|健身|課表|練|跑步|重訓|深蹲)/, () => {
    const p = todayPlan();
    return { t: "今天的課表是「" + p.name + "」，大約 " + p.min + " 分鐘：" + p.list.map((x) => MOVES[x[0]].name).join("、") + "。" + (sum("sport") ? "<br>今天已經運動 " + sum("sport") + " 分鐘了！" : ""), go: [go("workout", "開始課表"), go("pose", "姿勢辨識")] };
  }],
  [/(睡|失眠|熬夜|休息)/, () => ({ t: (sum("sleep") ? "今天記錄睡了 " + sum("sleep") + " 小時。" : "") + "成年人一般建議每晚睡 7 小時以上。睡前少滑手機、房間暗一點，會比較好睡 🌙", go: [go("sleep", "記錄睡眠")] })],
  [/(累|難過|壓力|煩|不想|懶|沮喪|焦慮|好難|放棄)/, () => ({ t: pick(["辛苦了，先深呼吸三次。今天做不完也沒關係，喝杯水就算前進一步 🌱", "我一直都在喔。就算只走 5 分鐘，也比昨天的自己更好。", "累的時候休息也是訓練的一部分，好好照顧自己 💚"]) + (streak() > 1 ? "<br>你已經連續紀錄 " + streak() + " 天了，真的很不簡單。" : "") })],
  [/(等級|經驗|升級|金幣|星鑽|寶石|獎勵)/, () => {
    const L = levelInfo();
    return { t: "你現在 Lv." + L.lv + "，經驗 " + L.cur + " / " + L.need + "，有 🪙 " + player.coins + "、💎 " + player.gems + "。" + (claimable() ? "<br>還有 " + claimable() + " 個任務獎勵可以領！" : ""), go: [go("tasks", "任務公告欄")] };
  }],
  [/(今天|狀況|總結|報告|進度|表現)/, () => todayReport()],
  [/(謝|感謝|愛你|讚|好棒)/, () => ({ t: pick(["不客氣！能陪你是我的榮幸 🌱", "嘿嘿，被稱讚了好開心！", "我們是夥伴嘛 💚"]) })],
  [/(會什麼|幫助|說明|功能|怎麼用|help)/i, () => ({ t: "我可以：<br>・告訴你今天和這週的紀錄<br>・推薦吃什麼、提醒喝水和睡覺<br>・介紹今天的訓練課表<br>・記住你說的話（說「記住……」或「我喜歡……」）<br>・問我「你記得什麼」就能看到記憶" })],
];
function reply(text) {
  for (const [re, fn] of RULES) {
    const m = text.match(re);
    if (m) {
      const r = fn(m);
      if (r) return r;
    }
  }
  return {
    t: pick(["嗯嗯，我還在學習這個話題。", "這個我還不太懂，", "聽起來很有趣！"]) + "要不要問我「今天狀況」、「吃什麼」或「今天的課表」？",
  };
}
function bubble(c) {
  return (
    '<div class="msg' + (c.me ? " me" : "") + '">' + (c.me ? esc(c.t) : c.t) +
    (c.go ? '<span class="chips">' + c.go.map((g) => btn(g.a, g.t, "", "")).join("") + "</span>" : "") +
    "</div>"
  );
}
function chat() {
  const m = player.memory;
  if (!m.first) m.first = day;
  if (m.last !== day) {
    const hello = intro();
    m.chats.push(hello);
    m.last = day;
    trimChats();
    save();
  }
  modal(
    "和" + pn() + "聊天",
    '<div class="chat" id="chatlog">' + m.chats.map(bubble).join("") + "</div>" +
      '<div class="chips">' +
      ["今天狀況", "吃什麼好", "今天的課表", "這週表現", "你記得什麼"].map((t) => '<button type="button" data-say="' + t + '">' + t + "</button>").join("") +
      '</div><form id="chat"><input name="msg" maxlength="100" autocomplete="off" placeholder="跟' + pn() + '說說話…" required><button class="green round" aria-label="送出">' + icon("chevron-right") + "</button></form>" +
      "<small>" + pn() + "在你的裝置上回覆，不連網、不使用外部 AI。記憶存在這份存檔裡。</small>",
  );
  const log = $("#chatlog");
  log.scrollTop = log.scrollHeight;
  box.querySelector("#chat input").focus();
  box.querySelectorAll("[data-say]").forEach((b) => (b.onclick = () => say(b.dataset.say)));
}
function trimChats() {
  const m = player.memory;
  if (m.chats.length > MEM_CHATS) m.chats = m.chats.slice(-MEM_CHATS);
}
function say(text) {
  text = text.trim().slice(0, 100);
  if (!text) return;
  const m = player.memory,
    r = reply(text);
  m.chats.push({ me: true, t: text }, r);
  m.count++;
  trimChats();
  save();
  const log = $("#chatlog");
  if (!log) return chat();
  log.insertAdjacentHTML("beforeend", bubble({ me: true, t: text }) + bubble(r));
  log.scrollTop = log.scrollHeight;
  const input = box.querySelector("#chat input");
  input.value = "";
  input.focus();
}
// Buttons a saved chat reply may carry (checked again when a save is imported).
const CHAT_GO = ["meal", "water", "sport", "sleep", "tasks", "pet", "week", "smart", "photo", "workout", "pose"];
