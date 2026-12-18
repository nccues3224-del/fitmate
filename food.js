"use strict";
// V0.4 完整飲食管理：內建常見台灣餐點、餐別、常用餐點、週報及目標建議。
// Nutrition values are rough per-serving estimates for logging, not lab data.
// [名稱, 份量, 熱量 kcal, 蛋白質 g, 碳水 g, 脂肪 g, 照片辨識用的英文描述]
const FOODS = [
  ["白飯", "1 碗 200g", 280, 5, 62, 0.6, "a bowl of plain steamed white rice"],
  ["糙米飯", "1 碗 200g", 270, 6, 56, 2, "a bowl of brown rice"],
  ["地瓜", "1 條 150g", 130, 2, 30, 0.2, "a roasted sweet potato"],
  ["白吐司", "1 片", 80, 3, 15, 1, "a slice of white toast bread"],
  ["全麥吐司", "1 片", 70, 3.5, 12, 1, "a slice of whole wheat bread"],
  ["燕麥片", "40g", 150, 5, 27, 3, "a bowl of oatmeal"],
  ["饅頭", "1 個", 280, 8, 56, 2, "a plain white steamed bun mantou"],
  ["肉包", "1 顆", 250, 9, 35, 8, "a steamed pork bun baozi"],
  ["蛋餅", "1 份", 300, 10, 32, 15, "a Taiwanese egg crepe roll danbing"],
  ["蘿蔔糕", "2 片", 260, 4, 35, 12, "pan-fried turnip cake slices"],
  ["蔥抓餅加蛋", "1 份", 450, 10, 45, 25, "a flaky scallion pancake with egg"],
  ["傳統飯糰", "1 個", 450, 12, 65, 15, "a Taiwanese sticky rice roll fan tuan"],
  ["三角飯糰", "1 個", 200, 5, 38, 3, "a triangle rice ball onigiri wrapped in seaweed"],
  ["鮪魚三明治", "1 份", 320, 15, 35, 13, "a tuna sandwich"],
  ["漢堡", "1 個", 500, 25, 40, 26, "a hamburger"],
  ["乾麵", "1 碗", 450, 12, 65, 15, "a bowl of dry noodles with sauce and no soup"],
  ["陽春湯麵", "1 碗", 380, 11, 65, 6, "a bowl of plain noodle soup"],
  ["牛肉麵", "1 碗", 600, 30, 70, 20, "a bowl of beef noodle soup"],
  ["鍋燒意麵", "1 碗", 550, 22, 60, 24, "a hot pot of noodle soup with egg and seafood"],
  ["滷肉飯", "1 碗", 520, 12, 65, 22, "braised pork rice lu rou fan"],
  ["雞肉飯", "1 碗", 420, 18, 62, 10, "a bowl of rice topped with shredded chicken and gravy"],
  ["炒飯", "1 盤", 650, 18, 85, 24, "a plate of fried rice with egg and diced vegetables"],
  ["水餃", "10 顆", 500, 20, 50, 23, "a plate of boiled dumplings"],
  ["鍋貼", "10 顆", 600, 20, 55, 32, "pan-fried potstickers"],
  ["雞腿便當", "1 個", 850, 38, 95, 33, "a bento box with a fried chicken drumstick over rice"],
  ["排骨便當", "1 個", 900, 35, 100, 38, "a bento box with a fried pork chop over rice"],
  ["雞胸健康餐盒", "1 個", 550, 40, 60, 14, "a healthy meal box with grilled chicken breast and vegetables"],
  ["番茄義大利麵", "1 盤", 600, 20, 85, 18, "spaghetti with tomato sauce"],
  ["披薩", "1 片", 280, 12, 30, 12, "a slice of pizza"],
  ["粽子", "1 顆", 500, 15, 60, 22, "a zongzi sticky rice dumpling wrapped in bamboo leaves"],
  ["個人火鍋", "1 份", 800, 40, 60, 45, "a hot pot with meat and vegetables"],
  ["關東煮", "5 樣", 300, 18, 30, 12, "oden: fish cakes, daikon radish and eggs simmered in light broth"],
  ["雞排", "1 片", 650, 35, 40, 38, "a large Taiwanese fried chicken cutlet"],
  ["鹹酥雞", "1 份", 600, 30, 35, 38, "Taiwanese popcorn chicken"],
  ["臭豆腐", "1 份", 450, 18, 25, 30, "fried stinky tofu with pickled cabbage"],
  ["蚵仔煎", "1 份", 500, 15, 45, 28, "an oyster omelette"],
  ["水煮蛋", "1 顆", 75, 6.5, 0.5, 5, "a peeled hard boiled egg"],
  ["茶葉蛋", "1 顆", 75, 7, 0.6, 5, "Chinese tea eggs with a brown cracked marbled pattern"],
  ["荷包蛋", "1 顆", 100, 6.5, 0.5, 8, "a fried egg sunny side up"],
  ["雞胸肉", "100g", 165, 31, 0, 3.6, "a grilled chicken breast"],
  ["即食雞胸", "1 包", 120, 25, 1, 2, "packaged sliced chicken breast"],
  ["鮭魚", "100g", 200, 22, 0, 12, "a cooked salmon fillet"],
  ["豬里肌", "100g", 200, 27, 0, 9, "a cooked pork loin chop"],
  ["牛排", "150g", 375, 39, 0, 24, "a beef steak"],
  ["板豆腐", "100g", 80, 8, 2, 4.5, "a block of firm tofu"],
  ["燙青菜", "1 份", 60, 2, 5, 3.5, "blanched green vegetables with sauce"],
  ["生菜沙拉（無醬）", "1 盒", 40, 2, 7, 0.5, "a green salad"],
  ["香蕉", "1 根", 105, 1.3, 27, 0.4, "a banana"],
  ["蘋果", "1 顆", 95, 0.5, 25, 0.3, "a red apple"],
  ["芭樂", "1 顆 200g", 136, 5, 29, 2, "a green guava fruit"],
  ["無調味堅果", "30g", 180, 5, 6, 16, "a handful of mixed nuts"],
  ["無糖優格", "150g", 100, 5, 7, 5, "a cup of plain yogurt"],
  ["無糖豆漿", "400ml", 140, 14, 6, 7, "a cup of soy milk"],
  ["鮮奶", "240ml", 150, 7.5, 11, 8, "a glass of milk"],
  ["高蛋白飲", "1 份", 120, 24, 3, 1.5, "a protein shake in a shaker bottle"],
  ["拿鐵", "中杯", 190, 10, 15, 10, "a cup of latte coffee with milk foam"],
  ["美式咖啡", "中杯", 10, 0.3, 0, 0, "a cup of black coffee"],
  ["珍珠奶茶", "700ml", 650, 3, 110, 20, "bubble milk tea with tapioca pearls"],
  ["可樂", "330ml", 140, 0, 35, 0, "a can or glass of cola"],
  ["豆花", "1 碗", 250, 7, 48, 3, "douhua, soft silken tofu pudding dessert in sweet syrup with toppings"],
];
const SLOTS = ["早餐", "午餐", "晚餐", "點心"];
const MACROS = ["kcal", "protein", "carbs", "fat"];
function defaultSlot() {
  const h = new Date().getHours();
  return h < 10 ? "早餐" : h < 15 ? "午餐" : h < 17 ? "點心" : h < 21 ? "晚餐" : "點心";
}
const findFood = (name) => FOODS.find((f) => f[0] === name.trim());
// Fill the meal form from the food list or a saved favourite, scaled by servings.
function foodFill(form, src) {
  const serv = +form.elements.serv.value || 1,
    f = src || findFood(form.elements.title.value);
  if (!f) return;
  const base = Array.isArray(f)
    ? { kcal: f[2], protein: f[3], carbs: f[4], fat: f[5] }
    : f;
  for (const k of MACROS)
    if (base[k] !== undefined)
      form.elements[k].value = Math.round(base[k] * serv * 10) / 10;
  form.dataset.base = JSON.stringify(base);
}
function mealForm(form) {
  const t = form.elements.title,
    s = form.elements.serv;
  t.addEventListener("change", () => {
    if (findFood(t.value)) foodFill(form);
    else delete form.dataset.base;
  });
  s.addEventListener("input", () => {
    if (form.dataset.base) foodFill(form, JSON.parse(form.dataset.base));
  });
}
function useFav(i) {
  const f = player.favs[+i],
    form = $("#record");
  if (!f || !form) return;
  form.elements.title.value = f.title;
  form.elements.serv.value = 1;
  foodFill(form, f);
}
function dietHub() {
  const meals = data().filter((x) => x.type === "meal"),
    T = player.targets || {};
  modal(
    "料理小屋",
    '<div class="row"><i class="sprite spr"></i><p>今天吃了 ' +
      meals.length +
      " 餐，共 " +
      sum("kcal").toLocaleString() +
      (T.kcal ? " / " + T.kcal.toLocaleString() : "") +
      " kcal。<br><small>蛋白質 " +
      sum("protein") +
      " g・碳水 " +
      sum("carbs") +
      " g・脂肪 " +
      sum("fat") +
      " g</small></p></div>" +
      SLOTS.map((s) => {
        const list = meals.filter((m) => (m.slot || "點心") === s);
        return (
          '<div class="slot"><b>' +
          s +
          "</b><span>" +
          (list.length
            ? list
                .map((m) => esc(m.title) + (m.kcal !== undefined ? "（" + m.kcal + " kcal）" : ""))
                .join("、")
            : "<small>還沒記錄</small>") +
          "</span>" +
          btn("addmeal:" + s, "", "plus", "round", "新增" + s) +
          "</div>"
        );
      }).join("") +
      '<div class="actions">' +
      btn("photo", "新增餐點", "camera", "green") +
      btn("week", "本週飲食報告", "history") +
      btn("smart", "目標建議", "flame") +
      "</div>",
  );
}
function suggest() {
  const w = +player.weight;
  if (!w) return null;
  const adj = { 增肌: 1.1, 減脂: 0.85 }[player.goal] || 1,
    kcal = Math.round((w * 30 * adj) / 10) * 10,
    protein = Math.round(w * ({ 增肌: 1.8, 減脂: 1.8, 維持體態: 1.4 }[player.goal] || 1.2)),
    fat = Math.round((kcal * 0.27) / 9),
    carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4)),
    water = Math.round((w * 35) / 50) * 50;
  return { kcal, protein, carbs, fat, water };
}
function smartTargets() {
  const s = suggest();
  if (!s)
    return modal(
      "目標建議",
      "<p>填寫體重後，芽芽就能依你的健身目標估算每日熱量、三大營養素和飲水量。</p>" +
        btn("profile", "填寫個人資料", "pencil", "green pill"),
    );
  modal(
    "目標建議",
    "<p>依體重 " +
      player.weight +
      " kg、目標「" +
      esc(player.goal) +
      "」估算：</p>" +
      '<div class="tiles stat">' +
      [
        ["🔥 " + s.kcal, "熱量 kcal"],
        ["🍗 " + s.protein, "蛋白質 g"],
        ["🍚 " + s.carbs, "碳水 g"],
        ["🥑 " + s.fat, "脂肪 g"],
        ["💧 " + s.water, "飲水 ml"],
      ]
        .map(([b, t]) => "<div><b>" + b + "</b><small>" + t + "</small></div>")
        .join("") +
      "</div><p><small>以每公斤體重 30 kcal 估算日常消耗，增肌 +10%、減脂 −15%，脂肪約占 27% 熱量。這只是粗略估算，不是醫療或營養建議，有特殊狀況請諮詢專業人員。</small></p>" +
      '<div class="actions">' +
      btn("apply", "套用為每日目標", "check", "green") +
      btn("targets", "自行調整", "pencil") +
      "</div>",
  );
}
function weekReport() {
  const days = Array.from({ length: 7 }, (_, i) => shiftDay(day, i - 6)),
    kcal = days.map((d) => daySum(d, "kcal")),
    logged = days.filter((d) => (player.days[d] || []).some((x) => x.type === "meal")),
    max = Math.max(player.targets?.kcal || 0, ...kcal, 1),
    avg = (k) => (logged.length ? Math.round(logged.reduce((s, d) => s + daySum(d, k), 0) / logged.length) : 0),
    p = avg("protein"),
    c = avg("carbs"),
    f = avg("fat"),
    e = p * 4 + c * 4 + f * 9 || 1,
    pct = (x) => Math.round((x / e) * 100);
  const tips = [];
  if (!logged.length) tips.push("這週還沒有飲食紀錄，先從記錄一餐開始吧。");
  else {
    if (pct(p * 4) < 15) tips.push("蛋白質比例偏低，可以加一顆蛋、豆漿或雞胸肉。");
    if (pct(f * 9) > 35) tips.push("脂肪比例偏高，炸物和手搖飲可以少一點。");
    if (pct(c * 4) > 60) tips.push("碳水比例偏高，主食份量可以減一點，多加青菜。");
    if (player.targets?.kcal && avg("kcal") > player.targets.kcal * 1.1)
      tips.push("平均熱量超過目標 10% 以上，試著把點心換成水果。");
    if (logged.length < 4) tips.push("這週只記錄了 " + logged.length + " 天，紀錄越完整，分析越準確。");
    if (!tips.length) tips.push("飲食很均衡，保持下去！");
  }
  modal(
    "本週飲食報告",
    '<div class="bars">' +
      days
        .map(
          (d, i) =>
            '<div title="' +
            d +
            '"><small>' +
            (kcal[i] ? Math.round(kcal[i]) : "") +
            '</small><i style="height:' +
            (kcal[i] / max) * 100 +
            '%"></i><span>' +
            (d === day ? "今天" : "週" + "日一二三四五六"[new Date(d + "T00:00").getDay()]) +
            "</span></div>",
        )
        .join("") +
      "</div><p>有記錄飲食 " +
      logged.length +
      " / 7 天，平均每天 " +
      avg("kcal").toLocaleString() +
      " kcal。</p>" +
      (logged.length
        ? '<div class="macro"><i style="--w:' +
          pct(p * 4) +
          '%;--c:#82c431"></i><i style="--w:' +
          pct(c * 4) +
          '%;--c:#ffad32"></i><i style="--w:' +
          pct(f * 9) +
          '%;--c:#fc886a"></i></div><small>蛋白質 ' +
          pct(p * 4) +
          "%（" +
          p +
          " g）・碳水 " +
          pct(c * 4) +
          "%（" +
          c +
          " g）・脂肪 " +
          pct(f * 9) +
          "%（" +
          f +
          " g）</small>"
        : "") +
      '<div class="row"><i class="sprite spr"></i><p>' +
      tips.join("<br>") +
      "</p></div>" +
      btn("meal", "回到料理小屋", "chef-hat", "green pill"),
  );
}

