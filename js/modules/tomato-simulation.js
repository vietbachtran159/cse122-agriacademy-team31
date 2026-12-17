/* =========================================================
   tomato-simulation.js – Bộ mô phỏng "Vườn ảo – Một vụ cà chua"
   Thuần logic (không phụ thuộc DOM). Gồm: thời tiết, vòng đời cây,
   đất – nước – dinh dưỡng, sâu bệnh, hành động, sự kiện, kinh tế,
   truy vết nguyên nhân và thành tựu.
   ========================================================= */
(function () {
  "use strict";

  var VA = window.VuonAo = window.VuonAo || {};
  var U = VA.util;
  var clamp = U.clamp, round1 = U.round1, round2 = U.round2;
  var P = VA.PHASES, L = VA.LIMITS, MAX_DAY = VA.MAX_DAY;

  /* ---------------- Sinh thời tiết xác định từ seed ---------------- */

  var ARCHETYPES = [
    { id: "stable", name: "Mùa nắng ấm ổn định", w: 3, baseTemp: 29, pHeat: 0.05, pRain: 0.11, pCloudy: 0.18, heatSpells: [1, 2], rainSpells: [1, 2] },
    { id: "rainy", name: "Mùa mưa nhiều, ẩm cao", w: 2, baseTemp: 27.5, pHeat: 0.03, pRain: 0.27, pCloudy: 0.24, heatSpells: [0, 1], rainSpells: [2, 3] },
    { id: "dry", name: "Mùa khô nóng, ít mưa", w: 2, baseTemp: 30, pHeat: 0.13, pRain: 0.04, pCloudy: 0.1, heatSpells: [2, 3], rainSpells: [0, 1] },
    { id: "volatile", name: "Mùa biến động", w: 2, baseTemp: 28.5, pHeat: 0.09, pRain: 0.16, pCloudy: 0.18, heatSpells: [1, 3], rainSpells: [1, 3] }
  ];

  function makeRng(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s = (Math.imul(s >>> 0, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function randInt(rng, min, max) {
    return min + Math.floor(rng() * (max - min + 1));
  }

  function buildWeatherDay(type, baseTemp, rng) {
    var temp, light, rain = 0;
    if (type === "sunny") { temp = baseTemp + (rng() * 4 - 2); light = 9 + rng() * 2; }
    else if (type === "partly") { temp = baseTemp - 0.5 + (rng() * 3.4 - 1.7); light = 6 + rng() * 2; }
    else if (type === "cloudy") { temp = baseTemp - 2.4 + (rng() * 3.4 - 1.4); light = 4 + rng() * 2; }
    else if (type === "heat") { temp = 35.5 + rng() * 4; light = 11 + rng(); }
    else if (type === "rain") { temp = baseTemp - 3.6 + (rng() * 2.6 - 1.2); light = 3 + rng() * 2; rain = 12 + rng() * 16; }
    else { type = "heavy"; temp = baseTemp - 4.6 + (rng() * 2.6 - 1.2); light = 1 + rng() * 2; rain = 48 + rng() * 48; }
    return { type: type, temp: round1(temp), light: round1(light), rain: round1(rain) };
  }

  function generateWeather(seed) {
    var rng = makeRng((seed ^ 0x51ed270b) >>> 0);
    var totalW = 0, i;
    for (i = 0; i < ARCHETYPES.length; i++) totalW += ARCHETYPES[i].w;
    var roll = rng() * totalW, arch = ARCHETYPES[0];
    for (i = 0; i < ARCHETYPES.length; i++) {
      roll -= ARCHETYPES[i].w;
      if (roll <= 0) { arch = ARCHETYPES[i]; break; }
    }
    var types = [], base = arch.baseTemp;
    for (i = 0; i < MAX_DAY; i++) {
      var r = rng();
      var t;
      if (r < arch.pHeat) t = "heat";
      else if (r < arch.pHeat + arch.pRain) t = rng() < 0.22 ? "heavy" : "rain";
      else if (r < arch.pHeat + arch.pRain + arch.pCloudy) t = "cloudy";
      else t = rng() < 0.62 ? "sunny" : "partly";
      types.push(t);
    }

    // Đợt nắng nóng
    var heatCount = randInt(rng, arch.heatSpells[0], arch.heatSpells[1]);
    for (i = 0; i < heatCount; i++) {
      var hs = randInt(rng, 6, MAX_DAY - 8), hl = randInt(rng, 2, 4);
      for (var k = 0; k < hl && hs + k < MAX_DAY - 2; k++) types[hs + k] = "heat";
    }
    // Đợt mưa (2–4 ngày, có ít nhất một ngày mưa lớn)
    var rainCount = randInt(rng, arch.rainSpells[0], arch.rainSpells[1]);
    for (i = 0; i < rainCount; i++) {
      var rs = randInt(rng, 4, MAX_DAY - 9), rl = randInt(rng, 2, 4);
      var heavyAt = randInt(rng, 0, rl - 1);
      for (var j = 0; j < rl && rs + j < MAX_DAY - 3; j++) {
        types[rs + j] = (j === heavyAt || rng() < 0.2) ? "heavy" : "rain";
      }
    }
    // 4 ngày đầu luôn nhẹ nhàng để người chơi làm quen
    for (i = 0; i < 4; i++) {
      if (types[i] === "heat" || types[i] === "heavy" || types[i] === "rain") {
        types[i] = rng() < 0.55 ? "sunny" : rng() < 0.7 ? "partly" : "cloudy";
      }
    }

    var out = [];
    for (i = 0; i < MAX_DAY; i++) {
      var wd = buildWeatherDay(types[i], base, rng);
      wd.archetype = arch.id;
      out.push(wd);
    }
    out.archetype = arch.id;
    return out;
  }

  /* ---------------- Khởi tạo vụ mùa ---------------- */

  function makeIssue() { return { days: 0, first: 0, last: 0, impact: 0 }; }

  function makeIssues() {
    var out = {};
    for (var k in VA.ISSUE_LABELS) {
      if (Object.prototype.hasOwnProperty.call(VA.ISSUE_LABELS, k)) out[k] = makeIssue();
    }
    return out;
  }

  function noteIssue(state, key, impact) {
    var it = state.issues[key];
    if (!it) return;
    if (it.days === 0) it.first = state.day;
    it.last = state.day;
    it.days += 1;
    it.impact += Math.max(0, Number(impact) || 0);
  }

  function addResidue(state, amount) {
    amount = amount || 1;
    state.flags.residue += amount;
    var it = state.issues.residue;
    if (it.days === 0) it.first = state.day;
    it.last = state.day;
    it.days += 1;
    it.impact += 12 * amount;
  }

  function createSeason(opts) {
    opts = opts || {};
    var soilDef = VA.SOILS[opts.soilType];
    if (!soilDef) throw new Error("Loại đất không hợp lệ: " + opts.soilType);
    var seed;
    if (opts.seed !== undefined && opts.seed !== null) seed = (Number(opts.seed) >>> 0);
    else seed = ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0);
    if (!seed) seed = 1;
    var weather = generateWeather(seed);
    var weatherArr = weather.slice();
    weatherArr.archetype = weather.archetype;

    var state = {
      v: VA.VERSION,
      seed: seed,
      rng: (seed ^ 0x9e3779b9) >>> 0 || 1,
      day: 1,
      phase: 0,
      growth: 0,
      health: 100,
      soilType: soilDef.id,
      soil: {
        moisture: soilDef.moisture,
        nutrients: soilDef.nutrients,
        ph: soilDef.ph,
        organicMatter: soilDef.organic
      },
      weather: weatherArr,
      archetype: weather.archetype,
      inventory: { water: 80, organic: 1, npk: 1, pesticide: 0, mulch: 0 },
      money: VA.START_MONEY - VA.SEED_COST - soilDef.cost,
      spent: { seed: VA.SEED_COST, soil: soilDef.cost, supplies: 0, actions: 0, events: 0, total: VA.SEED_COST + soilDef.cost },
      flags: {
        drain: false, trellis: false, limeCount: 0, organicCount: 0, npkCount: 0,
        shadeCount: 0, sprays: 0, residue: 0, pumpBroken: false, waterCount: 0, inspectCount: 0, mulchUsed: false
      },
      daily: {
        watered: 0, lastOrganicDay: -99, lastNpkDay: -99, lastSprayDay: -99,
        lastInspectPlantDay: -99, lastInspectSoilDay: -99, lastLimeDay: -99
      },
      effects: { slowReleaseRate: 0, slowReleaseDays: 0, mulchDays: 0, shadeDays: 0, heatToleranceDays: 0, droughtAdaptDays: 0, rainCoverDays: 0 },
      hidden: { pest: 6, disease: 4, inspectedDay: -99, soilInspectedDay: -99, earlyDetectUntil: 0 },
      plant: {
        consecutiveDry: 0, consecutiveWet: 0, fruitCount: 0, fruitSetRate: 0, fruitDamage: 0,
        ripeness: 0, overripeDays: 0, flowerBadDays: 0, flowerDays: 0, daysCount: 0, healthSum: 0
      },
      issues: makeIssues(),
      decisions: [],
      log: [],
      events: { pending: null, history: [], seen: {}, cooldown: {} },
      market: { mult: 1 },
      status: "active",
      result: null
    };

    U.log(state, "Gieo hạt giống cà chua vào " + soilDef.name.toLowerCase() + ". Ngày 1 — bắt đầu vụ mùa!", "success");
    U.decision(state, "Gieo hạt & chọn " + soilDef.name.toLowerCase(), VA.SEED_COST + soilDef.cost, "start");
    beginDay(state);
    return state;
  }

  /* ---------------- Đầu ngày: thời tiết & nước mưa ---------------- */

  function applyDrainage(state) {
    var soilDef = VA.SOILS[state.soilType];
    var soil = state.soil;
    var drainRate = clamp(soilDef.drainage + (state.flags.drain ? 0.35 : 0) + (soil.organicMatter / 100) * 0.08, 0.1, 0.97);
    if (soil.moisture > soilDef.fc) {
      soil.moisture -= (soil.moisture - soilDef.fc) * drainRate;
    }
    soil.moisture = round1(clamp(soil.moisture, 0, 100));
  }

  function beginDay(state) {
    var w = state.weather[state.day - 1];
    if (!w) return;
    var meta = VA.WEATHER[w.type] || { label: w.type, tone: "info" };
    if (w.rain > 0) {
      var soilDef = VA.SOILS[state.soilType];
      var drainBasics = clamp(soilDef.drainage + (state.flags.drain ? 0.3 : 0), 0, 1);
      var cover = state.effects.rainCoverDays > 0 ? 0.6 : 1;
      if (state.effects.rainCoverDays > 0) state.effects.rainCoverDays -= 1;
      var runoff = 0;
      if (w.rain > 25) {
        runoff = (1 - drainBasics) * 0.25 * w.rain;
      }
      var infil = Math.max(0, (w.rain - runoff) * 0.85 * cover * (state.flags.drain ? 0.82 : 1));
      state.soil.moisture = round1(clamp(state.soil.moisture + infil, 0, 100));
      applyDrainage(state);
      var note = "Ngày " + state.day + ": " + meta.label + " " + Math.round(w.temp) + "°C, mưa " + Math.round(w.rain) + " mm";
      if (runoff > 4) note += " (dòng chảy tràn " + Math.round(runoff) + " mm do thoát nước chậm" + (state.flags.drain ? "" : ", chưa có rãnh thoát") + ")";
      if (cover < 1) note += " (mái che hứng bớt nước)";
      note += " — độ ẩm đất " + Math.round(state.soil.moisture) + "%.";
      U.log(state, note, meta.tone === "danger" ? "warn" : "info");
    } else {
      U.log(state, "Ngày " + state.day + ": " + meta.label + " " + Math.round(w.temp) + "°C, độ ẩm đất " + Math.round(state.soil.moisture) + "%.", "info");
    }
  }

  /* ---------------- Cuối ngày: sinh học của cây & đất ---------------- */

  function onPhaseEnter(state, phase) {
    var plant = state.plant;
    if (phase === 1) {
      U.log(state, "Hạt đã nảy mầm, cây con nhú khỏi mặt đất. Giai đoạn “Cây con” bắt đầu.", "success");
    } else if (phase === 2) {
      U.log(state, "Cây bước vào giai đoạn phát triển thân & lá — nhu cầu nước và đạm tăng mạnh.", "success");
    } else if (phase === 3) {
      plant.flowerDays = 0;
      plant.flowerBadDays = 0;
      U.log(state, "Cây ra hoa! Hoa rất nhạy với nắng nóng (>34°C) và thiếu nước — dễ rụng, giảm đậu quả.", "success");
      U.decision(state, "Cây chuyển sang giai đoạn ra hoa (ngày " + state.day + ")", 0, "stage");
    } else if (phase === 4) {
      var fsr = 0.9 - plant.flowerBadDays * 0.075 - (state.health < 55 ? 0.1 : 0)
        + (state.flags.trellis ? 0.07 : 0) + (state.soil.organicMatter >= 60 ? 0.03 : 0);
      plant.fruitSetRate = round2(clamp(fsr, 0.2, 0.94));
      plant.fruitCount = Math.round(84 * plant.fruitSetRate);
      plant.ripeness = 0;
      var tone = plant.fruitSetRate >= 0.72 ? "success" : "warn";
      U.log(state, "Hoa đậu thành " + plant.fruitCount + " quả non (tỷ lệ đậu " + Math.round(plant.fruitSetRate * 100) + "%)." +
        (plant.flowerBadDays > 0 ? " Nguyên nhân giảm đậu: có " + plant.flowerBadDays + " ngày hoa gặp bất lợi (nắng nóng/thiếu nước)." : ""), tone);
      U.decision(state, "Đậu quả: " + plant.fruitCount + " quả (tỷ lệ đậu " + Math.round(plant.fruitSetRate * 100) + "%)", 0, "stage");
    } else if (phase === 5) {
      plant.ripeness = 25;
      plant.overripeDays = 0;
      U.log(state, "Quả bắt đầu chín (25%). Có thể thu hoạch khi độ chín đạt tối thiểu 60%; 85–100% cho chất lượng tốt nhất.", "success");
      U.decision(state, "Quả bước vào giai đoạn chín (ngày " + state.day + ")", 0, "stage");
    }
  }

  function endDay(state) {
    var w = state.weather[state.day - 1];
    var phase = P[state.phase];
    var soilDef = VA.SOILS[state.soilType];
    var soil = state.soil, plant = state.plant, flags = state.flags, eff = state.effects, hidden = state.hidden;

    // Ghi nhận ngập trước khi mô phỏng thoát nước cuối ngày.
    var saturated = soil.moisture > 90 && !flags.drain;
    /* 1) Bốc thoát hơi nước */
    var tempFactor = clamp((w.temp - 8) / 20, 0.55, 1.7);
    var lightFactor = 0.55 + w.light / 22;
    var evap = phase.et * tempFactor * lightFactor * soilDef.evap
      * (eff.mulchDays > 0 ? 0.58 : 1)
      * (eff.shadeDays > 0 ? 0.86 : 1)
      * (1 - (soil.organicMatter / 100) * 0.12)
      * (eff.droughtAdaptDays > 0 ? 0.76 : 1);
    soil.moisture = clamp(soil.moisture - evap, 0, 100);

    /* 2) Thoát nước phần vượt dung tích đồng ruộng */
    applyDrainage(state);

    /* 3) Dinh dưỡng: nhả chậm, khoáng hóa, hấp thu, rửa trôi */
    if (eff.slowReleaseDays > 0 && eff.slowReleaseRate > 0) {
      soil.nutrients = clamp(soil.nutrients + eff.slowReleaseRate, 0, 100);
      eff.slowReleaseDays -= 1;
      if (eff.slowReleaseDays <= 0) eff.slowReleaseRate = 0;
    }
    var mineral = 0.15 + (soil.organicMatter / 100) * 0.35 + (eff.mulchDays > 0 ? 0.1 : 0);
    soil.nutrients = clamp(soil.nutrients + mineral, 0, 100);

    var phEff = soil.ph < 5.2 ? 0.5 : soil.ph < 5.6 ? 0.68 : soil.ph < 6.0 ? 0.85 : soil.ph <= 7.2 ? 1 : soil.ph <= 7.6 ? 0.82 : 0.65;
    var moistUptake = soil.moisture >= soilDef.wp * 0.9 ? 1 : 0.45;
    var demand = phase.nutrientNeed;
    var uptake = Math.min(soil.nutrients, demand * phEff * moistUptake);
    soil.nutrients = clamp(soil.nutrients - uptake, 0, 100);
    var nutrientDef = uptake < demand * 0.72;
    var leach = 0;
    if (w.rain > 20) {
      leach = (w.rain - 20) * 0.32 * (1 - soilDef.retention);
      soil.nutrients = clamp(soil.nutrients - leach, 0, 100);
      if (leach > 4) U.log(state, "Mưa lớn rửa trôi khoảng " + Math.round(leach) + " điểm dinh dưỡng" + (soilDef.id === "cat" ? " (đất cát rất dễ mất phân)." : "."), "warn");
    }
    if (eff.mulchDays > 0) soil.organicMatter = clamp(soil.organicMatter + 0.15, 0, 100);
    soil.nutrients = round1(soil.nutrients);
    soil.organicMatter = round1(soil.organicMatter);

    /* 4) Các áp lực môi trường & sức khỏe */
    var healthLoss = 0, gf = 1, stressed = false;

    var waterStress = false, deficit = 0;
    if (soil.moisture < phase.minMoisture) {
      waterStress = true;
      deficit = (phase.minMoisture - soil.moisture) / phase.minMoisture;
      var dLoss = Math.min(6, deficit * 9);
      healthLoss += dLoss;
      gf *= clamp(1 - deficit * 1.15, 0.35, 1);
      if (deficit >= 0.05) {
        plant.consecutiveDry += 1;
        noteIssue(state, "drought", dLoss + deficit * 6);
      }
    } else {
      plant.consecutiveDry = 0;
    }

    var waterlog = soil.moisture > 90 || saturated;
    if (waterlog) {
      plant.consecutiveWet += 1;
      var wLoss = 2.5 + Math.min(4.5, plant.consecutiveWet * 0.9);
      healthLoss += wLoss;
      gf *= 0.65;
      noteIssue(state, "waterlog", wLoss + 4);
    } else {
      plant.consecutiveWet = 0;
    }

    if (nutrientDef) {
      healthLoss += 0.8;
      gf *= 0.62;
      noteIssue(state, "nutrientDef", 5.5);
    }
    var nutrientExcess = soil.nutrients > 85;
    if (nutrientExcess) {
      healthLoss += 1.0;
      gf *= 0.82;
      noteIssue(state, "nutrientExcess", 6);
    }

    var heatTol = eff.heatToleranceDays > 0;
    var heatMul = heatTol ? 0.3 : 1;
    if (w.temp > 34) {
      var over = w.temp - 34;
      var hLoss = Math.min(4.5, over * 1.0) * heatMul;
      healthLoss += hLoss;
      if (state.phase === 3) {
        var flLoss = Math.min(3, over * 0.9) * heatMul;
        healthLoss += flLoss;
        if (!heatTol) plant.flowerBadDays += 1;
        gf *= heatTol ? 0.88 : 0.58;
        noteIssue(state, "heatFlower", hLoss + flLoss + 8);
      } else {
        gf *= state.phase === 4 ? (heatTol ? 0.9 : 0.72) : (heatTol ? 0.95 : 0.82);
      }
    } else if (w.temp < 18) {
      gf *= 0.8;
      healthLoss += 0.3;
    }
    if (w.light < 5) gf *= 0.72 + w.light * 0.055;

    if (waterStress || waterlog || nutrientDef || nutrientExcess || w.temp > 34 || w.temp < 18) stressed = true;

    /* Sâu hại & bệnh nấm gây hại theo áp lực hiện tại */
    if (hidden.pest > 30) {
      var pLoss = (hidden.pest - 30) * 0.031;
      healthLoss += pLoss;
      if (state.phase >= 4) {
        plant.fruitDamage = clamp(plant.fruitDamage + (Math.max(0,hidden.pest - 45) / 100) * 0.018, 0, 0.85);
      }
      if (hidden.pest > 60) gf *= 0.88;
      noteIssue(state, "pest", 8 + (hidden.pest - 45) * 0.45);
      stressed = true;
    }
    if (hidden.disease > 30) {
      var dLoss2 = (hidden.disease - 30) * 0.034;
      healthLoss += dLoss2;
      if (state.phase >= 4) {
        plant.fruitDamage = clamp(plant.fruitDamage + (Math.max(0,hidden.disease - 45) / 100) * 0.02, 0, 0.85);
      }
      if (hidden.disease > 60) gf *= 0.9;
      noteIssue(state, "disease", 8 + (hidden.disease - 45) * 0.5);
      stressed = true;
    }

    /* 5) Cập nhật sức khỏe */
    if (stressed) {
      state.health = clamp(state.health - healthLoss, 0, 100);
    } else {
      var recover = 1.1 + (flags.trellis ? 0.2 : 0) + (eff.mulchDays > 0 ? 0.15 : 0) + (soil.organicMatter > 60 ? 0.15 : 0) + (soil.ph >= 6.0 && soil.ph <= 7.0 ? 0.1 : 0);
      state.health = clamp(state.health + recover, 0, 100);
    }
    state.health = round1(state.health);
    plant.daysCount += 1;
    plant.healthSum += state.health;
    if (state.health <= 0) {
      U.log(state, "Ngày " + state.day + ": cây đã chết do tổn thương tích lũy quá nặng.", "danger");
      return { dead: true };
    }

    /* 6) Tăng trưởng & chuyển giai đoạn (tuần tự, không nhảy cóc) */
    gf *= 0.7 + (Math.max(0, state.health) / 100) * 0.3;
    if (eff.droughtAdaptDays > 0) gf *= 0.93;
    if (w.type === "heavy") gf *= 0.93;
    if (!stressed) gf *= 1.09;
    gf = clamp(gf, 0.18, 1.16);
    state.growth = round2(state.growth + gf);
    if (gf < 0.78) noteIssue(state, "slowGrowth", (0.78 - gf) * 10);

    var advanced = false;
    if (state.health >= 20 && state.phase < 5 && state.growth >= P[state.phase].growthEnd) {
      state.phase += 1;
      onPhaseEnter(state, state.phase);
      advanced = true;
    }

    /* 7) Giai đoạn chín & quá chín */
    if (state.phase === 5) {
      if (advanced) {
        // vừa chuyển sang chín hôm nay: chỉ khởi tạo 25%
      } else if (plant.ripeness >= 100) {
        plant.overripeDays += 1;
        noteIssue(state, "overripe", 5 + plant.overripeDays * 2);
        if (U.nextRandom(state) < Math.min(0.5, 0.12 * plant.overripeDays)) {
          var drop = Math.max(1, Math.round(plant.fruitCount * 0.06));
          plant.fruitCount = Math.max(0, plant.fruitCount - drop);
          plant.fruitDamage = clamp(plant.fruitDamage + 0.02, 0, 0.85);
          U.log(state, "Quá chín ngày thứ " + plant.overripeDays + ": " + drop + " quả bị rụng/hỏng.", "warn");
        }
      } else {
        var rate = 5.2 + clamp((w.temp - 20) * 0.13, -1.5, 2.5) + (state.health / 100) * 2.0
          + (w.light >= 7 ? 0.7 : 0) - (nutrientDef ? 0.6 : 0) - (waterlog ? 0.8 : 0);
        plant.ripeness = round1(clamp(plant.ripeness + rate, 0, 100));
        if (plant.ripeness >= 100) {
          U.log(state, "Quả đã chín 100%! Thu hoạch ngay để tránh quá chín làm giảm chất lượng.", "success");
        }
      }
      if (w.rain > 30 && plant.ripeness >= 85) {
        plant.fruitDamage = clamp(plant.fruitDamage + 0.03, 0, 0.85);
        noteIssue(state, "overripe", 3);
        U.log(state, "Mưa lớn làm nứt quả chín — giảm phẩm cấp.", "warn");
      }
    } else if (state.phase === 3) {
      plant.flowerDays += 1;
    }

    /* 8) Diễn biến sâu hại & bệnh nấm */
    var rnd = U.nextRandom(state);
    var pestDelta = 0.7
      + (w.temp > 32 ? 1.6 : w.temp > 28 ? 0.9 : 0)
      + (soil.nutrients > 80 ? 1.4 : 0)
      + (state.phase >= 4 ? 0.9 : state.phase === 3 ? 0.6 : 0)
      + (waterStress ? 0.7 : 0)
      + (flags.sprays > 4 ? 1.2 : 0)
      - (flags.trellis ? 0.5 : 0)
      - (state.health > 75 ? 0.4 : 0)
      - (w.rain > 20 ? 0.8 : 0)
      + rnd * 0.6;
    hidden.pest = round1(clamp(hidden.pest + pestDelta, 0, 100));

    var rnd2 = U.nextRandom(state);
    var diseaseDelta = 0.45
      + (soil.moisture > 80 ? 1.2 : 0)
      + (soil.moisture > 90 ? 1.8 : 0)
      + (w.rain > 15 ? 1.5 : 0)
      + (w.rain > 0 && w.temp >= 22 && w.temp <= 29 ? 0.8 : 0)
      + (soil.nutrients > 85 ? 0.6 : 0)
      + (soil.ph < 5.4 ? 0.6 : 0)
      - (flags.trellis ? 0.9 : 0)
      - (eff.mulchDays > 0 ? 0.5 : 0)
      - (eff.shadeDays > 0 ? 0.3 : 0)
      - (soil.ph > 6.2 ? 0.25 : 0)
      + rnd2 * 0.5;
    hidden.disease = round1(clamp(hidden.disease + diseaseDelta, 0, 100));

    /* 9) Giảm thời hạn hiệu ứng (mái che mưa giảm trong beginDay) */
    if (eff.mulchDays > 0) eff.mulchDays -= 1;
    if (eff.shadeDays > 0) eff.shadeDays -= 1;
    if (eff.heatToleranceDays > 0) eff.heatToleranceDays -= 1;
    if (eff.droughtAdaptDays > 0) eff.droughtAdaptDays -= 1;

    return { dead: false };
  }

  /* ---------------- Qua ngày & sự kiện ---------------- */

  function maybeTriggerEvent(state) {
    if (state.events.pending) return null;
    var list = (VA.EVENTS || []).slice().sort(function (a, b) { return (b.priority || 0) - (a.priority || 0); });
    for (var i = 0; i < list.length; i++) {
      var ev = list[i];
      var lastSeen = state.events.seen[ev.id];
      if (lastSeen !== undefined) {
        if (ev.once) continue;
        if (state.day - lastSeen < (ev.cooldown || 0)) continue;
      }
      var ok = false;
      try { ok = ev.when ? !!ev.when(state) : false; } catch (e) { ok = false; }
      if (!ok) continue;
      if (ev.chance && ev.chance < 1) {
        if (U.nextRandom(state) > ev.chance) continue;
      }
      state.events.pending = { id: ev.id, day: state.day };
      state.events.seen[ev.id] = state.day;
      if (ev.onTrigger) { try { ev.onTrigger(state); } catch (e2) { /* bỏ qua lỗi phụ */ } }
      U.log(state, "Sự kiện: " + ev.title + ".", ev.tone === "danger" ? "danger" : "warn");
      return ev.id;
    }
    return null;
  }

  function advanceDay(state) {
    if (!state || state.status !== "active") return { ok: false, message: "Vụ mùa đã kết thúc." };
    if (state.events.pending) return { ok: false, needsEvent: true, message: "Hãy xử lý sự kiện đang chờ trước khi qua ngày." };
    endDay(state);
    if (state.health <= 0) {
      finishUnharvested(state, "dead");
      return { ok: true, ended: true, reason: "dead" };
    }
    if (state.day >= MAX_DAY) {
      if (canHarvest(state)) {
        harvest(state, { deadline: true });
        return { ok: true, ended: true, reason: "harvest" };
      }
      finishUnharvested(state, "late");
      return { ok: true, ended: true, reason: "late" };
    }
    state.day += 1;
    state.daily.watered = 0;
    beginDay(state);
    maybeTriggerEvent(state);
    return { ok: true, ended: false, day: state.day };
  }

  function applyEventChoice(state, choiceId) {
    if (!state || !state.events || !state.events.pending) return { ok: false, message: "Không có sự kiện nào đang chờ." };
    var ev = VA.getEvent(state.events.pending.id);
    if (!ev) { state.events.pending = null; return { ok: false, message: "Sự kiện không hợp lệ." }; }
    var choice = null, i;
    for (i = 0; i < ev.choices.length; i++) {
      if (ev.choices[i].id === choiceId) { choice = ev.choices[i]; break; }
    }
    if (!choice) return { ok: false, message: "Phương án không hợp lệ." };
    if (choice.disabled) {
      var why = choice.disabled(state);
      if (why) return { ok: false, message: why };
    }
    var outcome = null;
    try { outcome = choice.apply(state) || { text: "", tone: "info" }; }
    catch (e) { return { ok: false, message: "Không thể thực hiện phương án này." }; }
    state.events.history.push({
      day: state.day, id: ev.id, title: ev.title, choiceId: choice.id,
      choiceLabel: choice.label, text: outcome.text || ""
    });
    if (state.events.history.length > 80) state.events.history.shift();
    U.log(state, "Xử lý sự kiện “" + ev.title + "”: " + choice.label.toLowerCase() + ".", outcome.tone || "info");
    state.events.pending = null;
    if (choice.harvestNow && canHarvest(state)) {
      harvest(state, { reason: "event" });
    }
    return { ok: true, text: outcome.text || "", tone: outcome.tone || "info", ended: state.status === "ended" };
  }

  /* ---------------- Hành động chăm sóc ---------------- */

  function fail(message, extra) {
    var out = { ok: false, message: message || "Không thể thực hiện.", tone: "warn" };
    if (extra) for (var k in extra) out[k] = extra[k];
    return out;
  }

  function ok(message, tone, extra) {
    var out = { ok: true, message: message || "", tone: tone || "success" };
    if (extra) for (var k in extra) out[k] = extra[k];
    return out;
  }

  function precheck(state) {
    if (!state || state.status !== "active") return "Vụ mùa đã kết thúc.";
    if (state.events.pending) return "Cần xử lý sự kiện đang chờ trước khi thực hiện hành động khác.";
    return "";
  }

  function inspectPlantText(state) {
    var p = state.hidden.pest, d = state.hidden.disease;
    function level(v) {
      if (v < 15) return "thấp";
      if (v < 35) return "đáng lưu ý";
      if (v < 60) return "cao";
      return "rất cao";
    }
    return { p: p, d: d, level: level };
  }

  function gainFor(state, litres) {
    var retention = VA.SOILS[state.soilType].retention;
    return round1((state.flags.pumpBroken ? 15 : 20) * (litres / 15) * (1 + (retention - 0.62) * 0.55));
  }

  function quote(state,id) {
    var item = VA.PRICES[id];
    if (id !== "water") return item;
    var add = Math.min(item.amount, VA.WATER_CAP - state.inventory.water);
    return Object.assign({},item,{amount:add, cost:Math.round(item.cost*add/item.amount), label:"Nước (+"+add+" L)"});
  }

  function applyAction(state, id) {
    var pre = precheck(state);
    if (pre) return fail(pre);
    var flags = state.flags, daily = state.daily, eff = state.effects, soil = state.soil, inv = state.inventory, plant = state.plant;

    switch (id) {
      case "care_fungus": {
        if (state.hidden.inspectedDay !== state.day) return fail("Kiểm tra cây hôm nay trước khi xử lý.");
        if (state.hidden.disease < 15) return fail("Chưa cần can thiệp.");
        if (state.day - (state.lastCare || -99) < 4) return fail("Chờ 4 ngày giữa hai lượt vệ sinh.");
        if (state.money < 12000) return fail("Cần 12.000đ tiền công.");
        U.spend(state,12000,"actions");
        state.lastCare = state.day;
        state.hidden.disease = round1(state.hidden.disease * 0.62);
        U.decision(state,"Vệ sinh vườn và loại bỏ lá bệnh",12000);
        U.log(state,"Sau vệ sinh, áp lực nấm còn "+state.hidden.disease+"/100.","info");
        return ok("Áp lực nấm còn "+state.hidden.disease+"/100. Tiếp tục theo dõi độ ẩm.","success");
      }
      case "water_small":
      case "water": {
        var litres = id === "water_small" ? 5 : 15;
        if (daily.watered >= L.waterPerDay) return fail("Hôm nay đã tưới tối đa " + L.waterPerDay + " lần. Tưới thêm dễ gây úng rễ.");
        if (inv.water < litres) return fail("Bể chỉ còn " + Math.round(inv.water) + " L nước. Hãy mua thêm nước ở Kho vật tư.");
        inv.water = round1(inv.water - litres);
        var gain = gainFor(state, litres);
        soil.moisture = round1(clamp(soil.moisture + gain, 0, 100));
        daily.watered += 1;
        flags.waterCount += 1;
        U.decision(state, "Tưới nước " + litres + " L" + (flags.pumpBroken ? " (bơm yếu)" : ""), 0);
        var msg = "Đã tưới " + litres + " L nước. Độ ẩm đất: " + Math.round(soil.moisture) + "%.";
        var tone = "success";
        if (flags.pumpBroken) msg += " Bơm đang hỏng nên hiệu suất giảm 25%.";
        if (soil.moisture > 88) { msg += " Cẩn thận: đất rất ẩm, dễ úng rễ!"; tone = "warn"; }
        U.log(state, "Tưới nước — độ ẩm đất " + Math.round(soil.moisture) + "%.", tone);
        return ok(msg, tone);
      }
      case "fertilize_organic": {
        if (flags.organicCount >= L.organicSeason) return fail("Đã bón hữu cơ tối đa " + L.organicSeason + " lần trong vụ.");
        if (state.day - daily.lastOrganicDay < L.organicGapDays) return fail("Cần cách " + L.organicGapDays + " ngày giữa hai lần bón hữu cơ (lần trước: ngày " + daily.lastOrganicDay + ").");
        if (inv.organic < 1) return fail("Không còn phân hữu cơ trong kho. Hãy mua ở Kho vật tư.");
        inv.organic -= 1;
        flags.organicCount += 1;
        daily.lastOrganicDay = state.day;
        eff.slowReleaseRate = 3;
        eff.slowReleaseDays = 4;
        soil.organicMatter = round1(clamp(soil.organicMatter + 6, 0, 100));
        soil.ph = round2(clamp(soil.ph + 0.05, 4, 8));
        soil.nutrients = round1(clamp(soil.nutrients + 1, 0, 100));
        U.decision(state, "Bón phân hữu cơ (1 bao)", 0);
        U.log(state, "Bón hữu cơ: nhả chậm 3 điểm/ngày trong 4 ngày, độ mùn +6.", "success");
        return ok("Đã bón 1 bao hữu cơ: dinh dưỡng nhả chậm 3 điểm/ngày trong 4 ngày, độ mùn +6 (giúp giữ ẩm và đệm phân).", "success");
      }
      case "fertilize_npk": {
        if (flags.npkCount >= L.npkSeason) return fail("Đã bón NPK tối đa " + L.npkSeason + " lần trong vụ.");
        if (state.day - daily.lastNpkDay < L.npkGapDays) return fail("Cần cách " + L.npkGapDays + " ngày giữa hai lần bón NPK (lần trước: ngày " + daily.lastNpkDay + ").");
        if (inv.npk < 1) return fail("Không còn phân NPK trong kho. Hãy mua ở Kho vật tư.");
        inv.npk -= 1;
        flags.npkCount += 1;
        daily.lastNpkDay = state.day;
        if (soil.moisture < 38) {
          soil.nutrients = round1(clamp(soil.nutrients + 12, 0, 100));
          soil.ph = round2(clamp(soil.ph - 0.05, 4, 8));
          state.health = round1(clamp(state.health - 6, 0, 100));
          noteIssue(state, "dryFert", 10);
          U.decision(state, "Bón NPK khi đất khô (" + Math.round(soil.moisture) + "%) — gây sốc rễ", 0);
          U.log(state, "Bón NPK lúc đất khô (" + Math.round(soil.moisture) + "%): chỉ hấp thu 12 điểm, cây sốc rễ −6 sức khỏe.", "warn");
          return ok("Đất khô (" + Math.round(soil.moisture) + "% < 38%) khiến NPK không tan hết: chỉ nhận 12 điểm dinh dưỡng và cây bị sốc rễ (−6 sức khỏe). Lần sau hãy tưới trước khi bón.", "warn");
        }
        soil.nutrients = round1(clamp(soil.nutrients + 24, 0, 100));
        soil.ph = round2(clamp(soil.ph - 0.07, 4, 8));
        U.decision(state, "Bón phân NPK (1 gói)", 0);
        var over = soil.nutrients > 85;
        if (over) {
          U.log(state, "Bón NPK: dinh dưỡng lên " + Math.round(soil.nutrients) + "/100 — thừa phân!", "warn");
          return ok("Đã bón 1 gói NPK (+24) nhưng dinh dưỡng đất đã vượt 85/100 — nguy cơ thừa phân, sốc rễ và thu hút sâu hại. Hãy ngưng bón.", "warn");
        }
        U.log(state, "Bón NPK: dinh dưỡng +24, còn " + Math.round(soil.nutrients) + "/100.", "success");
        return ok("Đã bón 1 gói NPK: dinh dưỡng +24 (hiện " + Math.round(soil.nutrients) + "/100). Lưu ý NPK làm pH giảm nhẹ.", "success");
      }
      case "mulch": {
        if (eff.mulchDays > 0) return fail("Gốc đã được phủ và còn hiệu lực " + eff.mulchDays + " ngày — chưa cần phủ lại.");
        if (inv.mulch < 1) return fail("Không còn màng phủ gốc trong kho. Hãy mua ở Kho vật tư.");
        inv.mulch -= 1;
        flags.mulchUsed = true;
        eff.mulchDays = 6;
        U.decision(state, "Phủ gốc bằng màng phủ (1 bó)", 0);
        U.log(state, "Phủ gốc: giảm khoảng 42% bốc hơi nước trong 6 ngày.", "success");
        return ok("Đã phủ gốc: giảm khoảng 42% bốc hơi nước trong 6 ngày và hạn chế bệnh bắn từ đất.", "success");
      }
      case "shade": {
        if (eff.shadeDays > 0) return fail("Lưới che nắng đang hoạt động (còn " + eff.shadeDays + " ngày).");
        if (flags.shadeCount >= L.shadeSeason) return fail("Đã dùng lưới che tối đa " + L.shadeSeason + " lần trong vụ.");
        if (state.money < VA.COSTS.shade) return fail("Không đủ tiền dựng lưới che (" + U.fmtMoney(VA.COSTS.shade) + ").");
        U.spend(state, VA.COSTS.shade, "actions");
        flags.shadeCount += 1;
        eff.shadeDays = 4;
        U.decision(state, "Dựng lưới che nắng 4 ngày", VA.COSTS.shade);
        U.log(state, "Dựng lưới che nắng: giảm sốc nhiệt, giảm thoát hơi (~14%) trong 4 ngày.", "success");
        return ok("Đã dựng lưới che nắng 4 ngày: giảm sốc nhiệt và thoát hơi nước (đổi lại ánh sáng giảm nhẹ).", "success");
      }
      case "drain": {
        if (flags.drain) return fail("Đã có rãnh thoát nước cho cả vụ.");
        if (state.money < VA.COSTS.drain) return fail("Không đủ tiền làm rãnh thoát (" + U.fmtMoney(VA.COSTS.drain) + ").");
        U.spend(state, VA.COSTS.drain, "actions");
        flags.drain = true;
        U.decision(state, "Làm rãnh thoát nước (một lần, cả vụ)", VA.COSTS.drain);
        U.log(state, "Làm rãnh thoát nước: tăng mạnh khả năng thoát nước, giảm dòng chảy tràn và nguy cơ úng.", "success");
        return ok("Đã làm rãnh thoát nước: khả năng thoát nước tăng mạnh, phòng úng cho cả vụ và giảm rửa trôi.", "success");
      }
      case "prune": {
        if (flags.trellis) return fail("Đã làm giàn & tỉa nhánh rồi.");
        if (state.phase !== 2 && state.phase !== 3) return fail("Chỉ làm giàn & tỉa nhánh ở giai đoạn “Phát triển thân & lá” hoặc “Ra hoa” (hiện tại: " + P[state.phase].name + ").");
        if (state.money < VA.COSTS.prune) return fail("Không đủ tiền làm giàn & tỉa nhánh (" + U.fmtMoney(VA.COSTS.prune) + ").");
        U.spend(state, VA.COSTS.prune, "actions");
        flags.trellis = true;
        state.hidden.disease = round1(clamp(state.hidden.disease - 12, 0, 100));
        state.health = round1(clamp(state.health + 3, 0, 100));
        U.decision(state, "Làm giàn & tỉa nhánh", VA.COSTS.prune);
        U.log(state, "Làm giàn & tỉa nhánh: tăng tỷ lệ đậu quả sau này, giảm bệnh nấm, cây thông thoáng hơn.", "success");
        return ok("Đã làm giàn & tỉa nhánh: tăng tỷ lệ đậu quả, áp lực nấm còn " + Math.round(state.hidden.disease) + "/100, sức khỏe " + Math.round(state.health) + "/100.", "success");
      }
      case "lime": {
        if (flags.limeCount >= L.limeSeason) return fail("Đã bón vôi tối đa " + L.limeSeason + " lần trong vụ.");
        if (state.day - daily.lastLimeDay < L.limeGapDays) return fail("Cần cách " + L.limeGapDays + " ngày giữa hai lần bón vôi (lần trước: ngày " + daily.lastLimeDay + ").");
        if (state.money < VA.COSTS.lime) return fail("Không đủ tiền bón vôi (" + U.fmtMoney(VA.COSTS.lime) + ").");
        U.spend(state, VA.COSTS.lime, "actions");
        flags.limeCount += 1;
        daily.lastLimeDay = state.day;
        soil.ph = round2(clamp(soil.ph + 0.45, 4, 7.8));
        state.hidden.disease = round1(clamp(state.hidden.disease - 5, 0, 100));
        U.decision(state, "Bón vôi nâng pH", VA.COSTS.lime);
        U.log(state, "Bón vôi: pH đất tăng lên " + soil.ph.toFixed(2) + ".", "success");
        return ok("Đã bón vôi: pH đất tăng lên " + soil.ph.toFixed(2) + ", giúp rễ hấp thu dinh dưỡng tốt hơn và giảm nhẹ bệnh nấm.", "success");
      }
      case "inspect_plant": {
        if (daily.lastInspectPlantDay === state.day) return fail("Hôm nay đã kiểm tra cây rồi (mỗi ngày 1 lần, miễn phí).");
        daily.lastInspectPlantDay = state.day;
        flags.inspectCount += 1;
        state.hidden.inspectedDay = state.day;
        var p = state.hidden.pest, d = state.hidden.disease;
        var peak = Math.max(p,d);
        var early = peak >= 15 && peak <= 25;
        if (early) state.hidden.earlyDetectUntil = state.day + 2;
        var lv = inspectPlantText(state);
        var msg = "Sức khỏe cây " + Math.round(state.health) + "/100 · Sâu hại: " + lv.level(p) + " (" + Math.round(p) + "/100) · Bệnh nấm: " + lv.level(d) + " (" + Math.round(d) + "/100).";
        msg += peak > 70 ? " Nguy cơ mất mùa, cần xử lý theo từng đối tượng." : peak > 45 ? " Dịch đang bùng phát." : peak > 25 ? " Dịch đang phát triển." : early ? " Phát hiện sớm, theo dõi sát." : " Tiếp tục quan sát.";
        var tone2 = (p >= 35 || d >= 35) ? "warn" : "info";
        U.decision(state, "Kiểm tra cây (sâu hại " + Math.round(p) + "/100, bệnh " + Math.round(d) + "/100)", 0);
        U.log(state, "Kiểm tra cây: sâu hại " + lv.level(p) + " (" + Math.round(p) + "), bệnh nấm " + lv.level(d) + " (" + Math.round(d) + ").", tone2);
        return ok(msg, tone2);
      }
      case "inspect_soil": {
        if (state.day - daily.lastInspectSoilDay < L.inspectSoilGapDays) return fail("Chỉ kiểm tra đất mỗi " + L.inspectSoilGapDays + " ngày (lần trước: ngày " + daily.lastInspectSoilDay + ").");
        if (state.money < VA.COSTS.inspectSoil) return fail("Không đủ tiền kiểm tra đất (" + U.fmtMoney(VA.COSTS.inspectSoil) + ").");
        U.spend(state, VA.COSTS.inspectSoil, "actions");
        daily.lastInspectSoilDay = state.day;
        state.hidden.soilInspectedDay = state.day;
        var reserve = Math.floor(soil.nutrients / P[state.phase].nutrientNeed);
        var advice = ["Dự trữ ước tính " + reserve + " ngày nếu giữ nguyên nhu cầu, chưa tính rửa trôi và phân nhả chậm.", "Tưới 5 L lúc này sẽ đưa ẩm lên khoảng " + Math.min(100,Math.round(soil.moisture+gainFor(state,5))) + "%."];
        if (soil.ph < 5.8) advice.push("Đất chua (pH " + soil.ph.toFixed(2) + ") — nên bón vôi (tăng ~0,45 pH).");
        else if (soil.ph > 7.3) advice.push("Đất hơi kiềm (pH " + soil.ph.toFixed(2) + ") — hạn chế bón vôi, hấp thu kém hơn.");
        else advice.push("pH " + soil.ph.toFixed(2) + " nằm trong vùng thuận lợi (6,0–7,2).");
        if (soil.nutrients < 25) advice.push("Dinh dưỡng khả dụng thấp (" + Math.round(soil.nutrients) + "/100) — cần bón phân.");
        else if (soil.nutrients > 85) advice.push("Dinh dưỡng thừa (" + Math.round(soil.nutrients) + "/100) — ngưng bón, tránh sốc phân.");
        else advice.push("Dinh dưỡng khả dụng " + Math.round(soil.nutrients) + "/100 ở mức ổn.");
        advice.push("Độ ẩm " + Math.round(soil.moisture) + "%, mùn " + Math.round(soil.organicMatter) + "/100.");
        if (state.soilType === "cat") advice.push("Đất cát: bón ít và nhiều lần để tránh rửa trôi.");
        if (state.soilType === "set" && !flags.drain) advice.push("Đất sét: nên làm rãnh thoát nước sớm.");
        U.decision(state, "Kiểm tra đất (" + U.fmtMoney(VA.COSTS.inspectSoil) + ")", VA.COSTS.inspectSoil);
        U.log(state, "Kiểm tra đất: pH " + soil.ph.toFixed(2) + ", dinh dưỡng " + Math.round(soil.nutrients) + "/100, mùn " + Math.round(soil.organicMatter) + "/100.", "info");
        return ok(advice.join(" "), "info");
      }
      case "pest_control": {
        if (state.day - daily.lastSprayDay < L.pestGapDays) return fail("Cần cách " + L.pestGapDays + " ngày giữa hai lần phun (lần trước: ngày " + daily.lastSprayDay + ").");
        if (inv.pesticide < 1) return fail("Không còn thuốc sinh học trong kho. Hãy mua ở Kho vật tư.");
        var p0 = state.hidden.pest;
        if (state.hidden.inspectedDay < state.day - 2) return fail("Hãy kiểm tra cây để xác định đối tượng trước khi xử lý.");
        if (p0 < 15) return fail("Áp lực sâu thấp. Theo dõi thêm, giữ lại vật tư.");
        var factor = p0 <= 25 ? 0.72 : p0 <= 45 ? 0.60 : p0 <= 70 ? 0.48 : 0.32;
        if (flags.sprays >= 4) factor *= 0.75;
        inv.pesticide--;
        daily.lastSprayDay = state.day;
        flags.sprays++;
        if (flags.sprays > 4) addResidue(state, 1);
        state.hidden.pest = round1(p0 * (1-factor));
        var tone3 = state.hidden.pest >= 35 ? "warn" : "success";
        var msg = "Sâu hại " + Math.round(p0) + " → " + Math.round(state.hidden.pest) + "/100. Biện pháp này không trị nấm.";
        if (flags.sprays > 4) msg += " Lạm dụng làm giảm hiệu quả và tăng điểm rủi ro.";
        U.decision(state, msg, 0);
        U.log(state, msg, tone3);
        return ok(msg, tone3);
      }
      case "harvest": {
        if (state.phase < 5) {
          return fail("Chưa thể thu hoạch: cây đang ở giai đoạn “" + P[state.phase].name + "”, quả chưa chín. Thu hoạch được khi quả chín ≥ " + VA.HARVEST_MIN_RIPENESS + "%.");
        }
        if (plant.ripeness < VA.HARVEST_MIN_RIPENESS) {
          return fail("Quả mới chín " + round1(plant.ripeness) + "% — cần đạt tối thiểu " + VA.HARVEST_MIN_RIPENESS + "% mới thu hoạch được. Hãy chăm cây thêm vài ngày.");
        }
        harvest(state);
        return ok("Đã thu hoạch vụ mùa! Xem tổng kết và truy vết nguyên nhân bên dưới.", "success", { ended: true });
      }
      default:
        return fail("Hành động không hợp lệ.");
    }
  }

  /* ---------------- Mua vật tư ---------------- */

  function buySupply(state, itemId) {
    if (!state || state.status !== "active") return fail("Vụ mùa đã kết thúc.");
    var item = quote(state,itemId);
    if (!item) return fail("Mặt hàng không hợp lệ.");
    if (state.money < item.cost) return fail("Không đủ tiền mua " + item.label + " (" + U.fmtMoney(item.cost) + ").");
    if (itemId === "water") {
      if (state.inventory.water >= VA.WATER_CAP) return fail("Bể nước đã đầy (" + VA.WATER_CAP + " L).");
      var add = Math.min(item.amount, VA.WATER_CAP - state.inventory.water);
      U.spend(state, item.cost, "supplies");
      state.inventory.water = round1(state.inventory.water + add);
      U.decision(state, "Mua nước (+" + Math.round(add) + " L)", item.cost, "shop");
      U.log(state, "Mua " + Math.round(add) + " L nước (" + U.fmtMoney(item.cost) + "). Bể có " + Math.round(state.inventory.water) + " L.", "info");
      return ok("Đã mua nước: bể có " + Math.round(state.inventory.water) + " L.", "success");
    }
    U.spend(state, item.cost, "supplies");
    state.inventory[itemId] = (state.inventory[itemId] || 0) + 1;
    U.decision(state, "Mua " + item.label, item.cost, "shop");
    U.log(state, "Mua " + item.label + " (" + U.fmtMoney(item.cost) + ").", "info");
    return ok("Đã mua " + item.label + " — trong kho có " + state.inventory[itemId] + ".", "success");
  }

  /* ---------------- Thu hoạch & kết thúc vụ ---------------- */

  function canHarvest(state) {
    return !!state && state.status === "active" && state.phase === 5 && state.plant.ripeness >= VA.HARVEST_MIN_RIPENESS;
  }

  function summarizeWeather(state) {
    var seen = {}, dayTypes = {};
    for (var i = 0; i < state.day && i < state.weather.length; i++) {
      var t = state.weather[i].type;
      if (!dayTypes[t]) dayTypes[t] = 0;
      dayTypes[t] += 1;
      seen[t] = true;
    }
    var parts = [];
    if (dayTypes.sunny) parts.push("nắng " + dayTypes.sunny + " ngày");
    if (dayTypes.partly) parts.push("ít mây " + dayTypes.partly + " ngày");
    if (dayTypes.cloudy) parts.push("nhiều mây " + dayTypes.cloudy + " ngày");
    if (dayTypes.heat) parts.push("nắng nóng " + dayTypes.heat + " ngày");
    if (dayTypes.rain) parts.push("mưa " + dayTypes.rain + " ngày");
    if (dayTypes.heavy) parts.push("mưa lớn " + dayTypes.heavy + " ngày");
    return parts.join(", ") + ".";
  }

  function costSummary(state) {
    return {
      seed: state.spent.seed, soil: state.spent.soil, supplies: state.spent.supplies,
      actions: state.spent.actions, events: state.spent.events, total: state.spent.total
    };
  }

  function finishSeason(state, result) {
    state.status = "ended";
    state.result = result;
    if (result.harvested) {
      U.log(state, "Thu hoạch ngày " + result.harvestDay + ": " + result.yieldKg + " kg, doanh thu " + U.fmtMoney(result.revenue) + ", lợi nhuận " + U.fmtMoney(result.profit) + ".", result.profit >= 0 ? "success" : "warn");
    } else if (result.reason === "dead") {
      U.log(state, "Vụ mùa kết thúc sớm do cây chết — không có thu hoạch.", "danger");
    } else {
      U.log(state, "Hết 70 ngày nhưng quả chưa đạt độ chín tối thiểu — tổng kết theo thực tế.", "warn");
    }
  }

  function harvest(state, opts) {
    opts = opts || {};
    if (!state || state.status !== "active") return null;
    if (!canHarvest(state) && !opts.force) return null;
    var plant = state.plant, soil = state.soil, flags = state.flags;
    var r = plant.ripeness;
    var avgHealth = plant.daysCount > 0 ? plant.healthSum / plant.daysCount : state.health;
    var prevOverripe = plant.overripeDays;
    var damage = clamp(plant.fruitDamage + prevOverripe * 0.04, 0, 0.85);
    var marketable = Math.max(0, plant.fruitCount * (1 - damage));
    var avgWeight = 0.18 * (0.8 + 0.25 * (avgHealth / 100));
    var sizeFactor = 0.72 + 0.28 * Math.min(1, r / 100);
    var yieldKg = round1(marketable * avgWeight * sizeFactor);

    var rPriceFactor = r >= 85 ? 1 : r >= 75 ? 0.9 : 0.8;
    rPriceFactor = Math.max(0.5, rPriceFactor - prevOverripe * 0.08);
    var quality = avgHealth * 0.34 + (1 - damage) * 28 + (r >= 85 ? 14 : r >= 70 ? 9 : 5)
      + (flags.trellis ? 4 : 0) + (soil.organicMatter >= 60 ? 4 : 0)
      - flags.residue * 6 - prevOverripe * 6 - (flags.sprays > 4 ? 4 : 0);
    quality = Math.round(clamp(quality, 0, 100));
    var gradeA = Math.round(clamp((quality - 42) * 1.85, 0, 100));
    var priceFactor = 0.82 + 0.33 * (gradeA / 100);
    var pricePerKg = Math.round(VA.BASE_PRICE * state.market.mult * rPriceFactor * priceFactor / 100) * 100;
    var revenue = Math.round(yieldKg * pricePerKg);
    var costs = costSummary(state);
    var profit = revenue - costs.total;

    var result = {
      harvested: true,
      success: true,
      reason: opts.deadline ? "deadline" : (opts.reason === "event" ? "event" : "harvest"),
      harvestDay: state.day,
      ripeness: r,
      overripeDays: prevOverripe,
      fruitCount: plant.fruitCount,
      fruitSetRate: plant.fruitSetRate,
      marketableFruits: Math.round(marketable * 10) / 10,
      yieldKg: yieldKg,
      avgWeight: round2(avgWeight),
      avgHealth: round1(avgHealth),
      fruitDamage: round3(damage),
      gradeA: gradeA,
      qualityScore: quality,
      pricePerKg: pricePerKg,
      priceFactor: round2(priceFactor),
      marketMult: round2(state.market.mult),
      revenue: revenue,
      costs: costs,
      profit: profit,
      soilType: state.soilType,
      weatherSummary: summarizeWeather(state),
      greenSale: false,
      achievementIds: [],
      report: null
    };
    var report = buildReport(state, result);
    result.report = report;
    result.causes = report.causes;
    result.strengths = report.strengths;
    result.achievementIds = evalAchievements(state, result);
    finishSeason(state, result);
    return result;
  }

  function round3(v) { return Math.round(Number(v) * 1000) / 1000; }

  function finishUnharvested(state, reason) {
    var plant = state.plant, flags = state.flags;
    var avgHealth = plant.daysCount ? plant.healthSum / plant.daysCount : state.health;
    var isDead = reason === "dead";
    var r = plant.ripeness || 0;
    var damage = clamp(plant.fruitDamage + (plant.overripeDays || 0) * 0.04, 0, 0.85);
    var hasFruit = !isDead && state.phase >= 4 && plant.fruitCount > 0;
    var yieldKg = 0, pricePerKg = 0, revenue = 0, gradeA = 0, quality = 0;
    if (hasFruit) {
      var marketable = Math.max(0, plant.fruitCount * (1 - damage));
      var avgWeight = 0.18 * (0.8 + 0.25 * (avgHealth / 100));
      yieldKg = round1(marketable * avgWeight * 0.8);
      pricePerKg = Math.round(VA.BASE_PRICE * state.market.mult * 0.28 / 100) * 100;
      revenue = Math.round(yieldKg * pricePerKg);
      quality = Math.round(clamp(avgHealth * 0.3 + (1 - damage) * 20, 0, 100));
    }
    var costs = costSummary(state);
    var result = {
      harvested: false,
      success: false,
      reason: reason,
      harvestDay: state.day,
      ripeness: r,
      overripeDays: plant.overripeDays || 0,
      fruitCount: plant.fruitCount,
      fruitSetRate: plant.fruitSetRate,
      marketableFruits: 0,
      yieldKg: yieldKg,
      avgWeight: hasFruit ? round2(0.18 * (0.8 + 0.25 * (avgHealth / 100))) : 0,
      avgHealth: round1(avgHealth),
      fruitDamage: round3(damage),
      gradeA: gradeA,
      qualityScore: quality,
      pricePerKg: pricePerKg,
      priceFactor: 0,
      marketMult: round2(state.market.mult),
      revenue: revenue,
      costs: costs,
      profit: revenue - costs.total,
      soilType: state.soilType,
      weatherSummary: summarizeWeather(state),
      greenSale: hasFruit,
      achievementIds: [],
      report: null
    };
    var report = buildReport(state, result);
    result.report = report;
    result.causes = report.causes;
    result.strengths = report.strengths;
    result.achievementIds = evalAchievements(state, result);
    finishSeason(state, result);
    return result;
  }

  /* ---------------- Truy vết nguyên nhân ---------------- */

  function periodText(it) {
    if (!it || !it.days) return "";
    if (it.first === it.last) return "ngày " + it.first;
    if (it.last - it.first + 1 === it.days) return "ngày " + it.first + "–" + it.last;
    return it.days + " ngày (từ ngày " + it.first + " đến ngày " + it.last + ")";
  }

  function severityOf(impact) {
    if (impact >= 28) return "Nặng";
    if (impact >= 12) return "Trung bình";
    return "Nhẹ";
  }

  function pctOf(impact) {
    return clamp(3, 45, Math.round(impact * 0.5));
  }

  function soilLabel(state) { return VA.SOILS[state.soilType].name.toLowerCase(); }

  function buildReport(state, result) {
    var issues = state.issues, flags = state.flags, soil = state.soil, plant = state.plant;
    var causes = [];

    var CONTENT = {
      drought: {
        title: VA.ISSUE_LABELS.drought,
        direct: function (it) {
          return "Đất khô dưới ngưỡng an toàn của giai đoạn trong " + it.days + " ngày: rễ không đủ nước, khí khổng đóng lại nên cây ngừng quang hợp, chậm lớn và mất sức.";
        },
        indirect: function (st, it) {
          var parts = [];
          if (st.soilType === "cat") parts.push("Đất cát giữ nước kém, thoát rất nhanh");
          if (st.soilType === "phu-sa") parts.push("Đất phù sa thoát nước khá nên khô nhanh vào ngày nắng");
          if (!st.flags.mulchUsed) parts.push("chưa dùng màng phủ gốc để giữ ẩm");
          parts.push("tổng cộng chỉ tưới " + st.flags.waterCount + " lần trong " + st.day + " ngày");
          if (st.soil.organicMatter < 45) parts.push("đất nghèo mùn nên giữ nước kém");
          return parts.join("; ") + ".";
        },
        fix: "Tưới dựa trên độ ẩm đất (đất cát nên tưới ít và nhiều lần), phủ gốc để giảm ~42% bốc hơi, không để đất khô quá 1 ngày liền."
      },
      waterlog: {
        title: VA.ISSUE_LABELS.waterlog,
        direct: function (it) {
          return "Đất bị ngập úng " + it.days + " ngày: khoảng trống trong đất bị nước lấp đầy, rễ thiếu oxy, cây suy nhanh và dễ nhiễm nấm.";
        },
        indirect: function (st) {
          var parts = [];
          if (st.soilType === "set") parts.push("Đất sét thoát nước rất kém (0,22) và giữ nước tới 86%");
          if (!st.flags.drain) parts.push("chưa làm rãnh thoát nước");
          if (!st.flags.rainCoverUsed) parts.push("chưa có biện pháp che mưa");
          parts.push("gặp các ngày mưa lớn liên tiếp");
          return parts.join("; ") + ".";
        },
        fix: "Làm rãnh thoát nước sớm (bắt buộc với đất sét), che bớt mưa lớn khi sắp mưa, không tưới thêm khi đất đã trên 85% ẩm."
      },
      nutrientDef: {
        title: VA.ISSUE_LABELS.nutrientDef,
        direct: function (it) {
          return "Cây không hấp thu đủ dinh dưỡng trong " + it.days + " ngày: lá nhạt màu, thân mảnh, tăng trưởng và đậu quả giảm.";
        },
        indirect: function (st) {
          var parts = [];
          parts.push("cả vụ bón " + st.flags.organicCount + " bao hữu cơ và " + st.flags.npkCount + " gói NPK");
          if (st.soil.ph < 5.8) parts.push("pH thấp (" + st.soil.ph.toFixed(2) + ") khóa dinh dưỡng trong đất");
          if (st.soilType === "cat" || st.soilType === "cai-tao") parts.push(soilLabel(st) + " có khả năng giữ dinh dưỡng thấp");
          if (st.soil.nutrients < 20) parts.push("đất gần như cạn dinh dưỡng khả dụng");
          return parts.join("; ") + ".";
        },
        fix: "Bón hữu cơ sớm để tạo nền mùn, bón NPK khi đất đủ ẩm (≥38%) và chia nhiều lần; bón vôi nếu pH dưới 5,8."
      },
      nutrientExcess: {
        title: VA.ISSUE_LABELS.nutrientExcess,
        direct: function (it) {
          return "Dinh dưỡng vượt 85/100 trong " + it.days + " ngày: nồng độ muối phân cao gây sốc rễ, cây bị ngộ độc nhẹ và dễ bị sâu hại tấn công.";
        },
        indirect: function (st) {
          return "Bạn đã bón " + st.flags.npkCount + " gói NPK và " + st.flags.organicCount + " bao hữu cơ, kể cả khi đất đã giàu (ban đầu " +
            Math.round(VA.SOILS[st.soilType].nutrients) + "/100), và không kiểm tra đất để biết đã thừa phân.";
        },
        fix: "Chỉ bón khi dinh dưỡng dưới 60/100, ưu tiên hữu cơ nhả chậm, dừng bón khi đất trên 80 và kiểm tra đất định kỳ."
      },
      dryFert: {
        title: VA.ISSUE_LABELS.dryFert,
        direct: function (it) {
          return "Bón NPK khi đất khô (<38%) làm phân không tan hết, chỉ hấp thu 12/24 điểm và gây sốc rễ (−6 sức khỏe).";
        },
        indirect: function () {
          return "Bạn chưa tưới cho đất ẩm trước khi bón NPK — vì đất đang khô hoặc mới bón quá sát ngày tưới.";
        },
        fix: "Luôn kiểm tra/tưới cho đất đạt 45–65% ẩm trước khi bón NPK; với đất cát nên bón lượng nhỏ, nhiều lần."
      },
      heatFlower: {
        title: VA.ISSUE_LABELS.heatFlower,
        direct: function (it) {
          return "Trong " + it.days + " ngày ở giai đoạn ra hoa, nhiệt độ vượt 34°C hoặc cây thiếu nước làm hoa rụng: tỷ lệ đậu quả giảm còn " + Math.round(plant.fruitSetRate * 100) + "%.";
        },
        indirect: function (st) {
          var parts = [];
          if (!st.flags.shadeCount) parts.push("chưa dùng lưới che nắng");
          if (!st.effects.heatToleranceUsed) parts.push("chưa bổ sung kali để tăng chịu nhiệt");
          if (st.issues.drought.days > 0) parts.push("cây từng thiếu nước trong giai đoạn ra hoa");
          if (!parts.length) parts.push("nắng nóng xuất hiện đúng thời kỳ hoa nhạy cảm");
          return parts.join("; ") + ".";
        },
        fix: "Theo dõi dự báo: che nắng trước đợt nóng, giữ đất luôn đủ ẩm 50–65%, bổ sung kali khi cây sắp ra hoa; giai đoạn ra hoa tránh để cây sốc."
      },
      pest: {
        title: VA.ISSUE_LABELS.pest,
        direct: function (it) {
          return "Sâu hại phát triển mạnh và gây hại cây trong " + it.days + " ngày: cắn lá, đục quả (khi có quả), làm giảm sức khỏe và phẩm cấp quả.";
        },
        indirect: function (st) {
          var parts = [];
          parts.push("bạn chỉ kiểm tra cây " + st.flags.inspectCount + " lần nên phát hiện muộn");
          if (st.flags.sprays === 0) parts.push("chưa từng phun sinh học");
          if (st.soil.nutrients > 80) parts.push("bón thừa đạm khiến lá non hấp dẫn sâu");
          if (st.flags.sprays > 4) parts.push("phun quá nhiều lần làm sâu hại kháng thuốc");
          if (st.issues.drought.days > 0) parts.push("cây thiếu nước làm giảm sức chống chịu");
          return parts.join("; ") + ".";
        },
        fix: "Kiểm tra cây 1–2 lần mỗi tuần (miễn phí); xác định loại sâu và mức độ trước khi xử lý."
      },
      disease: {
        title: VA.ISSUE_LABELS.disease,
        direct: function (it) {
          return "Bệnh nấm phát triển trong " + it.days + " ngày do ẩm độ cao kéo dài/pH chua: thân lá tổn thương, quả bị đốm và giảm phẩm cấp.";
        },
        indirect: function (st) {
          var parts = [];
          if (st.soilType === "set" && !st.flags.drain) parts.push("đất sét giữ ẩm lâu mà chưa làm rãnh thoát nước");
          if (!st.flags.trellis) parts.push("chưa làm giàn & tỉa nhánh để cây thông thoáng");
          if (!st.flags.mulchUsed) parts.push("chưa phủ gốc nên nấm từ đất bắn lên lá");
          if (st.soilType === "set" && st.issues.waterlog.days === 0) parts.push("đất sét có pH chua ban đầu (" + VA.SOILS[st.soilType].ph + ")");
          if (!parts.length) parts.push("mưa ẩm kéo dài liên tiếp");
          return parts.join("; ") + ".";
        },
        fix: "Làm rãnh thoát nước, phủ gốc, làm giàn & tỉa nhánh ở giai đoạn thân lá; bón vôi nếu đất chua; kiểm tra cây rồi vệ sinh vườn khi cần."
      },
      overripe: {
        title: VA.ISSUE_LABELS.overripe,
        direct: function (it) {
          return "Bạn để quả quá chín thêm " + plant.overripeDays + " ngày sau khi đạt 100%: quả mềm, dễ rụng, nứt khi gặp mưa — giảm chất lượng và sản lượng bán được.";
        },
        indirect: function (st) {
          return "Bạn chần chừ thu hoạch dù quả đã chín 100% (hoặc gặp mưa lớn lúc quả đã chín trên 85%) — mốc tối ưu là thu hoạch khi chín 85–100%.";
        },
        fix: "Thu hoạch ngay khi quả đạt 85–100% độ chín; theo dõi dự báo mưa lớn để thu sớm nếu quả đã chín."
      },
      slowGrowth: {
        title: VA.ISSUE_LABELS.slowGrowth,
        direct: function (it) {
          return "Cây tăng trưởng chậm hơn bình thường trong " + it.days + " ngày do cộng dồn các điều kiện bất lợi (thiếu nước, thiếu dinh dưỡng, nắng nóng, ít nắng, sâu bệnh).";
        },
        indirect: function (st) {
          var parts = [];
          if (st.issues.drought.days) parts.push("thiếu nước " + st.issues.drought.days + " ngày");
          if (st.issues.nutrientDef.days) parts.push("thiếu dinh dưỡng " + st.issues.nutrientDef.days + " ngày");
          if (st.issues.heatFlower.days) parts.push("nắng nóng lúc ra hoa " + st.issues.heatFlower.days + " ngày");
          if (st.issues.pest.days) parts.push("sâu hại " + st.issues.pest.days + " ngày");
          if (st.issues.disease.days) parts.push("bệnh nấm " + st.issues.disease.days + " ngày");
          if (!parts.length) parts.push("nhiều ngày ít nắng/mưa lớn và sức khỏe cây dưới ngưỡng tốt");
          return parts.join(", ") + ".";
        },
        fix: "Giữ đất ẩm trong khoảng an toàn mỗi giai đoạn, cung cấp dinh dưỡng đều (hữu cơ + NPK chia nhỏ), che nắng khi nắng nóng và kiểm soát sâu bệnh sớm."
      }
    };

    var order = ["drought", "waterlog", "nutrientDef", "nutrientExcess", "dryFert", "heatFlower", "pest", "disease", "overripe", "slowGrowth"];
    for (var i = 0; i < order.length; i++) {
      var key = order[i], it = issues[key];
      if (!it || it.days <= 0) continue;
      if (key === "slowGrowth" && it.impact < 9 && result.reason !== "late") continue;
      var c = CONTENT[key];
      causes.push({
        key: key,
        title: c.title,
        severity: severityOf(it.impact),
        days: it.days,
        period: periodText(it),
        impact: Math.round(it.impact),
        damagePct: pctOf(it.impact),
        damageText: "Ước tính góp phần làm giảm khoảng " + pctOf(it.impact) + "% tiềm năng năng suất/phẩm cấp.",
        direct: c.direct(it),
        indirect: c.indirect(state, it),
        fix: c.fix,
        sort: it.impact
      });
    }

    if (flags.residue > 0) {
      var itR = issues.residue;
      causes.push({
        key: "residue",
        title: VA.ISSUE_LABELS.residue,
        severity: severityOf(itR.impact),
        days: itR.days,
        period: periodText(itR),
        impact: Math.round(itR.impact),
        damagePct: pctOf(itR.impact),
        damageText: "Mỗi lần tồn dư trừ khoảng 6 điểm chất lượng và hạ phẩm cấp quả.",
        direct: "Bạn phun " + flags.sprays + " lần thuốc bảo vệ thực vật, trong đó " + flags.residue + " lần phun mù (chưa kiểm tra cây) hoặc phun hóa học/quá nhiều lần: dư lượng thuốc còn trên quả.",
        indirect: "Bạn phun khi chưa kiểm tra cây nên không biết đúng đối tượng, hoặc phun quá 4 lần khiến thuốc tích tụ.",
        fix: "Kiểm tra cây trước khi phun để xác định đúng đối tượng; ưu tiên biện pháp thủ công/sinh học, không phun quá 4 lần.",
        sort: itR.impact
      });
    }

    if (result.reason === "dead") {
      causes.unshift({
        key: "dead", title: "Cây đã chết trước khi thu hoạch", severity: "Nặng",
        days: state.day, period: "đến ngày " + state.day, impact: 100, damagePct: 100,
        damageText: "Toàn bộ vụ mùa mất trắng: không có sản lượng thu hoạch.",
        direct: "Sức khỏe cây giảm về 0 vào ngày " + state.day + " do các tổn thương cộng dồn từ môi trường và sâu bệnh.",
        indirect: "Xem các nguyên nhân bên dưới — chúng là yếu tố trực tiếp rút cạn sức khỏe của cây.",
        fix: "Xử lý sớm các dấu hiệu bất thường: tưới khi thiếu ẩm, thoát nước khi úng, bón phân cân đối và kiểm tra cây định kỳ.",
        sort: 1000
      });
    }

    if (result.reason === "late") {
      var slowParts = [];
      if (issues.drought.days) slowParts.push("thiếu nước " + issues.drought.days + " ngày");
      if (issues.nutrientDef.days) slowParts.push("thiếu dinh dưỡng " + issues.nutrientDef.days + " ngày");
      if (issues.heatFlower.days) slowParts.push("nắng nóng " + issues.heatFlower.days + " ngày");
      if (issues.pest.days) slowParts.push("sâu hại " + issues.pest.days + " ngày");
      if (issues.disease.days) slowParts.push("bệnh nấm " + issues.disease.days + " ngày");
      if (issues.dryFert.days) slowParts.push("bón phân khi đất khô");
      if (issues.waterlog.days) slowParts.push("ngập úng " + issues.waterlog.days + " ngày");
      causes.unshift({
        key: "late", title: "Chưa kịp chín trước ngày 70", severity: "Nặng",
        days: 70, period: "ngày 1–70", impact: 60, damagePct: 35,
        damageText: "Vụ mùa kết thúc khi quả mới đạt " + round1(result.ripeness) + "% độ chín (cần tối thiểu " + VA.HARVEST_MIN_RIPENESS + "% để thu hoạch" + (result.greenSale ? "); một phần quả xanh chỉ bán được giá rất thấp." : "); không thể bán quả."),
        direct: "Cây chưa hoàn tất giai đoạn đậu quả – chín trong 70 ngày do tăng trưởng chậm lại kéo dài.",
        indirect: slowParts.length ? "Các yếu tố làm chậm cây: " + slowParts.join(", ") + "." : "Không có yếu tố bất lợi rõ rệt — có thể do giai đoạn đầu bạn chưa tối ưu nước/dinh dưỡng cho cây bứt phá.",
        fix: "Chăm đều ngay từ giai đoạn thân lá (đủ nước, đủ dinh dưỡng, hạn chế sốc nhiệt) để cây vào hoa – đậu quả sớm hơn; giai đoạn quả chín giữ đất ẩm và đủ nắng.",
        sort: 900
      });
    }

    causes.sort(function (a, b) { return b.sort - a.sort; });
    for (i = 0; i < causes.length; i++) delete causes[i].sort;

    /* Điểm mạnh */
    var strengths = [];
    var avgHealth = result.avgHealth;
    if (result.harvested && avgHealth >= 80 && state.health >= 70) strengths.push("Cây khỏe khi thu hoạch (sức khỏe trung bình " + avgHealth + "/100).");
    if (issues.drought.days === 0) strengths.push("Chưa từng để đất thiếu nước dưới ngưỡng an toàn.");
    if (issues.waterlog.days === 0) strengths.push("Không để đất ngập úng ngày nào.");
    if (issues.pest.days === 0 && issues.disease.days === 0) strengths.push("Kiểm soát tốt sâu bệnh trong suốt vụ.");
    if (result.harvested && flags.sprays === 0 && !flags.residue && !issues.pest.days && !issues.disease.days) strengths.push("Kiểm soát dịch hại mà không dùng lượt phun trong mô phỏng.");
    if (flags.drain) strengths.push("Đầu tư rãnh thoát nước giúp phòng úng bền vững.");
    if (flags.trellis) strengths.push("Làm giàn & tỉa nhánh giúp tăng tỷ lệ đậu quả và giảm bệnh.");
    if (result.harvested && result.ripeness >= 85 && result.ripeness <= 100 && result.overripeDays === 0) strengths.push("Thu hoạch đúng độ chín (" + result.ripeness + "%) — tối ưu năng suất và phẩm cấp.");
    if (state.soil.organicMatter >= 65) strengths.push("Đất được cải thiện độ mùn (" + Math.round(state.soil.organicMatter) + "/100).");
    if (result.profit > 0 && result.costs.total <= 200000) strengths.push("Chi tiêu tiết kiệm (tổng chi phí " + U.fmtMoney(result.costs.total) + ") nhưng vẫn có lãi.");
    if (result.gradeA >= 75 && result.harvested) strengths.push("Tỷ lệ quả loại A cao (" + result.gradeA + "%).");
    if (!strengths.length) strengths.push("Chưa có điểm nổi bật rõ rệt — hãy xem các nguyên nhân bên trên để cải thiện ở vụ sau.");

    return { causes: causes, strengths: strengths };
  }

  /* ---------------- Dự báo & cảnh báo ---------------- */

  function getWarnings(state) {
    var out = [];
    if (!state || state.status !== "active") return out;
    var w = state.weather[state.day - 1];
    var phase = P[state.phase], soil = state.soil, hidden = state.hidden, flags = state.flags;
    var inspectedRecently = hidden.inspectedDay >= state.day - 2;
    var i;

    if (soil.moisture < phase.minMoisture) {
      out.push({ tone: soil.moisture < phase.minMoisture * 0.72 ? "danger" : "warn", text: "Đất đang thiếu nước (" + Math.round(soil.moisture) + "% < ngưỡng " + phase.minMoisture + "% của giai đoạn): nên tưới ngay." });
    }
    if (soil.moisture > 90) out.push({ tone: "danger", text: "Đất quá ẩm (" + Math.round(soil.moisture) + "%): nguy cơ ngập úng, rễ thiếu oxy. Hạn chế tưới, tìm cách thoát nước." });
    if (soil.nutrients < 24) out.push({ tone: "warn", text: "Dinh dưỡng khả dụng thấp (" + Math.round(soil.nutrients) + "/100): cây sẽ thiếu chất — nên bón phân." });
    if (soil.nutrients > 85) out.push({ tone: "warn", text: "Dinh dưỡng vượt 85/100: nguy cơ thừa phân, sốc rễ và thu hút sâu hại." });

    if (inspectedRecently && hidden.pest >= 15) {
      out.push({ tone: hidden.pest >= 55 ? "danger" : "warn", text: "Sâu hại mức " + Math.round(hidden.pest) + "/100 (" + (hidden.pest >= 35 ? "cao" : "đáng lưu ý") + ") — kiểm tra lá và chọn biện pháp phù hợp với sâu." });
    } else if (hidden.pest >= 40) {
      out.push({ tone: hidden.pest >= 60 ? "danger" : "warn", text: "Cây có dấu hiệu bị sâu hại tấn công (lá bị cắn, quả có vết đục) — nên kiểm tra cây để xác định mức độ." });
    }
    if (inspectedRecently && hidden.disease >= 15) {
      out.push({ tone: hidden.disease >= 55 ? "danger" : "warn", text: "Bệnh nấm mức " + Math.round(hidden.disease) + "/100 (" + (hidden.disease >= 35 ? "cao" : "đáng lưu ý") + ") — nên xử lý sớm." });
    } else if (hidden.disease >= 40) {
      out.push({ tone: hidden.disease >= 60 ? "danger" : "warn", text: "Lá/thân có dấu hiệu bệnh nấm (đốm, héo rũ) — nên kiểm tra cây để xác định mức độ." });
    }

    if (w && w.temp > 34) {
      if (state.phase === 3) out.push({ tone: "danger", text: "Hôm nay " + Math.round(w.temp) + "°C ở giai đoạn ra hoa: hoa dễ rụng! Nếu chưa che nắng/hạn chế sốc nhiệt, tỷ lệ đậu quả sẽ giảm." });
      else out.push({ tone: "warn", text: "Hôm nay nắng nóng " + Math.round(w.temp) + "°C: cây thoát hơi mạnh, dễ sốc nhiệt và chậm lớn." });
    }
    if (w && w.type === "heavy" && state.day > 1) {
      out.push({ tone: "danger", text: "Hôm nay mưa lớn " + Math.round(w.rain) + " mm — nguy cơ úng đất và rửa trôi phân." + (state.phase === 5 && state.plant.ripeness >= 85 ? " Quả chín gặp mưa lớn dễ nứt: cân nhắc thu hoạch sớm!" : "") });
    }

    var next = state.weather[state.day];
    if (next) {
      if (next.temp > 34) out.push({ tone: "info", text: "Dự báo ngày mai nắng nóng " + Math.round(next.temp) + "°C — có thể che nắng hoặc giữ đất đủ ẩm từ hôm nay." });
      if (next.type === "heavy" || next.rain >= 40) out.push({ tone: "info", text: "Dự báo ngày mai mưa lớn (" + Math.round(next.rain) + " mm) — cân nhắc làm rãnh thoát/che mưa, hạn chế tưới hôm nay." });
    }

    if (state.phase === 5) {
      if (state.plant.ripeness >= 100) {
        out.push({ tone: "danger", text: "Quả đã chín 100%! Để thêm ngày sẽ quá chín, giảm chất lượng và rụng quả — hãy thu hoạch ngay." });
      } else if (state.plant.ripeness >= VA.HARVEST_MIN_RIPENESS) {
        out.push({ tone: "success", text: "Quả đã đủ chín (" + round1(state.plant.ripeness) + "%) — có thể thu hoạch" + (state.plant.ripeness >= 85 ? " ở mức tối ưu." : "; chín 85–100% sẽ cho phẩm cấp và giá bán tốt hơn.") });
      }
    }
    if (state.phase < 5 && state.day >= 60) {
      out.push({ tone: "warn", text: "Chỉ còn " + (MAX_DAY - state.day) + " ngày tới hạn vụ (ngày 70) mà cây chưa vào giai đoạn chín — hãy chăm đều nước, dinh dưỡng và hạn chế để cây bị sốc." });
    } else if (state.phase === 5 && state.plant.ripeness < VA.HARVEST_MIN_RIPENESS && state.day >= 64) {
      out.push({ tone: "warn", text: "Chỉ còn " + (MAX_DAY - state.day) + " ngày; quả cần đạt tối thiểu 60% độ chín để thu hoạch được." });
    }
    if (flags.pumpBroken) out.push({ tone: "warn", text: "Bơm tưới đang hỏng: mỗi lần tưới chỉ đạt 75% lượng nước." });

    var soilInspectedRecently = hidden.soilInspectedDay >= state.day - 7;
    if (soil.ph < 5.6 && (soilInspectedRecently || soil.ph < 5.4)) out.push({ tone: "info", text: "pH đất thấp (" + soil.ph.toFixed(2) + ") — nên bón vôi để cây hấp thu dinh dưỡng tốt hơn." });

    return out.slice(0, 9);
  }

  /* ---------------- Tiện ích cho UI ---------------- */

  function visualIndex(state) {
    if (state.phase === 0) return state.growth >= P[0].growthEnd * 0.45 ? 1 : 0;
    var map = { 1: 2, 2: 3, 3: 4, 4: 5, 5: 6 };
    return map[state.phase] !== undefined ? map[state.phase] : 6;
  }

  function visual(state) {
    return VA.VISUALS[visualIndex(state)];
  }

  function phaseProgress(state) {
    if (state.phase >= 5) {
      return { pct: clamp(Math.round(state.plant.ripeness), 0, 100), label: "Độ chín " + round1(state.plant.ripeness) + "%" };
    }
    var start = state.phase === 0 ? 0 : P[state.phase - 1].growthEnd;
    var end = P[state.phase].growthEnd;
    var pct = clamp(Math.round(((state.growth - start) / (end - start)) * 100), 0, 100);
    return { pct: pct, label: "Tiến độ giai đoạn " + pct + "%" };
  }

  function statusEffects(state) {
    var out = [], w = state.weather[state.day - 1] || {}, soil = state.soil, phase = P[state.phase], eff = state.effects;
    if (state.status === "ended" && state.result && state.result.reason === "dead") { out.push({ id: "dead", label: "Cây đã chết", tone: "danger" }); return out; }
    if (state.hidden.pest >= 30) out.push({id:"pest",label:"Dấu sâu hại",tone:"warn"});
    if (state.hidden.disease >= 30) out.push({id:"fungus",label:"Dấu bệnh nấm",tone:"warn"});
    if (state.health < 55) out.push({id:"weak",label:"Cây suy yếu",tone:"danger"});
    if (soil.moisture < phase.minMoisture) out.push({ id: "drought", label: "Thiếu nước", tone: soil.moisture < phase.minMoisture * 0.72 ? "danger" : "warn" });
    if (soil.moisture > 90) out.push({ id: "waterlog", label: "Ngập úng", tone: "danger" });
    if (soil.nutrients < 24) out.push({ id: "nutrientDef", label: "Thiếu dinh dưỡng", tone: "warn" });
    if (soil.nutrients > 85) out.push({ id: "nutrientExcess", label: "Thừa dinh dưỡng", tone: "warn" });
    if (w.temp > 34) out.push({ id: "heat", label: "Nắng nóng " + Math.round(w.temp) + "°C", tone: phase.id === 3 ? "danger" : "warn" });
    if (w.type === "heavy") out.push({ id: "heavy", label: "Mưa lớn", tone: "warn" });
    if (eff.shadeDays > 0) out.push({ id: "shade", label: "Có lưới che (" + eff.shadeDays + " ngày)", tone: "info" });
    if (eff.mulchDays > 0) out.push({ id: "mulch", label: "Đã phủ gốc (" + eff.mulchDays + " ngày)", tone: "info" });
    if (eff.slowReleaseDays > 0) out.push({ id: "slowRelease", label: "Phân nhả chậm (" + eff.slowReleaseDays + " ngày)", tone: "info" });
    if (eff.heatToleranceDays > 0) out.push({ id: "heatTol", label: "Tăng chịu nhiệt (" + eff.heatToleranceDays + " ngày)", tone: "info" });
    if (eff.droughtAdaptDays > 0) out.push({ id: "droughtAdapt", label: "Tỉa lá chống hạn (" + eff.droughtAdaptDays + " ngày)", tone: "info" });
    if (eff.rainCoverDays > 0) out.push({ id: "rainCover", label: "Mái che mưa (" + eff.rainCoverDays + " ngày)", tone: "info" });
    if (state.flags.pumpBroken) out.push({ id: "pump", label: "Bơm tưới hỏng", tone: "warn" });
    return out;
  }

  function describeAction(state, id) {
    var disabled = false, reason = "", note = "";
    if (!state || state.status !== "active") { disabled = true; reason = "Vụ mùa đã kết thúc"; return { disabled: disabled, reason: reason, note: note }; }
    if (state.events.pending) { disabled = true; reason = "Cần xử lý sự kiện đang chờ trước"; return { disabled: disabled, reason: reason, note: note }; }
    var flags = state.flags, daily = state.daily, eff = state.effects, soil = state.soil, inv = state.inventory, plant = state.plant;

    switch (id) {
      case "care_fungus":
        note = "12.000đ · giảm áp lực nấm · cách 4 ngày";
        if (state.hidden.inspectedDay !== state.day) reason = "Kiểm tra cây hôm nay trước";
        else if (state.hidden.disease < 15) reason = "Áp lực nấm thấp";
        else if (state.day - (state.lastCare || -99) < 4) reason = "Chờ đến ngày " + (state.lastCare+4);
        else if (state.money < 12000) reason = "Thiếu tiền công";
        disabled = !!reason;
        break;
      case "water_small":
      case "water":
        var litres = id === "water_small" ? 5 : 15;
        if (daily.watered >= L.waterPerDay) { disabled = true; reason = "Đã tưới tối đa " + L.waterPerDay + " lần hôm nay"; }
        else if (inv.water < litres) { disabled = true; reason = "Còn " + inv.water + " L · cần " + litres + " L cho lượt này"; }
        else {
          var gain = gainFor(state, litres);
          note = "Bể còn " + Math.round(inv.water) + " L · đã tưới " + daily.watered + "/" + L.waterPerDay + " · đất +" + gain + "% ẩm";
          if (soil.moisture >= 88) note += " · đất đã rất ẩm!";
        }
        break;
      case "fertilize_organic":
        if (flags.organicCount >= L.organicSeason) { disabled = true; reason = "Đã bón hữu cơ tối đa " + L.organicSeason + " lần/vụ"; }
        else if (state.day - daily.lastOrganicDay < L.organicGapDays) { disabled = true; reason = "Cần cách " + (L.organicGapDays - (state.day - daily.lastOrganicDay)) + " ngày nữa"; }
        else if (inv.organic < 1) { disabled = true; reason = "Hết phân hữu cơ — mua ở Kho vật tư"; }
        else note = "Kho: " + inv.organic + " bao · đã bón " + flags.organicCount + "/" + L.organicSeason + " · tăng độ mùn + giữ ẩm";
        break;
      case "fertilize_npk":
        if (flags.npkCount >= L.npkSeason) { disabled = true; reason = "Đã bón NPK tối đa " + L.npkSeason + " lần/vụ"; }
        else if (state.day - daily.lastNpkDay < L.npkGapDays) { disabled = true; reason = "Cần cách " + (L.npkGapDays - (state.day - daily.lastNpkDay)) + " ngày nữa"; }
        else if (inv.npk < 1) { disabled = true; reason = "Hết NPK — mua ở Kho vật tư"; }
        else {
          note = "Kho: " + inv.npk + " gói · đã bón " + flags.npkCount + "/" + L.npkSeason;
          if (soil.moisture < 38) note += " · CẢNH BÁO: đất khô (" + Math.round(soil.moisture) + "%) sẽ gây sốc rễ!";
          else if (soil.nutrients > 78) note += " · CẢNH BÁO: đất đã giàu dinh dưỡng!";
        }
        break;
      case "mulch":
        if (eff.mulchDays > 0) { disabled = true; reason = "Gốc còn được phủ " + eff.mulchDays + " ngày"; }
        else if (inv.mulch < 1) { disabled = true; reason = "Hết màng phủ — mua ở Kho vật tư"; }
        else note = "Kho: " + inv.mulch + " bó · giảm ~42% bốc hơi trong 6 ngày";
        break;
      case "inspect_plant":
        if (daily.lastInspectPlantDay === state.day) { disabled = true; reason = "Hôm nay đã kiểm tra cây"; }
        else note = "Miễn phí · 1 lần/ngày · xem chính xác sâu bệnh ẩn";
        break;
      case "inspect_soil":
        if (state.day - daily.lastInspectSoilDay < L.inspectSoilGapDays) { disabled = true; reason = "Còn " + (L.inspectSoilGapDays - (state.day - daily.lastInspectSoilDay)) + " ngày nữa mới kiểm tra đất lại"; }
        else if (state.money < VA.COSTS.inspectSoil) { disabled = true; reason = "Không đủ tiền (" + U.fmtMoney(VA.COSTS.inspectSoil) + ")"; }
        else note = U.fmtMoney(VA.COSTS.inspectSoil) + " · ước tính dự trữ và dự báo ẩm sau tưới";
        break;
      case "pest_control":
        var earlyOk = state.hidden.inspectedDay >= state.day - 2;
        if (state.day - daily.lastSprayDay < L.pestGapDays) { disabled = true; reason = "Cần cách " + (L.pestGapDays - (state.day - daily.lastSprayDay)) + " ngày nữa"; }
        else if (inv.pesticide < 1) { disabled = true; reason = "Hết thuốc sinh học — mua ở Kho vật tư"; }
        else if (!earlyOk || state.hidden.pest < 15) { disabled = true; reason = earlyOk ? "Áp lực sâu thấp" : "Kiểm tra cây trước"; }
        else note = "Kho: " + inv.pesticide + " liều · chỉ tác động lên sâu";
        break;
      case "shade":
        if (eff.shadeDays > 0) { disabled = true; reason = "Lưới che còn hiệu lực " + eff.shadeDays + " ngày"; }
        else if (flags.shadeCount >= L.shadeSeason) { disabled = true; reason = "Đã dùng tối đa " + L.shadeSeason + " lần/vụ"; }
        else if (state.money < VA.COSTS.shade) { disabled = true; reason = "Không đủ tiền (" + U.fmtMoney(VA.COSTS.shade) + ")"; }
        else note = U.fmtMoney(VA.COSTS.shade) + " · che 4 ngày · còn " + (L.shadeSeason - flags.shadeCount) + " lượt";
        break;
      case "drain":
        if (flags.drain) { disabled = true; reason = "Đã có rãnh thoát cho cả vụ"; }
        else if (state.money < VA.COSTS.drain) { disabled = true; reason = "Không đủ tiền (" + U.fmtMoney(VA.COSTS.drain) + ")"; }
        else note = U.fmtMoney(VA.COSTS.drain) + " · một lần, hiệu lực cả vụ";
        break;
      case "prune":
        if (flags.trellis) { disabled = true; reason = "Đã làm giàn & tỉa nhánh"; }
        else if (state.phase !== 2 && state.phase !== 3) { disabled = true; reason = "Chỉ làm được ở giai đoạn thân lá / ra hoa"; }
        else if (state.money < VA.COSTS.prune) { disabled = true; reason = "Không đủ tiền (" + U.fmtMoney(VA.COSTS.prune) + ")"; }
        else note = U.fmtMoney(VA.COSTS.prune) + " · tăng đậu quả, giảm bệnh";
        break;
      case "lime":
        if (flags.limeCount >= L.limeSeason) { disabled = true; reason = "Đã bón vôi tối đa " + L.limeSeason + " lần/vụ"; }
        else if (state.day - daily.lastLimeDay < L.limeGapDays) { disabled = true; reason = "Cần cách " + (L.limeGapDays - (state.day - daily.lastLimeDay)) + " ngày nữa"; }
        else if (state.money < VA.COSTS.lime) { disabled = true; reason = "Không đủ tiền (" + U.fmtMoney(VA.COSTS.lime) + ")"; }
        else note = U.fmtMoney(VA.COSTS.lime) + " · pH +0,45 · còn " + (L.limeSeason - flags.limeCount) + " lượt";
        break;
      case "harvest":
        if (state.phase < 5) { disabled = true; reason = "Quả chưa chín (cây đang ở giai đoạn “" + P[state.phase].name + "”)"; }
        else if (plant.ripeness < VA.HARVEST_MIN_RIPENESS) { disabled = true; reason = "Quả mới chín " + round1(plant.ripeness) + "% — cần tối thiểu " + VA.HARVEST_MIN_RIPENESS + "%"; }
        else {
          note = "Độ chín " + round1(plant.ripeness) + "%" + (plant.ripeness >= 85 ? " — mức tối ưu!" : " — chín 85–100% cho giá tốt hơn");
          if (plant.ripeness >= 100) note = "ĐÃ CHÍN 100% — thu hoạch ngay kẻo quá chín!";
        }
        break;
    }
    return { disabled: disabled, reason: reason, note: note };
  }

  function estimateHarvest(state) {
    if (!state || state.status !== "active") return null;
    var plant = state.plant, flags = state.flags;
    var r = plant.ripeness;
    var avgHealth = plant.daysCount > 0 ? plant.healthSum / plant.daysCount : state.health;
    var damage = clamp(plant.fruitDamage + plant.overripeDays * 0.04, 0, 0.85);
    var marketable = Math.max(0, plant.fruitCount * (1 - damage));
    var avgWeight = 0.18 * (0.8 + 0.25 * (avgHealth / 100));
    var sizeFactor = 0.72 + 0.28 * Math.min(1, r / 100);
    var yieldKg = round1(marketable * avgWeight * sizeFactor);
    var rPriceFactor = Math.max(0.5, (r >= 85 ? 1 : r >= 75 ? 0.9 : 0.8) - plant.overripeDays * 0.08);
    var quality = Math.round(clamp(avgHealth * 0.34 + (1 - damage) * 28 + (r >= 85 ? 14 : r >= 70 ? 9 : 5)
      + (flags.trellis ? 4 : 0) + (state.soil.organicMatter >= 60 ? 4 : 0)
      - flags.residue * 6 - plant.overripeDays * 6 - (flags.sprays > 4 ? 4 : 0), 0, 100));
    var gradeA = Math.round(clamp((quality - 42) * 1.85, 0, 100));
    var priceFactor = 0.82 + 0.33 * (gradeA / 100);
    var pricePerKg = Math.round(VA.BASE_PRICE * state.market.mult * rPriceFactor * priceFactor / 100) * 100;
    return {
      ripeness: round1(r), yieldKg: yieldKg, gradeA: gradeA, qualityScore: quality,
      pricePerKg: pricePerKg, revenue: Math.round(yieldKg * pricePerKg),
      profit: Math.round(yieldKg * pricePerKg) - state.spent.total,
      fruitCount: plant.fruitCount, damagePct: Math.round(damage * 100),
      optimal: r >= 85 && r <= 100 && plant.overripeDays === 0
    };
  }

  /* ---------------- Thành tựu ---------------- */

  function countDroughtDays(state) { return state.issues.drought ? state.issues.drought.days : 0; }

  function evalAchievements(state, result) {
    var ids = [];
    if (result.harvested) ids.push("first_harvest");
    if (result.harvested && result.profit >= 250000) ids.push("golden_farmer");
    if (result.harvested && result.yieldKg >= 10 && result.gradeA >= 75) ids.push("perfect_crop");
    if (result.harvested && state.flags.sprays === 0 && result.profit > 0) ids.push("sustainable");
    if (result.harvested && countDroughtDays(state) >= 4 && result.profit > 0) ids.push("drought_master");
    if (result.harvested && result.profit > 0 && result.costs.total <= 170000) ids.push("budget_master");
    return ids;
  }

  /* ---------------- Xuất API ---------------- */

  VA.Sim = {
    quote: quote,
    generateWeather: generateWeather,
    createSeason: createSeason,
    beginDay: beginDay,
    endDay: endDay,
    advanceDay: advanceDay,
    maybeTriggerEvent: maybeTriggerEvent,
    applyEventChoice: applyEventChoice,
    applyAction: applyAction,
    buySupply: buySupply,
    canHarvest: canHarvest,
    harvest: harvest,
    finishUnharvested: finishUnharvested,
    buildReport: buildReport,
    getWarnings: getWarnings,
    visualIndex: visualIndex,
    visual: visual,
    phaseProgress: phaseProgress,
    statusEffects: statusEffects,
    describeAction: describeAction,
    estimateHarvest: estimateHarvest,
    evalAchievements: evalAchievements,
    summarizeWeather: summarizeWeather,
    round3: round3
  };
  // Hàm phụ trợ dùng bởi module sự kiện
  VA.addResidue = addResidue;
  VA.noteIssue = noteIssue;
})();
