/* =========================================================
   tutor.js – Trợ giảng tra cứu giáo trình
   Tìm đoạn phù hợp trong bài giảng, thư viện cây trồng và sâu bệnh.
   Không dùng AI, không gửi câu hỏi ra ngoài, không tự soạn câu trả lời.
   ========================================================= */
(function () {
  "use strict";

  var API = window.AgriAPI;
  var A = window.Agri;

  var MIN_COVERAGE = 0.6;
  var LONG_ANSWER = 420;

  var STOP = toSet("là gì nào khi thì mà và hoặc hay của cho với các những một có được bị nên phải cần thế như sao tại vì ở trong " +
    "trên ra vào này đó kia ạ à nhé em mình tôi bạn thầy cô hỏi xin giúp biết hiểu giải thích nghĩa bao nhiêu mấy làm để về đến từ " +
    "đang sẽ đã rồi không chưa còn cách đúng lúc thường loại gồm hãy muốn lâu giờ");
  var PLAIN_STOP = toSet(Object.keys(STOP).map(fold).join(" "));

  // Cách nói thường ngày → từ dùng trong giáo trình
  var SYNONYMS = [
    ["bắp", "ngô", /cải bắp|bắp cải|cai bap|bap cai/], ["gặt", "thu hoạch"], ["xịt", "phun"], ["trà", "chè"], ["bắp cải", "cải bắp"],
    ["u rê", "urê"], ["ure", "urê"], ["diệt cỏ", "làm cỏ"], ["nhổ cỏ", "làm cỏ"], ["cà fê", "cà phê"], ["cafe", "cà phê"],
    ["phân đạm", "đạm"], ["cất giữ", "bảo quản"], ["hecta", "ha"], ["héc ta", "ha"], ["cách nhau", "khoảng cách"]
  ];

  // Cây giáo trình không dạy: báo không có, tránh đưa nhầm đoạn của cây khác
  var OTHER_CROPS = ["sầu riêng", "thanh long", "khoai lang", "khoai tây", "khoai mì", "hồ tiêu", "hạt điều", "cao su", "dưa chuột",
    "dưa leo", "hoa hồng", "hoa lan", "măng cụt", "chôm chôm", "xoài", "chuối", "bưởi", "mía", "sắn", "ớt", "nho", "mít", "bơ"];

  // So trên câu đã bỏ dấu
  var ASK_WHEN = /\b(khi nao|bao gio|luc nao|thang may|thang nao)\b/;
  var SOWING = /\b(trong|gieo)\b/;
  var OTHER_WORK = /\b(bon|tuoi|phun|thu hoach|lam co|sau khi)\b/;

  var index = null;
  var ui = {};

  /* ---------- Xử lý chữ ---------- */

  function toSet(text) {
    var set = {};
    text.split(/\s+/).forEach(function (w) { set[w] = true; });
    return set;
  }

  /* hoá → hóa, khoẻ → khỏe: hai cách bỏ dấu coi như một */
  function unifyTone(word) {
    return word
      .replace(/o([áàảãạ])$/, function (_, v) { return "óòỏõọ"["áàảãạ".indexOf(v)] + "a"; })
      .replace(/o([éèẻẽẹ])$/, function (_, v) { return "óòỏõọ"["éèẻẽẹ".indexOf(v)] + "e"; });
  }

  function words(text) {
    var found = String(text || "").normalize("NFC").toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
    return found.map(unifyTone);
  }

  function plain(text) { return words(text).join(" "); }

  function fold(text) {
    return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  }

  function hasPhrase(text, phrase) { return (" " + text + " ").indexOf(" " + phrase + " ") >= 0; }

  function replacePhrase(text, from, to) {
    return (" " + text + " ").split(" " + from + " ").join(" " + to + " ").trim();
  }

  /* ---------- Lập mục lục tìm kiếm ---------- */

  /* Cắt bài giảng thành từng mục theo tiêu đề */
  function splitLesson(content) {
    var text = String(content || "");
    var sections = [];
    var current = { heading: "", lines: [] };
    function open(heading) { current = { heading: heading, lines: [] }; sections.push(current); }
    sections.push(current);

    if (/^\s*</.test(text)) {
      var body = new DOMParser().parseFromString(text, "text/html").body;
      Array.prototype.forEach.call(body.children, function (el) {
        if (/^H[1-6]$/.test(el.tagName)) return open(el.textContent.trim());
        var items = el.querySelectorAll("li");
        if (items.length) Array.prototype.forEach.call(items, function (li) { current.lines.push("- " + li.textContent.trim()); });
        else if (el.textContent.trim()) current.lines.push(el.textContent.trim());
      });
    } else {
      text.split(/\n{2,}/).forEach(function (block) {
        var lines = block.split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
        if (lines.length > 1 && /^\d+(\.\d+)*\.\s/.test(lines[0])) open(lines.shift());
        current.lines = current.lines.concat(lines);
      });
    }
    return sections.filter(function (s) { return s.lines.length; });
  }

  function lessons() {
    return A.orderedLessons(API.where("lessons", function (l) { return l.status === "published"; }));
  }

  function addDoc(docs, doc) {
    doc.exact = {
      title: " " + plain(doc.title) + " ",
      heading: " " + plain(doc.heading) + " ",
      body: " " + plain(doc.lines.join(" ")) + " "
    };
    doc.folded = { title: fold(doc.exact.title), heading: fold(doc.exact.heading), body: fold(doc.exact.body) };
    doc.size = doc.exact.body.split(" ").length;
    docs.push(doc);
  }

  function buildIndex() {
    var docs = [];
    lessons().forEach(function (l) {
      splitLesson(l.content).forEach(function (s) {
        addDoc(docs, {
          type: "lesson", lessonId: l.id, cropId: l.cropId || findCrop(plain(l.title)).id, title: l.title, heading: s.heading, lines: s.lines, weight: l.source ? 1 : 0.85,
          source: l.source || "Bài liên quan, không thuộc 5 giáo trình"
        });
      });
    });
    API.where("pests", function (p) { return p.status === "approved"; }).forEach(function (p) {
      addDoc(docs, {
        type: "pest", cropId: p.cropId || "", title: p.name, weight: 0.95, source: "Thư viện sâu bệnh",
        lines: ["Triệu chứng, dấu hiệu: " + (p.symptoms || []).join(", ") + ".", "Phòng trừ, xử lý: " + p.remedy]
      });
    });
    API.where("crops", function (c) { return c.status === "approved"; }).forEach(function (c) {
      (c.careStep || []).forEach(function (s) {
        addDoc(docs, { type: "crop", cropId: c.id, title: c.name, heading: s.title, lines: [s.detail], weight: 0.7, source: "Thư viện cây trồng" });
      });
    });
    var average = docs.reduce(function (sum, d) { return sum + d.size; }, 0) / (docs.length || 1);
    return { docs: docs, average: average };
  }

  /* ---------- Tìm câu trả lời ---------- */

  function countIn(text, term) { return text.split(" " + term + " ").length - 1; }

  /* Khớp ở tiêu đề mục đáng giá hơn khớp ở tên bài, vì mọi mục trong bài đều chung tên bài */
  function frequency(fields, term) {
    return countIn(fields.body, term) + 2.5 * countIn(fields.heading, term) + 0.4 * countIn(fields.title, term);
  }

  function findCrop(query, folded) {
    var match = { id: "", name: "" };
    API.where("crops", function (c) { return c.status === "approved"; }).forEach(function (c) {
      // "Cà phê vối" cũng nhận khi chỉ gõ "cà phê"
      var name = plain(c.name);
      [name, name.split(" ").slice(0, 2).join(" ")].forEach(function (n) {
        if (hasPhrase(query, folded ? fold(n) : n) && n.length > match.name.length) match = { id: c.id, name: n };
      });
    });
    return match;
  }

  function prepare(question) {
    var query = plain(question);
    var folded = !!query && fold(query) === query;
    SYNONYMS.forEach(function (pair) {
      if (pair[2] && pair[2].test(query)) return;
      query = folded ? replacePhrase(query, fold(pair[0]), fold(pair[1])) : replacePhrase(query, pair[0], pair[1]);
    });
    // "Trồng ngô khi nào" là hỏi thời vụ
    var bare = fold(query);
    if (ASK_WHEN.test(bare) && SOWING.test(bare) && !OTHER_WORK.test(bare)) {
      query += folded ? " thoi vu" : " thời vụ";
    }
    var stop = STOP;
    if (folded) stop = PLAIN_STOP;

    var all = query.split(" ").filter(Boolean);
    var terms = [];
    all.forEach(function (w, i) {
      if (stop[w]) return;
      if (terms.indexOf(w) < 0) terms.push(w);
      var next = all[i + 1];
      // Cụm hai chữ giúp phân biệt "bón thúc" với "bón lót"
      if (next && !stop[next] && terms.indexOf(w + " " + next) < 0) terms.push(w + " " + next);
    });
    return { query: query, folded: folded, terms: terms, crop: findCrop(query, folded) };
  }

  function search(question, lessonId) {
    if (!index) index = buildIndex();
    var q = prepare(question);
    if (!q.terms.length) return [];
    var docs = index.docs;
    var key = q.folded ? "folded" : "exact";
    var unknownCrop = OTHER_CROPS.some(function (name) {
      if (!q.folded) return hasPhrase(q.query, plain(name));
      // Tên ngắn khi bỏ dấu dễ trùng từ khác: "nho" với "nhỏ", "bơ" với "bỏ"
      return name.length > 3 && hasPhrase(q.query, fold(plain(name)));
    });
    var cropId = q.crop.id;
    if (unknownCrop && !cropId) return [];

    var cropName = q.folded ? fold(q.crop.name) : q.crop.name;
    var cropWords = cropName.split(" ");
    var lesson = !cropId && lessonId ? API.find("lessons", lessonId) : null;
    var currentCrop = (lesson && lesson.cropId) || "";

    // Tên cây đã dùng để lọc nên không tính vào độ khớp
    var total = 0;
    var hasPair = false;
    var terms = q.terms.map(function (t) {
      var pair = t.indexOf(" ") > 0;
      var seen = docs.filter(function (d) { return frequency(d[key], t) > 0; }).length;
      var item = { text: t, pair: pair, idf: Math.log(1 + (docs.length - seen + 0.5) / (seen + 0.5)), counts: !pair && cropWords.indexOf(t) < 0 };
      if (item.counts) total += item.idf;
      if (pair) hasPair = true;
      return item;
    });

    return docs.map(function (d) {
      var score = 0;
      var covered = 0;
      var pairFound = false;
      terms.forEach(function (t) {
        var tf = frequency(d[key], t.text);
        if (!tf) return;
        if (t.counts) covered += t.idf;
        if (t.pair) pairFound = true;
        score += t.idf * (tf * 2.2) / (tf + 1.2 * (0.4 + 0.6 * d.size / index.average));
      });
      var coverage = total ? covered / total : (score ? 1 : 0);
      score *= d.weight * (0.4 + coverage);
      if (cropId && !d.cropId) score *= 0.6;
      if (currentCrop && d.cropId === currentCrop) score *= 1.25;
      if (lessonId && d.lessonId === lessonId) score *= 1.15;
      return { doc: d, score: score, coverage: coverage, needed: hasPair && !pairFound ? 0.85 : MIN_COVERAGE };
    }).filter(function (r) {
      // Hỏi về cam thì chỉ lấy đoạn của cam, hoặc đoạn chung có nhắc tới cam
      var rightCrop = !cropId || (r.doc.cropId ? r.doc.cropId === cropId : frequency(r.doc.exact, q.crop.name) > 0);
      return rightCrop && r.coverage >= r.needed;
    }).sort(function (a, b) { return b.score - a.score; });
  }

  /* Có từ gõ thiếu dấu: từ đó chỉ gặp trong giáo trình ở dạng có dấu */
  function missesTone(question) {
    return words(question).some(function (w) {
      if (fold(w) !== w || STOP[w]) return false;
      return PLAIN_STOP[w] || !index.docs.some(function (d) { return frequency(d.exact, w) > 0; }) &&
          index.docs.some(function (d) { return frequency(d.folded, w) > 0; });
    });
  }

  /* Chỉ giải thích từ khó khi câu hỏi đúng là hỏi nghĩa của từ đó */
  function findTerm(question) {
    var query = plain(question);
    var core = query
      .replace(/^(?:(?:cho|em|mình|tôi|bạn|xin|hỏi|giải thích|từ|thế nào|the nao|giai thich|cho hoi) )+/, "")
      .replace(/(?: (?:nghĩa|có nghĩa|nghia|co nghia))?(?: (?:là|la))(?: (?:gì|sao|cái gì|như thế nào|gi|cai gi|nhu the nao|thế nào|the nao))(?: (?:vậy|thế|ạ|a|vay|the))*$/, "")
      .replace(/ (?:nghĩa|có nghĩa)$/, "").trim();
    var folded = fold(core) === core;
    return (window.AGRI_TUTOR_GLOSSARY || []).filter(function (g) {
      return g.names.some(function (n) {
        var name = plain(n);
        return core === name || (folded && core === fold(name));
      });
    })[0] || null;
  }

  function answer(question, lessonId) {
    var term = findTerm(question);
    var found = search(term ? term.names[0] : question, lessonId);
    if (!found.length && missesTone(question)) found = search(fold(plain(question)), lessonId);
    return { term: term, results: found.slice(0, 3) };
  }

  /* ---------- Khung trò chuyện ---------- */

  function currentLessonId() {
    var active = A.$("#lesson-list .is-active");
    return active ? active.dataset.lesson : "";
  }

  function capitalize(text) { return text.charAt(0).toUpperCase() + text.slice(1); }

  function headingText(heading) { return String(heading || "").replace(/^\d+(\.\d+)*\.\s*/, ""); }

  function placeText(doc) {
    var heading = headingText(doc.heading);
    return doc.title + (heading ? " – " + heading : "");
  }

  function linesHtml(lines) {
    var html = "";
    var open = false;
    lines.forEach(function (line) {
      var item = /^[-•]\s+/.test(line);
      if (item !== open) { html += item ? "<ul>" : "</ul>"; open = item; }
      html += item ? "<li>" + A.esc(line.replace(/^[-•]\s+/, "")) + "</li>" : "<p>" + A.esc(line) + "</p>";
    });
    return html + (open ? "</ul>" : "");
  }

  /* Mục dài: hiện các dòng khớp nhất, phần đầy đủ để trong nút mở */
  function excerptHtml(doc, question) {
    var full = linesHtml(doc.lines);
    if (doc.lines.join(" ").length <= LONG_ANSWER || doc.lines.length < 4) return full;
    var q = prepare(question);
    var picked = doc.lines.map(function (line, i) {
      var text = " " + plain(line) + " ";
      if (q.folded) text = fold(text);
      return { i: i, hit: q.terms.filter(function (t) { return countIn(text, t) > 0; }).length };
    }).sort(function (a, b) { return b.hit - a.hit || a.i - b.i; }).slice(0, 3)
      .sort(function (a, b) { return a.i - b.i; })
      .map(function (x) { return doc.lines[x.i]; });
    return linesHtml(picked) + "<details><summary>Xem cả mục này</summary>" + full + "</details>";
  }

  function openButton(doc, label) {
    return '<button type="button" class="tutor__link" data-tutor-open="' + A.esc(doc.lessonId) + '" data-heading="' +
      A.esc(doc.heading || "") + '">' + A.esc(label) + "</button>";
  }

  function resultHtml(doc, question) {
    var html = '<p class="tutor__place">' + A.esc(placeText(doc)) + "</p>" + excerptHtml(doc, question) +
      '<p class="tutor__source">Nguồn: ' + A.esc(doc.source) + "</p>";
    if (doc.type !== "lesson") return html;

    var actions = [openButton(doc, "Mở mục này trong bài")];
    if ((window.AGRI_LESSON_VIDEOS || []).some(function (v) { return v.lessonId === doc.lessonId; })) {
      actions.push('<button type="button" class="tutor__link" data-tutor-open="' + A.esc(doc.lessonId) + '" data-video="1">Xem video của bài</button>');
    }
    var exercise = API.where("exercises", function (e) { return e.status === "published" && e.lessonId === doc.lessonId; })[0];
    if (exercise) {
      actions.push('<a class="tutor__link" href="student-exercise-do.html?id=' + encodeURIComponent(exercise.id) + '">Làm bài tập</a>');
    }
    return html + '<div class="tutor__actions">' + actions.join("") + "</div>";
  }

  function replyHtml(question) {
    var query = plain(question);
    var greeting = /^(xin chào|chào|hello|hi|xin chao|chao)( |$)/;
    var hello = greeting.test(query);
    if (hello) question = query.replace(greeting, "");
    if (/^(cảm ơn|cám ơn|cam on|thanks|thank)( |$)/.test(query)) return "<p>Không có gì, chúc bạn học tốt!</p>";

    var found = answer(question, currentLessonId());
    var html = "";
    if (found.term) {
      html = '<p class="tutor__place">' + A.esc(capitalize(found.term.names[0])) + "</p><p>" +
        A.esc(found.term.text) + '</p><p class="tutor__source">Lời giải thích do nhóm soạn, không trích từ giáo trình.</p>';
    }
    var results = found.results.filter(function (r) { return !found.term || r.doc.type === "lesson"; });
    if (!results.length) {
      if (hello && !html) return "<p>Chào bạn! Bạn hỏi về cây lúa, ngô, cà chua, cà phê, chè hoặc nông nghiệp hữu cơ nhé.</p>";
      return html || "<p>Mình không tìm thấy phần này trong giáo trình. Bạn thử hỏi ngắn hơn, nêu tên cây (ví dụ: “bón phân cho lúa”), hoặc hỏi giảng viên nhé.</p>";
    }

    var rest = results;
    if (!found.term) {
      html += resultHtml(results[0].doc, question);
      rest = results.slice(1).filter(function (r) { return r.doc.type === "lesson" && r.score > results[0].score * 0.45; });
    }
    if (rest.length) {
      html += '<p class="tutor__more">' + (found.term ? "Có trong bài:" : "Có thể bạn cũng cần:") + '</p><div class="tutor__actions">' +
        rest.map(function (r) { return openButton(r.doc, placeText(r.doc)); }).join("") + "</div>";
    }
    return html;
  }

  function addMessage(kind, html) {
    var item = document.createElement("div");
    item.className = "tutor__msg tutor__msg--" + kind;
    item.innerHTML = html;
    ui.log.appendChild(item);
    // Câu trả lời dài: cuộn tới đầu câu trả lời, không phải cuối
    ui.log.scrollTop = item.offsetTop - ui.log.offsetTop - 8;
  }

  function ask(question) {
    var text = String(question || "").trim();
    if (!text) return;
    addMessage("me", "<p>" + A.esc(text) + "</p>");
    addMessage("tutor", replyHtml(text));
  }

  /* Gợi ý lấy từ chính bài đang mở */
  function renderSuggestions() {
    var lesson = API.find("lessons", currentLessonId());
    if (!lesson) return;
    var picks = splitLesson(lesson.content).map(function (s) { return headingText(s.heading); })
      .filter(function (h) { return h.split(" ").length > 1; }).slice(0, 2);
    var body = plain(lesson.content.replace(/<[^>]+>/g, " "));
    var term = (window.AGRI_TUTOR_GLOSSARY || []).filter(function (g) { return hasPhrase(body, plain(g.names[0])); })[0];
    if (term) picks.push(capitalize(term.names[0]) + " là gì?");
    ui.suggest.innerHTML = picks.map(function (p) {
      return '<button type="button" class="tutor__chip">' + A.esc(p) + "</button>";
    }).join("");
  }

  function openLesson(button) {
    var link = A.$$("#lesson-list [data-lesson]").filter(function (a) { return a.dataset.lesson === button.dataset.tutorOpen; })[0];
    if (!link) return;
    if (!link.classList.contains("is-active")) link.click();

    var target = A.$("#lesson-title");
    if (button.dataset.video) target = A.$("#lesson-videos");
    else if (button.dataset.heading) {
      target = A.$$("#lesson-body > *").filter(function (el) { return el.textContent.trim().indexOf(button.dataset.heading) === 0; })[0] || target;
    }
    if (window.innerWidth <= 720) toggle(false);
    target.classList.add("tutor-target");
    window.setTimeout(function () { target.classList.remove("tutor-target"); }, 2600);
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function toggle(show) {
    ui.panel.hidden = !show;
    ui.button.hidden = show;
    if (!show) return ui.button.focus({ preventScroll: true });
    renderSuggestions();
    if (!ui.log.children.length) {
      addMessage("tutor", "<p>Chào bạn! Bạn chưa hiểu chỗ nào trong bài thì hỏi mình. Mình sẽ tìm đúng đoạn trong giáo trình.</p>");
    }
    ui.input.focus({ preventScroll: true });
  }

  function mount() {
    var root = document.createElement("div");
    root.className = "tutor";
    root.innerHTML =
      '<button type="button" class="tutor__open">Hỏi trợ giảng</button>' +
      '<section class="tutor__panel" role="dialog" aria-labelledby="tutor-title" hidden>' +
        '<header class="tutor__head"><div><h2 id="tutor-title">Trợ giảng tra cứu giáo trình</h2>' +
        "<p>Chỉ tìm trong bài học có sẵn, không phải AI.</p></div>" +
        '<button type="button" class="tutor__close" aria-label="Đóng trợ giảng">×</button></header>' +
        '<div class="tutor__log" role="log" aria-live="polite" tabindex="0" aria-label="Nội dung hỏi đáp"></div>' +
        '<div class="tutor__suggest" aria-label="Câu hỏi gợi ý"></div>' +
        '<form class="tutor__form"><input class="input" type="text" maxlength="200" autocomplete="off" ' +
        'aria-label="Câu hỏi của bạn" placeholder="Ví dụ: bón thúc lần 1 khi nào?">' +
        '<button class="btn btn--primary btn--sm" type="submit">Hỏi</button></form>' +
      "</section>";
    document.body.appendChild(root);

    ui.button = root.querySelector(".tutor__open");
    ui.panel = root.querySelector(".tutor__panel");
    ui.log = root.querySelector(".tutor__log");
    ui.suggest = root.querySelector(".tutor__suggest");
    ui.input = root.querySelector("input");

    ui.button.addEventListener("click", function () { toggle(true); });
    root.querySelector(".tutor__close").addEventListener("click", function () { toggle(false); });
    ui.panel.addEventListener("keydown", function (event) { if (event.key === "Escape") toggle(false); });
    ui.suggest.addEventListener("click", function (event) {
      var chip = event.target.closest(".tutor__chip");
      if (chip) ask(chip.textContent);
    });
    ui.log.addEventListener("click", function (event) {
      var button = event.target.closest("[data-tutor-open]");
      if (button) openLesson(button);
    });
    root.querySelector("form").addEventListener("submit", function (event) {
      event.preventDefault();
      ask(ui.input.value);
      ui.input.value = "";
    });
    // Đổi bài thì đổi câu gợi ý
    new MutationObserver(function () { if (!ui.panel.hidden) renderSuggestions(); })
      .observe(A.$("#lesson-list"), { childList: true });
  }

  document.addEventListener("agri:shell-ready", function (event) {
    if (document.body.dataset.page !== "student-lesson-view" || !event.detail.user) return;
    mount();
  });

  window.AgriTutor = { answer: answer };
})();
