"use strict";
// V0.5 健身及姿勢辨識：依目標輪替的課表、引導式訓練、動作圖書館，
// 以及用 MediaPipe 在瀏覽器內計數深蹲與開合跳（影像不會離開裝置）。
const MOVES = {
  squat: { name: "深蹲", part: "大腿、臀部", pose: true, steps: ["雙腳與肩同寬，腳尖微微朝外", "臀部向後坐，像要坐上椅子", "大腿蹲到約與地面平行", "腳跟踩穩，站起時夾緊臀部"], tip: "膝蓋與腳尖同方向，不要內夾。" },
  jack: { name: "開合跳", part: "全身有氧", pose: true, steps: ["雙腳併攏，雙手放身側", "跳開雙腳，同時雙手往頭上拍", "再跳回併攏、手放下", "保持穩定節奏呼吸"], tip: "膝蓋有負擔時，可改成左右踏步。" },
  pushup: { name: "伏地挺身", part: "胸、手臂", steps: ["雙手略寬於肩，身體成一直線", "手肘約 45 度彎曲下降", "胸口接近地面後推起", "全程收緊腹部"], tip: "太吃力可以先跪姿進行。" },
  lunge: { name: "弓箭步", part: "大腿、臀部", steps: ["站直後一腳往前跨一大步", "兩膝彎曲約 90 度", "前腳跟施力站回原位", "左右腳輪流"], tip: "前膝不要超過腳尖太多，上身保持直立。" },
  bridge: { name: "臀橋", part: "臀部、核心", steps: ["仰躺屈膝，腳跟靠近臀部", "臀部往上推到肩膀到膝蓋成直線", "頂端停 1 秒夾緊臀部", "慢慢放下"], tip: "用臀部發力，不要用腰硬撐。" },
  plank: { name: "平板支撐", part: "核心", steps: ["手肘在肩膀正下方撐地", "腳尖撐地，身體成一直線", "收緊腹部與臀部", "保持正常呼吸"], tip: "不要塌腰或把屁股翹高。" },
  climber: { name: "登山者", part: "核心、有氧", steps: ["從高棒式開始", "右膝往胸口拉", "換左膝，快速交替", "肩膀保持在手腕上方"], tip: "速度放慢也很有效，重點是核心穩定。" },
  stretch: { name: "全身伸展", part: "放鬆", steps: ["雙手往上延伸 10 秒", "左右側彎各 10 秒", "前彎碰腳尖 15 秒", "大腿前側拉伸各 15 秒"], tip: "伸展時不要彈震，感覺緊繃即可。" },
};
// [動作, 組數, 次數或秒數, 是否計時]
const PLANS = {
  增肌: [
    ["下肢力量日", [["squat", 3, 12], ["lunge", 3, 10], ["bridge", 3, 15], ["stretch", 1, 60, 1]]],
    ["上肢力量日", [["pushup", 3, 10], ["plank", 3, 30, 1], ["climber", 2, 30, 1], ["stretch", 1, 60, 1]]],
    ["全身循環日", [["squat", 3, 15], ["pushup", 3, 8], ["bridge", 2, 15], ["plank", 2, 40, 1]]],
  ],
  減脂: [
    ["燃脂有氧日", [["jack", 3, 40, 1], ["climber", 3, 30, 1], ["squat", 3, 15], ["stretch", 1, 60, 1]]],
    ["核心燃燒日", [["plank", 3, 30, 1], ["climber", 3, 30, 1], ["bridge", 3, 15], ["jack", 2, 40, 1]]],
    ["下肢燃脂日", [["squat", 3, 20], ["lunge", 3, 12], ["jack", 3, 30, 1], ["stretch", 1, 60, 1]]],
  ],
  default: [
    ["輕鬆入門日", [["jack", 2, 30, 1], ["squat", 2, 10], ["bridge", 2, 12], ["stretch", 1, 60, 1]]],
    ["核心穩定日", [["plank", 2, 20, 1], ["bridge", 2, 12], ["pushup", 2, 6], ["stretch", 1, 60, 1]]],
    ["活力全身日", [["squat", 2, 12], ["lunge", 2, 8], ["climber", 2, 20, 1], ["stretch", 1, 60, 1]]],
  ],
};
function todayPlan() {
  const list = PLANS[player.goal] || PLANS.default,
    [name, items] = list[Math.floor(new Date(day + "T00:00") / 864e5) % list.length];
  // Rough estimate: 3 s per rep or the hold time, plus 40 s rest between sets.
  const sec = items.reduce((s, [, sets, n, timed]) => s + sets * ((timed ? n : n * 3) + 40), 0);
  return { name, list: items, min: Math.max(5, Math.round(sec / 60)) };
}
const amount = ([, sets, n, timed]) => sets + " 組 × " + n + (timed ? " 秒" : " 下");
function trainHub() {
  const p = todayPlan(),
    week = Array.from({ length: 7 }, (_, i) => daySum(shiftDay(day, i - 6), "sport")).reduce((a, b) => a + b, 0);
  modal(
    "訓練廣場",
    '<div class="row"><i class="sprite"></i><p><b>今日課表：' + p.name + "</b><br><small>約 " + p.min + " 分鐘・依目標「" + esc(player.goal) + "」安排</small></p></div>" +
      '<div class="list plan">' + p.list.map((x) => btn("move:" + x[0], MOVES[x[0]].name + "<small>" + amount(x) + "</small>", "", "")).join("") + "</div>" +
      "<p><small>今天運動 " + sum("sport") + " 分鐘，這 7 天共 " + week + " 分鐘（建議每週 150 分鐘）。</small></p>" +
      '<div class="actions">' + btn("workout", "開始今日課表", "play", "green") + btn("pose", "姿勢辨識", "camera") + "</div>" +
      '<div class="actions">' + btn("manualsport", "手動紀錄運動", "pencil") + btn("book", "動作圖書館", "book-open") + "</div>",
  );
}
function library() {
  modal(
    "智慧圖書館",
    "<p>點選動作看步驟與要領。標示 📷 的動作可以用鏡頭自動計數。</p>" +
      '<div class="tiles">' + Object.entries(MOVES).map(([k, m]) => btn("move:" + k, (m.pose ? "📷 " : "") + m.name + "<small>" + m.part + "</small>", "", "")).join("") + "</div>",
  );
}
function moveInfo(k) {
  const m = MOVES[k];
  if (!m) return library();
  modal(
    m.name,
    '<span class="tag">' + m.part + "</span><ol>" + m.steps.map((s) => "<li>" + s + "</li>").join("") + "</ol>" +
      '<div class="row"><i class="sprite spr"></i><p>' + m.tip + "</p></div>" +
      '<div class="actions">' + (m.pose ? btn("pose:" + k, "鏡頭計數", "camera", "green") : "") + btn("book", "回圖書館", "book-open") + btn("sport", "訓練廣場", "dumbbell") + "</div>",
  );
}
// Guided workout -------------------------------------------------------------
let run = null;
function stopRun() {
  if (run?.timer) clearInterval(run.timer);
  run = null;
}
function workout() {
  stopRun();
  const p = todayPlan();
  run = { p, i: 0, set: 1, start: Date.now(), timer: 0, left: 0 };
  step();
}
function step() {
  if (!run) return;
  clearInterval(run.timer);
  const x = run.p.list[run.i];
  if (!x) return finishRun();
  const [k, sets, n, timed] = x,
    m = MOVES[k];
  run.left = timed ? n : 0;
  modal(
    run.p.name,
    '<div class="now"><small>第 ' + (run.i + 1) + " / " + run.p.list.length + " 個動作・第 " + run.set + " / " + sets + " 組</small><b>" + m.name + "</b>" +
      (timed ? '<div class="timer" id="left">' + n + "</div><small>秒</small>" : '<div class="timer">' + n + "</div><small>下</small>") +
      '</div><span class="track"><i style="--color:#82c431;width:' + (run.i / run.p.list.length) * 100 + '%"></i></span>' +
      '<p><small>要領：' + m.tip + "</small></p>" +
      '<div class="actions">' + btn("next", timed ? "提早完成" : "完成這組", "check", "green") + btn("skipmove", "跳過動作", "chevron-right") + "</div>" +
      '<div class="actions">' + (m.pose ? btn("pose:" + k, "用鏡頭計數", "camera") : "") + btn("endrun", "結束訓練", "x") + "</div>",
  );
  if (timed)
    run.timer = setInterval(() => {
      if (!run) return;
      run.left--;
      const el = $("#left");
      if (el) el.textContent = Math.max(0, run.left);
      if (run.left <= 0) nextSet();
    }, 1000);
}
function nextSet() {
  if (!run) return;
  const sets = run.p.list[run.i][1];
  if (run.set < sets) run.set++;
  else {
    run.i++;
    run.set = 1;
  }
  step();
}
function skipMove() {
  if (!run) return;
  run.i++;
  run.set = 1;
  step();
}
function finishRun() {
  if (!run) return;
  const min = Math.max(1, Math.round((Date.now() - run.start) / 60000)),
    name = run.p.name,
    done = run.i;
  stopRun();
  sportForm(name + (done < todayPlan().list.length ? "（部分）" : ""), min, "完成訓練！確認時間後儲存紀錄。");
}
function sportForm(title, min, note) {
  record("sport");
  const f = $("#record");
  if (!f) return;
  f.elements.title.value = title;
  f.elements.sport.value = min;
  if (note) f.insertAdjacentHTML("afterbegin", '<div class="row"><i class="sprite spr"></i><p>' + note + "</p></div>");
}
// Pose detection --------------------------------------------------------------
const MP = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14",
  MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
