/* =========================================================
   dashboard.js – Tổng quan cho sinh viên, giảng viên, quản trị viên
   ========================================================= */
(function () {
  "use strict";

  var API = window.AgriAPI;
  var A = window.Agri;

  document.addEventListener("agri:shell-ready", function (event) {
    var page = document.body.dataset.page;
    var user = event.detail.user;
    if (!user) return;
    if (page === "student-dashboard") initStudent(user);
    if (page === "teacher-dashboard") initTeacher(user);
    if (page === "admin-dashboard") initAdmin(user);
  });

  function stat(icon, tone, num, label, extra) {
    return '<div class="stat ' + (tone ? "stat--" + tone : "") + '">' +
      '<span class="stat__icon" aria-hidden="true">' + icon + "</span>" +
      "<div><div class=\"stat__num\">" + num + '</div><div class="stat__label">' + label + "</div>" +
      (extra || "") + "</div></div>";
  }

  function greeting() {
    var h = new Date().getHours();
    if (h < 11) return "Chào buổi sáng";
    if (h < 14) return "Chào buổi trưa";
    if (h < 18) return "Chào buổi chiều";
    return "Chào buổi tối";
  }

  /* ================= SINH VIÊN ================= */

  function initStudent(user) {
    var lessons = A.orderedLessons(API.where("lessons", function (l) { return l.status === "published"; }));
    var done = (API.find("users", user.id) || {}).completedLessons || [];
    var journals = API.where("cropJournals", function (j) { return j.userId === user.id; });
    var mySubs = API.where("submissions", function (s) { return s.userId === user.id; });
    var pending = mySubs.filter(function (s) { return s.status === "pending"; });
    var graded = mySubs.filter(function (s) { return s.status === "graded"; });
    var avg = graded.length
      ? (graded.reduce(function (sum, s) { return sum + (s.score || 0); }, 0) / graded.length).toFixed(1)
      : "—";

    var h1 = A.$("#dash-greeting");
    if (h1) h1.textContent = greeting() + ", " + user.name.split(" ").slice(-1)[0] + "!";

    A.$("#student-stats").innerHTML =
      stat("▤", "", done.length + "/" + lessons.length, "Bài giảng đã học") +
      stat("✎", "amber", journals.length, "Bản ghi nhật ký") +
      stat("✎", "sky", pending.length, "Bài tập chờ chấm") +
      stat("★", "clay", avg, "Điểm trung bình (thang 10)");

    // Bài học tiếp theo
    var next = lessons.find(function (l) { return done.indexOf(l.id) < 0; }) || lessons[0];
    var host = A.$("#continue-lesson");
    if (host && next) {
      var percent = lessons.length ? Math.round((done.length / lessons.length) * 100) : 0;
      host.innerHTML =
        '<div class="flex-between"><span class="tag">' + A.esc(next.topic) + "</span>" +
        '<span class="small muted">' + next.durationMin + " phút</span></div>" +
        '<h3 class="mt-1 mb-0" style="font-size:1.05rem">' + A.esc(next.title) + "</h3>" +
        '<p class="small muted" style="margin:6px 0 12px">' + A.esc(next.summary) + "</p>" +
        '<div class="progress mb-1"><span style="width:' + percent + '%"></span></div>' +
        '<p class="small muted" style="margin:0 0 12px">Tiến độ khóa học ' + done.length + "/" + lessons.length + " bài (" + percent + "%)</p>" +
        '<a class="btn btn--primary btn--block" href="student-lesson-view.html?lesson=' + next.id + '">' +
        (done.length ? "Học tiếp" : "Bắt đầu học") + "</a>";
    }

    renderUpcomingPhases(user);

    var recent = journals.sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 4);
    var jHost = A.$("#recent-journal");
    if (jHost) {
      jHost.innerHTML = recent.length
        ? recent.map(function (j) {
          var crop = API.find("crops", j.cropId);
          return '<div class="list-row"><span class="ico" aria-hidden="true">✎</span>' +
            '<span class="grow"><strong>' + A.esc(j.activity) + "</strong><span>" +
            A.esc(crop ? crop.name : "") + " · " + A.formatDate(j.date) + "</span></span></div>";
        }).join("") + '<a class="btn btn--link btn--sm mt-1" href="student-crop-journal.html">Xem toàn bộ nhật ký →</a>'
        : A.emptyState({
          icon: "✎", title: "Chưa có bản ghi",
          text: "Ghi lại hoạt động chăm sóc đầu tiên của bạn.",
          action: '<a class="btn btn--primary btn--sm" href="student-crop-journal.html">Ghi nhật ký</a>'
        });
    }

    var todoHost = A.$("#todo-exercises");
    if (todoHost) {
      var submittedIds = mySubs.map(function (s) { return s.exerciseId; });
      var todo = API.where("exercises", function (e) {
        return e.status === "published" && submittedIds.indexOf(e.id) < 0;
      });
      todoHost.innerHTML = todo.length
        ? todo.slice(0, 3).map(function (e) {
          return '<div class="list-row"><span class="ico" aria-hidden="true">✎</span>' +
            '<span class="grow"><strong>' + A.esc(e.title) + "</strong><span>" + e.steps.length + " bước · " +
            A.esc(e.level) + "</span></span>" +
            '<a class="btn btn--ghost btn--sm" href="student-exercise-do.html?id=' + e.id + '">Làm</a></div>';
        }).join("")
        : '<div class="state" style="padding:24px"><div class="state__icon">✓</div><h3>Đã hoàn thành tất cả bài tập</h3>' +
          "<p>Hiện không còn bài tập nào cần làm.</p></div>";
    }
  }

  function renderUpcomingPhases(user) {
    var host = A.$("#upcoming-phases");
    if (!host) return;
    var seasons = API.where("seasons", function (s) { return s.ownerId === user.id; });
    var today = A.isoDate(new Date());
    var items = [];

    seasons.forEach(function (season) {
      var crop = API.find("crops", season.cropId);
      season.phases.forEach(function (phase) {
        var days = Math.round((A.toDate(phase.from) - A.toDate(today)) / 86400000);
        var ongoing = today >= phase.from && today <= phase.to;
        if (ongoing || days >= 0) {
          items.push({ season: season, phase: phase, crop: crop, days: days, ongoing: ongoing });
        }
      });
    });

    items.sort(function (a, b) {
      if (a.ongoing !== b.ongoing) return a.ongoing ? -1 : 1;
      return a.days - b.days;
    });

    if (!items.length) {
      host.innerHTML = A.emptyState({
        icon: "🗓", title: "Chưa có giai đoạn sắp tới",
        text: "Tạo mùa vụ mới hoặc cập nhật lịch để nhận nhắc việc.",
        action: '<a class="btn btn--ghost btn--sm" href="student-season-calendar.html">Mở lịch mùa vụ</a>'
      });
      return;
    }

    host.innerHTML = items.slice(0, 4).map(function (item) {
      var status = item.ongoing
        ? '<span class="badge badge--warning">Đang diễn ra</span>'
        : '<span class="badge badge--muted">' + (item.days === 0 ? "Hôm nay" : item.days + " ngày nữa") + "</span>";
      return '<div class="list-row"><span class="ico" aria-hidden="true">' +
        (item.phase.phase === "thu-hoach" ? "☀" : "❧") + "</span>" +
        '<span class="grow"><strong>' + A.esc(A.phaseLabel(item.phase.phase)) + " · " + A.esc(item.crop ? item.crop.name : "") +
        "</strong><span>" + A.formatDate(item.phase.from) + " – " + A.formatDate(item.phase.to) + "</span></span>" +
        status + "</div>";
    }).join("");
  }

  /* ================= GIẢNG VIÊN ================= */

  function initTeacher(user) {
    var lessons = API.list("lessons");
    var publishedLessons = lessons.filter(function (l) { return l.status === "published"; });
    var students = API.where("users", function (u) { return u.role === "student"; });
    var submissions = API.list("submissions");
    var pending = submissions.filter(function (s) { return s.status === "pending"; });

    A.$("#teacher-stats").innerHTML =
      stat("▤", "", publishedLessons.length + "/" + lessons.length, "Bài giảng xuất bản") +
      stat("☷", "sky", students.length, "Sinh viên trong lớp") +
      stat("✓", "amber", pending.length, "Bài nộp chờ chấm") +
      stat("❧", "clay", API.list("crops").length, "Cây trồng trong thư viện");

    var queue = A.$("#grading-queue");
    if (queue) {
      queue.innerHTML = pending.length
        ? pending.slice(0, 5).map(function (s) {
          var ex = API.find("exercises", s.exerciseId);
          var sv = API.find("users", s.userId);
          return '<div class="list-row"><span class="ico" aria-hidden="true">✎</span>' +
            '<span class="grow"><strong>' + A.esc(ex ? ex.title : "Bài tập") + "</strong><span>" +
            A.esc(sv ? sv.name : "") + " · nộp " + A.relativeTime(s.submittedAt) + "</span></span>" +
            '<a class="btn btn--primary btn--sm" href="teacher-grading.html?sub=' + s.id + '">Chấm</a></div>';
        }).join("") + '<a class="btn btn--link btn--sm mt-1" href="teacher-grading.html">Mở trang chấm bài →</a>'
        : '<div class="state" style="padding:26px"><div class="state__icon">✓</div><h3>Không còn bài chờ chấm</h3>' +
          "<p>Tất cả bài nộp đã được phản hồi.</p></div>";
    }

    var progressHost = A.$("#class-progress");
    if (progressHost) {
      progressHost.innerHTML = students.filter(function (s) { return s.active !== false; }).map(function (sv) {
        var done = (sv.completedLessons || []).length;
        var percent = publishedLessons.length ? Math.round(done / publishedLessons.length * 100) : 0;
        return '<div style="margin-bottom:14px"><div class="flex-between" style="margin-bottom:5px">' +
          '<span class="small strong">' + A.esc(sv.name) + '</span><span class="small muted">' +
          done + "/" + publishedLessons.length + " bài</span></div>" +
          '<div class="progress"><span style="width:' + percent + '%"></span></div></div>';
      }).join("") || '<p class="small muted">Chưa có sinh viên.</p>';
    }

    var act = A.$("#teacher-activity");
    if (act) {
      act.innerHTML = API.list("activities").slice(0, 6).map(function (a) {
        return "<li>" + A.esc(a.text) + '<span class="when">' + A.relativeTime(a.at) + "</span></li>";
      }).join("");
    }

    loadClassAnalytics("teacher");
  }

  /* ---------- Phân tích lớp từ máy chủ (dùng chung GV/Admin) ---------- */

  function loadClassAnalytics(role) {
    var chartHost = A.$("#" + role + "-class-compare");
    var listHost = A.$("#" + role + "-class-list");
    if (!chartHost || !window.AgriClasses || !window.AgriCharts) return;

    window.AgriClasses.comparison().then(function (rows) {
      if (!rows.length) {
        chartHost.innerHTML = '<div class="chart-empty">Chưa có lớp học nào để phân tích.</div>';
        if (listHost) listHost.innerHTML = "";
        return;
      }
      var items = rows.slice().sort(function (a, b) {
        return (b.avgScore == null ? -1 : b.avgScore) - (a.avgScore == null ? -1 : a.avgScore);
      }).map(function (c) {
        return { label: c.code, name: c.name, code: c.code, value: c.avgScore, id: c.id };
      });

      window.AgriCharts.bar(chartHost, items, {
        max: 10,
        height: 230,
        title: "So sánh điểm trung bình các lớp",
        valueLabel: "Điểm trung bình",
        format: function (v) { return Number(v).toFixed(1); },
        emptyText: "Chưa có điểm đã chấm.",
        onClick: function (index) {
          if (items[index]) location.href = "class-detail.html?id=" + encodeURIComponent(items[index].id);
        }
      });

      if (listHost) {
        listHost.innerHTML = rows.map(function (c) {
          return '<a class="list-row" href="class-detail.html?id=' + encodeURIComponent(c.id) + '">' +
            '<span class="ico" aria-hidden="true">🏫</span>' +
            '<span class="grow"><strong>' + A.esc(c.name) + "</strong><span>" +
            A.esc(c.code) + " · " + A.esc(c.teacherName || "Chưa phân công") + " · " +
            c.memberCount + " SV · " + c.assignmentCount + " bài tập</span></span>" +
            '<span class="small">Điểm TB <b>' + (c.avgScore == null ? "—" : Number(c.avgScore).toFixed(1)) +
            "</b> · HT <b>" + Math.round(c.completionRate) + "%</b></span></a>";
        }).join("");
      }
    }).catch(function (err) {
      chartHost.innerHTML = '<div class="chart-empty">Không tải được phân tích lớp: ' +
        A.esc((err && err.message) || "máy chủ không phản hồi") + "</div>";
    });
  }

  /* ================= QUẢN TRỊ ================= */

  var adminClassRows = [];

  function admStatCard(icon, tone, label, num, footHtml) {
    return '<div class="adm-stat' + (tone ? " adm-stat--" + tone : "") + '">' +
      '<div class="adm-stat__head"><span class="adm-stat__ico" aria-hidden="true">' + icon + "</span>" +
      "<span>" + A.esc(label) + "</span></div>" +
      '<div class="adm-stat__num">' + num + "</div>" +
      (footHtml || "") + "</div>";
  }

  function renderAdminStats(users, classCount) {
    var host = A.$("#admin-stats");
    if (!host) return;
    var students = users.filter(function (u) { return u.role === "student"; });
    var activeStudents = students.filter(function (u) { return u.active !== false; }).length;
    var teachers = users.filter(function (u) { return u.role === "teacher"; });
    var pendingPests = API.where("pests", function (p) { return p.status === "pending"; }).length;
    var draftLessons = API.where("lessons", function (l) { return l.status === "draft"; }).length;
    var totalPending = pendingPests + draftLessons;
    var clsText = classCount == null ? "Đang tải lớp…" : ("Đang phụ trách " + classCount + " lớp");

    host.innerHTML =
      admStatCard("☷", "", "Tổng sinh viên", students.length,
        '<span class="adm-stat__pill">✓ ' + activeStudents + " đang hoạt động</span>") +
      admStatCard("◈", "sky", "Giảng viên", teachers.length,
        '<span class="adm-stat__sub" id="adm-teacher-sub">' + A.esc(clsText) + "</span>") +
      admStatCard("❑", "amber", "Lớp học hoạt động", classCount == null ? "—" : classCount,
        '<span class="adm-stat__sub">Học kỳ hiện tại</span>') +
      admStatCard("◎", totalPending > 0 ? "danger" : "", "Chờ kiểm duyệt", totalPending,
        '<span class="adm-stat__sub">' + pendingPests + " sâu bệnh · " + draftLessons + " bài giảng</span>");
  }

  function renderAdminQueue() {
    var host = A.$("#pending-pests");
    var moreWrap = A.$("#pending-more-wrap");
    if (!host) return;

    var pendingPests = API.where("pests", function (p) { return p.status === "pending"; }).map(function (p) {
      var crop = API.find("crops", p.cropId);
      return {
        kind: "pest",
        id: p.id,
        title: p.name,
        meta: (crop ? crop.name : "Cây trồng") + " · mức hại " + p.harmLevel,
        tag: A.badge("Sâu bệnh", "warning"),
        ico: "🌿",
        icoTone: ""
      };
    });

    var draftLessons = API.where("lessons", function (l) { return l.status === "draft"; }).map(function (l) {
      return {
        kind: "lesson",
        id: l.id,
        title: l.title,
        meta: (l.topic || "Bài giảng") + " · " + (l.durationMin || 20) + " phút",
        tag: A.badge("Bài giảng", "info"),
        ico: "▤",
        icoTone: "adm-queue__ico--sky"
      };
    });

    var allPending = draftLessons.concat(pendingPests);

    if (!allPending.length) {
      host.innerHTML = '<div class="state" style="padding:26px"><div class="state__icon">✓</div>' +
        "<h3>Không còn mục chờ duyệt</h3><p>Toàn bộ bài giảng và sâu bệnh đã được phê duyệt.</p></div>";
      if (moreWrap) moreWrap.innerHTML = "";
      return;
    }

    host.innerHTML = allPending.slice(0, 4).map(function (item) {
      return '<div class="adm-queue__item">' +
        '<span class="adm-queue__ico ' + item.icoTone + '" aria-hidden="true">' + item.ico + "</span>" +
        '<div class="adm-queue__body"><strong>' + A.esc(item.title) + "</strong>" +
        '<span class="adm-queue__meta">' + A.esc(item.meta) + "</span>" + item.tag + "</div>" +
        '<button class="btn btn--soft-ok btn--sm" type="button" data-quick-kind="' + item.kind +
        '" data-quick-id="' + A.esc(item.id) + '">Duyệt</button></div>';
    }).join("");

    if (moreWrap) {
      moreWrap.innerHTML = '<a class="adm-queue__more" href="admin-pest-management.html">' +
        "Xem danh sách chờ duyệt (" + allPending.length + ") →</a>";
    }

    A.$$("[data-quick-id]", host).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var kind = btn.getAttribute("data-quick-kind");
        var id = btn.getAttribute("data-quick-id");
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
          A.toast("success", "Đã duyệt sâu bệnh", pest.name);
        }
        renderAdminStats(adminCachedUsers, adminClassRows.length);
        renderAdminQueue();
      });
    });
  }

  var adminCachedUsers = [];
  var adminExportBound = false;

  function exportAdminReport() {
    var users = adminCachedUsers.length ? adminCachedUsers : API.list("users");
    var lines = [
      ["Loai chi so", "Chi tiet", "Gia tri"],
      ["Tai khoan", "Tong nguoi dung", users.length],
      ["Tai khoan", "Sinh vien", users.filter(function (u) { return u.role === "student"; }).length],
      ["Tai khoan", "Giang vien", users.filter(function (u) { return u.role === "teacher"; }).length],
      ["Tai khoan", "Quan tri vien", users.filter(function (u) { return u.role === "admin"; }).length],
      ["Hoc lieu", "Bai giang da xuat ban", API.where("lessons", function (l) { return l.status === "published"; }).length],
      ["Hoc lieu", "Bai giang cho duyet", API.where("lessons", function (l) { return l.status === "draft"; }).length],
      ["Hoc lieu", "Sau benh da duyet", API.where("pests", function (p) { return p.status === "approved"; }).length],
      ["Hoc lieu", "Sau benh cho duyet", API.where("pests", function (p) { return p.status === "pending"; }).length]
    ];
    adminClassRows.forEach(function (c) {
      lines.push([
        "Lop hoc",
        c.code + " - " + c.name + " (" + (c.teacherName || "Chua phan cong") + ")",
        c.memberCount + " SV | Diem TB: " + (c.avgScore == null ? "Chua co" : Number(c.avgScore).toFixed(1)) +
          " | Hoan thanh: " + Math.round(c.completionRate) + "%"
      ]);
    });
    var csv = "\uFEFF" + lines.map(function (row) {
      return row.map(function (cell) {
        return '"' + String(cell == null ? "" : cell).replace(/"/g, '""') + '"';
      }).join(",");
    }).join("\r\n");

    var blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "agriacademy-bao-cao-he-thong-" + A.isoDate(new Date()) + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
    A.toast("success", "Đã xuất báo cáo hệ thống", a.download);
  }

  function initAdmin() {
    adminCachedUsers = API.list("users");
    renderAdminStats(adminCachedUsers, null);
    renderAdminQueue();

    if (window.AgriAuth && window.AgriAuth.adminUsers) {
      window.AgriAuth.adminUsers().then(function (rows) {
        if (Array.isArray(rows) && rows.length) {
          adminCachedUsers = rows;
          renderAdminStats(adminCachedUsers, adminClassRows.length || null);
        }
      }).catch(function () {});
    }

    if (window.AgriClasses) {
      window.AgriClasses.comparison().then(function (rows) {
        adminClassRows = rows || [];
        renderAdminStats(adminCachedUsers, adminClassRows.length);
      }).catch(function () {
        renderAdminStats(adminCachedUsers, 0);
      });
    } else {
      renderAdminStats(adminCachedUsers, 0);
    }

    var exportBtn = A.$("#admin-export-report");
    if (exportBtn && !adminExportBound) {
      adminExportBound = true;
      exportBtn.addEventListener("click", exportAdminReport);
    }

    loadClassAnalytics("admin");
  }
})();
