"use strict";
const $ = (s) => document.querySelector(s),
  app = $("#app"),
  box = $("#modal");
const icon = (n) =>
  icons[n]
    ? '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' +
      icons[n] +
      "</svg>"
    : "";
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function btn(a, t, i = "", c = "pill", title = "") {
  return (
    '<button type="button" class="' +
    c +
    '" data-a="' +
    a +
    '" ' +
    (title ? 'aria-label="' + title + '" title="' + title + '"' : "") +
    ">" +
    icon(i) +
    t +
    "</button>"
  );
}
const brand = '<div class="brand">' + icon("sprout") + "FitMate</div>",
  gear = btn("settings", "", "settings", "round", "設定");
const places = [
  ["meal", "料理小屋", "chef-hat"],
  ["sport", "訓練廣場", "dumbbell"],
  ["tree", "生命之樹", "sprout"],
  ["house", "個人小屋", "house"],
  ["water", "精靈泉水", "droplets"],
  ["sleep", "星空旅館", "moon"],
  ["pet", "夥伴之家", "paw-print"],
  ["friends", "冒險公會", "castle"],
  ["tasks", "任務公告欄", "scroll-text"],
  ["shop", "神秘商店", "store"],
  ["book", "智慧圖書館", "book-open"],
];
const roles = ["戰士", "遊俠", "法師", "聖騎士", "牧師", "格鬥家"],
  goals = ["稍後決定", "增肌", "減脂", "維持體態", "養成運動習慣"];
const labels = { meal: "餐點", sport: "訓練", water: "飲水", sleep: "睡眠" };
// Local and guest saves always use separate keys.
let player = null,
  slot = "",
  db,
  toastId,
  photoUrl,
  mode = "memory";
