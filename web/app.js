/* MySoulPulse 直播页脚本。
   对外文案只写用户能懂的话；实现细节与红线口径见 README（本注释不含内部信息）。 */
(function () {
  "use strict";

  /* ── 主题状态（顶栏两项=类别主题切换器：virtual 绿 / real 粉紫；head 预脚本已定 data-theme，这里只刷激活态） ── */
  (function () {
    var theme = document.documentElement.getAttribute("data-theme") === "real" ? "real" : "virtual";
    try { sessionStorage.setItem("msp-theme", theme); } catch (e) { /* file:// 受限时仅演示态 */ }
    document.querySelectorAll("[data-theme-set]").forEach(function (link) {
      var on = link.getAttribute("data-theme-set") === theme;
      link.classList.toggle("active", on);
      if (on) link.setAttribute("aria-current", "page"); else link.removeAttribute("aria-current");
    });
  })();

  /* ── 摄像头输入 ─────────────────────────── */
  var cameraBtn = document.getElementById("camera-btn");
  var cameraSelect = document.getElementById("camera-select");
  var cameraNote = document.getElementById("camera-note");
  var preview = document.getElementById("local-preview");
  var stream = null;

  function note(text) { if (cameraNote) cameraNote.textContent = text; }

  function listDevices() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    navigator.mediaDevices.enumerateDevices().then(function (devices) {
      var cams = devices.filter(function (d) { return d.kind === "videoinput"; });
      if (!cams.length) return;
      var keep = cameraSelect.value;
      cameraSelect.innerHTML = "";
      var def = document.createElement("option");
      def.value = "";
      def.textContent = "默认摄像头";
      cameraSelect.appendChild(def);
      cams.forEach(function (c, i) {
        var opt = document.createElement("option");
        opt.value = c.deviceId;
        opt.textContent = c.label || "摄像头 " + (i + 1);
        cameraSelect.appendChild(opt);
      });
      cameraSelect.value = keep;
    }).catch(function () { /* 静默 */ });
  }

  function startCamera(deviceId) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      note("当前浏览器不支持摄像头预览，请更换浏览器后重试。");
      return;
    }
    if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
    var constraints = { audio: false, video: deviceId ? { deviceId: { exact: deviceId } } : true };
    navigator.mediaDevices.getUserMedia(constraints).then(function (s) {
      stream = s;
      preview.srcObject = stream;
      preview.hidden = false;
      var off = document.querySelector(".feed-off");
      if (off) off.style.display = "none";
      note("摄像头已开启。");
      listDevices();
    }).catch(function () {
      note("未获得摄像头权限，请在浏览器设置中允许后重试。");
    });
  }

  if (cameraBtn) cameraBtn.addEventListener("click", function () { startCamera(cameraSelect.value); });
  if (cameraSelect) cameraSelect.addEventListener("change", function () { if (stream) startCamera(cameraSelect.value); });

  /* ── 输出质量三档（选中态） ─────────────────────── */
  var segs = document.querySelectorAll(".segmented .seg");
  segs.forEach(function (seg) {
    seg.addEventListener("click", function () {
      segs.forEach(function (s) { s.classList.remove("active"); s.setAttribute("aria-checked", "false"); });
      seg.classList.add("active");
      seg.setAttribute("aria-checked", "true");
    });
  });

  /* ── 开始推流 ───────────────────────── */
  var startBtn = document.getElementById("start-feed");
  var feedAlert = document.getElementById("feed-alert");
  if (startBtn) startBtn.addEventListener("click", function () {
    if (feedAlert) feedAlert.hidden = false;
  });

  /* 下载区按钮为置灰示意，本脚本不挂任何下载行为。 */
})();
