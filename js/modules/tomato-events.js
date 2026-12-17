/* =========================================================
   tomato-events.js – Hệ thống sự kiện động của "Vườn ảo"
   Mỗi sự kiện xuất hiện theo điều kiện môi trường / cây trồng /
   lịch sử chăm sóc; mỗi phương án có lợi ích và cái giá riêng.
   ========================================================= */
(function () {
  "use strict";

  var VA = window.VuonAo = window.VuonAo || {};
  var U = VA.util;
  var L = VA.LIMITS;

  function clamp(v, a, b) { return U.clamp(v, a, b); }
  function canHarvest(state) {
    return state.phase === 5 && state.plant.ripeness >= VA.HARVEST_MIN_RIPENESS;
  }
  function upcoming(state, count) {
    return state.weather.slice(state.day, state.day + count);
  }
  function hasUpcomingHeat(state) {
    return upcoming(state, 3).some(function (w) { return w.temp >= 35; });
  }
  var EVENTS = [
    /* ---------- 1. Nắng nóng kéo dài ---------- */
    {
      id: "heatwave_warn", icon: "🔥", tone: "warn", priority: 90, cooldown: 12,
      title: "Nắng nóng kéo dài",
      text: function (state) {
        return "Dự báo " + state.day + "–" + Math.min(VA.MAX_DAY, state.day + 3) +
          " có nắng nóng trên 35°C. " + (state.phase === 3
            ? "Cây đang ra hoa — nhiệt độ cao có thể làm rụng hoa, giảm tỷ lệ đậu quả."
            : "Nhiệt độ cao làm cây thoát hơi nước mạnh và dễ sốc nhiệt.");
      },
      when: function (state) {
        return state.phase >= 1 && hasUpcomingHeat(state);
      },
      choices: [
        {
          id: "shade", label: "Dựng lưới che nắng", cost: 40000,
          desc: "Giảm sốc nhiệt cho cây trong 4 ngày; đổi lại giảm nhẹ ánh sáng.",
          disabled: function (state) {
            if (state.effects.shadeDays > 0) return "Lưới che đang hoạt động";
            if (state.money < VA.COSTS.shade) return "Không đủ tiền";
            return "";
          },
          apply: function (state) {
            U.spend(state, VA.COSTS.shade, "actions");
            state.effects.shadeDays = Math.max(state.effects.shadeDays, 4);
            state.flags.shadeCount += 1;
            U.decision(state, "Dựng lưới che ứng phó nắng nóng", VA.COSTS.shade);
            U.log(state, "Đã dựng lưới che nắng trong 4 ngày.", "success");
            return { text: "Lưới che giúp cây bớt sốc nhiệt. Hãy theo dõi độ ẩm vì trời nóng vẫn bốc hơi nhanh.", tone: "success" };
          }
        },
        {
          id: "water_extra", label: "Tưới bù giữ ẩm (25 L)", cost: 0,
          desc: "Dùng 25 L nước trong bể để tăng độ ẩm đất trước đợt nóng.",
          disabled: function (state) {
            if (state.inventory.water < 25) return "Bể không đủ 25 L nước";
            return "";
          },
          apply: function (state) {
            state.inventory.water -= 25;
            state.soil.moisture = clamp(state.soil.moisture + 24, 0, 100);
            U.decision(state, "Tưới bù giữ ẩm trước nắng nóng (25 L)", 0);
            U.log(state, "Tưới bù 25 L trước đợt nắng nóng.", "info");
            return { text: "Đất được cấp thêm nước. Nếu đất vốn đã ẩm cao, hãy cẩn thận kẻo úng khi tưới thêm.", tone: "info" };
          }
        },
        {
          id: "potassium", label: "Phun kali chống sốc nhiệt", cost: 24000,
          desc: "Tăng sức chịu nhiệt cho cây trong 3 ngày, bảo vệ hoa đang nở.",
          disabled: function (state) { return state.money < 24000 ? "Không đủ tiền" : ""; },
          apply: function (state) {
            U.spend(state, 24000, "events");
            state.effects.heatToleranceDays = Math.max(state.effects.heatToleranceDays, 3);
            U.decision(state, "Phun kali chống sốc nhiệt", 24000);
            U.log(state, "Phun kali giúp cây chịu nhiệt tốt hơn trong 3 ngày.", "success");
            return { text: "Kali giúp cây giữ nước tốt hơn và hạn chế rụng hoa khi trời nóng.", tone: "success" };
          }
        },
        {
          id: "ignore", label: "Phó mặc thời tiết", cost: 0,
          desc: "Không tốn kém, nhưng cây phải tự chống chịu nắng nóng.",
          disabled: function () { return ""; },
          apply: function (state) {
            U.decision(state, "Không phòng ngừa nắng nóng", 0);
            U.log(state, "Không phòng ngừa nắng nóng — cây sẽ tự chống chịu.", "warn");
            return { text: "Không có biện pháp bảo vệ. Theo dõi sức khỏe cây những ngày tới.", tone: "warn" };
          }
        }
      ]
    },

    /* ---------- 2. Hạn hán / thiếu nước kéo dài ---------- */
    {
      id: "drought", icon: "🏜", tone: "danger", priority: 85, cooldown: 9,
      title: "Hạn hán kéo dài",
      text: function (state) {
        return "Đất đã khô dưới ngưỡng an toàn " + Math.max(1, state.plant.consecutiveDry) +
          " ngày liên tiếp (độ ẩm hiện tại " + Math.round(state.soil.moisture) +
          "%). Cây đang đóng khí khổng, ngừng quang hợp và chậm lớn.";
      },
      when: function (state) {
        var stillDry = state.soil.moisture < VA.PHASES[state.phase].minMoisture + 6;
        return (state.plant.consecutiveDry >= 2 && stillDry) || (state.day > 2 && state.soil.moisture < 22);
      },
      choices: [
        {
          id: "deep_water", label: "Tưới đẫm 30 L", cost: 0,
          desc: "Cấp nước ngay lập tức, tăng khoảng 36% độ ẩm đất.",
          disabled: function (state) { return state.inventory.water < 30 ? "Bể không đủ 30 L nước" : ""; },
          apply: function (state) {
            state.inventory.water -= 30;
            state.soil.moisture = clamp(state.soil.moisture + 36, 0, 100);
            U.decision(state, "Tưới đẫm cứu hạn (30 L)", 0);
            U.log(state, "Tưới đẫm 30 L để cứu hạn.", "success");
            return { text: "Đất được cấp ẩm trở lại. Với đất cát, hãy chia nhỏ nhiều lần tưới thay vì tưới một lần thật nhiều.", tone: "success" };
          }
        },
        {
          id: "buy_emergency", label: "Mua nước khẩn cấp (+60 L)", cost: 30000,
          desc: "Mua 60 L nước bổ sung vào bể ngay trong ngày.",
          disabled: function (state) {
            if (state.money < 30000) return "Không đủ tiền";
            if (VA.WATER_CAP - state.inventory.water < 60) return "Bể thiếu chỗ cho 60 L. Mua theo dung tích còn trống ở kho sau sự kiện.";
            return "";
          },
          apply: function (state) {
            U.spend(state, 30000, "events");
            state.inventory.water = Math.min(VA.WATER_CAP, state.inventory.water + 60);
            U.decision(state, "Mua nước khẩn cấp (+60 L)", 30000);
            U.log(state, "Mua 60 L nước khẩn cấp.", "info");
            return { text: "Bể đã có thêm nước, nhưng bạn vẫn cần ra tay tưới cho cây.", tone: "info" };
          }
        },
        {
          id: "prune_leaves", label: "Tỉa bớt lá để giảm thoát hơi", cost: 0,
          desc: "Giảm khoảng 25% lượng nước bốc hơi trong 4 ngày; đổi lại cây chậm lớn hơn đôi chút.",
          disabled: function () { return ""; },
          apply: function (state) {
            state.effects.droughtAdaptDays = Math.max(state.effects.droughtAdaptDays, 4);
            state.health = clamp(state.health - 1, 0, 100);
            U.decision(state, "Tỉa bớt lá giảm thoát hơi", 0);
            U.log(state, "Tỉa bớt lá để hạn chế mất nước.", "warn");
            return { text: "Cây giảm thoát hơi nước nhưng quang hợp cũng giảm nhẹ trong vài ngày.", tone: "warn" };
          }
        },
        {
          id: "ignore", label: "Chịu hạn, chờ mưa", cost: 0,
          desc: "Không làm gì. Rủi ro cây suy kiệt tăng cao nếu hạn tiếp diễn.",
          disabled: function () { return ""; },
          apply: function (state) {
            U.decision(state, "Chịu hạn, chờ mưa", 0);
            U.log(state, "Để cây chịu hạn, chờ mưa.", "danger");
            return { text: "Cây tiếp tục mất nước. Nếu đất khô thêm, thiệt hại sẽ rất nặng.", tone: "danger" };
          }
        }
      ]
    },

    /* ---------- 3. Mưa lớn kéo dài ---------- */
    {
      id: "heavy_rain", icon: "⛈", tone: "warn", priority: 85, cooldown: 9,
      title: "Mưa lớn kéo dài",
      text: function (state) {
        return "Dự báo mưa lớn sắp tới. Mưa nhiều kéo dài có thể gây ngập úng, rửa trôi dinh dưỡng" +
          (state.soilType === "set" ? " — đất sét của bạn rất dễ bị úng." : ".") +
          (canHarvest(state) ? " Quả hiện đã đủ chín, bạn có thể thu hoạch sớm để tránh rủi ro." : "");
      },
      when: function (state) {
        if (state.phase < 1) return false;
        var w = upcoming(state, 2);
        return w.some(function (d) { return d.type === "heavy" || d.rain >= 45; });
      },
      choices: [
        {
          id: "furrow", label: "Đào rãnh thoát nước", cost: VA.COSTS.drain,
          desc: "Đầu tư vĩnh viễn cho cả vụ: nước thừa thoát nhanh, hạn chế ngập úng và rửa trôi phân.",
          disabled: function (state) {
            if (state.flags.drain) return "Đã có rãnh thoát nước";
            return state.money < VA.COSTS.drain ? "Không đủ tiền" : "";
          },
          apply: function (state) {
            U.spend(state, VA.COSTS.drain, "actions");
            state.flags.drain = true;
            U.decision(state, "Đào rãnh thoát nước", VA.COSTS.drain);
            U.log(state, "Đã làm rãnh thoát nước cho cả vụ.", "success");
            return { text: "Rãnh thoát nước giúp đất không bị ngâm nước lâu sau mưa lớn.", tone: "success" };
          }
        },
        {
          id: "cover", label: "Che bạt gốc hạn chế ngập", cost: 30000,
          desc: "Giảm khoảng 40% lượng nước mưa thấm vào gốc trong 3 ngày tới.",
          disabled: function (state) { return state.money < 30000 ? "Không đủ tiền" : ""; },
          apply: function (state) {
            U.spend(state, 30000, "events");
            state.effects.rainCoverDays = Math.max(state.effects.rainCoverDays, 3);
            U.decision(state, "Che bạt gốc trước mưa lớn", 30000);
            U.log(state, "Che bạt gốc để hạn chế nước mưa tràn vào.", "info");
            return { text: "Bạt giúp giảm nước thấm nhưng không chống được mưa quá lớn kéo dài.", tone: "info" };
          }
        },
        {
          id: "harvest_early", label: "Thu hoạch sớm trước mưa", cost: 0,
          desc: "Chỉ dùng được khi quả đã đạt độ chín tối thiểu (≥60%). Tránh nứt quả, thối quả do mưa.",
          disabled: function (state) { return canHarvest(state) ? "" : "Quả chưa đủ chín để thu hoạch"; },
          harvestNow: true,
          apply: function (state) {
            U.decision(state, "Thu hoạch sớm trước mưa lớn", 0);
            return { text: "Bạn quyết định thu hoạch sớm để tránh rủi ro mưa lớn.", tone: "info" };
          }
        },
        {
          id: "ignore", label: "Theo dõi diễn biến", cost: 0,
          desc: "Tiết kiệm chi phí, nhưng nếu mưa lớn kéo dài cây có thể bị úng.",
          disabled: function () { return ""; },
          apply: function (state) {
            U.decision(state, "Không phòng ngừa mưa lớn", 0);
            U.log(state, "Không phòng ngừa mưa lớn — theo dõi diễn biến.", "warn");
            return { text: "Hãy chuẩn bị tinh thần xử lý nếu đất bị ngập.", tone: "warn" };
          }
        }
      ]
    },

    /* ---------- 4. Ngập úng ---------- */
    {
      id: "waterlog", icon: "🌊", tone: "danger", priority: 88, cooldown: 8,
      title: "Ngập úng — rễ thiếu oxy",
      text: function (state) {
        return "Đất đã bão hòa nước " + Math.max(2, state.plant.consecutiveWet) +
          " ngày (độ ẩm " + Math.round(state.soil.moisture) +
          "%). Rễ cây không hô hấp được, dễ thối rễ và bùng phát bệnh nấm.";
      },
      when: function (state) { return (state.plant.consecutiveWet >= 2 && state.soil.moisture > 86) || state.soil.moisture > 94; },
      choices: [
        {
          id: "quick_drain", label: "Khơi rãnh thoát nước gấp", cost: 0,
          desc: "Hạ độ ẩm đất ngay lập tức; nếu chưa có rãnh sẽ làm luôn rãnh thoát cho cả vụ.",
          disabled: function (state) {
            var cost = state.flags.drain ? 12000 : VA.COSTS.drain;
            return state.money < cost ? "Không đủ tiền" : "";
          },
          apply: function (state) {
            var cost = state.flags.drain ? 12000 : VA.COSTS.drain;
            U.spend(state, cost, "actions");
            if (!state.flags.drain) state.flags.drain = true;
            state.soil.moisture = clamp(state.soil.moisture - 16, 0, 100);
            U.decision(state, "Khơi rãnh thoát nước gấp", cost);
            U.log(state, "Khơi rãnh thoát nước gấp, hạ độ ẩm đất.", "success");
            return { text: "Nước được rút bớt. Rễ cây sẽ hồi phục nếu không bị ngâm quá lâu.", tone: "success" };
          }
        },
        {
          id: "lime_absorb", label: "Rải vôi bột khô hút ẩm", cost: 25000,
          desc: "Giảm khoảng 10% độ ẩm đất và tăng nhẹ pH.",
          disabled: function (state) { return state.money < 25000 ? "Không đủ tiền" : ""; },
          apply: function (state) {
            U.spend(state, 25000, "events");
            state.soil.moisture = clamp(state.soil.moisture - 10, 0, 100);
            state.soil.ph = clamp(state.soil.ph + 0.15, 4, 8);
            U.decision(state, "Rải vôi bột hút ẩm", 25000);
            U.log(state, "Rải vôi bột để hút ẩm mặt đất.", "info");
            return { text: "Mặt đất bớt nhớt, nhưng nước ngầm trong đất vẫn cần thời gian để ráo.", tone: "info" };
          }
        },
        {
          id: "wait_dry", label: "Ngưng tưới, chờ đất ráo", cost: 0,
          desc: "Không tốn tiền, nhưng đất ẩm lâu dễ phát sinh bệnh nấm.",
          disabled: function () { return ""; },
          apply: function (state) {
            state.soil.moisture = clamp(state.soil.moisture - 4, 0, 100);
            state.hidden.disease = clamp(state.hidden.disease + 3, 0, 100);
            U.decision(state, "Ngưng tưới, chờ đất ráo", 0);
            U.log(state, "Chờ đất tự ráo — nguy cơ bệnh nấm tăng nhẹ.", "warn");
            return { text: "Đất sẽ tự ráo chậm; hãy chuẩn bị đối phó bệnh nấm nếu ẩm kéo dài.", tone: "warn" };
          }
        },
        {
          id: "ignore", label: "Bỏ qua", cost: 0,
          desc: "Không làm gì. Rễ có thể tổn thương nặng thêm.",
          disabled: function () { return ""; },
          apply: function (state) {
            U.decision(state, "Bỏ qua tình trạng ngập úng", 0);
            U.log(state, "Bỏ qua ngập úng — cây có nguy cơ suy rễ.", "danger");
            return { text: "Rủi ro rễ thối và bệnh nấm tăng cao.", tone: "danger" };
          }
        }
      ]
    },

    /* ---------- 5. Sâu ăn lá ---------- */
    {
      id: "pest_leaf", icon: "🐛", tone: "warn", priority: 88, cooldown: 10,
      title: "Sâu ăn lá",
      text: function (state) {
        var early = state.hidden.inspectedDay >= state.day - 1;
        return (early ? "Khi kiểm tra cây, bạn phát hiện " : "Cây có dấu hiệu bị ") +
          "sâu ăn lá (mức " + Math.round(state.hidden.pest) + "/100, giai đoạn " +
          VA.PHASES[state.phase].short.toLowerCase() + "). Nếu không xử lý, sâu sẽ lan nhanh và làm cây suy yếu.";
      },
      when: function (state) {
        return (state.phase === 2 || state.phase === 3) && state.hidden.pest >= 30;
      },
      choices: [
        {
          id: "chem", label: "Phun thuốc hóa học mạnh", cost: 55000,
          desc: "Giảm mạnh sâu hại (−45) ngay lập tức, nhưng để lại tồn dư làm giảm phẩm chất quả.",
          disabled: function (state) { return state.money < 55000 ? "Không đủ tiền" : ""; },
          apply: function (state) {
            U.spend(state, 55000, "events");
            state.hidden.pest = clamp(state.hidden.pest - 45, 0, 100);
            state.flags.sprays += 1;
            VA.addResidue(state, 1);
            U.decision(state, "Phun thuốc hóa học diệt sâu ăn lá", 55000);
            U.log(state, "Phun thuốc hóa học diệt sâu ăn lá (có tồn dư).", "warn");
            return { text: "Sâu giảm nhanh nhưng dư lượng thuốc sẽ ảnh hưởng đến phẩm cấp quả cuối vụ.", tone: "warn" };
          }
        },
        {
          id: "manual", label: "Bắt thủ công & bẫy dính", cost: 16000,
          desc: "Giảm sâu vừa phải (−24), an toàn cho chất lượng quả, cần làm lại nếu sâu còn nhiều.",
          disabled: function (state) { return state.money < 16000 ? "Không đủ tiền" : ""; },
          apply: function (state) {
            U.spend(state, 16000, "events");
            state.hidden.pest = clamp(state.hidden.pest - 24, 0, 100);
            U.decision(state, "Bắt sâu thủ công & đặt bẫy dính", 16000);
            U.log(state, "Bắt sâu thủ công, không dùng thuốc.", "success");
            return { text: "An toàn cho quả, nhưng nếu mật độ sâu cao thì cách này chưa đủ dập dịch.", tone: "success" };
          }
        },
        {
          id: "expert", label: "Thuê kỹ thuật viên xử lý", cost: 65000,
          desc: "Giảm mạnh sâu hại (−55), không cộng điểm tồn dư trong game.",
          disabled: function (state) { return state.money < 65000 ? "Không đủ tiền" : ""; },
          apply: function (state) {
            U.spend(state, 65000, "events");
            state.hidden.pest = clamp(state.hidden.pest - 55, 0, 100);
            U.decision(state, "Thuê kỹ thuật viên xử lý sâu ăn lá", 65000);
            U.log(state, "Kỹ thuật viên xử lý sâu ăn lá an toàn.", "success");
            return { text: "Hiệu quả cao và an toàn, nhưng chi phí đắt — lợi nhuận cuối vụ sẽ mỏng đi.", tone: "success" };
          }
        },
        {
          id: "ignore", label: "Bỏ qua", cost: 0,
          desc: "Không tốn tiền, nhưng sâu sẽ tiếp tục sinh sôi (+8 mức sâu hại).",
          disabled: function () { return ""; },
          apply: function (state) {
            state.hidden.pest = clamp(state.hidden.pest + 8, 0, 100);
            U.decision(state, "Bỏ qua sâu ăn lá", 0);
            U.log(state, "Bỏ qua sâu ăn lá — mật độ sâu tăng.", "danger");
            return { text: "Sâu sẽ tiếp tục gặm lá, cây mất nhiều diện tích quang hợp.", tone: "danger" };
          }
        }
      ]
    },

    /* ---------- 6. Sâu đục quả ---------- */
    {
      id: "pest_fruit", icon: "🍅", tone: "danger", priority: 90, cooldown: 9,
      title: "Sâu đục quả",
      text: function (state) {
        return "Sâu đục quả xuất hiện khi cây đang mang quả (mức " + Math.round(state.hidden.pest) +
          "/100). Mỗi ngày không xử lý, quả bị thủng và thối, làm mất sản lượng bán được.";
      },
      when: function (state) {
        return state.phase >= 4 && state.hidden.pest >= 32;
      },
      choices: [
        {
          id: "chem", label: "Phun thuốc mạnh", cost: 50000,
          desc: "Giảm sâu đục quả mạnh (−48) nhưng tăng tồn dư trên quả.",
          disabled: function (state) { return state.money < 50000 ? "Không đủ tiền" : ""; },
          apply: function (state) {
            U.spend(state, 50000, "events");
            state.hidden.pest = clamp(state.hidden.pest - 48, 0, 100);
            state.flags.sprays += 1;
            VA.addResidue(state, 1);
            U.decision(state, "Phun thuốc mạnh diệt sâu đục quả", 50000);
            U.log(state, "Phun thuốc diệt sâu đục quả (có tồn dư).", "warn");
            return { text: "Sâu giảm nhanh nhưng dư lượng thuốc sẽ làm giảm phẩm cấp quả.", tone: "warn" };
          }
        },
        {
          id: "bio", label: "Bẫy sinh học & tỉa quả bị hại", cost: 30000,
          desc: "Giảm sâu vừa phải (−28), loại bỏ quả hỏng để hạn chế lây lan.",
          disabled: function (state) { return state.money < 30000 ? "Không đủ tiền" : ""; },
          apply: function (state) {
            U.spend(state, 30000, "events");
            state.hidden.pest = clamp(state.hidden.pest - 28, 0, 100);
            state.plant.fruitDamage = clamp(state.plant.fruitDamage + 0.01, 0, 0.85);
            U.decision(state, "Đặt bẫy sinh học & tỉa quả bị sâu", 30000);
            U.log(state, "Dùng bẫy sinh học, tỉa bỏ quả bị hại.", "success");
            return { text: "An toàn cho quả, nhưng phải chịu mất một phần quả đã bị sâu tấn công.", tone: "success" };
          }
        },
        {
          id: "expert", label: "Thuê kỹ thuật viên", cost: 70000,
          desc: "Giảm mạnh sâu hại (−58), an toàn cho phẩm chất quả.",
          disabled: function (state) { return state.money < 70000 ? "Không đủ tiền" : ""; },
          apply: function (state) {
            U.spend(state, 70000, "events");
            state.hidden.pest = clamp(state.hidden.pest - 58, 0, 100);
            U.decision(state, "Thuê kỹ thuật viên xử lý sâu đục quả", 70000);
            U.log(state, "Kỹ thuật viên xử lý sâu đục quả.", "success");
            return { text: "Xử lý triệt để và an toàn, nhưng chi phí khá cao.", tone: "success" };
          }
        },
        {
          id: "ignore", label: "Bỏ qua", cost: 0,
          desc: "Sâu tiếp tục phá quả (+8 mức sâu hại và tăng thiệt hại quả).",
          disabled: function () { return ""; },
          apply: function (state) {
            state.hidden.pest = clamp(state.hidden.pest + 8, 0, 100);
            state.plant.fruitDamage = clamp(state.plant.fruitDamage + 0.02, 0, 0.85);
            U.decision(state, "Bỏ qua sâu đục quả", 0);
            U.log(state, "Bỏ qua sâu đục quả — quả bị hại nặng thêm.", "danger");
            return { text: "Quả sẽ tiếp tục bị đục và thối, năng suất bán được giảm rõ rệt.", tone: "danger" };
          }
        }
      ]
    },

    /* ---------- 7. Bệnh nấm ---------- */
    {
      id: "fungus", icon: "🍄", tone: "warn", priority: 88, cooldown: 10,
      title: "Bệnh nấm phát triển",
      text: function (state) {
        return "Độ ẩm cao kéo dài khiến bệnh nấm bùng phát (mức " + Math.round(state.hidden.disease) +
          "/100). Lá và quả có thể xuất hiện đốm nâu, mốc xám; cây suy yếu nhanh nếu bỏ mặc.";
      },
      when: function (state) { return state.hidden.disease >= 32; },
      choices: [
        {
          id: "cut", label: "Cắt bỏ lá bệnh & vệ sinh vườn", cost: 20000,
          desc: "Giảm bệnh vừa phải (−26), an toàn cho quả, cần làm kỹ.",
          disabled: function (state) { return state.money < 20000 ? "Không đủ tiền" : ""; },
          apply: function (state) {
            U.spend(state, 20000, "events");
            state.hidden.disease = clamp(state.hidden.disease - 26, 0, 100);
            U.decision(state, "Cắt bỏ lá bệnh & vệ sinh vườn", 20000);
            U.log(state, "Cắt lá bệnh, dọn sạch tàn dư.", "success");
            return { text: "Ngăn bệnh lây lan thêm, nhưng cây mất một phần lá để quang hợp.", tone: "success" };
          }
        },
        {
          id: "bio_fungicide", label: "Phun nấm sinh học", cost: 50000,
          desc: "Giảm mạnh bệnh nấm (−42), không cộng điểm tồn dư trong game hóa học.",
          disabled: function (state) { return state.money < 50000 ? "Không đủ tiền" : ""; },
          apply: function (state) {
            U.spend(state, 50000, "events");
            state.hidden.disease = clamp(state.hidden.disease - 42, 0, 100);
            state.flags.sprays += 1;
            U.decision(state, "Phun thuốc nấm sinh học", 50000);
            U.log(state, "Phun nấm sinh học, an toàn cho quả.", "success");
            return { text: "Bệnh thuyên giảm rõ rệt mà không ảnh hưởng phẩm chất quả.", tone: "success" };
          }
        },
        {
          id: "aerate", label: "Tăng thoát nước & thoáng gốc", cost: 0,
          desc: "Miễn phí: giảm bệnh tốt nếu đã có rãnh thoát nước, chỉ giảm nhẹ nếu chưa có.",
          disabled: function () { return ""; },
          apply: function (state) {
            var cut = state.flags.drain ? 18 : 8;
            state.hidden.disease = clamp(state.hidden.disease - cut, 0, 100);
            state.soil.moisture = clamp(state.soil.moisture - 3, 0, 100);
            U.decision(state, "Tăng thoát nước & thoáng gốc", 0);
            U.log(state, "Dọn thoáng gốc, giảm ẩm bề mặt.", "info");
            return { text: "Giảm bệnh " + cut + " điểm nhờ hạ ẩm. Nếu đất còn ẩm lâu, bệnh có thể tái phát.", tone: "info" };
          }
        },
        {
          id: "ignore", label: "Bỏ qua", cost: 0,
          desc: "Bệnh tiếp tục lan nhanh (+8 mức bệnh).",
          disabled: function () { return ""; },
          apply: function (state) {
            state.hidden.disease = clamp(state.hidden.disease + 8, 0, 100);
            U.decision(state, "Bỏ qua bệnh nấm", 0);
            U.log(state, "Bỏ qua bệnh nấm — bệnh lan rộng.", "danger");
            return { text: "Bệnh sẽ lan sang lá mới và quả, làm giảm năng suất lẫn chất lượng.", tone: "danger" };
          }
        }
      ]
    },

    /* ---------- 8. Giá nông sản giảm ---------- */
    {
      id: "price_drop", icon: "📉", tone: "warn", priority: 70, cooldown: 99, once: true,
      title: "Giá cà chua giảm",
      text: function () {
        return "Thị trường tuần này báo giá cà chua giảm do nguồn cung tăng. Đây là thời điểm cây đang mang quả — " +
          "quyết định của bạn hôm nay có thể ảnh hưởng đến giá bán cuối vụ.";
      },
      when: function (state) { return state.phase >= 4 && state.day >= 45; },
      choices: [
        {
          id: "accept", label: "Chấp nhận giá thị trường mới", cost: 0,
          desc: "Điều chỉnh kỳ vọng giá bán xuống khoảng 18%.",
          disabled: function () { return ""; },
          apply: function (state) {
            state.market.mult = U.round2(state.market.mult * 0.82);
            U.decision(state, "Chấp nhận giá thị trường giảm 18%", 0);
            U.log(state, "Giá bán dự kiến giảm khoảng 18%.", "warn");
            return { text: "Giá bán cuối vụ sẽ thấp hơn, hãy cân nhắc kỹ thời điểm thu hoạch để bù lại bằng năng suất.", tone: "warn" };
          }
        },
        {
          id: "wait", label: "Chờ 3 ngày xem giá", cost: 0,
          desc: "Có thể giá hồi nhẹ (+8%) hoặc giảm sâu thêm (−28%) — thị trường khó đoán.",
          disabled: function () { return ""; },
          apply: function (state) {
            var r = U.nextRandom(state);
            if (r < 0.55) {
              state.market.mult = U.round2(state.market.mult * 1.08);
              U.decision(state, "Chờ giá — kết quả hồi nhẹ +8%", 0);
              U.log(state, "Sau 3 ngày theo dõi, giá cà chua hồi nhẹ (+8%).", "success");
              return { text: "May mắn: sau 3 ngày giá hồi nhẹ khoảng 8%.", tone: "success" };
            }
            state.market.mult = U.round2(state.market.mult * 0.72);
            U.decision(state, "Chờ giá — kết quả giảm sâu −28%", 0);
            U.log(state, "Sau 3 ngày theo dõi, giá cà chua giảm sâu (−28%).", "danger");
            return { text: "Rủi ro đã xảy ra: giá tiếp tục giảm mạnh, mất gần 28% giá trị.", tone: "danger" };
          }
        },
        {
          id: "retail", label: "Đầu tư bao bì, chuyển kênh bán lẻ", cost: 35000,
          desc: "Tốn 35.000đ. Nếu cây khỏe (sức khỏe ≥55) sẽ bán được giá cao hơn ~12%; nếu cây yếu, quả kém đẹp giá chỉ ngang bằng.",
          disabled: function (state) { return state.money < 35000 ? "Không đủ tiền" : ""; },
          apply: function (state) {
            U.spend(state, 35000, "events");
            if (state.health >= 55) {
              state.market.mult = U.round2(state.market.mult * 1.12);
              U.decision(state, "Đầu tư bao bì bán lẻ — thành công (+12%)", 35000);
              U.log(state, "Bao bì đẹp giúp bán lẻ giá cao hơn (+12%).", "success");
              return { text: "Cây khỏe, quả đẹp nên kênh bán lẻ chấp nhận giá tốt hơn khoảng 12%.", tone: "success" };
            }
            state.market.mult = U.round2(state.market.mult * 0.95);
            U.decision(state, "Đầu tư bao bì bán lẻ — chưa hiệu quả", 35000);
            U.log(state, "Cây chưa khỏe, bán lẻ không được giá như mong đợi.", "warn");
            return { text: "Cây chưa đủ khỏe để quả đạt chuẩn bán lẻ; khoản đầu tư chỉ bù được một phần.", tone: "warn" };
          }
        },
        {
          id: "ignore", label: "Không quan tâm, tập trung chăm cây", cost: 0,
          desc: "Giữ nguyên giá thị trường hiện tại, không rủi ro thêm.",
          disabled: function () { return ""; },
          apply: function (state) {
            U.decision(state, "Không phản ứng với tin giá giảm", 0);
            return { text: "Bạn giữ nguyên kế hoạch chăm cây và bán theo giá thị trường khi thu hoạch.", tone: "info" };
          }
        }
      ]
    },

    /* ---------- 9. Cơ hội mua vật tư ---------- */
    {
      id: "supply_sale", icon: "🏷", tone: "info", priority: 65, cooldown: 9, chance: 0.05,
      title: "Cơ hội mua vật tư giảm giá",
      text: function () {
        return "Đại lý vật tư gần vườn đang giảm giá cuối tuần. Mua dự trữ sớm giúp bạn chủ động hơn và tiết kiệm chi phí.";
      },
      when: function (state) { return state.day >= 6 && state.day <= 45; },
      choices: [
        {
          id: "organic_deal", label: "Mua 2 bao hữu cơ (60.000đ)", cost: 60000,
          desc: "Tiết kiệm 10.000đ so với giá thường (35.000đ/bao).",
          disabled: function (state) { return state.money < 60000 ? "Không đủ tiền" : ""; },
          apply: function (state) {
            U.spend(state, 60000, "supplies");
            state.inventory.organic += 2;
            U.decision(state, "Mua ưu đãi 2 bao phân hữu cơ", 60000);
            U.log(state, "Mua 2 bao hữu cơ giá ưu đãi.", "success");
            return { text: "Đã nhập thêm 2 bao phân hữu cơ vào kho.", tone: "success" };
          }
        },
        {
          id: "npk_deal", label: "Mua 2 gói NPK (72.000đ)", cost: 72000,
          desc: "Tiết kiệm 12.000đ so với giá thường (42.000đ/gói).",
          disabled: function (state) { return state.money < 72000 ? "Không đủ tiền" : ""; },
          apply: function (state) {
            U.spend(state, 72000, "supplies");
            state.inventory.npk += 2;
            U.decision(state, "Mua ưu đãi 2 gói NPK", 72000);
            U.log(state, "Mua 2 gói NPK giá ưu đãi.", "success");
            return { text: "Đã nhập thêm 2 gói NPK vào kho.", tone: "success" };
          }
        },
        {
          id: "bio_deal", label: "Mua 2 liều thuốc sinh học (48.000đ)", cost: 48000,
          desc: "Tiết kiệm 8.000đ so với giá thường (28.000đ/liều).",
          disabled: function (state) { return state.money < 48000 ? "Không đủ tiền" : ""; },
          apply: function (state) {
            U.spend(state, 48000, "supplies");
            state.inventory.pesticide += 2;
            U.decision(state, "Mua ưu đãi 2 liều thuốc sinh học", 48000);
            U.log(state, "Mua 2 liều thuốc sinh học giá ưu đãi.", "success");
            return { text: "Đã nhập thêm 2 liều thuốc sinh học vào kho.", tone: "success" };
          }
        },
        {
          id: "skip", label: "Bỏ qua", cost: 0,
          desc: "Không mua gì, giữ tiền cho việc khác.",
          disabled: function () { return ""; },
          apply: function (state) {
            U.decision(state, "Bỏ qua cơ hội mua vật tư giảm giá", 0);
            return { text: "Bạn bỏ qua đợt giảm giá lần này.", tone: "info" };
          }
        }
      ]
    },

    /* ---------- 10. Thời tiết thuận lợi ---------- */
    {
      id: "good_weather", icon: "🌤", tone: "success", priority: 60, cooldown: 12,
      title: "Thời tiết thuận lợi",
      text: function () {
        return "Hôm nay trời nắng nhẹ, nhiệt độ dễ chịu — điều kiện lý tưởng để cây phát triển và hấp thu dinh dưỡng. " +
          "Tận dụng cơ hội này để chăm sóc cây tốt hơn.";
      },
      when: function (state) {
        var w = state.weather[state.day - 1];
        return state.day >= 9 && state.phase >= 1 && state.phase <= 4 &&
          w.temp >= 24 && w.temp <= 32 && w.light >= 7 && w.rain === 0;
      },
      choices: [
        {
          id: "side_dress", label: "Bón thúc nhẹ (dùng 1 gói NPK)", cost: 0,
          desc: "Cây hấp thu tốt hơn trong thời tiết đẹp: +12 dinh dưỡng, hồi tối đa 3 điểm sức khỏe.",
          disabled: function (state) {
            if (state.inventory.npk < 1) return "Không có NPK trong kho";
            if (state.soil.nutrients > 80) return "Đất đã quá giàu dinh dưỡng";
            return "";
          },
          apply: function (state) {
            state.inventory.npk -= 1;
            state.soil.nutrients = clamp(state.soil.nutrients + 12, 0, 100);
            state.health = clamp(state.health + 3, 0, 100);
            U.decision(state, "Bón thúc NPK nhân ngày thời tiết đẹp", 0);
            U.log(state, "Bón thúc nhẹ trong ngày thời tiết thuận lợi.", "success");
            return { text: "Cây hấp thu dinh dưỡng tốt hơn nhờ thời tiết thuận lợi.", tone: "success" };
          }
        },
        {
          id: "mulch_use", label: "Phủ gốc giữ ẩm (dùng 1 bó màng phủ)", cost: 0,
          desc: "Tận dụng ngày đẹp để phủ gốc: giữ ẩm 6 ngày, hồi tối đa 2 điểm sức khỏe.",
          disabled: function (state) {
            if (state.inventory.mulch < 1) return "Không có màng phủ trong kho";
            if (state.effects.mulchDays > 0) return "Gốc đã được phủ";
            return "";
          },
          apply: function (state) {
            state.inventory.mulch -= 1;
            state.effects.mulchDays = 6;
            state.health = clamp(state.health + 2, 0, 100);
            U.decision(state, "Phủ gốc giữ ẩm trong ngày đẹp trời", 0);
            U.log(state, "Phủ gốc giữ ẩm cho đất.", "success");
            return { text: "Lớp phủ giúp đất giữ ẩm lâu hơn và hạn chế cỏ dại.", tone: "success" };
          }
        },
        {
          id: "rest", label: "Để cây nghỉ ngơi, quan sát vườn", cost: 0,
          desc: "Miễn phí: hồi tối đa 3 điểm sức khỏe nếu cây chưa đạt 100%, không tốn vật tư.",
          disabled: function () { return ""; },
          apply: function (state) {
            state.health = clamp(state.health + 3, 0, 100);
            U.decision(state, "Để cây nghỉ ngơi trong ngày đẹp trời", 0);
            return { text: "Sức khỏe sau khi nghỉ: " + Math.round(state.health) + "/100.", tone: "success" };
          }
        }
      ]
    },

    /* ---------- 11. Hỏng công cụ ---------- */
    {
      id: "tool_break", icon: "🔧", tone: "warn", priority: 75, cooldown: 16, chance: 0.045,
      title: "Bơm tưới bị hỏng",
      text: function () {
        return "Chiếc bơm tưới của vườn bỗng kêu to rồi yếu hẳn đi. Nếu không sửa, mỗi lần tưới chỉ còn khoảng 75% lượng nước. " +
          "Bạn cần chọn cách xử lý.";
      },
      when: function (state) {
        return state.day >= 8 && state.flags.waterCount >= 3 && !state.flags.pumpBroken;
      },
      onTrigger: function (state) {
        state.flags.pumpBroken = true;
        U.log(state, "Bơm tưới bị hỏng — hiệu quả tưới giảm còn 75%.", "warn");
      },
      choices: [
        {
          id: "repair", label: "Gọi thợ sửa bơm", cost: 22000,
          desc: "Sửa dứt điểm ngay trong ngày.",
          disabled: function (state) { return state.money < 22000 ? "Không đủ tiền" : ""; },
          apply: function (state) {
            U.spend(state, 22000, "events");
            state.flags.pumpBroken = false;
            U.decision(state, "Gọi thợ sửa bơm tưới", 22000);
            U.log(state, "Bơm tưới đã được sửa xong.", "success");
            return { text: "Bơm hoạt động bình thường trở lại.", tone: "success" };
          }
        },
        {
          id: "diy", label: "Tự sửa lấy", cost: 10000,
          desc: "Tiết kiệm hơn nhưng chỉ thành công khoảng 60%.",
          disabled: function (state) { return state.money < 10000 ? "Không đủ tiền" : ""; },
          apply: function (state) {
            U.spend(state, 10000, "events");
            var ok = U.nextRandom(state) < 0.6;
            state.flags.pumpBroken = !ok;
            U.decision(state, "Tự sửa bơm tưới", 10000);
            if (ok) {
              U.log(state, "Tự sửa bơm thành công.", "success");
              return { text: "Bạn tự sửa được bơm, tiết kiệm kha khá chi phí.", tone: "success" };
            }
            U.log(state, "Tự sửa bơm thất bại — bơm vẫn yếu.", "warn");
            return { text: "Chưa sửa được: bơm vẫn chỉ tưới đạt 75% công suất.", tone: "warn" };
          }
        },
        {
          id: "ignore", label: "Tạm dùng bơm yếu", cost: 0,
          desc: "Không tốn tiền, nhưng mỗi lần tưới chỉ đạt 75% lượng nước cho đến khi sửa.",
          disabled: function () { return ""; },
          apply: function (state) {
            U.decision(state, "Tạm dùng bơm yếu, chưa sửa", 0);
            U.log(state, "Tạm dùng bơm yếu — mỗi lần tưới chỉ đạt 75%.", "warn");
            return { text: "Hãy bù nước bằng cách tưới thêm hoặc sửa bơm khi có tiền.", tone: "warn" };
          }
        }
      ]
    }
  ];

  VA.EVENTS = EVENTS;
  VA.getEvent = function (id) {
    for (var i = 0; i < EVENTS.length; i += 1) {
      if (EVENTS[i].id === id) return EVENTS[i];
    }
    return null;
  };
})();
