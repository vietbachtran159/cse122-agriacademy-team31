/* =========================================================
   main.js – Khung ứng dụng, phân quyền, tiện ích dùng chung
   ========================================================= */
(function () {
  "use strict";

  var API = window.AgriAPI;

  /* ---------- DOM helpers ---------- */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* ---------- Chế độ Sáng / Tối ---------- */

  var THEME_KEY = "agriacademy.theme.v1";

  function getTheme() {
    try {
      return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
    } catch (err) {
      return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    }
  }

  function syncThemeButtons(theme) {
    var isDark = theme === "dark";
    var label = isDark ? "Chuyển sang chế độ Sáng" : "Chuyển sang chế độ Tối";
    $$("[data-theme-toggle]").forEach(function (btn) {
      btn.textContent = isDark ? "☀" : "☾";
      btn.setAttribute("aria-label", label);
      btn.setAttribute("aria-pressed", String(isDark));
      btn.title = label;
    });
  }

  function applyTheme(theme) {
    var next = theme === "dark" ? "dark" : "light";
    if (next === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    syncThemeButtons(next);
    return next;
  }

  function setTheme(theme) {
    var next = applyTheme(theme);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (err) {}
    document.dispatchEvent(new CustomEvent("agri:theme-change", { detail: { theme: next } }));
    return next;
  }

  function toggleTheme() {
    return setTheme(getTheme() === "dark" ? "light" : "dark");
  }

  applyTheme(getTheme());
  window.addEventListener("storage", function (event) {
    if (event && event.key === THEME_KEY) applyTheme(getTheme());
  });

  /* ---------- Định dạng ---------- */

  var VN_MONTH = ["tháng 1", "tháng 2", "tháng 3", "tháng 4", "tháng 5", "tháng 6",
    "tháng 7", "tháng 8", "tháng 9", "tháng 10", "tháng 11", "tháng 12"];
  var VN_DOW = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ Nhật"];

  function toDate(value) {
    if (value instanceof Date) return value;
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      var p = value.split("-").map(Number);
      return new Date(p[0], p[1] - 1, p[2]);
    }
    return new Date(value);
  }

  function formatDate(value, opts) {
    if (!value) return "—";
    var d = toDate(value);
    if (isNaN(d)) return "—";
    var o = opts || {};
    var dd = String(d.getDate()).padStart(2, "0");
    var mm = String(d.getMonth() + 1).padStart(2, "0");
    if (o.short) return dd + "/" + mm;
    if (o.year === false) return dd + "/" + mm;
    return dd + "/" + mm + "/" + d.getFullYear();
  }

  function formatDateTime(value) {
    if (!value) return "—";
    var d = toDate(value);
    if (isNaN(d)) return "—";
    return formatDate(d) + " · " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }

  function relativeTime(value) {
    var d = toDate(value);
    if (isNaN(d)) return "—";
    var diff = Date.now() - d.getTime();
    var mins = Math.round(diff / 60000);
    if (mins < 1) return "vừa xong";
    if (mins < 60) return mins + " phút trước";
    var hours = Math.round(mins / 60);
    if (hours < 24) return hours + " giờ trước";
    var days = Math.round(hours / 24);
    if (days < 7) return days + " ngày trước";
    return formatDate(d);
  }

  function isoDate(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function initials(name) {
    var parts = String(name || "?").trim().split(/\s+/);
    return (parts[0][0] || "?" ) + (parts.length > 1 ? parts[parts.length - 1][0] : "");
  }

  var PHASES = {
    "gieo": { label: "Gieo hạt", short: "Gieo", color: "var(--green-500)" },
    "cay": { label: "Cấy / trồng", short: "Cấy", color: "var(--green-600)" },
    "cham-soc": { label: "Chăm sóc", short: "Chăm sóc", color: "var(--amber-500)" },
    "bon-phan": { label: "Bón phân", short: "Bón phân", color: "var(--clay-600)" },
    "thu-hoach": { label: "Thu hoạch", short: "Thu hoạch", color: "var(--sky-600)" }
  };

  var ROLES = {
    guest: "Khách",
    student: "Sinh viên",
    teacher: "Giảng viên",
    admin: "Quản trị viên"
  };

  function phaseLabel(key) { return (PHASES[key] && PHASES[key].label) || key; }
  function roleLabel(key) { return ROLES[key] || key || "Khách"; }

  function badge(text, kind) {
    return '<span class="badge badge--' + (kind || "muted") + '">' + escapeHtml(text) + "</span>";
  }

  /* ---------- Toast ---------- */

  function toastRoot() {
    var root = $("#toast-root");
    if (!root) {
      root = document.createElement("div");
      root.id = "toast-root";
      root.className = "toast-stack";
      root.setAttribute("role", "status");
      root.setAttribute("aria-live", "polite");
      document.body.appendChild(root);
    }
    return root;
  }

  var TOAST_ICON = { success: "✓", error: "✕", warn: "!", info: "i" };

  function toast(type, title, message, timeout) {
    var root = toastRoot();
    var node = document.createElement("div");
    node.className = "toast toast--" + (type || "info");
    node.innerHTML =
      '<span class="toast__ico">' + (TOAST_ICON[type] || "i") + "</span>" +
      "<div><strong>" + escapeHtml(title) + "</strong>" +
      (message ? "<p>" + escapeHtml(message) + "</p>" : "") +
      "</div>" +
      '<button class="toast__close" aria-label="Đóng thông báo">✕</button>';
    root.appendChild(node);

    function dismiss() {
      node.classList.add("is-out");
      setTimeout(function () { node.remove(); }, 220);
    }
    node.querySelector(".toast__close").addEventListener("click", dismiss);
    setTimeout(dismiss, timeout || 4200);
    return node;
  }

  /* ---------- Modal ---------- */

  function modalRoot() {
    var root = $("#modal-root");
    if (!root) {
      root = document.createElement("div");
      root.id = "modal-root";
      root.className = "modal-backdrop";
      root.hidden = true;
      document.body.appendChild(root);
    }
    return root;
  }

  var activeEscHandler = null;

  function closeModal() {
    var root = modalRoot();
    root.hidden = true;
    root.innerHTML = "";
    document.body.style.overflow = "";
    if (activeEscHandler) {
      document.removeEventListener("keydown", activeEscHandler);
      activeEscHandler = null;
    }
  }

  function openModal(opts) {
    if (activeEscHandler) {
      document.removeEventListener("keydown", activeEscHandler);
      activeEscHandler = null;
    }
    var root = modalRoot();
    var wide = opts.wide ? " modal--wide" : "";
    root.innerHTML =
      '<div class="modal' + wide + '" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<div class="modal__head"><h2 id="modal-title">' + escapeHtml(opts.title || "") + "</h2>" +
      '<button class="modal__close" aria-label="Đóng">✕</button></div>' +
      '<div class="modal__body">' + (opts.body || "") + "</div>" +
      (opts.actions ? '<div class="modal__actions">' + opts.actions + "</div>" : "") +
      "</div>";
    root.hidden = false;
    document.body.style.overflow = "hidden";

    root.querySelector(".modal__close").addEventListener("click", closeModal);
    root.addEventListener("click", function (event) {
      if (event.target === root) closeModal();
    }, { once: true });
    activeEscHandler = function (event) {
      if (event.key === "Escape") closeModal();
    };
    document.addEventListener("keydown", activeEscHandler);
    return root.querySelector(".modal");
  }

  function confirmAction(opts) {
    return new Promise(function (resolve) {
      var actions =
        '<button class="btn btn--ghost" data-act="cancel">' + escapeHtml(opts.cancelText || "Hủy") + "</button>" +
        '<button class="btn ' + (opts.danger ? "btn--danger" : "btn--primary") + '" data-act="ok">' +
        escapeHtml(opts.confirmText || "Xác nhận") + "</button>";
      var modal = openModal({
        title: opts.title || "Xác nhận",
        body: '<p style="margin:0;color:var(--ink-500)">' + escapeHtml(opts.message || "") + "</p>",
        actions: actions
      });
      modal.querySelector('[data-act="cancel"]').addEventListener("click", function () {
        closeModal();
        resolve(false);
      });
      modal.querySelector('[data-act="ok"]').addEventListener("click", function () {
        closeModal();
        resolve(true);
      });
    });
  }

  /* ---------- Trạng thái rỗng ---------- */

  function emptyState(opts) {
    return '<div class="state">' +
      '<div class="state__icon">' + (opts.icon || "🌱") + "</div>" +
      "<h3>" + escapeHtml(opts.title || "Chưa có dữ liệu") + "</h3>" +
      "<p>" + escapeHtml(opts.text || "") + "</p>" +
      (opts.action || "") +
      "</div>";
  }

  /* ---------- Điều hướng theo vai trò ---------- */

  var SIM_NAV = { page: "crop-simulation", href: "crop-simulation.html", icon: "🌳", text: "Mô phỏng cây trồng" };
  var VUON_AO_NAV = { page: "vuon-ao", href: "vuon-ao.html", icon: "🌱", text: "Vườn ảo cà chua" };

  var NAV = {
    student: [
      { label: "Học tập", items: [
        { page: "student-dashboard", href: "student-dashboard.html", icon: "▦", text: "Tổng quan" },
        { page: "student-lesson-view", href: "student-lesson-view.html", icon: "▤", text: "Bài giảng" },
        { page: "student-season-calendar", href: "student-season-calendar.html", icon: "▥", text: "Lịch mùa vụ" },
        { page: "student-crop-journal", href: "student-crop-journal.html", icon: "✎", text: "Nhật ký cây trồng" },
        { page: "student-pest-diagnose", href: "student-pest-diagnose.html", icon: "◎", text: "Chẩn đoán sâu bệnh" },
        { page: "student-exercise-do", href: "student-exercise-do.html", icon: "✎", text: "Bài tập tình huống" }
      ] },
      { label: "Khám phá", items: [
        { page: "visitor-crop-library", href: "visitor-crop-library.html", icon: "❧", text: "Thư viện cây trồng" },
        SIM_NAV,
        VUON_AO_NAV
      ] }
    ],
    teacher: [
      { label: "Giảng dạy", items: [
        { page: "teacher-dashboard", href: "teacher-dashboard.html", icon: "▦", text: "Tổng quan lớp" },
        { page: "classes", href: "classes.html", icon: "❑", text: "Quản lý lớp học" },
        { page: "teacher-lesson-manage", href: "teacher-lesson-manage.html", icon: "▤", text: "Quản lý bài giảng" },
        { page: "teacher-crop-manage", href: "teacher-crop-manage.html", icon: "❧", text: "Quản lý cây trồng" },
        { page: "teacher-exercise-build", href: "teacher-exercise-build.html", icon: "✎", text: "Xây dựng bài tập" },
        { page: "teacher-grading", href: "teacher-grading.html", icon: "✓", text: "Chấm bài" }
      ] },
      { label: "Khám phá", items: [
        { page: "visitor-crop-library", href: "visitor-crop-library.html", icon: "❧", text: "Thư viện cây trồng" },
        SIM_NAV,
        VUON_AO_NAV
      ] }
    ],
    admin: [
      { label: "Quản trị", items: [
        { page: "admin-dashboard", href: "admin-dashboard.html", icon: "▦", text: "Tổng quan" },
        { page: "admin-user-management", href: "admin-user-management.html", icon: "☷", text: "Người dùng" },
        { page: "classes", href: "classes.html", icon: "❑", text: "Lớp học" },
        { page: "admin-pest-management", href: "admin-pest-management.html", icon: "◎", text: "Kiểm duyệt học liệu" },
        { page: "admin-notifications", href: "admin-notifications.html", icon: "⚐", text: "Thông báo hệ thống" },
        { page: "admin-security", href: "admin-security.html", icon: "⚙", text: "Hệ thống & Bảo mật" }
      ] }
    ],
    guest: [
      { label: "Khám phá", items: [
        { page: "visitor-crop-library", href: "visitor-crop-library.html", icon: "❧", text: "Thư viện cây trồng" },
        SIM_NAV,
        VUON_AO_NAV
      ] }
    ]
  };

  var ACCOUNT_ITEMS = [
    { page: "profile", href: "profile.html", icon: "☺", text: "Hồ sơ cá nhân" },
    { page: "settings", href: "settings.html", icon: "⚙", text: "Cài đặt" },
    { page: "notifications", href: "notifications.html", icon: "◔", text: "Thông báo" }
  ];

  var PAGE_FILES = {
    "student-dashboard": "student-dashboard.html",
    "student-lesson-view": "student-lesson-view.html",
    "student-season-calendar": "student-season-calendar.html",
    "student-crop-journal": "student-crop-journal.html",
    "student-pest-diagnose": "student-pest-diagnose.html",
    "student-exercise-do": "student-exercise-do.html",
    "teacher-dashboard": "teacher-dashboard.html",
    "classes": "classes.html",
    "class-detail": "class-detail.html",
    "student-profile": "student-profile.html",
    "teacher-lesson-manage": "teacher-lesson-manage.html",
    "teacher-crop-manage": "teacher-crop-manage.html",
    "teacher-exercise-build": "teacher-exercise-build.html",
    "teacher-grading": "teacher-grading.html",
    "admin-dashboard": "admin-dashboard.html",
    "admin-user-management": "admin-user-management.html",
    "admin-pest-management": "admin-pest-management.html",
    "admin-notifications": "admin-notifications.html",
    "admin-security": "admin-security.html",
    "visitor-course-overview": "visitor-course-overview.html",
    "visitor-crop-library": "visitor-crop-library.html",
    "visitor-season-guide": "visitor-season-guide.html",
    "visitor-tomato-growth": "visitor-tomato-growth.html",
    "crop-simulation": "crop-simulation.html",
    "policy": "policy.html",
    "vuon-ao": "vuon-ao.html",
    "profile": "profile.html",
    "settings": "settings.html",
    "notifications": "notifications.html"
  };

  function homeFor(role) {
    return {
      student: "student-dashboard.html",
      teacher: "teacher-dashboard.html",
      admin: "admin-dashboard.html"
    }[role] || "../index.html";
  }

  function allowedRoles() {
    return (document.body.dataset.role || "").split(",")
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
  }

  function logout() {
    var done = function () { location.replace("login.html?logout=1"); };
    if (window.AgriAuth) {
      window.AgriAuth.logout().then(done).catch(done);
    } else {
      done();
    }
  }  /* ---------- Khung giao diện ---------- */

  function renderTopbar(user) {
    var topbar = $("#topbar");
    if (!topbar) return;
    var unread = user ? API.notificationsFor(user.id).filter(function (n) { return !n.read; }).length : 0;
    var brandHref = user ? homeFor(user.role) : "../index.html";
    var accountArea = user
      ? ('<a class="icon-btn" href="notifications.html" aria-label="Thông báo' + (unread ? " (" + unread + " chưa đọc)" : "") + '">◔' +
        (unread ? '<span class="dot"></span>' : "") + "</a>" +
        '<span class="role-pill role-pill--' + escapeHtml(user.role) + '" title="Vai trò hiện tại: ' +
        escapeHtml(roleLabel(user.role)) + '">' + escapeHtml(roleLabel(user.role)) + "</span>" +
        '<button class="topbar__user" id="user-chip" aria-haspopup="menu" aria-expanded="false">' +
        '<span class="avatar">' + escapeHtml(initials(user.name)) + "</span>" +
        '<span class="uname">' + escapeHtml(user.name) + '</span><span class="ucaret" aria-hidden="true">⌄</span></button>')
      : ('<div class="topbar__auth">' +
        '<a class="btn btn--ghost btn--sm" href="login.html">Đăng nhập</a>' +
        '<a class="btn btn--primary btn--sm" href="register.html">Đăng ký</a></div>');

    var isDark = getTheme() === "dark";
    var themeLabel = isDark ? "Chuyển sang chế độ Sáng" : "Chuyển sang chế độ Tối";
    var themeBtnHtml =
      '<button class="icon-btn theme-toggle" type="button" data-theme-toggle aria-pressed="' +
      String(isDark) + '" aria-label="' + themeLabel + '" title="' + themeLabel + '">' +
      (isDark ? "☀" : "☾") + "</button>";

    topbar.innerHTML =
      '<button class="icon-btn nav-toggle" id="nav-toggle" aria-label="Mở menu" aria-expanded="false" style="display:none">☰</button>' +
      '<a class="topbar__brand" href="' + brandHref + '">' +
      '<span class="brand-mark" aria-hidden="true">🌿</span><span class="brand-text">AgriAcademy</span></a>' +
      '<div class="topbar__search"><span class="icon" aria-hidden="true">⌕</span>' +
      '<label class="visually-hidden" for="global-search">Tìm kiếm cây trồng, sâu bệnh, bài giảng</label>' +
      '<input id="global-search" type="search" placeholder="Tìm cây trồng, sâu bệnh, bài giảng…" autocomplete="off"></div>' +
      '<div class="topbar__right">' + themeBtnHtml + accountArea + "</div>";

    var themeBtn = $("[data-theme-toggle]", topbar);
    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        toggleTheme();
      });
    }

    var search = $("#global-search");
    if (search) {
      search.addEventListener("keydown", function (event) {
        if (event.key !== "Enter") return;
        var q = search.value.trim();
        if (!q) return;
        location.href = "visitor-crop-library.html?q=" + encodeURIComponent(q);
      });
    }

    if (user) {
      var chip = $("#user-chip");
      var menu = document.createElement("div");
      menu.className = "user-menu";
      menu.hidden = true;
      menu.setAttribute("role", "menu");
      menu.innerHTML =
        '<div class="user-menu__head"><strong>' + escapeHtml(user.name) + "</strong><span>" +
        escapeHtml(user.email) + " · " + escapeHtml(roleLabel(user.role)) + "</span></div>" +
        ACCOUNT_ITEMS.map(function (item) {
          return '<a role="menuitem" href="' + item.href + '"><span aria-hidden="true">' + item.icon + "</span>" +
            escapeHtml(item.text) + "</a>";
        }).join("") +
        '<button type="button" role="menuitem" class="danger" data-action="logout">' +
        '<span aria-hidden="true">⏻</span>Đăng xuất</button>';

      document.body.appendChild(menu);

      chip.addEventListener("click", function (event) {
        event.stopPropagation();
        menu.hidden = !menu.hidden;
        chip.setAttribute("aria-expanded", String(!menu.hidden));
      });
      document.addEventListener("click", function () {
        menu.hidden = true;
        chip.setAttribute("aria-expanded", "false");
      });
      menu.addEventListener("click", function (event) {
        event.stopPropagation();
        if (event.target.closest('[data-action="logout"]')) {
          menu.hidden = true;
          logout();
        }
      });
    }
  }

  function pendingCountsFor(user) {
    if (!user) return {};
    var fresh = API.currentUser() || API.find("users", user.id) || user;
    var counts = {};

    var unreadNotifs = API.notificationsFor(fresh.id).filter(function (n) { return !n.read; }).length;
    if (unreadNotifs > 0) {
      counts.notifications = { count: unreadNotifs, label: unreadNotifs + " thông báo chưa đọc" };
    }

    if (fresh.role === "student") {
      var doneIds = fresh.completedLessons || [];
      var unreadLessons = API.where("lessons", function (l) {
        return l.status === "published" && doneIds.indexOf(l.id) < 0;
      }).length;
      if (unreadLessons > 0) {
        counts["student-lesson-view"] = { count: unreadLessons, label: unreadLessons + " bài giảng chưa học" };
      }

      var submittedMap = {};
      API.where("submissions", function (s) {
        return String(s.userId) === String(fresh.id);
      }).forEach(function (s) {
        submittedMap[s.exerciseId] = true;
      });
      var todoExercises = API.where("exercises", function (e) {
        return e.status === "published" && !submittedMap[e.id];
      }).length;
      if (todoExercises > 0) {
        counts["student-exercise-do"] = { count: todoExercises, label: todoExercises + " bài tập tình huống chưa làm" };
      }
    } else if (fresh.role === "teacher") {
      var pendingGrading = API.where("submissions", function (s) { return s.status === "pending"; }).length;
      if (pendingGrading > 0) {
        counts["teacher-grading"] = { count: pendingGrading, label: pendingGrading + " bài nộp chờ chấm" };
      }

      var draftLessons = API.where("lessons", function (l) { return l.status === "draft"; }).length;
      if (draftLessons > 0) {
        counts["teacher-lesson-manage"] = { count: draftLessons, label: draftLessons + " bài giảng bản nháp chưa xuất bản" };
      }

      var draftExercises = API.where("exercises", function (e) { return e.status === "draft"; }).length;
      if (draftExercises > 0) {
        counts["teacher-exercise-build"] = { count: draftExercises, label: draftExercises + " bài tập đang tạm ẩn" };
      }
    } else if (fresh.role === "admin") {
      var pendingPests = API.where("pests", function (p) { return p.status === "pending"; }).length;
      var adminDraftLessons = API.where("lessons", function (l) { return l.status === "draft"; }).length;
      var totalReview = pendingPests + adminDraftLessons;
      if (totalReview > 0) {
        counts["admin-pest-management"] = {
          count: totalReview,
          label: totalReview + " học liệu chờ kiểm duyệt (" + pendingPests + " sâu bệnh, " + adminDraftLessons + " bài giảng)"
        };
      }
    }

    return counts;
  }

  function todoBadgeHtml(info) {
    if (!info || !info.count || info.count <= 0) return "";
    return '<span class="count count--todo" title="' + escapeHtml(info.label) +
      '" aria-label="' + escapeHtml(info.label) + '">' + info.count + "</span>";
  }

  function refreshNavBadges() {
    var user = API.currentUser();
    var counts = pendingCountsFor(user);
    $$("#sidebar [data-nav-page]").forEach(function (link) {
      var page = link.getAttribute("data-nav-page");
      var info = counts[page];
      var badgeEl = link.querySelector(".count--todo");
      if (info && info.count > 0) {
        if (!badgeEl) {
          badgeEl = document.createElement("span");
          badgeEl.className = "count count--todo";
          link.appendChild(badgeEl);
        }
        badgeEl.textContent = String(info.count);
        badgeEl.title = info.label;
        badgeEl.setAttribute("aria-label", info.label);
      } else if (badgeEl) {
        badgeEl.remove();
      }
    });

    if (user) {
      var bell = $('.topbar__right .icon-btn[href="notifications.html"]');
      if (bell) {
        var unread = counts.notifications ? counts.notifications.count : 0;
        bell.setAttribute("aria-label", "Thông báo" + (unread ? " (" + unread + " chưa đọc)" : ""));
        var dot = bell.querySelector(".dot");
        if (unread > 0 && !dot) {
          var span = document.createElement("span");
          span.className = "dot";
          bell.appendChild(span);
        } else if (!unread && dot) {
          dot.remove();
        }
      }
    }
  }

  var ADMIN_COLLAPSE_KEY = "agriacademy.admin.sidebar_collapsed.v1";

  function isAdminSidebarCollapsed() {
    try {
      return localStorage.getItem(ADMIN_COLLAPSE_KEY) === "1";
    } catch (err) {
      return false;
    }
  }

  function applyAdminSidebarCollapse(sidebar, collapsed) {
    if (!sidebar) return;
    sidebar.classList.toggle("sidebar--collapsed", !!collapsed);
    var btn = $("#sidebar-collapse", sidebar);
    if (btn) {
      var ico = $(".sidebar-collapse__ico", btn);
      var txt = $(".sidebar-collapse__txt", btn);
      if (ico) ico.textContent = collapsed ? "»" : "«";
      if (txt) txt.textContent = collapsed ? "Mở rộng" : "Thu gọn menu";
      btn.setAttribute("aria-expanded", String(!collapsed));
      btn.title = collapsed ? "Mở rộng menu quản trị" : "Thu gọn menu quản trị";
    }
  }

  function renderSidebar(user) {
    var sidebar = $("#sidebar");
    if (!sidebar) return;
    var role = user ? user.role : "guest";
    var groups = NAV[role] || NAV.guest;
    var activePage = document.body.dataset.page;
    var counts = pendingCountsFor(user);

    if (role === "admin") {
      sidebar.classList.add("sidebar--admin");
      var adminItems = (groups[0] && groups[0].items) || [];
      var adminHtml =
        '<div class="admin-side-head" title="Quản trị hệ thống · AgriAcademy Admin">' +
        '<span class="admin-side-head__ico" aria-hidden="true">🛡</span>' +
        '<div class="admin-side-head__txt"><strong>Quản trị hệ thống</strong><span>AgriAcademy Admin</span></div>' +
        '<span class="admin-side-head__dot" aria-hidden="true"></span></div>' +
        '<nav class="side-nav side-nav--admin" aria-label="Điều hướng quản trị">' +
        adminItems.map(function (item) {
          var active = item.page === activePage || (item.page === "classes" && (activePage === "class-detail" || activePage === "student-profile"));
          var badgeHtml = todoBadgeHtml(counts[item.page]);
          return '<a href="' + item.href + '" data-nav-page="' + escapeHtml(item.page) + '" title="' + escapeHtml(item.text) + '"' +
            (active ? ' class="is-active" aria-current="page"' : "") + ">" +
            '<span class="ico" aria-hidden="true">' + item.icon + "</span>" +
            '<span class="side-nav__txt">' + escapeHtml(item.text) + "</span>" +
            badgeHtml +
            (!badgeHtml && active ? '<span class="side-nav__arrow" aria-hidden="true">›</span>' : "") +
            "</a>";
        }).join("") + "</nav>" +
        '<div class="sidebar__label">Tài khoản</div><nav class="side-nav side-nav--admin" aria-label="Tài khoản">' +
        ACCOUNT_ITEMS.map(function (item) {
          var active = item.page === activePage;
          return '<a href="' + item.href + '" data-nav-page="' + escapeHtml(item.page) + '" title="' + escapeHtml(item.text) + '"' +
            (active ? ' class="is-active" aria-current="page"' : "") + ">" +
            '<span class="ico" aria-hidden="true">' + item.icon + "</span>" +
            '<span class="side-nav__txt">' + escapeHtml(item.text) + "</span>" +
            todoBadgeHtml(counts[item.page]) + "</a>";
        }).join("") + "</nav>" +
        '<div class="sidebar__foot">' +
        '<button class="sidebar-collapse" id="sidebar-collapse" type="button" aria-expanded="true">' +
        '<span class="sidebar-collapse__ico" aria-hidden="true">«</span>' +
        '<span class="sidebar-collapse__txt">Thu gọn menu</span></button></div>';

      sidebar.innerHTML = adminHtml;
      applyAdminSidebarCollapse(sidebar, isAdminSidebarCollapsed());

      var collapseBtn = $("#sidebar-collapse", sidebar);
      if (collapseBtn) {
        collapseBtn.addEventListener("click", function () {
          var next = !sidebar.classList.contains("sidebar--collapsed");
          try { localStorage.setItem(ADMIN_COLLAPSE_KEY, next ? "1" : "0"); } catch (err) {}
          applyAdminSidebarCollapse(sidebar, next);
        });
      }
      return;
    }

    sidebar.classList.remove("sidebar--admin", "sidebar--collapsed");

    var isOverview = activePage === "visitor-course-overview";
    var html = '<div class="sidebar__label">Bắt đầu</div><nav class="side-nav" aria-label="Bắt đầu">' +
      '<a href="../index.html"><span class="ico" aria-hidden="true">⌂</span>Trang chủ</a>' +
      '<a href="visitor-course-overview.html"' + (isOverview ? ' class="is-active" aria-current="page"' : "") +
      '><span class="ico" aria-hidden="true">◇</span>Giới thiệu khóa học</a></nav>';

    html += groups.map(function (group) {
      return '<div class="sidebar__label">' + escapeHtml(group.label) + "</div>" +
        '<nav class="side-nav" aria-label="' + escapeHtml(group.label) + '">' +
        group.items.map(function (item) {
          var active = item.page === activePage;
          return '<a href="' + item.href + '" data-nav-page="' + escapeHtml(item.page) + '"' +
            (active ? ' class="is-active" aria-current="page"' : "") + ">" +
            '<span class="ico" aria-hidden="true">' + item.icon + "</span>" +
            "<span>" + escapeHtml(item.text) + "</span>" +
            todoBadgeHtml(counts[item.page]) + "</a>";
        }).join("") + "</nav>";
    }).join("");

    if (user) {
      html += '<div class="sidebar__label">Tài khoản</div><nav class="side-nav" aria-label="Tài khoản">' +
        ACCOUNT_ITEMS.map(function (item) {
          var active = item.page === activePage;
          return '<a href="' + item.href + '" data-nav-page="' + escapeHtml(item.page) + '"' +
            (active ? ' class="is-active" aria-current="page"' : "") + ">" +
            '<span class="ico" aria-hidden="true">' + item.icon + "</span>" +
            "<span>" + escapeHtml(item.text) + "</span>" +
            todoBadgeHtml(counts[item.page]) + "</a>";
        }).join("") + "</nav>";
    }

    sidebar.innerHTML = html;
  }

  function renderFooter(user) {
    var foot = $("#foot");
    if (!foot) return;
    foot.innerHTML =
      "<span>AgriAcademy · CSE122 – BTL-31 · Đồ án môn học 2026</span>" +
      '<span><a href="../index.html">Trang chủ</a> · <a href="visitor-course-overview.html">Khóa học</a>' +
      (user ? ' · <a href="notifications.html">Thông báo</a>' : "") + "</span>";
    foot.insertAdjacentHTML('beforeend', '<a href="policy.html">Bảo mật và quy định sử dụng</a>');
  }

  function bindMobileNav() {
    var toggle = $("#nav-toggle");
    var sidebar = $("#sidebar");
    if (!toggle || !sidebar) return;

    var scrim = document.createElement("button");
    scrim.className = "scrim";
    scrim.id = "scrim";
    scrim.type = "button";
    scrim.setAttribute("aria-label", "Đóng menu");
    scrim.hidden = true;
    sidebar.parentNode.insertBefore(scrim, sidebar.nextSibling);

    function setOpen(open) {
      sidebar.classList.toggle("is-open", open);
      scrim.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
    }

    toggle.addEventListener("click", function () { setOpen(!sidebar.classList.contains("is-open")); });
    scrim.addEventListener("click", function () { setOpen(false); });
    sidebar.addEventListener("click", function (event) {
      if (event.target.closest("a")) setOpen(false);
    });
  }

  function guardPage(user) {
    var allowed = allowedRoles();
    if (!allowed.length || allowed.indexOf("guest") >= 0) return true;
    var here = location.pathname.split("/").pop() || "index.html";

    if (!user) {
      var next = here + location.search;
      location.replace("login.html?next=" + encodeURIComponent(next));
      return false;
    }
    if (allowed.indexOf(user.role) < 0 && user.role !== "admin") {
      location.replace("403.html?from=" + encodeURIComponent(here));
      return false;
    }
    return true;
  }

  var navChangeBound = false;

  function mountShell() {
    return API.ready().then(function () {
      var user = API.currentUser();
      if (!guardPage(user)) return null;
      renderTopbar(user);
      renderSidebar(user);
      renderFooter(user);
      bindMobileNav();
      if (!navChangeBound) {
        navChangeBound = true;
        document.addEventListener("agri:change", refreshNavBadges);
      }
      document.dispatchEvent(new CustomEvent("agri:shell-ready", { detail: { user: user } }));
      return user;
    });
  }

  /* ---------- Form helpers ---------- */

  function setFieldError(fieldEl, message) {
    var wrap = fieldEl.closest(".field");
    if (!wrap) return;
    wrap.classList.toggle("has-error", !!message);
    var hint = wrap.querySelector(".field__error");
    if (hint) hint.textContent = message || "";
  }

  function clearErrors(form) {
    $$(".field.has-error", form).forEach(function (f) { f.classList.remove("has-error"); });
    $$(".field__error", form).forEach(function (hint) { hint.textContent = ""; });
  }

  function formValues(form) {
    var values = {};
    $$("input[name], select[name], textarea[name]", form).forEach(function (input) {
      if (input.type === "checkbox") values[input.name] = input.checked;
      else if (input.type === "radio") {
        if (input.checked) values[input.name] = input.value;
      } else values[input.name] = input.value.trim();
    });
    return values;
  }

  function bindTabs(root) {
    var scope = root || document;
    $$('[data-tabs]', scope).forEach(function (wrap) {
      var tabs = $$(".tab", wrap);
      tabs.forEach(function (tab) {
        tab.addEventListener("click", function () {
          tabs.forEach(function (t) {
            t.classList.toggle("is-active", t === tab);
            t.setAttribute("aria-selected", String(t === tab));
          });
          var target = tab.dataset.tab;
          $$("[data-tab-panel]", wrap.parentNode).forEach(function (panel) {
            panel.hidden = panel.dataset.tabPanel !== target;
          });
        });
      });
    });
  }

  /* ---------- Giáo trình & thứ tự bài giảng ---------- */

  var LESSON_GROUPS = [
    { id: "lua", title: "Kỹ thuật canh tác lúa" },
    { id: "ca-chua", title: "Kỹ thuật trồng và chăm sóc cây cà chua – TS. Trần Thị Huyền" },
    { id: "ngo", title: "Tài liệu đào tạo nghề kỹ thuật trồng ngô – Sở NN&PTNT Quảng Trị" },
    { id: "ca-phe", title: "Kỹ thuật tái canh cây cà phê" },
    { id: "huu-co", title: "Giáo trình Nông nghiệp hữu cơ" }
  ];

  function byLessonOrder(a, b) {
    return (a.order || 0) - (b.order || 0) || String(a.title).localeCompare(String(b.title), "vi");
  }

  function lessonRelation(lesson) {
    return lesson.relation === "textbook" || lesson.relation === "related" ? lesson.relation : "outside";
  }

  function groupLessons(rows) {
    var groups = LESSON_GROUPS.map(function (g, i) {
      return { id: g.id, label: "Giáo trình " + (i + 1), title: g.title, lessons: [], related: [] };
    });
    var other = { id: "khac", label: "Khác", title: "Bài giảng ngoài giáo trình", lessons: [], related: [] };
    var byId = {};
    groups.forEach(function (g) { byId[g.id] = g; });

    (rows || []).forEach(function (row) {
      var lesson = Object.assign({}, row);
      var relation = lessonRelation(lesson);
      var group = byId[lesson.sourceId];
      if (relation === "textbook" && group) {
        lesson.relation = "textbook";
        group.lessons.push(lesson);
      } else if (relation === "related" && group) {
        lesson.relation = "related";
        group.related.push(lesson);
      } else {
        lesson.relation = "outside";
        other.lessons.push(lesson);
      }
    });

    var number = 0;
    groups.forEach(function (g) {
      g.lessons.sort(byLessonOrder).forEach(function (lesson) { lesson.lessonNumber = ++number; });
      g.related.sort(byLessonOrder);
    });
    other.lessons.sort(byLessonOrder);

    return {
      groups: groups.filter(function (g) { return g.lessons.length || g.related.length; }),
      other: other,
      total: number
    };
  }

  function orderedLessons(rows) {
    var grouped = groupLessons(rows);
    var out = [];
    grouped.groups.forEach(function (g) { out = out.concat(g.lessons, g.related); });
    return out.concat(grouped.other.lessons);
  }

  function sourcePages(source) {
    var text = String(source || "");
    var at = text.lastIndexOf(", ");
    return at >= 0 ? text.slice(at + 2) : "";
  }

  /* ---------- Xuất ---------- */

  window.Agri = {
    $: $,
    $$: $$,
    esc: escapeHtml,
    formatDate: formatDate,
    formatDateTime: formatDateTime,
    relativeTime: relativeTime,
    isoDate: isoDate,
    initials: initials,
    PHASES: PHASES,
    phaseLabel: phaseLabel,
    roleLabel: roleLabel,
    badge: badge,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
    confirm: confirmAction,
    emptyState: emptyState,
    homeFor: homeFor,
    logout: logout,
    mountShell: mountShell,
    refreshNavBadges: refreshNavBadges,
    getTheme: getTheme,
    setTheme: setTheme,
    toggleTheme: toggleTheme,
    pageFiles: PAGE_FILES,
    setFieldError: setFieldError,
    clearErrors: clearErrors,
    formValues: formValues,
    bindTabs: bindTabs,
    toDate: toDate,
    LESSON_GROUPS: LESSON_GROUPS,
    groupLessons: groupLessons,
    orderedLessons: orderedLessons,
    sourcePages: sourcePages
  };

  document.addEventListener("DOMContentLoaded", function () {
    if (document.body.dataset.shell === "none") return;
    mountShell();
  });
})();
