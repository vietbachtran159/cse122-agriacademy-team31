/* =========================================================
   admin.js – Quản trị viên: người dùng & thư viện sâu bệnh
   ========================================================= */
(function () {
  "use strict";

  var API = window.AgriAPI;
  var A = window.Agri;

  var state = { user: null };

  document.addEventListener("agri:shell-ready", function (event) {
    var page = document.body.dataset.page;
    state.user = event.detail.user;
    if (!state.user) return;
    if (page === "admin-user-management") initUsers();
    if (page === "admin-pest-management") initPests();
  });

  /* =====================================================
     NGƯỜI DÙNG
     ===================================================== */

  var userRows = [];
  var usersLoaded = false;
  var usersLoading = false;
  var userRoleFilter = "";

  function admStat(icon, tone, label, num, footHtml) {
    return '<div class="adm-stat' + (tone ? " adm-stat--" + tone : "") + '">' +
      '<div class="adm-stat__head"><span class="adm-stat__ico" aria-hidden="true">' + icon + "</span>" +
      "<span>" + A.esc(label) + "</span></div>" +
      '<div class="adm-stat__num">' + num + "</div>" +
      (footHtml || "") + "</div>";
  }

  function initUsers() {
    var roleTabs = A.$$("#user-role-tabs [data-role-tab]");
    roleTabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        userRoleFilter = tab.getAttribute("data-role-tab") || "";
        roleTabs.forEach(function (t) {
          var on = t === tab;
          t.classList.toggle("is-active", on);
          t.setAttribute("aria-selected", String(on));
        });
        renderUsers();
      });
    });

    A.$("#user-status").addEventListener("change", renderUsers);
    A.$("#user-search").addEventListener("input", renderUsers);
    A.$("#user-add").addEventListener("click", function () { openUserEditor(null); });

    var expBtn = A.$("#user-export");
    if (expBtn) expBtn.addEventListener("click", exportUsersCsv);

    renderUsers();
    loadUsers().then(function () {
      if (/[?&]new=1\b/.test(location.search)) {
        openUserEditor(null);
        if (history.replaceState) history.replaceState(null, "", location.pathname);
      }
    });
  }

  function exportUsersCsv() {
    if (!userRows.length) {
      A.toast("warn", "Chưa có dữ liệu", "Danh sách người dùng đang trống.");
      return;
    }
    var lines = [["Ho va ten", "Ma so", "Ten tai khoan", "Vai tro", "Email", "Lop / Don vi", "Trang thai", "Ngay tham gia"]];
    userRows.forEach(function (u) {
      lines.push([
        u.name || "",
        u.studentCode || (u.username ? "@" + u.username : ""),
        u.username || "",
        A.roleLabel(u.role),
        u.email || "",
        u.class || "",
        u.active === false ? "Tam khoa" : (u.online ? "Truc tuyen" : "Hoat dong"),
        A.formatDate(u.createdAt)
      ]);
    });
    var csv = "\uFEFF" + lines.map(function (r) {
      return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(",");
    }).join("\r\n");
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "agriacademy-nguoi-dung-" + A.isoDate(new Date()) + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
    A.toast("success", "Đã xuất danh sách người dùng", a.download);
  }

  function loadUsers() {
    if (usersLoading) return Promise.resolve();
    usersLoading = true;
    var host = A.$("#user-list");
    if (!usersLoaded) {
      host.innerHTML = '<tr><td colspan="7"><div class="skeleton skeleton--line"></div>' +
        '<div class="skeleton skeleton--line w-80"></div></td></tr>';
    }
    A.$("#user-count").textContent = "Đang tải…";

    return window.AgriAuth.adminUsers().then(function (rows) {
      userRows = rows;
      usersLoaded = true;
      usersLoading = false;
      renderUsers();
    }).catch(function (err) {
      usersLoading = false;
      A.$("#user-count").textContent = "Không tải được";
      host.innerHTML = '<tr><td colspan="7"><div class="state" style="padding:26px">' +
        '<div class="state__icon">!</div><h3>Không tải được danh sách</h3>' +
        "<p>" + A.esc((err && err.message) || "Máy chủ không phản hồi.") + "</p>" +
        '<button class="btn btn--ghost btn--sm mt-1" type="button" id="user-retry">Thử lại</button></div></td></tr>';
      var retry = A.$("#user-retry");
      if (retry) retry.addEventListener("click", loadUsers);
    });
  }

  function roleBadge(role) {
    var map = { student: ["success", "Sinh viên"], teacher: ["info", "Giảng viên"], admin: ["warning", "Quản trị viên"] };
    var conf = map[role] || ["muted", role];
    return A.badge(conf[1], conf[0]);
  }

  function updateUserRoleTabLabels(users) {
    var teachers = users.filter(function (u) { return u.role === "teacher"; }).length;
    var students = users.filter(function (u) { return u.role === "student"; }).length;
    var admins = users.filter(function (u) { return u.role === "admin"; }).length;
    var labels = {
      "": "Tất cả (" + users.length + ")",
      teacher: "Giảng viên (" + teachers + ")",
      student: "Sinh viên (" + students + ")",
      admin: "Quản trị viên (" + admins + ")"
    };
    A.$$("#user-role-tabs [data-role-tab]").forEach(function (tab) {
      var key = tab.getAttribute("data-role-tab") || "";
      if (labels[key]) tab.textContent = labels[key];
    });
  }

  function renderUsers() {
    var users = userRows;
    var statusFilter = A.$("#user-status").value;
    var keyword = (A.$("#user-search").value || "").trim().toLowerCase();

    var teacherCount = users.filter(function (u) { return u.role === "teacher"; }).length;
    var studentList = users.filter(function (u) { return u.role === "student"; });
    var activeStudentCount = studentList.filter(function (u) { return u.active !== false; }).length;
    var adminCount = users.filter(function (u) { return u.role === "admin"; }).length;
    var onlineCount = users.filter(function (u) { return u.online; }).length;

    updateUserRoleTabLabels(users);

    A.$("#user-stats").innerHTML =
      admStat("☷", "", "Tổng người dùng", users.length,
        '<span class="adm-stat__sub">Tất cả tài khoản · ' + onlineCount + " trực tuyến</span>") +
      admStat("◈", "sky", "Giảng viên", teacherCount,
        '<span class="adm-stat__sub">Đang giảng dạy</span>') +
      admStat("☺", "", "Sinh viên", studentList.length,
        '<span class="adm-stat__pill">✓ ' + activeStudentCount + " hoạt động</span>") +
      admStat("🛡", "amber", "Quản trị viên", adminCount,
        '<span class="adm-stat__sub">Toàn quyền hệ thống</span>');

    var rows = users.filter(function (u) {
      if (userRoleFilter && u.role !== userRoleFilter) return false;
      if (statusFilter === "active" && u.active === false) return false;
      if (statusFilter === "locked" && u.active !== false) return false;
      if (statusFilter === "online" && !u.online) return false;
      if (keyword) {
        var hay = (u.name + " " + u.email + " " + (u.username || "") + " " + (u.studentCode || "") + " " + (u.class || "")).toLowerCase();
        if (hay.indexOf(keyword) < 0) return false;
      }
      return true;
    });

    if (!usersLoaded) return;
    A.$("#user-count").textContent = "Hiển thị " + rows.length + " trên " + users.length + " người dùng";
    var host = A.$("#user-list");

    if (!rows.length) {
      host.innerHTML = '<tr><td colspan="7">' + A.emptyState({
        icon: "☷", title: "Không có tài khoản phù hợp", text: "Thử từ khóa khác hoặc bỏ bộ lọc."
      }) + "</td></tr>";
      return;
    }

    host.innerHTML = rows.map(function (u) {
      var isSelf = String(u.id) === String(state.user.id);
      var status = u.active === false ? A.badge("Tạm khóa", "danger") :
        (u.online ? A.badge("Trực tuyến", "success") : A.badge("Hoạt động", "success"));
      var codeText = u.studentCode || (u.username ? "@" + u.username : "—");

      return "<tr>" +
        '<td><div style="display:flex;gap:10px;align-items:center"><span class="avatar">' + A.esc(A.initials(u.name)) + "</span>" +
        '<div><div class="cell-main">' + A.esc(u.name) + (isSelf ? ' <span class="small muted">(bạn)</span>' : "") + "</div>" +
        (u.lastLoginAt ? '<div class="cell-sub">Đăng nhập: ' + A.formatDateTime(u.lastLoginAt) + "</div>" : "") +
        "</div></div></td>" +
        '<td class="small mono">' + A.esc(codeText) + "</td>" +
        "<td>" + roleBadge(u.role) + "</td>" +
        '<td class="small">' + A.esc(u.email) + "</td>" +
        '<td class="small">' + A.esc(u.class || "—") + "</td>" +
        "<td>" + status + "</td>" +
        '<td><div class="actions">' +
        '<button class="btn btn--ghost btn--sm" type="button" data-view-user="' + A.esc(u.id) + '">Xem</button>' +
        '<button class="btn btn--ghost btn--sm" type="button" data-edit="' + A.esc(u.id) + '">Sửa</button>' +
        (isSelf ? "" :
          '<button class="btn btn--ghost btn--sm" type="button" data-lock="' + A.esc(u.id) + '">' +
          (u.active === false ? "Mở khóa" : "Khóa") + "</button>" +
          '<button class="btn btn--danger btn--sm" type="button" data-del="' + A.esc(u.id) + '">Xóa</button>') +
        "</div></td></tr>";
    }).join("");

    A.$$("[data-view-user]", host).forEach(function (b) {
      b.addEventListener("click", function () { openUserView(b.dataset.viewUser); });
    });
    A.$$("[data-edit]", host).forEach(function (b) {
      b.addEventListener("click", function () { openUserEditor(b.dataset.edit); });
    });
    A.$$("[data-lock]", host).forEach(function (b) {
      b.addEventListener("click", function () { toggleLock(b.dataset.lock, b); });
    });
    A.$$("[data-del]", host).forEach(function (b) {
      b.addEventListener("click", function () { deleteUser(b.dataset.del, b); });
    });
  }

  function openUserView(id) {
    var u = findRow(id);
    if (!u) return;
    var body =
      '<div class="card card--soft" style="padding:14px">' +
      '<div style="display:flex;align-items:center;gap:12px;margin-bottom:12px">' +
      '<span class="avatar avatar--lg" style="width:48px;height:48px;font-size:1.05rem">' + A.esc(A.initials(u.name)) + "</span>" +
      "<div><strong style=\"font-size:1rem;display:block\">" + A.esc(u.name) + "</strong>" +
      '<span class="small muted">' + A.esc(u.email) + (u.username ? " · @" + A.esc(u.username) : "") + "</span></div></div>" +
      '<div class="form-grid" style="font-size:0.86rem">' +
      '<div><span class="muted">Vai trò:</span> <strong>' + A.esc(A.roleLabel(u.role)) + "</strong></div>" +
      '<div><span class="muted">Mã số:</span> <strong>' + A.esc(u.studentCode || "—") + "</strong></div>" +
      '<div><span class="muted">Lớp / Đơn vị:</span> <strong>' + A.esc(u.class || "—") + "</strong></div>" +
      '<div><span class="muted">Điện thoại:</span> <strong>' + A.esc(u.phone || "—") + "</strong></div>" +
      '<div><span class="muted">Trạng thái:</span> <strong>' + (u.active === false ? "Tạm khóa" : (u.online ? "Đang trực tuyến" : "Hoạt động")) + "</strong></div>" +
      '<div><span class="muted">Ngày tham gia:</span> <strong>' + A.formatDate(u.createdAt) + "</strong></div>" +
      '<div class="full"><span class="muted">Đăng nhập gần nhất:</span> <strong>' +
      (u.lastLoginAt ? A.formatDateTime(u.lastLoginAt) : "Chưa ghi nhận") + "</strong></div>" +
      "</div></div>";
    var actions = '<button class="btn btn--ghost" type="button" data-act="edit">Sửa thông tin</button>' +
      '<button class="btn btn--primary" type="button" data-act="close">Đóng</button>';
    var modal = A.openModal({ title: "Thông tin tài khoản", body: body, actions: actions });
    modal.querySelector('[data-act="close"]').addEventListener("click", A.closeModal);
    modal.querySelector('[data-act="edit"]').addEventListener("click", function () {
      A.closeModal();
      openUserEditor(u.id);
    });
  }

  function findRow(id) {
    return userRows.filter(function (u) { return String(u.id) === String(id); })[0] || null;
  }

  function toggleLock(id, button) {
    var user = findRow(id);
    if (!user) return;
    var lock = user.active !== false;
    if (button) button.disabled = true;
    window.AgriAuth.adminUpdateUser(id, { active: !lock }).then(function (result) {
      var updated = result.user;
      userRows = userRows.map(function (u) { return String(u.id) === String(id) ? updated : u; });
      API.logActivity("Quản trị viên " + (lock ? "khóa" : "mở khóa") + " tài khoản " + user.name);
      A.toast(lock ? "warn" : "success", lock ? "Đã khóa tài khoản" : "Đã mở khóa tài khoản", user.name);
      renderUsers();
    }).catch(function (err) {
      A.toast("error", "Không đổi được trạng thái", (err && err.message) || "Máy chủ từ chối yêu cầu.");
      if (button) button.disabled = false;
    });
  }

  function deleteUser(id, button) {
    var user = findRow(id);
    if (!user) return;
    A.confirm({
      title: "Xóa tài khoản?",
      message: user.name + " (" + user.email + ") sẽ bị xóa khỏi máy chủ trung tâm. Hành động này không thể hoàn tác.",
      confirmText: "Xóa tài khoản", danger: true
    }).then(function (ok) {
      if (!ok) return;
      if (button) button.disabled = true;
      window.AgriAuth.adminDeleteUser(id).then(function () {
        userRows = userRows.filter(function (u) { return String(u.id) !== String(id); });
        API.logActivity("Quản trị viên xóa tài khoản " + user.name);
        A.toast("success", "Đã xóa tài khoản", user.name);
        renderUsers();
      }).catch(function (err) {
        A.toast("error", "Không xóa được tài khoản", (err && err.message) || "Máy chủ từ chối yêu cầu.");
        if (button) button.disabled = false;
      });
    });
  }

  function openUserEditor(id) {
    var user = id ? findRow(id) : null;
    var body =
      '<form id="user-form" novalidate><div class="form-grid">' +
      '<div class="field"><label for="u-name">Họ tên <span class="req">*</span></label>' +
      '<input class="input" id="u-name" value="' + A.esc(user ? user.name : "") + '"></div>' +
      '<div class="field"><label for="u-email">Email đăng nhập <span class="req">*</span></label>' +
      '<input class="input" id="u-email" type="email" autocomplete="off" value="' + A.esc(user ? user.email : "") + '"></div>' +
      '<div class="field"><label for="u-username">Tên tài khoản <span class="req">*</span></label>' +
      '<input class="input" id="u-username" autocomplete="off" placeholder="2–32 ký tự: a-z, 0-9, . _ -" value="' +
      A.esc(user ? user.username : "") + '"></div>' +
      '<div class="field"><label for="u-password">Mật khẩu ' +
      (user ? '<span class="small muted">(để trống nếu giữ nguyên)</span>' : '<span class="req">*</span>') + "</label>" +
      '<input class="input" id="u-password" type="password" autocomplete="new-password" placeholder="Tối thiểu 8 ký tự, có chữ và số"></div>' +
      '<div class="field"><label for="u-role">Vai trò</label><select class="select" id="u-role">' +
      ["student", "teacher", "admin"].map(function (r) {
        return '<option value="' + r + '"' + (user && user.role === r ? " selected" : "") + ">" +
          A.roleLabel(r) + "</option>";
      }).join("") + "</select></div>" +
      '<div class="field"><label for="u-class">Lớp / đơn vị</label>' +
      '<input class="input" id="u-class" value="' + A.esc(user ? user.class : "") + '"></div>' +
      '<div class="field"><label for="u-code">Mã sinh viên</label>' +
      '<input class="input" id="u-code" value="' + A.esc(user ? user.studentCode : "") + '"></div>' +
      '<div class="field"><label for="u-phone">Điện thoại</label>' +
      '<input class="input" id="u-phone" value="' + A.esc(user ? user.phone : "") + '"></div>' +
      "</div>" +
      (user ? "" : '<p class="small muted" style="margin:12px 0 0">Tài khoản do quản trị viên tạo sẽ dùng mật khẩu tạm ở trên. ' +
        "Hãy yêu cầu người dùng đổi mật khẩu sau lần đăng nhập đầu tiên.</p>") +
      "</form>";

    var actions = '<button class="btn btn--ghost" type="button" data-act="cancel">Hủy</button>' +
      '<button class="btn btn--primary" type="button" data-act="save">' + (user ? "Lưu thay đổi" : "Tạo tài khoản") + "</button>";

    var modal = A.openModal({ title: user ? "Sửa tài khoản" : "Thêm tài khoản", body: body, actions: actions });
    modal.querySelector('[data-act="cancel"]').addEventListener("click", A.closeModal);

    var save = modal.querySelector('[data-act="save"]');
    save.addEventListener("click", function () {
      var name = modal.querySelector("#u-name").value.trim();
      var email = modal.querySelector("#u-email").value.trim().toLowerCase();
      var username = modal.querySelector("#u-username").value.trim().toLowerCase();
      var password = modal.querySelector("#u-password").value;

      if (name.length < 3) { A.toast("error", "Tên chưa hợp lệ", "Họ tên tối thiểu 3 ký tự."); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { A.toast("error", "Email chưa hợp lệ", "Kiểm tra lại địa chỉ email."); return; }
      if (!/^[a-z0-9._-]{2,32}$/.test(username)) {
        A.toast("error", "Tên tài khoản chưa hợp lệ", "Dùng 2–32 ký tự: a-z, 0-9, dấu chấm, gạch dưới, gạch ngang.");
        return;
      }
      if (!user && !password) { A.toast("error", "Thiếu mật khẩu", "Đặt mật khẩu tạm cho tài khoản mới."); return; }

      var payload = {
        name: name,
        email: email,
        username: username,
        role: modal.querySelector("#u-role").value,
        class: modal.querySelector("#u-class").value.trim(),
        studentCode: modal.querySelector("#u-code").value.trim(),
        phone: modal.querySelector("#u-phone").value.trim()
      };
      if (password) payload.password = password;

      save.disabled = true;
      save.textContent = user ? "Đang lưu…" : "Đang tạo…";

      var call = user
        ? window.AgriAuth.adminUpdateUser(user.id, payload)
        : window.AgriAuth.adminCreateUser(payload);

      call.then(function (result) {
        var saved = user ? result.user : result;
        if (user) {
          userRows = userRows.map(function (u) { return String(u.id) === String(user.id) ? saved : u; });
          API.logActivity("Quản trị viên cập nhật tài khoản " + saved.name);
          A.toast("success", "Đã cập nhật tài khoản", saved.name);
          if (result.passwordChanged) {
            A.toast("info", "Mật khẩu đã đổi", "Các phiên đăng nhập khác của tài khoản này đã bị đăng xuất.");
          }
          if (String(user.id) === String(state.user.id)) API.refreshSession();
        } else {
          userRows.push(saved);
          API.logActivity("Quản trị viên tạo tài khoản " + saved.name + " (" + A.roleLabel(saved.role) + ")");
          A.toast("success", "Đã tạo tài khoản", saved.name + " · @" + saved.username);
        }
        A.closeModal();
        renderUsers();
      }).catch(function (err) {
        var fields = (err && err.fields) || {};
        var detail = fields.email || fields.username || fields.password || fields.name || (err && err.message);
        A.toast("error", user ? "Không lưu được tài khoản" : "Không tạo được tài khoản",
          detail || "Máy chủ từ chối yêu cầu.");
        save.disabled = false;
        save.textContent = user ? "Lưu thay đổi" : "Tạo tài khoản";
      });
    });
  }

  /* =====================================================
     KIỂM DUYỆT HỌC LIỆU (SÂU BỆNH & BÀI GIẢNG)
     ===================================================== */

  var reviewState = {
    status: "pending",
    kind: "",
    crop: "",
    query: ""
  };

  function initPests() {
    var crops = API.list("crops");
    var cropSel = A.$("#pest-crop");
    if (cropSel) {
      cropSel.insertAdjacentHTML("beforeend", crops.map(function (c) {
        return '<option value="' + A.esc(c.id) + '">' + A.esc(c.name) + "</option>";
      }).join(""));
      cropSel.addEventListener("change", function () {
        reviewState.crop = cropSel.value;
        renderPests();
      });
    }

    var kindSel = A.$("#review-kind");
    if (kindSel) {
      kindSel.addEventListener("change", function () {
        reviewState.kind = kindSel.value;
        renderPests();
      });
    }

    var searchInput = A.$("#pest-search");
    if (searchInput) {
      searchInput.addEventListener("input", function () {
        reviewState.query = (searchInput.value || "").trim().toLowerCase();
        renderPests();
      });
    }

    var tabs = A.$$("#review-tabs [data-status]");
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        reviewState.status = tab.getAttribute("data-status") || "";
        tabs.forEach(function (t) {
          var on = t === tab;
          t.classList.toggle("is-active", on);
          t.setAttribute("aria-selected", String(on));
        });
        renderPests();
      });
    });

    var addBtn = A.$("#pest-add");
    if (addBtn) addBtn.addEventListener("click", function () { openPestEditor(null); });
    renderPests();
  }

  function statusBadge(status) {
    return {
      approved: A.badge("Đã duyệt", "success"),
      pending: A.badge("Chờ duyệt", "warning"),
      rejected: A.badge("Từ chối", "danger")
    }[status] || A.badge("Không rõ", "muted");
  }

  function collectReviewItems() {
    var pests = API.list("pests").map(function (p) {
      var crop = API.find("crops", p.cropId);
      var st = p.status === "approved" ? "approved" : (p.status === "rejected" ? "rejected" : "pending");
      return {
        kind: "pest",
        id: p.id,
        code: String(p.id || "").toUpperCase(),
        title: p.name,
        subtitle: "Mã: " + String(p.id || "").toUpperCase() + " · " + (crop ? crop.name : "Chưa gán cây"),
        topicText: (crop ? crop.name : "—") + " · Mức hại " + p.harmLevel,
        cropId: p.cropId || "",
        status: st,
        rejectReason: p.rejectReason || "",
        searchText: (p.name + " " + (p.symptoms || []).join(" ") + " " + (p.remedy || "") + " " + (crop ? crop.name : "")).toLowerCase(),
        raw: p
      };
    });

    var lessons = API.list("lessons").map(function (l) {
      var st = l.status === "published" ? "approved" : (l.status === "rejected" ? "rejected" : "pending");
      return {
        kind: "lesson",
        id: l.id,
        code: String(l.id || "").toUpperCase(),
        title: l.title,
        subtitle: "Mã: " + String(l.id || "").toUpperCase() + " · " + (l.durationMin || 20) + " phút đọc",
        topicText: l.topic || "Giáo trình chung",
        cropId: l.cropId || "",
        status: st,
        rejectReason: l.rejectReason || "",
        searchText: (l.title + " " + (l.topic || "") + " " + (l.summary || "") + " " + (l.source || "")).toLowerCase(),
        raw: l
      };
    });

    return pests.concat(lessons);
  }

  function updateReviewTabLabels(allItems) {
    var counts = {
      pending: allItems.filter(function (i) { return i.status === "pending"; }).length,
      approved: allItems.filter(function (i) { return i.status === "approved"; }).length,
      rejected: allItems.filter(function (i) { return i.status === "rejected"; }).length
    };
    var labels = {
      pending: "Chờ duyệt (" + counts.pending + ")",
      approved: "Đã duyệt (" + counts.approved + ")",
      rejected: "Từ chối (" + counts.rejected + ")",
      "": "Tất cả (" + allItems.length + ")"
    };
    A.$$("#review-tabs [data-status]").forEach(function (tab) {
      var key = tab.getAttribute("data-status") || "";
      if (labels[key]) tab.textContent = labels[key];
    });
  }

  function renderPests() {
    var allItems = collectReviewItems();
    updateReviewTabLabels(allItems);

    var rows = allItems.filter(function (item) {
      if (reviewState.status && item.status !== reviewState.status) return false;
      if (reviewState.kind && item.kind !== reviewState.kind) return false;
      if (reviewState.crop && item.cropId !== reviewState.crop) return false;
      if (reviewState.query && item.searchText.indexOf(reviewState.query) < 0) return false;
      return true;
    });

    var countEl = A.$("#pest-count");
    if (countEl) {
      countEl.textContent = "Hiển thị " + rows.length + " trên " + allItems.length + " học liệu";
    }
    var host = A.$("#pest-list");
    if (!host) return;

    if (!rows.length) {
      host.innerHTML = '<tr><td colspan="5">' + A.emptyState({
        icon: "◎",
        title: "Không có học liệu phù hợp",
        text: "Thử đổi tab trạng thái, từ khóa tìm kiếm hoặc bộ lọc loại học liệu."
      }) + "</td></tr>";
      return;
    }

    host.innerHTML = rows.map(function (item) {
      var isPest = item.kind === "pest";
      var icoClass = isPest ? "adm-item-ico" : "adm-item-ico adm-item-ico--sky";
      var typeBadge = isPest ? A.badge("Sâu bệnh", "warning") : A.badge("Bài giảng", "info");

      return "<tr>" +
        '<td><div class="adm-item-cell"><span class="' + icoClass + '" aria-hidden="true">' + (isPest ? "🌿" : "▤") + "</span>" +
        '<div><div class="cell-main">' + A.esc(item.title) + "</div>" +
        '<div class="cell-sub">' + A.esc(item.subtitle) + "</div></div></div></td>" +
        "<td>" + typeBadge + "</td>" +
        '<td class="small">' + A.esc(item.topicText) + "</td>" +
        "<td>" + statusBadge(item.status) +
        (item.status === "rejected" && item.rejectReason
          ? '<div class="small muted">Lý do: ' + A.esc(item.rejectReason) + "</div>" : "") +
        "</td>" +
        '<td><div class="actions">' +
        '<button class="btn btn--ghost btn--sm" type="button" data-view="' + A.esc(item.id) + '" data-kind="' + item.kind + '">Xem</button>' +
        (item.status !== "approved"
          ? '<button class="btn btn--soft-ok btn--sm" type="button" data-ok="' + A.esc(item.id) + '" data-kind="' + item.kind + '">Duyệt</button>'
          : "") +
        (item.status !== "rejected"
          ? '<button class="btn btn--danger btn--sm" type="button" data-no="' + A.esc(item.id) + '" data-kind="' + item.kind + '">Từ chối</button>'
          : "") +
        (isPest
          ? '<button class="btn btn--ghost btn--sm" type="button" data-edit="' + A.esc(item.id) + '">Sửa</button>'
          : "") +
        "</div></td></tr>";
    }).join("");

    A.$$("[data-view]", host).forEach(function (b) {
      b.addEventListener("click", function () { openReviewPreview(b.dataset.kind, b.dataset.view); });
    });
    A.$$("[data-ok]", host).forEach(function (b) {
      b.addEventListener("click", function () { setReviewStatus(b.dataset.kind, b.dataset.ok, "approved"); });
    });
    A.$$("[data-no]", host).forEach(function (b) {
      b.addEventListener("click", function () { setReviewStatus(b.dataset.kind, b.dataset.no, "rejected"); });
    });
    A.$$("[data-edit]", host).forEach(function (b) {
      b.addEventListener("click", function () { openPestEditor(b.dataset.edit); });
    });
  }

  function openReviewPreview(kind, id) {
    if (kind === "lesson") {
      var lesson = API.find("lessons", id);
      if (!lesson) return;
      var lBody =
        '<div class="small muted mb-1">Chuyên đề: <strong>' + A.esc(lesson.topic || "Chung") +
        "</strong> · Thời lượng: <strong>" + (lesson.durationMin || 20) + " phút</strong></div>" +
        (lesson.source ? '<div class="small muted mb-1">Nguồn giáo trình: ' + A.esc(lesson.source) + "</div>" : "") +
        '<div class="card card--soft" style="padding:14px"><strong style="display:block;margin-bottom:6px">Tóm tắt nội dung</strong>' +
        '<p class="small mb-0">' + A.esc(lesson.summary || "Chưa có tóm tắt.") + "</p></div>";
      var lActions = '<a class="btn btn--ghost" href="student-lesson-view.html?lesson=' + encodeURIComponent(lesson.id) + '">Mở trang bài giảng</a>' +
        '<button class="btn btn--primary" type="button" data-act="close">Đóng</button>';
      var lModal = A.openModal({ title: lesson.title, body: lBody, actions: lActions });
      lModal.querySelector('[data-act="close"]').addEventListener("click", A.closeModal);
      return;
    }

    var pest = API.find("pests", id);
    if (!pest) return;
    var crop = API.find("crops", pest.cropId);
    var pBody =
      '<div class="small muted mb-1">Cây trồng: <strong>' + A.esc(crop ? crop.name : "—") +
      "</strong> · Mức độ gây hại: <strong>" + A.esc(pest.harmLevel) + "</strong></div>" +
      '<div class="card card--soft mb-1" style="padding:14px"><strong style="display:block;margin-bottom:6px">Triệu chứng nhận biết</strong>' +
      '<p class="small mb-0">' + A.esc((pest.symptoms || []).join(", ")) + "</p></div>" +
      '<div class="card card--soft" style="padding:14px"><strong style="display:block;margin-bottom:6px">Hướng xử lý khuyến nghị</strong>' +
      '<p class="small mb-0">' + A.esc(pest.remedy || "Chưa cập nhật hướng xử lý.") + "</p></div>";
    var pActions = '<button class="btn btn--ghost" type="button" data-act="del">Xóa hồ sơ</button>' +
      '<button class="btn btn--primary" type="button" data-act="close">Đóng</button>';
    var pModal = A.openModal({ title: pest.name, body: pBody, actions: pActions });
    pModal.querySelector('[data-act="close"]').addEventListener("click", A.closeModal);
    pModal.querySelector('[data-act="del"]').addEventListener("click", function () {
      A.closeModal();
      deletePest(pest.id);
    });
  }

  function setReviewStatus(kind, id, status) {
    if (status === "rejected") {
      openRejectReason(kind, id);
      return;
    }
    if (kind === "lesson") {
      var lesson = API.find("lessons", id);
      if (!lesson) return;
      API.update("lessons", id, { status: "published", rejectReason: "" });
      API.logActivity("Quản trị viên duyệt xuất bản bài giảng \"" + lesson.title + "\"");
      A.toast("success", "Đã duyệt bài giảng", lesson.title);
    } else {
      var pest = API.find("pests", id);
      if (!pest) return;
      API.update("pests", id, { status: "approved", rejectReason: "" });
      API.logActivity("Quản trị viên duyệt hồ sơ sâu bệnh \"" + pest.name + "\"");
      A.toast("success", "Đã duyệt hồ sơ", pest.name);
    }
    renderPests();
  }

  function openRejectReason(kind, id) {
    var isLesson = kind === "lesson";
    var record = API.find(isLesson ? "lessons" : "pests", id);
    if (!record) return;
    var titleText = isLesson ? record.title : record.name;

    var body = '<form id="reject-form" novalidate>' +
      '<p class="small muted">Học liệu <strong>' + A.esc(titleText) +
      "</strong> sẽ bị ẩn khỏi danh sách hiển thị của sinh viên. Ghi rõ lý do để giảng viên chỉnh sửa.</p>" +
      '<div class="field"><label for="p-reject">Lý do từ chối <span class="req">*</span></label>' +
      '<textarea class="textarea" id="p-reject" rows="3" placeholder="Ví dụ: cần bổ sung triệu chứng hoặc nguồn tham khảo giáo trình…">' +
      A.esc(record.rejectReason || "") + "</textarea></div></form>";
    var actions = '<button class="btn btn--ghost" type="button" data-act="cancel">Hủy</button>' +
      '<button class="btn btn--danger" type="button" data-act="save">Xác nhận từ chối</button>';

    var modal = A.openModal({ title: isLesson ? "Từ chối bài giảng" : "Từ chối hồ sơ sâu bệnh", body: body, actions: actions });
    modal.querySelector('[data-act="cancel"]').addEventListener("click", A.closeModal);
    modal.querySelector('[data-act="save"]').addEventListener("click", function () {
      var reason = modal.querySelector("#p-reject").value.trim();
      if (!reason) {
        A.toast("error", "Thiếu lý do", "Nhập lý do từ chối để giảng viên biết cần sửa gì.");
        modal.querySelector("#p-reject").focus();
        return;
      }
      API.update(isLesson ? "lessons" : "pests", id, { status: "rejected", rejectReason: reason });
      API.logActivity("Quản trị viên từ chối " + (isLesson ? "bài giảng" : "hồ sơ") + " \"" + titleText + "\"");
      A.toast("warn", "Đã từ chối học liệu", titleText + " · " + reason);
      A.closeModal();
      renderPests();
    });
  }

  function deletePest(id) {
    var pest = API.find("pests", id);
    A.confirm({
      title: "Xóa hồ sơ sâu bệnh?",
      message: "\"" + pest.name + "\" sẽ bị gỡ khỏi thư viện. Các chẩn đoán đã lưu vẫn được giữ.",
      confirmText: "Xóa hồ sơ", danger: true
    }).then(function (ok) {
      if (!ok) return;
      API.remove("pests", id);
      A.toast("success", "Đã xóa hồ sơ", pest.name);
      renderPests();
    });
  }

  function openPestEditor(id) {
    var pest = id ? API.find("pests", id) : null;
    var crops = API.list("crops");

    var body =
      '<form id="pest-form" novalidate><div class="form-grid">' +
      '<div class="field"><label for="p-name">Tên sâu bệnh <span class="req">*</span></label>' +
      '<input class="input" id="p-name" value="' + A.esc(pest ? pest.name : "") + '"></div>' +
      '<div class="field"><label for="p-crop">Cây trồng</label><select class="select" id="p-crop">' +
      crops.map(function (c) {
        return '<option value="' + c.id + '"' + (pest && pest.cropId === c.id ? " selected" : "") + ">" + A.esc(c.name) + "</option>";
      }).join("") + "</select></div>" +
      '<div class="field"><label for="p-harm">Mức gây hại</label><select class="select" id="p-harm">' +
      ["thấp", "trung bình", "cao"].map(function (h) {
        return '<option' + (pest && pest.harmLevel === h ? " selected" : "") + ">" + h + "</option>";
      }).join("") + "</select></div>" +
      '<div class="field"><label for="p-status">Trạng thái</label><select class="select" id="p-status">' +
      '<option value="pending"' + (pest && pest.status === "pending" ? " selected" : "") + ">Chờ duyệt</option>" +
      '<option value="approved"' + (pest && pest.status === "approved" ? " selected" : "") + ">Đã duyệt</option>" +
      '<option value="rejected"' + (pest && pest.status === "rejected" ? " selected" : "") + ">Bị từ chối</option></select></div>" +
      '<div class="field full"><label for="p-symptoms">Triệu chứng (cách nhau bằng dấu phẩy) <span class="req">*</span></label>' +
      '<input class="input" id="p-symptoms" value="' + A.esc(pest ? pest.symptoms.join(", ") : "") + '" placeholder="lá quăn, đốm nâu, thân rỗng"></div>' +
      '<div class="field full"><label for="p-remedy">Hướng xử lý</label>' +
      '<textarea class="textarea" id="p-remedy" rows="3">' + A.esc(pest ? pest.remedy : "") + "</textarea></div>" +
      "</div></form>";

    var actions = '<button class="btn btn--ghost" type="button" data-act="cancel">Hủy</button>' +
      '<button class="btn btn--primary" type="button" data-act="save">' + (pest ? "Lưu hồ sơ" : "Thêm hồ sơ") + "</button>";

    var modal = A.openModal({ title: pest ? "Sửa hồ sơ sâu bệnh" : "Thêm hồ sơ sâu bệnh", body: body, actions: actions });
    modal.querySelector('[data-act="cancel"]').addEventListener("click", A.closeModal);
    modal.querySelector('[data-act="save"]').addEventListener("click", function () {
      var name = modal.querySelector("#p-name").value.trim();
      var symptoms = modal.querySelector("#p-symptoms").value.split(",")
        .map(function (s) { return s.trim(); })
        .filter(Boolean);

      if (!name) { A.toast("error", "Thiếu tên sâu bệnh", "Nhập tên sâu bệnh cần quản lý."); return; }
      if (!symptoms.length) { A.toast("error", "Thiếu triệu chứng", "Nhập ít nhất một triệu chứng nhận diện."); return; }

      var payload = {
        name: name,
        cropId: modal.querySelector("#p-crop").value,
        harmLevel: modal.querySelector("#p-harm").value,
        symptoms: symptoms,
        remedy: modal.querySelector("#p-remedy").value.trim(),
        status: modal.querySelector("#p-status").value
      };

      if (pest) {
        API.update("pests", pest.id, payload);
        A.toast("success", "Đã lưu hồ sơ", name);
      } else {
        API.insert("pests", payload);
        API.logActivity("Quản trị viên thêm hồ sơ sâu bệnh \"" + name + "\"");
        A.toast("success", "Đã thêm hồ sơ", name + " · " + symptoms.length + " triệu chứng");
      }
      A.closeModal();
      renderPests();
    });
  }
})();
