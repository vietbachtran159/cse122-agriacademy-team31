/* =========================================================
   account.js – Hồ sơ, cài đặt, thông báo
   ========================================================= */
(function () {
  "use strict";

  var API = window.AgriAPI;
  var A = window.Agri;
  var PREFS_KEY = "agriacademy.prefs.v1";

  var state = { user: null };

  document.addEventListener("agri:shell-ready", function (event) {
    var page = document.body.dataset.page;
    state.user = event.detail.user;
    if (!state.user) return;
    if (page === "profile") initProfile();
    if (page === "settings") initSettings();
    if (page === "notifications") initNotifications();
  });

  function prefs() {
    try {
      return Object.assign({ exercise: true, season: true, summary: false },
        JSON.parse(localStorage.getItem(PREFS_KEY) || "{}"));
    } catch (err) {
      return { exercise: true, season: true, summary: false };
    }
  }

  /* ================= HỒ SƠ ================= */

  function initProfile() {
    var user = API.currentUser() || API.find("users", state.user.id);
    if (!user) return;
    A.$("#profile-name").textContent = user.name;
    A.$("#profile-role").textContent = A.roleLabel(user.role) + (user.class ? " · " + user.class : "");
    A.$("#profile-email").textContent = user.email;
    A.$("#profile-avatar").textContent = A.initials(user.name);
    A.$("#profile-code").textContent = user.studentCode || "—";
    A.$("#profile-phone").textContent = user.phone || "—";
    A.$("#profile-joined").textContent = A.formatDate(user.createdAt);

    var form = A.$("#profile-form");
    form.querySelector('[name="name"]').value = user.name;
    form.querySelector('[name="class"]').value = user.class || "";
    form.querySelector('[name="phone"]').value = user.phone || "";
    form.querySelector('[name="studentCode"]').value = user.studentCode || "";
    var emailField = form.querySelector("#p-email");
    if (emailField) emailField.value = user.email;

    var lessonsDone = (user.completedLessons || []).length;
    var journals = API.where("cropJournals", function (j) { return j.userId === user.id; }).length;
    var graded = API.where("submissions", function (s) {
      return s.userId === user.id && s.status === "graded";
    });
    var avg = graded.length
      ? (graded.reduce(function (sum, s) { return sum + (s.score || 0); }, 0) / graded.length).toFixed(1)
      : "—";

    var stats = A.$("#profile-stats");
    if (user.role === "student") {
      stats.innerHTML = stat(lessonsDone, "Bài giảng đã học") + stat(journals, "Bản ghi nhật ký") +
        stat(graded.length, "Bài đã chấm") + stat(avg, "Điểm trung bình");
    } else if (user.role === "teacher") {
      stats.innerHTML = stat(API.list("lessons").length, "Bài giảng phụ trách") +
        stat(API.list("submissions").filter(function (s) { return s.status === "graded"; }).length, "Bài đã chấm") +
        stat(API.list("crops").length, "Cây trồng trong thư viện");
    } else {
      stats.innerHTML = stat(API.list("users").length, "Tài khoản hệ thống") +
        stat(API.list("pests").length, "Hồ sơ sâu bệnh") +
        stat(API.list("activities").length, "Hoạt động ghi nhận");
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      A.clearErrors(form);
      var v = A.formValues(form);
      if (!v.name || v.name.length < 3) {
        A.setFieldError(form.querySelector('[name="name"]'), "Họ tên tối thiểu 3 ký tự.");
        return;
      }

      var button = form.querySelector('button[type="submit"]');
      if (button) {
        button.disabled = true;
        button.textContent = "Đang lưu…";
      }

      API.updateProfile({
        name: v.name,
        class: v.class,
        phone: v.phone,
        studentCode: v.studentCode
      }).then(function () {
        API.logActivity(v.name + " cập nhật hồ sơ cá nhân");
        A.toast("success", "Đã lưu hồ sơ", "Thông tin cá nhân đã được cập nhật.");
        setTimeout(function () { location.reload(); }, 700);
      }).catch(function (err) {
        var fields = (err && err.fields) || {};
        if (fields.name) {
          A.setFieldError(form.querySelector('[name="name"]'), fields.name);
        } else {
          A.toast("error", "Không lưu được hồ sơ", (err && err.message) || "Máy chủ từ chối yêu cầu.");
        }
      }).finally(function () {
        if (button) {
          button.disabled = false;
          button.textContent = "Lưu thay đổi";
        }
      });
    });
  }

  function stat(value, label) {
    return '<div class="stat"><div><div class="stat__num">' + value + '</div><div class="stat__label">' + label + "</div></div></div>";
  }

  /* ================= CÀI ĐẶT ================= */

  function initSettings() {
    var current = prefs();
    ["exercise", "season", "summary"].forEach(function (key) {
      var input = A.$("#pref-" + key);
      if (!input) return;
      input.checked = !!current[key];
      input.addEventListener("change", function () {
        var next = prefs();
        next[key] = input.checked;
        try { localStorage.setItem(PREFS_KEY, JSON.stringify(next)); } catch (err) { /* bỏ qua */ }
        A.toast("success", "Đã lưu tùy chọn", "Tùy chọn thông báo được áp dụng ngay.");
      });
    });

    var passwordForm = A.$("#password-form");
    if (passwordForm && window.AgriAuth) {
      window.AgriAuth.bindPasswordToggles(passwordForm);
      window.AgriAuth.bindStrength("sec-new", "sec-strength");

      passwordForm.addEventListener("submit", function (event) {
        event.preventDefault();
        A.clearErrors(passwordForm);

        var current = passwordForm.querySelector('[name="currentPassword"]');
        var next = passwordForm.querySelector('[name="newPassword"]');
        var confirm = passwordForm.querySelector('[name="confirm"]');
        var problems = [];

        if (!current.value) {
          A.setFieldError(current, "Nhập mật khẩu hiện tại.");
          problems.push(current);
        }
        if (!next.value) {
          A.setFieldError(next, "Nhập mật khẩu mới.");
          problems.push(next);
        } else if (next.value.length < 8 || !/[^\d\s]/.test(next.value) || !/\d/.test(next.value)) {
          A.setFieldError(next, "Tối thiểu 8 ký tự, có chữ và số.");
          problems.push(next);
        } else if (next.value === current.value) {
          A.setFieldError(next, "Mật khẩu mới phải khác mật khẩu hiện tại.");
          problems.push(next);
        }
        if (confirm.value !== next.value) {
          A.setFieldError(confirm, "Mật khẩu nhập lại không khớp.");
          problems.push(confirm);
        }
        if (problems.length) {
          problems[0].focus();
          return;
        }

        var button = A.$("#password-submit");
        if (button) {
          button.disabled = true;
          button.textContent = "Đang cập nhật…";
        }

        window.AgriAuth.changePassword(current.value, next.value).then(function () {
          A.toast("success", "Đã đổi mật khẩu", "Các phiên đăng nhập khác đã bị đăng xuất.");
          passwordForm.reset();
          next.dispatchEvent(new Event("input"));
          renderSession();
        }).catch(function (err) {
          if (err && err.status === 401) {
            location.replace("login.html?next=" + encodeURIComponent(location.pathname.split("/").pop()));
            return;
          }
          var fields = (err && err.fields) || {};
          if (fields.currentPassword) {
            A.setFieldError(current, fields.currentPassword);
            current.focus();
          } else if (fields.newPassword) {
            A.setFieldError(next, fields.newPassword);
            next.focus();
          } else {
            A.toast("error", "Không đổi được mật khẩu", (err && err.message) || "Máy chủ từ chối yêu cầu.");
          }
        }).finally(function () {
          if (button) {
            button.disabled = false;
            button.textContent = "Cập nhật mật khẩu";
          }
        });
      });
    }

    renderSession();
    if (API.refreshSession) {
      API.refreshSession().then(renderSession).catch(function () { /* giữ thông tin đang có */ });
    }

    var logoutBtn = A.$("#logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", function () {
        A.confirm({
          title: "Đăng xuất khỏi thiết bị này?",
          message: "Phiên đăng nhập hiện tại sẽ kết thúc. Bạn cần đăng nhập lại bằng email hoặc tên tài khoản.",
          confirmText: "Đăng xuất", danger: true
        }).then(function (ok) {
          if (ok) A.logout();
        });
      });
    }

    var resetBtn = A.$("#reset-demo");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        A.confirm({
          title: "Khôi phục dữ liệu học tập mẫu?",
          message: "Nhật ký, mùa vụ và bài nộp tạo trên trình duyệt này sẽ trở về dữ liệu mẫu. Tài khoản không bị ảnh hưởng.",
          confirmText: "Khôi phục dữ liệu", danger: true
        }).then(function (ok) {
          if (!ok) return;
          API.reset().then(function () {
            A.toast("success", "Đã khôi phục", "Dữ liệu học tập mẫu đã được nạp lại, tài khoản giữ nguyên.");
            setTimeout(function () { location.reload(); }, 700);
          });
        });
      });
    }
  }

  function renderSession() {
    var host = A.$("#session-info");
    if (!host) return;

    var info = API.session();
    var session = info && info.session;
    if (!session) {
      host.innerHTML = '<div class="list-row"><span class="ico">◔</span><span class="grow">' +
        "<strong>Không có phiên đăng nhập</strong><span>Đăng nhập lại để đồng bộ trạng thái.</span></span></div>";
      return;
    }

    var row = function (icon, title, value) {
      return '<div class="list-row"><span class="ico" aria-hidden="true">' + icon + "</span>" +
        '<span class="grow"><strong>' + title + "</strong><span>" + A.esc(value) + "</span></span></div>";
    };

    host.innerHTML =
      row("◔", "Bắt đầu phiên", A.formatDateTime(session.createdAt)) +
      row("⌛", "Hết hạn", A.formatDateTime(session.expiresAt)) +
      row("☰", "Ghi nhớ đăng nhập", session.remember ? "Có · phiên 30 ngày" : "Không · phiên 12 giờ") +
      row("↻", "Hoạt động gần nhất", A.formatDateTime(session.lastSeenAt)) +
      row("★", "Đăng nhập trước đó", info.lastLoginAt ? A.formatDateTime(info.lastLoginAt) : "Chưa ghi nhận");
  }

  /* ================= THÔNG BÁO ================= */

  function initNotifications() {
    var view = "all";
    var isStaff = state.user.role !== "student";
    var filter = A.$("#notif-filter");
    var host = A.$("#notif-list");
    var card = host.closest(".card");

    // Thông báo do người gửi nằm riêng thành thẻ, phía trên cập nhật tự động
    var board = document.createElement("div");
    board.className = "announce-list";
    card.before(board);

    filter.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-filter]");
      if (btn) show(btn.dataset.filter);
    });

    A.$("#notif-mark-all").addEventListener("click", function () {
      markRead(inbox().filter(function (n) { return !n.read; }).map(function (n) { return n.id; })).then(function (done) {
        if (done) A.toast("success", "Đã đánh dấu tất cả", "Mọi thông báo được chuyển sang trạng thái đã đọc.");
      });
    });

    [board, host].forEach(function (area) {
      area.addEventListener("click", function (event) {
        var btn = event.target.closest("[data-read], [data-recall], [data-pin]");
        if (!btn) return;
        if (btn.dataset.read) markRead([btn.dataset.read]);
        else if (btn.dataset.pin) togglePin(btn.dataset.pin);
        else recall(btn.dataset.recall);
      });
    });

    if (isStaff) {
      A.$("#notif-compose").hidden = false;
      A.$('[data-filter="sent"]', filter).hidden = false;
      A.$("#notif-compose").addEventListener("click", function () {
        openComposer(function () { show("sent"); });
      });
    }

    render();

    function inbox() { return API.notificationsFor(state.user.id); }

    function show(next) {
      view = next;
      A.$$("[data-filter]", filter).forEach(function (b) { b.classList.toggle("is-active", b.dataset.filter === view); });
      render();
    }

    function markRead(ids) {
      return API.markNotificationsRead(ids).then(function () {
        render();
        return true;
      }).catch(function (err) {
        A.toast("error", "Chưa đánh dấu được", err.message);
        render();
        return false;
      });
    }

    function togglePin(id) {
      var row = API.sentAnnouncements().filter(function (n) { return n.id === id; })[0];
      if (!row) return;
      API.pinAnnouncement(id, !row.pinned).then(render)
        .catch(function (err) { A.toast("error", "Chưa thay đổi được", err.message); });
    }

    function recall(id) {
      A.confirm({
        title: "Thu hồi thông báo",
        message: "Thông báo sẽ biến mất ở mọi người nhận và không khôi phục được.",
        confirmText: "Thu hồi",
        danger: true
      }).then(function (ok) {
        if (!ok) return;
        API.deleteAnnouncement(id).then(function () {
          A.toast("success", "Đã thu hồi thông báo");
          render();
        }).catch(function (err) { A.toast("error", "Chưa thu hồi được", err.message); });
      });
    }

    function render() {
      var all = inbox();
      var unread = all.filter(function (n) { return !n.read; });
      A.$("#notif-count").textContent = unread.length ? unread.length + " chưa đọc" : "Đã đọc tất cả";
      A.$("#notif-count").className = unread.length ? "badge badge--warning" : "badge badge--success";

      var isSent = view === "sent";
      var rows = isSent ? API.sentAnnouncements() : view === "unread" ? unread : all;
      var posts = rows.filter(function (n) { return n.senderName; });
      var updates = rows.filter(function (n) { return !n.senderName; });
      posts.sort(function (a, b) { return Number(!!b.pinned) - Number(!!a.pinned); });

      board.innerHTML = posts.map(function (n) { return announceCard(n, isSent ? sentActions(n) : inboxActions(n)); }).join("");
      card.hidden = posts.length > 0 && !updates.length;
      if (updates.length) host.innerHTML = updates.map(notifItem).join("");
      else if (!posts.length) host.innerHTML = emptyFor(view);
    }
  }

  function emptyFor(view) {
    if (view === "sent") {
      return A.emptyState({ icon: "◔", title: "Chưa gửi thông báo nào", text: "Bấm “Gửi thông báo” để soạn thông báo đầu tiên." });
    }
    return A.emptyState({
      icon: "◔",
      title: view === "unread" ? "Không có thông báo chưa đọc" : "Chưa có thông báo",
      text: "Các cập nhật về bài giảng, lịch mùa vụ và bài chấm sẽ xuất hiện tại đây."
    });
  }

  /* Cập nhật tự động của hệ thống: một dòng gọn */
  function notifItem(n) {
    var icon = n.type === "warning" ? "!" : n.type === "success" ? "✓" : "i";
    return '<article class="notif' + (n.read ? "" : " is-unread") + ' notif--' + A.esc(n.type || "info") + '">' +
      '<span class="notif__ico" aria-hidden="true">' + icon + "</span>" +
      '<div class="notif__body"><div class="notif__title">' + A.esc(n.title) + "</div>" +
      '<p class="notif__text">' + A.esc(n.body) + "</p>" +
      '<span class="notif__time">' + A.relativeTime(n.createdAt) + "</span></div>" +
      '<div class="notif__actions">' +
      (n.read ? "" : '<button class="btn btn--link btn--sm" type="button" data-read="' + A.esc(n.id) + '">Đã đọc</button>') +
      "</div></article>";
  }

  /* ---------- Thẻ thông báo ---------- */

  var AUDIENCES = { students: "Toàn bộ sinh viên", all: "Mọi người" };

  function announceCard(n, actions) {
    var isNew = n.read === false;
    var tag = function (kind, label) { return '<span class="announce__tag announce__tag--' + kind + '">' + label + "</span>"; };
    return '<article class="announce' + (isNew ? " is-new" : "") + '">' +
      '<h2 class="announce__title">' + A.esc(n.title) +
      (n.type === "warning" ? tag("important", "Quan trọng") : "") +
      (n.pinned ? tag("pin", "Ghim") : "") + (isNew ? tag("new", "Mới") : "") + "</h2>" +
      '<p class="announce__meta">' +
      [A.formatDateTime(n.createdAt), n.senderName + " (" + A.roleLabel(n.senderRole) + ")", AUDIENCES[n.audience]].map(function (part) {
        return A.esc(part);
      }).join(" · ") + "</p>" +
      '<div class="announce__body">' + formatBody(n.body) + "</div>" +
      (actions ? '<div class="announce__actions">' + actions + "</div>" : "") + "</article>";
  }

  function inboxActions(n) {
    return n.read
      ? '<span class="announce__read">✓ Bạn đã đọc</span>'
      : '<button class="btn btn--primary" type="button" data-read="' + A.esc(n.id) + '">Tôi đã đọc</button>';
  }

  function sentActions(n) {
    var id = A.esc(n.id);
    return '<span class="announce__read">' + n.readCount + " người đã đọc</span>" +
      '<button class="btn btn--ghost btn--sm" type="button" data-pin="' + id + '">' + (n.pinned ? "Bỏ ghim" : "Ghim") + "</button>" +
      '<button class="btn btn--ghost btn--sm" type="button" data-recall="' + id + '">Thu hồi</button>';
  }

  /* **chữ đậm**, dòng "1. " là danh sách số, dòng "- " là gạch đầu dòng, dòng trống tách đoạn */
  function formatBody(source) {
    var html = "";
    var list = "";
    var para = [];
    var inline = function (value) { return A.esc(value).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"); };
    function endPara() {
      if (para.length) html += "<p>" + para.map(inline).join("<br>") + "</p>";
      para = [];
    }
    function endList() {
      if (list) html += "</" + list + ">";
      list = "";
    }
    String(source || "").split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim();
      var item = line.match(/^(?:(\d{1,3})[.)]|[-•])\s+(.+)$/);
      if (!line) {
        endPara();
        return;
      }
      if (!item) {
        endList();
        para.push(line);
        return;
      }
      endPara();
      var kind = item[1] ? "ol" : "ul";
      if (list !== kind) {
        endList();
        list = kind;
        html += kind === "ol" ? '<ol start="' + Number(item[1]) + '">' : "<ul>";
      }
      html += "<li>" + inline(item[2]) + "</li>";
    });
    endPara();
    endList();
    return html;
  }

  /* ---------- Khung soạn ---------- */

  function openComposer(onSent) {
    var isAdmin = state.user.role === "admin";
    var audience = isAdmin
      ? '<select class="select" id="an-audience" name="audience"><option value="all">Mọi người</option>' +
        '<option value="students">Toàn bộ sinh viên</option></select>'
      : '<input class="input" id="an-audience" value="Toàn bộ sinh viên" disabled>';
    var error = '<span class="field__error" role="alert"></span></div>';

    var modal = A.openModal({
      title: "Gửi thông báo",
      wide: true,
      body: '<form id="an-form" class="form-grid" novalidate>' +
        '<div class="field full"><label for="an-title">Tiêu đề</label>' +
        '<input class="input" id="an-title" name="title" maxlength="120" autocomplete="off" placeholder="Ví dụ: Chốt kết quả bài tập lúc 23:59 ngày 03/01">' + error +
        '<div class="field full"><label for="an-body">Nội dung</label>' +
        '<div class="announce-tools">' +
        '<button class="btn btn--ghost btn--sm" type="button" data-format="bold"><strong>Chữ đậm</strong></button>' +
        '<button class="btn btn--ghost btn--sm" type="button" data-format="ol">1. Đánh số</button>' +
        '<button class="btn btn--ghost btn--sm" type="button" data-format="ul">• Gạch đầu dòng</button></div>' +
        '<textarea class="textarea" id="an-body" name="body" rows="8" maxlength="4000"></textarea>' + error +
        '<div class="field"><label for="an-audience">Người nhận</label>' + audience + error +
        '<div class="field"><label for="an-type">Mức độ</label><select class="select" id="an-type" name="type">' +
        '<option value="info">Thông thường</option><option value="warning">Quan trọng</option></select></div>' +
        '<label class="check full"><input type="checkbox" name="pinned"><span>Ghim lên đầu danh sách</span></label>' +
        '</form><div class="announce-preview" hidden><p class="announce-preview__label">Xem trước</p><div></div></div>',
      actions: '<button class="btn btn--ghost" type="button" data-act="cancel">Hủy</button>' +
        '<button class="btn btn--primary" type="submit" form="an-form">Gửi</button>'
    });
    var form = modal.querySelector("form");
    var submit = modal.querySelector('[type="submit"]');
    var preview = modal.querySelector(".announce-preview");
    var bodyInput = form.elements.body;
    modal.querySelector('[data-act="cancel"]').addEventListener("click", A.closeModal);
    form.elements.title.focus();

    function refreshPreview() {
      var values = A.formValues(form);
      preview.hidden = !values.title && !values.body;
      preview.lastElementChild.innerHTML = announceCard({
        title: values.title || "Tiêu đề", body: values.body, type: values.type, pinned: values.pinned, read: false,
        senderName: state.user.name, senderRole: state.user.role, audience: values.audience || "students", createdAt: API.nowISO()
      }, "");
    }
    form.addEventListener("input", refreshPreview);
    form.querySelector(".announce-tools").addEventListener("click", function (event) {
      var btn = event.target.closest("[data-format]");
      if (!btn) return;
      formatSelection(bodyInput, btn.dataset.format);
      refreshPreview();
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (submit.disabled) return;
      A.clearErrors(form);
      submit.disabled = true;
      API.sendAnnouncement(A.formValues(form)).then(function (sent) {
        if (form.isConnected) A.closeModal();
        A.toast("success", "Đã gửi thông báo", "Người nhận: " + AUDIENCES[sent.audience].toLowerCase() + ".");
        onSent();
      }).catch(function (err) {
        submit.disabled = false;
        var fields = err.fields || {};
        Object.keys(fields).forEach(function (name) {
          if (form.elements[name]) A.setFieldError(form.elements[name], fields[name]);
        });
        if (!err.fields) A.toast("error", "Chưa gửi được", err.message);
      });
    });
  }

  /* Nút định dạng: bọc chữ đang chọn, hoặc thêm số / gạch vào đầu các dòng đang chọn */
  function formatSelection(input, kind) {
    var value = input.value;
    var start = input.selectionStart;
    var end = input.selectionEnd;
    var text;
    if (kind === "bold") {
      text = "**" + (value.slice(start, end) || "chữ đậm") + "**";
    } else {
      start = value.lastIndexOf("\n", start - 1) + 1;
      if (value.indexOf("\n", end) >= 0) end = value.indexOf("\n", end);
      else end = value.length;
      text = value.slice(start, end).split("\n").map(function (line, i) {
        return (kind === "ol" ? i + 1 + ". " : "- ") + line.replace(/^(?:\d{1,3}[.)]|[-•])\s+/, "");
      }).join("\n");
    }
    input.setRangeText(text, start, end, "end");
    input.focus();
    if (kind === "bold") input.setSelectionRange(start + 2, start + text.length - 2);
  }
})();
