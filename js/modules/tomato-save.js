/* =========================================================
   tomato-save.js – Lưu / khôi phục tiến trình "Vườn ảo"
   Chỉ dùng đúng khóa riêng agriacademy.vuon-ao.v1, không đụng
   tới các khóa khác của AgriAcademy. Có kiểm tra dữ liệu trước
   khi khôi phục (phiên bản, phạm vi số, cấu trúc lồng nhau).
   ========================================================= */
(function () {
  "use strict";

  var VA = window.VuonAo = window.VuonAo || {};
  var KEY = VA.SAVE_KEY || "agriacademy.vuon-ao.v1";
  var WRAP_VERSION = 1;
  var HISTORY_MAX = 10;

  function storage() {
    try {
      var s = window.localStorage;
      if (!s) return null;
      var probe = KEY + ".probe";
      s.setItem(probe, "1");
      s.removeItem(probe);
      return s;
    } catch (e) { return null; }
  }

  function isNum(v) { return typeof v === "number" && isFinite(v); }
  function isObj(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
  function isStr(v) { return typeof v === "string"; }
  function clampNum(v, lo, hi, fallback) {
    if (!isNum(v)) return fallback;
    return Math.max(lo, Math.min(hi, v));
  }
  function clampInt(v, lo, hi, fallback) {
    if (!isNum(v)) return fallback;
    return Math.max(lo, Math.min(hi, Math.round(v)));
  }
  function isNonNegInt(v) { return isNum(v) && v >= 0 && Math.round(v) === v; }

  /* ---------- Kiểm tra & làm sạch state trước khi khôi phục ---------- */

  function validateState(raw) {
    try {
      if (!isObj(raw)) return null;
      if (raw.v !== VA.VERSION) return null;
      if (raw.status !== "active" && raw.status !== "ended") return null;
      if (!VA.SOILS[raw.soilType]) return null;
      if (!isNum(raw.rng) || !isNum(raw.seed)) return null;
      if (!isNonNegInt(raw.day) || raw.day < 1 || raw.day > VA.MAX_DAY) return null;
      if (!VA.PHASES[raw.phase] || raw.phase < 0 || raw.phase > 5) return null;

      var objects = ["soil", "inventory", "spent", "flags", "daily", "effects",
        "hidden", "plant", "issues", "events", "market"];
      for (var i = 0; i < objects.length; i++) {
        if (!isObj(raw[objects[i]])) return null;
      }
      if (!Array.isArray(raw.weather) || !Array.isArray(raw.decisions) || !Array.isArray(raw.log)) return null;
      if (!Array.isArray(raw.weather) || raw.weather.length !== VA.MAX_DAY) return null;
      for (var w = 0; w < raw.weather.length; w++) {
        var wd = raw.weather[w];
        if (!isObj(wd) || !VA.WEATHER[wd.type] || !isNum(wd.temp) || !isNum(wd.light) || !isNum(wd.rain)) return null;
      }
      if (!Array.isArray(raw.decisions) || !Array.isArray(raw.log)) return null;
      if (!isObj(raw.events) || !Array.isArray(raw.events.history) || !isObj(raw.events.seen)) return null;
      if (raw.events.pending !== null) {
        if (!isObj(raw.events.pending) || !VA.getEvent(raw.events.pending.id)) return null;
      }
      if (!isNum(raw.growth) || raw.growth < 0) return null;
      if (!isNum(raw.health)) return null;
      if (!isNum(raw.money)) return null;

      var s = raw;
      s.practice = Array.from({length:6}, (_,i) => Array.isArray(raw.practice) && raw.practice[i] === true);
      s.lastCare = isNum(raw.lastCare) ? raw.lastCare : -99;
      // Chuẩn hóa các trường số về phạm vi hợp lệ (chống dữ liệu bị sửa tay)
      s.health = clampNum(s.health, 0, 100, 100);
      s.money = clampNum(s.money, 0, 10000000, 0);
      s.growth = clampNum(s.growth, 0, 999, 0);
      s.soil = s.soil || {};
      s.soil.moisture = clampNum(s.soil.moisture, 0, 100, 50);
      s.soil.nutrients = clampNum(s.soil.nutrients, 0, 100, 50);
      s.soil.ph = clampNum(s.soil.ph, 3, 9, 6.5);
      s.soil.organicMatter = clampNum(s.soil.organicMatter, 0, 100, 40);

      var soilDef = VA.SOILS[s.soilType];
      s.soil.moisture = clampNum(s.soil.moisture, 0, 100, soilDef.moisture);
      s.inventory = s.inventory || {};
      ["water", "organic", "npk", "pesticide", "mulch"].forEach(function (k) {
        s.inventory[k] = clampNum(s.inventory[k], 0, 5000, 0);
      });
      s.inventory.water = clampNum(s.inventory.water, 0, VA.WATER_CAP, 0);

      s.spent = s.spent || {};
      ["seed", "soil", "supplies", "actions", "events"].forEach(function (k) {
        s.spent[k] = clampNum(s.spent[k], 0, 10000000, 0);
      });
      var sum = s.spent.seed + s.spent.soil + s.spent.supplies + s.spent.actions + s.spent.events;
      if (!isNum(s.spent.total) || Math.abs(s.spent.total - sum) > 1) s.spent.total = sum;

      s.flags = s.flags || {};
      ["drain", "trellis", "pumpBroken", "mulchUsed"].forEach(function (k) {
        s.flags[k] = s.flags[k] === true;
      });
      ["limeCount", "organicCount", "npkCount", "shadeCount", "sprays", "residue", "waterCount", "inspectCount"].forEach(function (k) {
        s.flags[k] = clampInt(s.flags[k], 0, 9999, 0);
      });

      s.daily = s.daily || {};
      s.daily.watered = clampInt(s.daily.watered, 0, VA.LIMITS.waterPerDay, 0);
      ["lastOrganicDay", "lastNpkDay", "lastSprayDay", "lastInspectPlantDay", "lastInspectSoilDay", "lastLimeDay"].forEach(function (k) {
        s.daily[k] = isNum(s.daily[k]) ? s.daily[k] : -99;
      });

      s.effects = s.effects || {};
      ["slowReleaseRate", "slowReleaseDays", "mulchDays", "shadeDays", "heatToleranceDays", "droughtAdaptDays", "rainCoverDays"].forEach(function (k) {
        s.effects[k] = clampNum(s.effects[k], 0, 30, 0);
      });

      s.hidden = s.hidden || {};
      s.hidden.pest = clampNum(s.hidden.pest, 0, 100, 0);
      s.hidden.disease = clampNum(s.hidden.disease, 0, 100, 0);
      ["inspectedDay", "soilInspectedDay"].forEach(function (k) {
        s.hidden[k] = isNum(s.hidden[k]) ? s.hidden[k] : -99;
      });
      s.hidden.earlyDetectUntil = clampInt(s.hidden.earlyDetectUntil, 0, VA.MAX_DAY, 0);

      s.plant = s.plant || {};
      s.plant.ripeness = clampNum(s.plant.ripeness, 0, 100, 0);
      s.plant.fruitDamage = clampNum(s.plant.fruitDamage, 0, 0.85, 0);
      s.plant.fruitCount = clampInt(s.plant.fruitCount, 0, 500, 0);
      s.plant.fruitSetRate = clampNum(s.plant.fruitSetRate, 0, 1, 0);
      ["consecutiveDry", "consecutiveWet", "overripeDays", "flowerBadDays", "flowerDays", "daysCount"].forEach(function (k) {
        s.plant[k] = clampInt(s.plant[k], 0, 9999, 0);
      });
      s.plant.healthSum = clampNum(s.plant.healthSum, 0, 99999, 0);

      s.market.mult = clampNum(s.market.mult, 0.3, 3, 1);

      s.issues = s.issues || {};
      Object.keys(VA.ISSUE_LABELS).forEach(function (k) {
        var it = s.issues[k];
        if (!isObj(it)) it = s.issues[k] = { days: 0, first: 0, last: 0, impact: 0 };
        it.days = clampInt(it.days, 0, 9999, 0);
        it.first = clampInt(it.first, 0, VA.MAX_DAY, 0);
        it.last = clampInt(it.last, 0, VA.MAX_DAY, 0);
        it.impact = clampNum(it.impact, 0, 100000, 0);
      });

      if (!isObj(s.events.seen)) s.events.seen = {};
      if (s.events.pending && (!isNonNegInt(s.events.pending.day) || s.events.pending.day < 1 || s.events.pending.day > VA.MAX_DAY)) {
        s.events.pending = null;
      }

      s.decisions = s.decisions.filter(function (d) { return isObj(d) && isStr(d.text); }).slice(-220);
      s.log = s.log.filter(function (l) { return isObj(l) && isStr(l.text); }).slice(-140);
      s.events.history = s.events.history.filter(function (h) { return isObj(h) && isStr(h.title); }).slice(-80);

      if (s.status === "ended") {
        if (!isObj(s.result) || typeof s.result.profit !== "number" || typeof s.result.revenue !== "number") return null;
      }
      return s;
    } catch (e) {
      return null;
    }
  }

  /* ---------- Khung dữ liệu lưu ---------- */

  function emptyWrap() {
    return {
      v: WRAP_VERSION,
      current: null,
      history: [],
      achievements: {},
      stats: { seasons: 0, harvests: 0, bestProfit: 0, totalProfit: 0, totalYield: 0 }
    };
  }

  function normalizeWrap(raw) {
    var base = emptyWrap();
    if (!isObj(raw)) return base;
    if (Array.isArray(raw.history)) {
      base.history = raw.history.filter(function (h) {
        return isObj(h) && isStr(h.endedAt) && isNum(h.profit) && isNum(h.revenue);
      }).slice(0, HISTORY_MAX);
    }
    if (isObj(raw.achievements)) {
      Object.keys(raw.achievements).forEach(function (id) {
        if (isStr(raw.achievements[id])) base.achievements[id] = raw.achievements[id];
      });
    }
    if (isObj(raw.stats)) {
      ["seasons", "harvests"].forEach(function (k) { base.stats[k] = clampInt(raw.stats[k], 0, 100000, 0); });
      ["bestProfit", "totalProfit", "totalYield"].forEach(function (k) { base.stats[k] = isNum(raw.stats[k]) ? raw.stats[k] : 0; });
    }
    if (isObj(raw.current)) {
      var st = validateState(raw.current);
      if (st) base.current = st;
    }
    return base;
  }

  function read() {
    var st = storage();
    if (!st) return emptyWrap();
    try {
      var raw = st.getItem(KEY);
      if (!raw) return emptyWrap();
      return normalizeWrap(JSON.parse(raw));
    } catch (e) {
      return emptyWrap();
    }
  }

  function write(wrap) {
    var st = storage();
    if (!st) return false;
    try {
      st.setItem(KEY, JSON.stringify(wrap));
      return true;
    } catch (e) { return false; }
  }

  /* ---------- API công khai ---------- */

  function loadCurrent() {
    var w = read();
    return w.current ? validateState(w.current) : null;
  }

  function saveCurrent(state) {
    if (!state) return false;
    var w = read();
    w.current = state;
    return write(w);
  }

  function clearCurrent() {
    var w = read();
    w.current = null;
    return write(w);
  }

  function recordResult(state, result) {
    if (!state || !result) return null;
    if (result.recorded) return result;
    var w = read();
    var now = new Date().toISOString();
    var soil = VA.SOILS[state.soilType] || { name: state.soilType };
    var summary = {
      id: "s" + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36),
      endedAt: now,
      soilType: state.soilType,
      soilName: soil.name,
      day: result.harvestDay,
      harvested: !!result.harvested,
      success: !!result.success,
      reason: result.reason,
      yieldKg: result.yieldKg,
      gradeA: result.gradeA,
      qualityScore: result.qualityScore,
      pricePerKg: result.pricePerKg,
      revenue: result.revenue,
      costsTotal: result.costs ? result.costs.total : 0,
      profit: result.profit,
      ripeness: result.ripeness,
      greenSale: !!result.greenSale,
      achievementIds: Array.isArray(result.achievementIds) ? result.achievementIds.slice() : []
    };
    w.history.unshift(summary);
    if (w.history.length > HISTORY_MAX) w.history.length = HISTORY_MAX;
    (summary.achievementIds || []).forEach(function (id) {
      if (!w.achievements[id]) w.achievements[id] = now;
    });
    w.stats.seasons += 1;
    if (summary.harvested) w.stats.harvests += 1;
    w.stats.totalProfit += summary.profit || 0;
    w.stats.totalYield += summary.yieldKg || 0;
    if ((summary.profit || 0) > w.stats.bestProfit) w.stats.bestProfit = summary.profit;
    result.recorded = true;
    w.current = state;
    if (!write(w)) {
      result.recorded = false;
      return null;
    }
    return summary;
  }

  function getHistory() { return read().history; }
  function getAchievements() { return read().achievements; }
  function getStats() { return read().stats; }

  function resetAll() {
    try {
      var st = storage();
      if (st) st.removeItem(KEY);
      return true;
    } catch (e) { return false; }
  }

  VA.Save = {
    KEY: KEY,
    loadCurrent: loadCurrent,
    saveCurrent: saveCurrent,
    clearCurrent: clearCurrent,
    recordResult: recordResult,
    validateState: validateState,
    getHistory: getHistory,
    getAchievements: getAchievements,
    getStats: getStats,
    resetAll: resetAll
  };
})();