let landmarker = null,
  cam = null;
const LINKS = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
function stopPose() {
  if (!cam) return;
  cancelAnimationFrame(cam.raf);
  cam.stream?.getTracks().forEach((t) => t.stop());
  cam = null;
}
function poseView(k = "squat") {
  stopPose();
  if (!MOVES[k]?.pose) k = "squat";
  modal(
    "姿勢辨識",
    '<div class="tabs pose-tabs">' + ["squat", "jack"].map((x) => btn("pose:" + x, MOVES[x].name, "", "pill " + (x === k ? "active" : ""))).join("") + "</div>" +
      '<div class="cam"><video id="vid" playsinline muted></video><canvas id="cv"></canvas><strong id="cnt">0</strong><span id="say">按「開啟鏡頭」開始</span></div>' +
      '<div class="actions">' + btn("camon:" + k, "開啟鏡頭", "camera", "green") + btn("camstop", "結束並記錄", "check") + "</div>" +
      "<small>" + (k === "squat" ? "側身或正面站好，讓全身入鏡。蹲到大腿接近水平再站直，算 1 下。" : "正面站好讓全身入鏡。手舉過頭、雙腳打開，再收回併攏，算 1 下。") +
      " 影像只在這台裝置上分析，不會錄影或上傳。第一次使用需下載約 6 MB 的辨識模型。</small>",
    true,
  );
}
async function loadModel(sayEl) {
  if (landmarker) return landmarker;
  sayEl.textContent = "下載辨識模型中…";
  const vision = await import(MP + "/vision_bundle.mjs"),
    files = await vision.FilesetResolver.forVisionTasks(MP + "/wasm");
  for (const delegate of ["GPU", "CPU"]) {
    try {
      landmarker = await vision.PoseLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODEL, delegate },
        runningMode: "VIDEO",
        numPoses: 1,
      });
      return landmarker;
    } catch (e) {
      if (delegate === "CPU") throw e;
    }
  }
}
function angle(a, b, c) {
  const r = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let d = Math.abs((r * 180) / Math.PI);
  return d > 180 ? 360 - d : d;
}
async function camOn(k) {
  const sayEl = $("#say"),
    vid = $("#vid");
  if (!sayEl || cam) return;
  if (!navigator.mediaDevices?.getUserMedia) {
    sayEl.textContent = "這個瀏覽器無法使用鏡頭，請用 Chrome 或 Edge 以 https 或 localhost 開啟。";
    return;
  }
  cam = { k, n: 0, state: "up", low: 180, start: Date.now(), raf: 0, stream: null, last: -1 };
  const me = cam;
  try {
    me.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 640, height: 480 }, audio: false });
    if (cam !== me) return me.stream.getTracks().forEach((t) => t.stop());
    vid.srcObject = me.stream;
    await vid.play();
    await loadModel(sayEl);
    if (cam !== me) return;
    sayEl.textContent = "準備好了，開始動作吧！";
    loop();
  } catch (e) {
    const denied = e && (e.name === "NotAllowedError" || e.name === "SecurityError");
    stopPose();
    sayEl.textContent = denied ? "沒有取得鏡頭權限，請在網址列允許使用鏡頭。" : "無法啟動姿勢辨識（可能是離線或裝置不支援）。可以改用手動紀錄。";
  }
}
function loop() {
  if (!cam) return;
  const vid = $("#vid"),
    cv = $("#cv");
  if (!vid || !cv) return stopPose();
  cam.raf = requestAnimationFrame(loop);
  if (vid.readyState < 2 || vid.currentTime === cam.last) return;
  cam.last = vid.currentTime;
  const res = landmarker.detectForVideo(vid, performance.now()),
    lm = res.landmarks?.[0];
  cv.width = vid.videoWidth;
  cv.height = vid.videoHeight;
  const g = cv.getContext("2d");
  g.clearRect(0, 0, cv.width, cv.height);
  if (!lm) return say2("找不到人，請站到鏡頭前");
  g.lineWidth = 5;
  g.strokeStyle = "#7dff9b";
  g.fillStyle = "#fff59a";
  for (const [a, b] of LINKS) {
    g.beginPath();
    g.moveTo(lm[a].x * cv.width, lm[a].y * cv.height);
    g.lineTo(lm[b].x * cv.width, lm[b].y * cv.height);
    g.stroke();
  }
  for (const i of [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) {
    g.beginPath();
    g.arc(lm[i].x * cv.width, lm[i].y * cv.height, 6, 0, 7);
    g.fill();
  }
  const vis = (i) => (lm[i].visibility ?? 1) > 0.5;
  if (![23, 24, 25, 26, 27, 28].some(vis)) return say2("請往後退，讓雙腳也入鏡");
  if (cam.k === "squat") squat(lm, vis);
  else jack(lm);
}
function say2(t) {
  const el = $("#say");
  if (el && el.textContent !== t) el.textContent = t;
}
function bump() {
  cam.n++;
  const el = $("#cnt");
  if (el) {
    el.textContent = cam.n;
    el.classList.remove("hit");
    void el.offsetWidth;
    el.classList.add("hit");
  }
}
function squat(lm, vis) {
  // Use whichever leg the camera sees better.
  const L = vis(23) && vis(25) && vis(27),
    R = vis(24) && vis(26) && vis(28),
    ks = [];
  if (L) ks.push(angle(lm[23], lm[25], lm[27]));
  if (R) ks.push(angle(lm[24], lm[26], lm[28]));
  if (!ks.length) return say2("請讓臀部、膝蓋和腳踝入鏡");
  const knee = ks.reduce((a, b) => a + b) / ks.length;
  if (cam.state === "up") {
    if (knee < 140) {
      cam.state = "down";
      cam.low = knee;
    } else say2("膝蓋角度 " + Math.round(knee) + "°，往下蹲");
  }
  if (cam.state === "down") {
    cam.low = Math.min(cam.low, knee);
    if (knee > 160) {
      cam.state = "up";
      if (cam.low < 110) {
        bump();
        say2(pick(["漂亮！", "很好，繼續", "穩定喔", "加油！"]));
      } else say2("再蹲低一點，大腿要接近水平");
    } else say2(cam.low < 110 ? "很好，站起來！" : "繼續往下…");
  }
}
function jack(lm) {
  const sw = Math.abs(lm[11].x - lm[12].x) || 0.1,
    feet = Math.abs(lm[27].x - lm[28].x),
    up = lm[15].y < lm[0].y && lm[16].y < lm[0].y,
    down = lm[15].y > lm[11].y && lm[16].y > lm[12].y;
  if (cam.state === "up" && up && feet > sw * 1.3) {
    cam.state = "open";
    say2("打開！再收回來");
  } else if (cam.state === "open" && down && feet < sw * 1.1) {
    cam.state = "up";
    bump();
    say2(pick(["好節奏！", "繼續跳", "很棒！"]));
  } else if (cam.state === "up" && !up) say2("雙手舉過頭、雙腳跳開");
}
function camStop() {
  const k = cam?.k,
    n = cam?.n || 0,
    min = cam ? Math.max(1, Math.round((Date.now() - cam.start) / 60000)) : 1;
  stopPose();
  if (!k || !n) return toast("還沒有計數到動作，先開啟鏡頭試試看");
  sportForm(MOVES[k].name + " " + n + " 下", min, "姿勢辨識完成，共 " + n + " 下！");
}