// Photo guess ---------------------------------------------------------------
// CLIP compares the photo with the English description of every food above and
// returns the closest matches. It runs in the browser; the photo never leaves
// the device. It only knows the foods in this list and cannot judge portions.
const CLIP_LIB = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2",
  CLIP_MODEL = "Xenova/clip-vit-base-patch32";
let clipLoad = null;
const clipCached = () => {
  try {
    return localStorage.getItem("FM_clip") === "1";
  } catch {
    return false;
  }
};
function unit(t) {
  const [n, d] = t.dims,
    out = [];
  for (let i = 0; i < n; i++) {
    const v = Array.from(t.data.slice(i * d, (i + 1) * d)),
      len = Math.hypot(...v);
    out.push(v.map((x) => x / len));
  }
  return out;
}
function loadClip(onProgress) {
  if (clipLoad) return clipLoad;
  const files = {};
  const progress_callback = (p) => {
    if (p.status !== "progress" || !p.total) return;
    files[p.file] = [p.loaded, p.total];
    const all = Object.values(files),
      done = all.reduce((s, x) => s + x[0], 0),
      total = all.reduce((s, x) => s + x[1], 0);
    onProgress?.(Math.min(99, Math.round((done / total) * 100)));
  };
  clipLoad = (async () => {
    const T = await import(CLIP_LIB),
      opt = { dtype: "q8", progress_callback },
      [tok, text, proc, vision] = await Promise.all([
        T.AutoTokenizer.from_pretrained(CLIP_MODEL, { progress_callback }),
        T.CLIPTextModelWithProjection.from_pretrained(CLIP_MODEL, opt),
        T.AutoProcessor.from_pretrained(CLIP_MODEL, { progress_callback }),
        T.CLIPVisionModelWithProjection.from_pretrained(CLIP_MODEL, opt),
      ]);
    const prompts = FOODS.map((f) => "a photo of " + f[6] + ", a type of food."),
      foods = unit((await text(tok(prompts, { padding: true, truncation: true }))).text_embeds);
    try {
      localStorage.setItem("FM_clip", "1");
    } catch {}
    return { T, proc, vision, foods };
  })();
  clipLoad.catch(() => (clipLoad = null));
  return clipLoad;
}
async function classify(url) {
  const c = await loadClip(),
    img = await c.T.RawImage.read(url),
    v = unit((await c.vision(await c.proc(img))).image_embeds)[0],
    score = c.foods.map((f) => f.reduce((s, x, j) => s + x * v[j], 0) * 100),
    max = Math.max(...score),
    exp = score.map((x) => Math.exp(x - max)),
    total = exp.reduce((a, b) => a + b, 0);
  return exp
    .map((e, i) => [i, Math.round((e / total) * 100)])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
}
function guessUI() {
  const g = $("#guess");
  if (!g) return;
  if (clipLoad || clipCached()) return guess();
  g.innerHTML =
    '<div class="row"><i class="sprite spr"></i><p>要讓芽芽猜猜這是什麼嗎？<br><small>第一次需要下載約 150 MB 的辨識模型，建議使用 Wi-Fi，之後會存在瀏覽器裡。照片只在你的裝置上分析，不會上傳。</small></p></div>' +
    '<button type="button" class="gold pill" id="guessgo">' +
    icon("sprout") +
    "芽芽猜猜看</button>";
  $("#guessgo").onclick = guess;
}
async function guess() {
  const g = $("#guess"),
    img = $("#preview"),
    src = img?.src;
  if (!g || !src) return;
  g.innerHTML = '<p class="guessing"><i class="sprite spr"></i><span id="gp">芽芽正在看…</span></p>';
  const say = (t) => {
    const el = $("#gp");
    if (el) el.textContent = t;
  };
  try {
    const cached = clipCached();
    await loadClip((p) => say((cached ? "載入" : "下載") + "辨識模型 " + p + "%"));
    say("芽芽正在看…");
    const top = await classify(src);
    const form = $("#record");
    if (!form || $("#preview")?.src !== src) return;
    const sure = top[0][1] >= 30 && top[0][1] - top[1][1] >= 10;
    g.innerHTML =
      "<p>" +
      (sure ? "芽芽覺得這是「" + FOODS[top[0][0]][0] + "」！不對的話點其他選項：" : "芽芽不太確定，最像的是這幾個：") +
      '</p><div class="chips">' +
      top
        .map(
          ([i, p]) =>
            '<button type="button" data-pick="' + i + '">' + FOODS[i][0] + " <small>" + p + "%</small></button>",
        )
        .join("") +
      "</div><small>都不對的話，直接在餐點名稱輸入就好。熱量是依清單的 1 份估計值，請依實際份量調整份數。</small>";
    const pickFood = (i) => {
      form.elements.title.value = FOODS[i][0];
      form.elements.serv.value = 1;
      foodFill(form);
      g.querySelectorAll("[data-pick]").forEach((b) => b.classList.toggle("active", +b.dataset.pick === i));
    };
    g.querySelectorAll("[data-pick]").forEach((b) => (b.onclick = () => pickFood(+b.dataset.pick)));
    if (sure) pickFood(top[0][0]);
  } catch {
    g.innerHTML = "<p><small>辨識失敗（可能是離線或瀏覽器不支援），請直接輸入或選擇餐點名稱。</small></p>";
  }
}