const memory = {};
const dateKey = () => {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
let day = dateKey();
function openDB() {
  return new Promise((res, rej) => {
    const req = indexedDB.open("FitMate01", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("profiles");
    req.onsuccess = () => {
      db = req.result;
      mode = "idb";
      res();
    };
    req.onerror = rej;
    req.onblocked = rej;
  });
}
async function storage(k, v) {
  if (mode === "memory") {
    if (v) memory[k] = structuredClone(v);
    return memory[k] && structuredClone(memory[k]);
  }
  if (mode === "local") {
    if (v) localStorage.setItem("FM_" + k, JSON.stringify(v));
    return JSON.parse(localStorage.getItem("FM_" + k) || "null");
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction("profiles", v ? "readwrite" : "readonly"),
      os = tx.objectStore("profiles"),
      r = v ? os.put(v, k) : os.get(k);
    tx.oncomplete = () => resolve(r.result);
    tx.onabort = () => reject(tx.error);
  });
}
function toast(t) {
  clearTimeout(toastId);
  $("#notice").textContent = t;
  toastId = setTimeout(() => ($("#notice").textContent = ""), 3200);
}
function modal(title, html) {
  box.innerHTML =
    "<h2>" + title + btn("close", "", "x", "round", "關閉") + "</h2>" + html;
  if (!box.open) box.showModal();
  box.scrollTop = 0;
}
function closeBox() {
  box.close();
  if (photoUrl) {
    URL.revokeObjectURL(photoUrl);
    photoUrl = null;
  }
}
box.addEventListener("close", () => {
  if (photoUrl) {
    URL.revokeObjectURL(photoUrl);
    photoUrl = null;
  }
});
const warn = () =>
  mode === "memory"
    ? "此環境無法保存進度，離開前請匯出存檔。"
    : "進度儲存在這個瀏覽器，換裝置前請匯出存檔。";
function save() {
  // Recover an interrupted write if the page is reloaded during an IDB transaction.
  const key = "pending_v1_" + slot;
  const snapshot = JSON.stringify(player);
  if (mode === "idb") {
    try {
      localStorage.setItem(key, snapshot);
    } catch {}
  }
  storage(slot, player)
    .then(() => {
      try {
        if (localStorage.getItem(key) === snapshot)
          localStorage.removeItem(key);
      } catch {}
    })
    .catch(() => toast("儲存失敗，請到設定匯出存檔。"));
}
function fresh() {
  return {
    version: 1,
    name: "冒險者",
    role: roles[0],
    goal: goals[0],
    height: "",
    weight: "",
    view: "village",
    days: {},
    still: false,
  };
}
function effects() {
  return (
    '<div class="fx" aria-hidden="true">' +
    Array.from(
      { length: 15 },
      (_, i) =>
        '<i style="left:' +
        i * 6.5 +
        "%;animation-delay:-" +
        i * 1.8 +
        "s;animation-duration:" +
        (8 + (i % 6)) +
        's"></i>',
    ).join("") +
    "</div>"
  );
}
function launch() {
  slot = "";
  player = null;
  app.innerHTML =
    '<section class="launch"><div class="art"></div>' +
    effects() +
    '<div class="gear">' +
    gear +
    '</div><div class="panel">' +
    brand +
    "<h1>歡迎來到冒險村</h1>" +
    btn("main", "開始冒險", "compass", "pill green") +
    btn("guest", "遊客體驗", "sprout", "pill gold") +
    btn("load", "匯入存檔", "folder-up") +
    "<small>免註冊，和芽芽一起出發！</small></div></section>";
}
function select(key, arr, p) {
  return (
    '<select name="' +
    key +
    '">' +
    arr
      .map(
        (v) =>
          "<option " + (p[key] === v ? "selected" : "") + ">" + v + "</option>",
      )
      .join("") +
    "</select>"
  );
}
function num(n, label, max, value = "", step = 1, required = false) {
  return (
    "<label>" +
    label +
    '<input type="number" inputmode="decimal" name="' +
    n +
    '" min="' +
    (required ? step : 0) +
    '" step="' +
    step +
    '" max="' +
    max +
    '" value="' +
    esc(value) +
    '" ' +
    (required ? "required" : "") +
    "></label>"
  );
}
function profile(newSlot = "") {
  const p = newSlot ? fresh() : player;
  modal(
    newSlot ? "和芽芽初次見面" : "冒險者資料",
    '<div class="row"><i class="sprite spr"></i><p>我是芽芽！資料都可以跳過，之後點左上角的頭像就能補填。</p></div><form id="profile" data-slot="' +
      newSlot +
      '"><label>暱稱<input name="name" placeholder="冒險者" maxlength="16" value="' +
      (newSlot ? "" : esc(p.name)) +
      '"></label><div class="tiles"><label>初始職業' +
      select("role", roles, p) +
      "</label><label>健身目標" +
      select("goal", goals, p) +
      "</label>" +
      num("height", "身高（cm）", 300, p.height, 0.1) +
      num("weight", "體重（kg）", 999, p.weight, 0.1) +
      "</div><small>" +
      warn() +
      ' 職業外觀於後續版本開放。</small><div class="actions">' +
      (newSlot ? btn("skip:" + newSlot, "略過設定") : "") +
      '<button class="pill green">' +
      (newSlot ? "進入冒險村" : "儲存資料") +
      "</button></div></form>",
  );
}
function enter(s, p, isNew = false) {
  closeBox();
  slot = s;
  player = p;
  day = dateKey();
  draw();
  save();
  if (isNew) guide();
}
function guide() {
  modal(
    "芽芽帶你逛逛",
    '<div class="row"><i class="sprite spr"></i><p>' +
      esc(player.name) +
      "，歡迎來到 FitMate！點擊建築就能使用功能，不需要移動角色。</p></div><p>🍱 點料理小屋記下第一餐。<br>💧 點精靈泉水新增飲水量。<br>📊 點上方「健康管理」看今天的紀錄。</p><small>" +
      warn() +
      '</small><div class="actions">' +
      btn("close", "知道了", "check", "green") +
      btn("all", "全部地點", "layout-grid") +
      "</div>",
  );
}
const data = () => player.days[day] || [];
const sum = (k) =>
  Math.round(data().reduce((s, x) => s + (x[k] || 0), 0) * 10) / 10;
const tasks = () =>
  Object.keys(labels).filter((k) => data().some((x) => x.type === k)).length;
function draw() {
  document.body.classList.toggle("still", player.still);
  const village = player.view === "village";
  app.innerHTML =
    "<header>" +
    brand +
    btn("profile", '<i class="face"></i>Lv.1', "", "level", "個人資料") +
    '<div class="tabs">' +
    btn("village", "冒險村", "house", "tab " + (village ? "active" : "")) +
    btn(
      "health",
      "健康管理",
      "heart-pulse",
      "tab " + (!village ? "active" : ""),
    ) +
    '</div><div class="wallet"><span class="chip" title="金幣">🪙 0</span><span class="chip" title="星鑽">💎 0</span><span class="chip" title="友情點數">🩷 0</span>' +
    gear +
    "</div></header>" +
    (village ? map() : dashboard());
}
function map() {
  return (
    '<section class="map">' +
    effects() +
    places
      .slice(0, 5)
      .map(([a, t, i], j) => btn(a, t, i, "loc l" + j))
      .join("") +
    '<div class="cast">' +
    btn("profile", "", "", "sprite", "冒險者資料") +
    btn("guide", "", "", "sprite spr", "芽芽引導") +
    '</div><nav class="dock">' +
    btn("all", "全部地點", "layout-grid", "") +
    btn("tasks", "任務", "scroll-text", "") +
    btn("photo", "拍照記錄", "camera", "green") +
    btn("ai", "AI 夥伴", "sprout", "") +
    btn("bag", "背包", "backpack", "") +
    "</nav></section>"
  );
}
function pct(k) {
  return player.targets?.[k]
    ? Math.min(100, (100 * sum(k)) / player.targets[k]) + "%"
    : "0%";
}
function dashboard() {
  const foods = [
    ["蛋白質", "protein", "🍗", "#82c431"],
    ["碳水", "carbs", "🍚", "#ffad32"],
    ["脂肪", "fat", "🥑", "#fc886a"],
  ];
  return (
    '<section class="home"><nav class="side">' +
    [
      ["tree", "總覽", "house"],
      ["meal", "飲食", "utensils"],
      ["sport", "訓練", "dumbbell"],
      ["ai", "AI 夥伴", "sprout"],
      ["profile", "個人", "user-round"],
    ]
      .map((x) => btn(...x, ""))
      .join("") +
    '</nav><div><div class="banner"><h2>今天好，' +
    esc(player.name) +
    "</h2>" +
    btn("tasks", "今日紀錄　" + tasks() + " / 4") +
    '<i class="sprite"></i><i class="sprite spr"></i></div><div class="metrics"><div class="card ring"><button class="donut" style="padding:0;--fill:' +
    pct("kcal") +
    '" data-a="targets"><div>' +
    icon("flame") +
    "熱量<strong>" +
    sum("kcal").toLocaleString() +
    "</strong>kcal</div></button>" +
    btn("photo", "拍照記錄", "camera", "green pill") +
    '</div><div class="card food">' +
    foods
      .map(([n, k, emoji, c]) =>
        btn(
          "targets",
          "<b>" +
            emoji +
            "</b><span>" +
            n +
            "<strong>" +
            sum(k) +
            ' g</strong></span><span class="track"><i style="--color:' +
            c +
            ";width:" +
            pct(k) +
            '"></i></span>',
          "",
          "",
        ),
      )
      .join("") +
    '</div></div><div class="stats">' +
    [
      ["water", "💧", "飲水", "ml"],
      ["sleep", "🌙", "睡眠", "h"],
      ["sport", "🏋️", "今日訓練", "min"],
    ]
      .map(([k, e, t, u]) =>
        btn(
          k,
          "<b>" +
            e +
            "</b><span>" +
            t +
            "<strong>" +
            sum(k) +
            " " +
            u +
            "</strong></span>" +
            icon("plus"),
          "",
          "card",
        ),
      )
      .join("") +
    '</div><div class="hint">點營養數值可設定每日目標，未設定時進度條留白。</div><div class="actions">' +
    btn("history", "紀錄明細", "history") +
    btn("targets", "設定目標", "pencil") +
    "</div></div></section>"
  );
}
// Local manual log. Photo previews use temporary blob URLs only.
function record(k, photo = false) {
  const food = k === "meal",
    title = places.find((p) => p[0] === k)[1];
  const items = food
    ? '<label>餐點名稱<input name="title" required maxlength="60" placeholder="例如 雞肉便當"></label><div class="tiles">' +
      nutrition() +
      "</div>"
    : k === "sport"
      ? '<label>運動名稱<input name="title" maxlength="60" required placeholder="例如 快走"></label>' +
        num(k, "本次運動（分鐘）", 1440, "", 1, true)
      : k === "sleep"
        ? num(k, "今天累計睡眠（小時，取代今日舊值）", 24, "", 0.1, true)
        : num(k, "新增飲水量（ml）", 5000, 250, 1, true);
  modal(
    photo ? "拍照記錄" : title,
    '<form id="record" data-type="' +
      k +
      '">' +
      (food
        ? '<label>餐點照片（選填）<input id="pic" type="file" accept="image/*"></label><img id="preview" hidden><small>照片只供本次預覽，不會儲存或上傳。V0.1 請手動填寫營養資訊，留空欄位不計入加總。</small>'
        : "") +
      items +
      '<button class="green pill">儲存今日紀錄</button></form><div class="actions">' +
      btn("history", "查看紀錄", "history") +
      "</div>",
  );
  if (food)
    $("#pic").onchange = (e) => {
      const f = e.target.files[0];
      if (photoUrl) URL.revokeObjectURL(photoUrl);
      $("#preview").hidden = !f;
      if (f) $("#preview").src = photoUrl = URL.createObjectURL(f);
    };
}
function nutrition(t = {}) {
  return [
    ["kcal", "熱量 kcal"],
    ["protein", "蛋白質 g"],
    ["carbs", "碳水 g"],
    ["fat", "脂肪 g"],
  ]
    .map(([k, n]) => num(k, n, 50000, t[k] || "", 0.1))
    .join("");
}
function detail(d = day) {
  let entries = player.days[d] || [];
  modal(
    "紀錄明細",
    '<label>查看日期<input id="day" type="date" max="' +
      day +
      '" value="' +
      d +
      '"></label>' +
      (entries.length
        ? entries
            .map(
              (r, i) =>
                '<div class="row log"><span>' +
                esc(r.title || labels[r.type]) +
                "<br><small>" +
                esc(
                  r.type === "meal"
                    ? [
                        r.kcal + " kcal",
                        "蛋白質 " + r.protein + " g",
                        "碳水 " + r.carbs + " g",
                        "脂肪 " + r.fat + " g",
                      ]
                        .filter((t) => !t.includes("undefined"))
                        .join(" · ") || "僅記餐點"
                    : r[r.type] +
                        { water: " ml", sport: " 分鐘", sleep: " 小時" }[
                          r.type
                        ],
                ) +
                "</small></span>" +
                btn("del:" + d + ":" + i, "", "trash-2", "round", "刪除紀錄") +
                "</div>",
            )
            .join("")
        : "<p>這一天還沒有紀錄。</p>") +
      '<div class="actions">' +
      btn("health", "回到健康管理", "heart-pulse", "green") +
      "</div>",
  );
  $("#day").onchange = (e) => {
    if (e.target.value && e.target.validity.valid) detail(e.target.value);
  };
}
function pending(title, txt) {
  modal(
    title,
    '<span class="tag">後續版本開放</span><p>' +
      txt +
      "</p>" +
      btn("all", "探索其他地點", "layout-grid"),
  );
}
function settings() {
  modal(
    "設定與存檔",
    "<p>FitMate　V0.1　" +
      (player ? (slot === "main" ? "本機玩家" : "遊客") : "") +
      "</p><small>" +
      warn() +
      ' 匯出的 JSON 含個人紀錄，請妥善保管。</small><div class="list">' +
      (player
        ? '<label><input id="motion" type="checkbox" ' +
          (player.still ? "checked" : "") +
          "> 減少動畫</label>" +
          btn("profile", "編輯個人資料", "pencil") +
          btn("export", "匯出存檔", "download") +
          btn("guide", "芽芽引導", "sprout")
        : "") +
      btn("load", "匯入存檔", "folder-up") +
      (player ? btn("logout", "儲存並返回登入頁", "log-out", "green") : "") +
      "</div>",
  );
  if (player)
    $("#motion").onchange = (e) => {
      player.still = e.target.checked;
      draw();
      save();
    };
}
// Rebuild a save from allowed fields only before replacing either slot.
function clean(p) {
  const valid = (cond) => {
    if (!cond) throw Error("invalid");
  };
  valid(
    p?.version === 1 &&
      typeof p.name === "string" &&
      p.name.length <= 16 &&
      roles.includes(p.role) &&
      goals.includes(p.goal) &&
      ["health", "village"].includes(p.view),
  );
  const out = fresh();
  for (const k of ["name", "role", "goal", "view"]) out[k] = p[k];
  out.still = p.still === true;
  for (const k of ["height", "weight"]) {
    valid(p[k] === "" || (Number.isFinite(p[k]) && p[k] >= 0 && p[k] <= 999));
    out[k] = p[k];
  }
  const numbers = (x, ks) => {
    let o = {};
    for (const k of ks)
      if (k in x) {
        valid(Number.isFinite(x[k]) && x[k] >= 0 && x[k] <= 50000);
        o[k] = x[k];
      }
    return o;
  };
  const foodKeys = ["kcal", "protein", "carbs", "fat"];
  if (p.targets) out.targets = numbers(p.targets, foodKeys);
  valid(p.days && typeof p.days === "object" && !Array.isArray(p.days));
  for (let [d, list] of Object.entries(p.days)) {
    valid(/^\d{4}-\d{2}-\d{2}$/.test(d) && Array.isArray(list));
    out.days[d] = list.map((x) => {
      valid(
        Object.hasOwn(labels, x.type) &&
          typeof x.type === "string" &&
          typeof x.title === "string" &&
          x.title.length <= 60,
      );
      const r = {
        type: x.type,
        title: x.title,
        ...numbers(x, x.type === "meal" ? foodKeys : [x.type]),
      };
      valid(r.type === "meal" || r[r.type] > 0);
      return r;
    });
  }
  return out;
}
let pendingImport;
$("#load").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    if (file.size > 8e6) throw Error();
    pendingImport = clean(JSON.parse(await file.text()));
    modal(
      "確認還原存檔",
      "<p>玩家「" +
        esc(pendingImport.name) +
        "」共有 " +
        Object.keys(pendingImport.days).length +
        ' 天紀錄。選擇後會覆蓋該欄位的舊進度。</p><div class="list">' +
        btn("restore:main", "覆蓋本機玩家") +
        btn("restore:guest", "覆蓋遊客") +
        btn("close", "取消") +
        "</div>",
    );
  } catch {
    modal(
      "無法匯入",
      "<p>請選擇 FitMate V0.1 匯出的 JSON 存檔（上限 8 MB）。原有進度未變動。</p>",
    );
  }
};
document.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target,
    v = Object.fromEntries(new FormData(f));
  if (f.id === "profile") {
    const p = f.dataset.slot ? fresh() : player;
    Object.assign(p, {
      name: v.name.trim() || "冒險者",
      height: v.height === "" ? "" : +v.height,
      weight: v.weight === "" ? "" : +v.weight,
      role: v.role,
      goal: v.goal,
    });
    enter(f.dataset.slot || slot, p, !!f.dataset.slot);
    return;
  }
  if (f.id === "record") {
    const type = f.dataset.type,
      item = { type, title: (v.title || "").trim() };
    if ((type === "sport" || type === "meal") && !item.title) {
      f.elements.title.value = "";
      f.reportValidity();
      return;
    }
    for (const k of [
      "kcal",
      "protein",
      "carbs",
      "fat",
      "water",
      "sport",
      "sleep",
    ])
      if (v[k]) item[k] = +v[k];
    day = dateKey();
    player.days[day] = data()
      .filter((x) => type !== "sleep" || x.type !== "sleep")
      .concat(item);
  }
  if (f.id === "targets")
    player.targets = Object.fromEntries(
      Object.entries(v)
        .filter(([k, x]) => +x > 0)
        .map(([k, x]) => [k, +x]),
    );
  closeBox();
  draw();
  save();
  toast(f.id === "targets" ? "已更新每日目標" : "已儲存今日紀錄");
});
// All routes are triggered by buttons, never by character movement.
async function action(id) {
  const [a, s, n] = id.split(":");
  if (a === "close") return closeBox();
  if (a === "settings") return settings();
  if (a === "load") return $("#load").click();
  if (a === "restore") return enter(s, pendingImport);
  if (a === "main" || a === "guest") {
    let pending;
    if (mode === "idb") {
      try {
        pending = JSON.parse(localStorage.getItem("pending_v1_" + a));
      } catch {}
    }
    const p = pending || (await storage(a));
    if (p) return enter(a, clean(p));
    if (a === "guest") return enter(a, fresh(), true);
    return profile(a);
  }
  if (a === "skip") return enter(s, fresh(), true);
  if (!player) return;
  if (a === "export") {
    const link = document.createElement("a"),
      url = URL.createObjectURL(
        new Blob([JSON.stringify(player)], { type: "application/json" }),
      );
    link.href = url;
    link.download = "FitMate-" + slot + "-" + day + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return;
  }
  if (a === "logout") {
    closeBox();
    launch();
    return;
  }
  if (a === "guide") return guide();
  if (a === "profile") return profile();
  if (a === "health" || a === "village") {
    closeBox();
    player.view = a;
    save();
    draw();
    window.scrollTo(0, 0);
    return;
  }
  if (a === "all")
    return modal(
      "冒險村・全部地點",
      '<div class="tiles">' +
        places.map(([k, t, i]) => btn(k, t, i, "")).join("") +
        "</div><p><small>V0.1 開放日常紀錄、個人資料與本機存檔。其他地點可預覽後續功能。</small></p>",
    );
  if (a === "photo") return record("meal", true);
  if (Object.hasOwn(labels, a)) return record(a);
  if (a === "targets")
    return modal(
      "每日營養目標",
      '<p>自行填寫想追蹤的每日數值，留空即可關閉該項進度條。</p><form id="targets"><div class="tiles">' +
        nutrition(player.targets) +
        '</div><button class="green">儲存目標</button></form>',
    );
  if (a === "history") return detail();
  if (a === "del")
    return modal(
      "刪除這筆紀錄？",
      '<p>刪除後無法復原。</p><div class="actions">' +
        btn("cancel:" + s, "保留") +
        btn("remove:" + s + ":" + n, "確認刪除", "trash-2", "green") +
        "</div>",
    );
  if (a === "cancel") return detail(s);
  if (a === "remove") {
    player.days[s].splice(+n, 1);
    if (!player.days[s].length) delete player.days[s];
    save();
    draw();
    return detail(s);
  }
  if (a === "tasks")
    return modal(
      "今天的生活紀錄",
      "<p>已記錄 " +
        tasks() +
        ' / 4 項，按下項目即可新增。</p><div class="list">' +
        Object.entries(labels)
          .map(([k, l]) =>
            btn(
              k,
              l,
              data().some((x) => x.type === k) ? "badge-check" : "plus",
            ),
          )
          .join("") +
        "</div><p><small>遊戲獎勵與 AI 任務將於後續版本開放。</small></p>",
    );
  if (a === "tree")
    return modal(
      "生命之樹",
      "<p>今日熱量 " +
        sum("kcal") +
        " kcal，飲水 " +
        sum("water") +
        ' ml。</p><div class="list">' +
        btn("health", "健康管理", "heart-pulse", "green") +
        btn("history", "紀錄明細", "history") +
        btn("targets", "每日營養目標", "pencil") +
        "</div>",
    );
  if (a === "house")
    return modal(
      "個人小屋",
      "<p>" +
        esc(player.name) +
        "　Lv.1　" +
        player.role +
        "</p><p>健身目標　" +
        player.goal +
        '</p><div class="actions">' +
        btn("profile", "個人資料", "pencil") +
        btn("settings", "設定與存檔", "settings") +
        "</div><p><small>換裝與家具將於後續版本開放。</small></p>",
    );
  if (a === "pet" || a === "ai")
    return modal(
      a === "pet" ? "夥伴之家" : "AI 夥伴",
      '<div class="row"><i class="sprite spr"></i><p>我是芽芽，喜歡陪你一起探索！<br><small>幼年期 · Lv.1</small></p></div><p>目前提供固定的新手引導。寵物養成與 Gemini 聊天將於後續版本開放。</p>' +
        btn("guide", "看看新手引導", "sprout", "green"),
    );
  const next = {
    friends: ["冒險公會", "好友邀請、動態牆及排行榜。"],
    book: ["智慧圖書館", "健身動作教學與 AI 分析報告。"],
    shop: ["神秘商店", "服裝、家具與寵物配件。"],
    bag: ["背包", "收藏裝備及查看道具。"],
  };
  if (next[a]) pending(...next[a]);
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  if (b)
    action(b.dataset.a).catch(() =>
      modal("讀取失敗", "請確認瀏覽器允許本機儲存，或匯入備份。"),
    );
});
function rollover() {
  if (player && day !== dateKey()) {
    day = dateKey();
    draw();
  }
}
setInterval(rollover, 30000);
window.addEventListener("focus", rollover);
(async () => {
  try {
    await openDB();
  } catch {
    try {
      localStorage.setItem("FM_check", "1");
      mode = "local";
    } catch {
      mode = "memory";
    }
  }
  launch();
  if (mode === "memory") toast(warn());
})();
