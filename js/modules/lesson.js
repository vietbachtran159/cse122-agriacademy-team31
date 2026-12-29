/* =========================================================
   lesson.js – Bài giảng dành cho sinh viên
   ========================================================= */
(function () {
  "use strict";

  var API = window.AgriAPI;
  var A = window.Agri;

  var state = { user: null, lessonId: null, images: [], lbIndex: 0, lastFocus: null };

  document.addEventListener("agri:shell-ready", function (event) {
    if (document.body.dataset.page !== "student-lesson-view") return;
    state.user = event.detail.user;
    if (!state.user) return;
    init();
  });

  function published() {
    return A.orderedLessons(API.where("lessons", function (l) { return l.status === "published"; }));
  }

  function init() {
    var lessons = published();
    if (!lessons.length) {
      A.$("#lesson-list").innerHTML = A.emptyState({ icon: "▤", title: "Chưa có bài giảng", text: "Giảng viên chưa xuất bản bài giảng nào." });
      A.$("#lesson-content").innerHTML = "";
      return;
    }

    var requested = new URLSearchParams(location.search).get("lesson");
    state.lessonId = lessons.some(function (l) { return l.id === requested; }) ? requested : lessons[0].id;

    renderList();
    renderLesson();
  }

  function completedIds() {
    var user = API.find("users", state.user.id);
    return (user && user.completedLessons) || [];
  }

  function renderBody(content) {
    var text = String(content || "");
    if (/^\s*</.test(text)) return text;
    return text.split(/\n{2,}/).filter(Boolean).map(function (block) {
      var lines = block.split("\n");
      if (lines.length > 1 && /^\d+(\.\d+)*\.\s/.test(lines[0])) {
        return "<p><strong>" + A.esc(lines[0]) + "</strong><br>" +
          A.esc(lines.slice(1).join("\n")).replace(/\n/g, "<br>") + "</p>";
      }
      return "<p>" + A.esc(block).replace(/\n/g, "<br>") + "</p>";
    }).join("");
  }

  function tocItem(lesson, done) {
    var active = lesson.id === state.lessonId;
    var mark;
    if (lesson.lessonNumber) {
      mark = '<span class="toc-num">' + lesson.lessonNumber + "</span>";
    } else {
      var related = lesson.relation === "related";
      mark = '<span class="toc-num ' + (related ? "toc-num--related" : "toc-num--other") + '" aria-hidden="true">' +
        (related ? "↳" : "•") + "</span>";
    }
    return '<a href="?lesson=' + lesson.id + '" data-lesson="' + lesson.id + '"' + (active ? ' class="is-active"' : "") + ">" +
      mark + "<span>" + A.esc(lesson.title) + "</span>" +
      (done.indexOf(lesson.id) >= 0 ? '<span class="state-mini">✓</span>' : "") + "</a>";
  }

  function renderList() {
    var done = completedIds();
    var host = A.$("#lesson-list");
    var grouped = A.groupLessons(published());
    var html = grouped.groups.map(function (g) {
      return '<div class="toc-group"><span class="toc-group__label">' + A.esc(g.label) + " · " + g.lessons.length + " bài</span>" +
        '<span class="toc-group__title">' + A.esc(g.title) + "</span></div>" +
        g.lessons.map(function (l) { return tocItem(l, done); }).join("") +
        (g.related.length
          ? '<div class="toc-subhead">Liên quan</div>' + g.related.map(function (l) { return tocItem(l, done); }).join("")
          : "");
    }).join("");
    if (grouped.other.lessons.length) {
      html += '<div class="toc-group toc-group--other"><span class="toc-group__label">Khác</span>' +
        '<span class="toc-group__title">' + A.esc(grouped.other.title) + "</span></div>" +
        grouped.other.lessons.map(function (l) { return tocItem(l, done); }).join("");
    }
    host.innerHTML = html;

    A.$$("[data-lesson]", host).forEach(function (link) {
      link.addEventListener("click", function (event) {
        event.preventDefault();
        state.lessonId = link.dataset.lesson;
        history.replaceState(null, "", "?lesson=" + state.lessonId);
        renderList();
        renderLesson();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
  }

  function renderLesson() {
    var lessons = published();
    var index = lessons.findIndex(function (l) { return l.id === state.lessonId; });
    var lesson = lessons[index];
    var done = completedIds();
    var isDone = done.indexOf(lesson.id) >= 0;

    var grouped = A.groupLessons(lessons);
    var group = null;
    grouped.groups.forEach(function (g) {
      if (g.lessons.concat(g.related).some(function (l) { return l.id === lesson.id; })) group = g;
    });
    var groupText = group ? group.label + ": " + group.title : "Ngoài giáo trình";
    var pages = A.sourcePages(lesson.source);
    var chip = A.$("#lesson-source");
    if (chip) {
      var chipText;
      if (lesson.lessonNumber) chipText = "Bài " + lesson.lessonNumber + "/" + grouped.total + " · " + groupText;
      else if (lesson.relation === "related") chipText = "Liên quan · " + groupText;
      else chipText = "Khác · " + groupText;
      chip.textContent = chipText + (pages ? " · " + pages : "");
    }

    A.$("#lesson-title").textContent = lesson.title;
    A.$("#lesson-summary").textContent = lesson.summary;
    A.$("#lesson-topic").textContent = lesson.topic;
    A.$("#lesson-duration").textContent = lesson.durationMin + " phút";
    A.$("#lesson-updated").textContent = A.formatDate(lesson.updatedAt);
    A.$("#lesson-body").innerHTML = renderBody(lesson.content);
    injectLessonImages(lesson.id);
    renderVideos(lesson.id);

    var btn = A.$("#mark-done");
    btn.classList.toggle("btn--primary", !isDone);
    btn.classList.toggle("btn--ghost", isDone);
    btn.innerHTML = isDone ? "✓ Đã học (bấm để bỏ đánh dấu)" : "Đánh dấu đã học";
    btn.disabled = false;
    btn.onclick = function () { toggleDone(lesson); };

    var prev = A.$("#lesson-prev");
    var next = A.$("#lesson-next");
    prev.disabled = index <= 0;
    next.disabled = index >= lessons.length - 1;
    prev.onclick = function () { if (index > 0) go(lessons[index - 1].id); };
    next.onclick = function () { if (index < lessons.length - 1) go(lessons[index + 1].id); };

    var percent = Math.round((done.length / lessons.length) * 100);
    A.$("#lesson-progress-bar").style.width = percent + "%";
    A.$("#lesson-progress-text").textContent = done.length + "/" + lessons.length + " bài đã học";
    A.$("#lesson-progress-percent").textContent = percent + "%";

    var related = A.$("#related-exercises");
    if (related) {
      var cropId = lesson.cropId || "c1";
      var pool = API.where("exercises", function (e) { return e.status === "published"; });
      var exs = pool.filter(function (e) { return e.lessonId === lesson.id; });
      if (!exs.length) {
        exs = pool.filter(function (e) { return !e.lessonId && e.cropId === cropId; });
      }
      related.innerHTML = exs.length
        ? exs.slice(0, 3).map(function (e) {
          return '<a class="list-row" href="student-exercise-do.html?id=' + e.id + '">' +
            '<span class="ico" aria-hidden="true">✎</span><span class="grow"><strong>' + A.esc(e.title) +
            "</strong><span>" + e.steps.length + " bước · " + A.esc(e.level) + "</span></span></a>";
        }).join("")
        : '<p class="small muted" style="margin:0">Chưa có bài tập cho chủ đề này.</p>';
    }
  }

  function go(id) {
    state.lessonId = id;
    history.replaceState(null, "", "?lesson=" + id);
    renderList();
    renderLesson();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function toggleDone(lesson) {
    var user = API.find("users", state.user.id);
    var done = (user.completedLessons || []).slice();
    var at = done.indexOf(lesson.id);

    if (at >= 0) {
      done.splice(at, 1);
      A.toast("info", "Đã bỏ đánh dấu", lesson.title);
    } else {
      done.push(lesson.id);
      A.toast("success", "Đã hoàn thành bài học", lesson.title);
      API.logActivity(state.user.name + " hoàn thành bài giảng " + lesson.title);
    }

    API.update("users", state.user.id, { completedLessons: done });
    renderList();
    renderLesson();
  }

  /* Chỉ gọi tới YouTube khi người học bấm xem. */
  function playVideo(card, video) {
    var frame = document.createElement("iframe");
    frame.className = "lesson-video__frame";
    frame.src = "https://www.youtube-nocookie.com/embed/" + video.youtubeId +
      "?autoplay=1&rel=0&hl=vi" + (video.end ? "&end=" + video.end : "");
    frame.title = video.title;
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    card.querySelector(".lesson-video__play").replaceWith(frame);
    frame.focus();
  }

  function renderVideos(lessonId) {
    var host = A.$("#lesson-videos");
    // Bấm "Đánh dấu đã học" vẽ lại bài: giữ nguyên video đang phát.
    if (!host || host.dataset.lessonId === lessonId) return;
    host.dataset.lessonId = lessonId;

    var videos = (window.AGRI_LESSON_VIDEOS || []).filter(function (v) { return v.lessonId === lessonId; });
    host.hidden = !videos.length;
    if (!videos.length) {
      host.innerHTML = "";
      return;
    }

    host.innerHTML = '<h3 id="lesson-videos-title">Xem video trước khi đọc</h3>' +
      '<div class="lesson-videos__grid">' + videos.map(function (v) {
        return '<div class="lesson-video">' +
          '<button type="button" class="lesson-video__play" aria-label="Phát video: ' + A.esc(v.title) + '">' +
            '<span class="lesson-video__icon" aria-hidden="true">▶</span>' +
            '<span class="lesson-video__time">' + A.esc(v.length) + "</span></button>" +
          "<strong>" + A.esc(v.title) + "</strong>" +
          "<p>" + A.esc(v.focus) + "</p>" +
          '<p class="lesson-video__source">Nguồn: kênh YouTube ' + A.esc(v.channel) +
            (v.sponsor ? " · có giới thiệu sản phẩm của " + A.esc(v.sponsor) : "") +
            ' · <a href="https://www.youtube.com/watch?v=' + v.youtubeId +
            '" target="_blank" rel="noopener">Mở trên YouTube</a></p></div>';
      }).join("") + "</div>" +
      '<p class="lesson-videos__note">Video do các kênh khác thực hiện, dùng để tham khảo. Số liệu có thể khác theo vùng và mùa vụ, khi làm bài hãy theo giáo trình.</p>';

    A.$$(".lesson-video", host).forEach(function (card, i) {
      card.querySelector(".lesson-video__play").addEventListener("click", function () { playVideo(card, videos[i]); });
    });
  }

  function lessonImagesFor(lessonId) {
    var all = window.AGRI_LESSON_IMAGES || [];
    return all
      .filter(function (img) { return img.lessonId === lessonId; })
      .sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
  }

  function buildFigure(item, index) {
    var fig = document.createElement("figure");
    fig.className = "lesson-figure";

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lesson-figure__trigger";
    btn.setAttribute("aria-label", "Phóng to hình: " + item.caption);
    btn.addEventListener("click", function () { openLightbox(index, btn); });

    var img = document.createElement("img");
    img.className = "lesson-figure__img";
    img.src = item.src;
    img.alt = item.alt;
    if (item.width) img.width = item.width;
    if (item.height) img.height = item.height;
    img.loading = "lazy";
    img.decoding = "async";

    var zoom = document.createElement("span");
    zoom.className = "lesson-figure__zoom";
    zoom.setAttribute("aria-hidden", "true");
    zoom.textContent = "🔍";

    btn.appendChild(img);
    btn.appendChild(zoom);

    var cap = document.createElement("figcaption");
    cap.className = "lesson-figure__caption";
    cap.textContent = item.caption;

    fig.appendChild(btn);
    fig.appendChild(cap);
    return fig;
  }

  function findSectionAnchor(container, matchText) {
    if (!matchText) return null;
    var children = Array.prototype.slice.call(container.children);
    for (var i = 0; i < children.length; i++) {
      var el = children[i];
      if ((el.textContent || "").indexOf(matchText) >= 0) {
        if (/^H[1-6]$/.test(el.tagName)) {
          var cursor = el;
          while (cursor.nextElementSibling && !/^H[1-6]$/.test(cursor.nextElementSibling.tagName)) {
            cursor = cursor.nextElementSibling;
          }
          return cursor;
        }
        return el;
      }
    }
    return null;
  }

  function injectLessonImages(lessonId) {
    var container = A.$("#lesson-body");
    if (!container) return;

    var items = lessonImagesFor(lessonId);
    state.images = items;
    if (!items.length) return;

    var renderedGroups = {};
    items.forEach(function (item, idx) {
      if (item.compareGroup) {
        if (renderedGroups[item.compareGroup]) return;
        renderedGroups[item.compareGroup] = true;

        var grid = document.createElement("div");
        grid.className = "lesson-figure-grid";
        items.forEach(function (subItem, subIdx) {
          if (subItem.compareGroup === item.compareGroup) {
            grid.appendChild(buildFigure(subItem, subIdx));
          }
        });
        var groupAnchor = findSectionAnchor(container, item.sectionMatch);
        if (groupAnchor && groupAnchor.parentNode) {
          groupAnchor.parentNode.insertBefore(grid, groupAnchor.nextSibling);
        } else {
          container.appendChild(grid);
        }
        return;
      }

      var fig = buildFigure(item, idx);
      var anchor = findSectionAnchor(container, item.sectionMatch);
      if (anchor && anchor.parentNode) {
        anchor.parentNode.insertBefore(fig, anchor.nextSibling);
      } else {
        container.appendChild(fig);
      }
    });
  }

  function ensureLightbox() {
    var lb = document.getElementById("agri-lightbox");
    if (lb) return lb;

    lb = document.createElement("div");
    lb.id = "agri-lightbox";
    lb.className = "agri-lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Xem ảnh bài giảng");
    lb.hidden = true;

    lb.innerHTML =
      '<button type="button" class="agri-lightbox__close" aria-label="Đóng ảnh (ESC)">×</button>' +
      '<div class="agri-lightbox__stage">' +
        '<button type="button" class="agri-lightbox__nav agri-lightbox__nav--prev" aria-label="Ảnh trước">‹</button>' +
        '<img class="agri-lightbox__img" src="" alt="">' +
        '<button type="button" class="agri-lightbox__nav agri-lightbox__nav--next" aria-label="Ảnh tiếp">›</button>' +
      "</div>" +
      '<div class="agri-lightbox__meta">' +
        '<p class="agri-lightbox__caption"></p>' +
        '<p class="agri-lightbox__counter"></p>' +
      "</div>";

    document.body.appendChild(lb);

    lb.querySelector(".agri-lightbox__close").addEventListener("click", closeLightbox);
    lb.querySelector(".agri-lightbox__nav--prev").addEventListener("click", function () { stepLightbox(-1); });
    lb.querySelector(".agri-lightbox__nav--next").addEventListener("click", function () { stepLightbox(1); });
    lb.addEventListener("click", function (e) {
      if (e.target === lb) closeLightbox();
    });

    var touchStartX = 0;
    lb.addEventListener("touchstart", function (e) {
      if (e.changedTouches && e.changedTouches[0]) touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (!e.changedTouches || !e.changedTouches[0]) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 45) stepLightbox(dx < 0 ? 1 : -1);
    }, { passive: true });

    document.addEventListener("keydown", function (e) {
      if (lb.hidden) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepLightbox(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepLightbox(1);
      }
    });

    return lb;
  }

  function renderLightboxSlide() {
    var lb = ensureLightbox();
    var items = state.images;
    if (!items.length) return;
    var item = items[state.lbIndex];
    var img = lb.querySelector(".agri-lightbox__img");
    img.src = item.src;
    img.alt = item.alt;
    lb.querySelector(".agri-lightbox__caption").textContent = item.caption;

    var multi = items.length > 1;
    lb.querySelector(".agri-lightbox__nav--prev").hidden = !multi;
    lb.querySelector(".agri-lightbox__nav--next").hidden = !multi;
    var counter = lb.querySelector(".agri-lightbox__counter");
    counter.textContent = multi ? (state.lbIndex + 1) + " / " + items.length : "";
  }

  function openLightbox(index, triggerEl) {
    if (!state.images.length) return;
    state.lastFocus = triggerEl || document.activeElement;
    state.lbIndex = index;
    var lb = ensureLightbox();
    renderLightboxSlide();
    lb.hidden = false;
    lb.querySelector(".agri-lightbox__close").focus();
  }

  function closeLightbox() {
    var lb = document.getElementById("agri-lightbox");
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    if (state.lastFocus && typeof state.lastFocus.focus === "function") {
      state.lastFocus.focus({ preventScroll: true });
    }
  }

  function stepLightbox(delta) {
    var len = state.images.length;
    if (len <= 1) return;
    state.lbIndex = (state.lbIndex + delta + len) % len;
    renderLightboxSlide();
  }
})();
