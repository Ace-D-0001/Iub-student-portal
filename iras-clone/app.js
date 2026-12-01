(function () {
  "use strict";

  var DATA = window.IRAS_DATA;
  var PAGES = window.IRAS_PAGES;
  var AUTH_KEY = "iras_clone_auth";

  var currentRoute = "#/academics";
  var sidebarCollapsed = false;
  var toastCounter = 0;

  var TOAST_ICONS = {
    info: '<svg class="simple-notification-svg" xmlns="http://www.w3.org/2000/svg" fill="#ffffff" height="24" viewBox="0 0 24 24" width="24"><path d="M0 0h24v24H0z" fill="none"></path><path d="M11 17h2v-6h-2v6zm1-15C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zM11 9h2V7h-2v2z"></path></svg>',
    warn: '<svg class="simple-notification-svg" xmlns="http://www.w3.org/2000/svg" fill="#ffffff" width="64" viewBox="0 0 64 64" height="64"><circle cx="32.086" cy="50.142" r="2.256"></circle><path d="M30.08 25.012V42.32c0 1.107.897 2.005 2.006 2.005s2.006-.897 2.006-2.005V25.012c0-1.107-.897-2.006-2.006-2.006s-2.006.898-2.006 2.006z"></path><path d="M63.766 59.234L33.856 3.082c-.697-1.308-2.844-1.308-3.54 0L.407 59.234c-.331.622-.312 1.372.051 1.975.362.605 1.015.975 1.72.975h59.816c.705 0 1.357-.369 1.721-.975.361-.603.381-1.353.051-1.975zM5.519 58.172L32.086 8.291l26.568 49.881H5.519z"></path></svg>',
    error: '<svg class="simple-notification-svg" xmlns="http://www.w3.org/2000/svg" fill="#ffffff" width="24" height="24" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"></path></svg>',
    success: '<svg class="simple-notification-svg" xmlns="http://www.w3.org/2000/svg" fill="#ffffff" width="24" height="24" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"></path></svg>'
  };

  function withAvatar(html) {
    return html.split("{{AVATAR}}").join(DATA.avatar);
  }

  function isAuthenticated() {
    return sessionStorage.getItem(AUTH_KEY) === "1";
  }

  function setAuthenticated(val) {
    if (val) {
      sessionStorage.setItem(AUTH_KEY, "1");
    } else {
      sessionStorage.removeItem(AUTH_KEY);
    }
  }

  function showToast(type, title, content, durationMs) {
    var wrapper = document.querySelector(".simple-notification-wrapper");
    if (!wrapper) return;
    var dur = durationMs || 4500;
    toastCounter += 1;
    var id = "sn-" + toastCounter;
    var el = document.createElement("simple-notification");
    el.id = id;
    el.className = "ng-star-inserted";
    el.innerHTML =
      '<div class="simple-notification ng-trigger ng-trigger-enterLeave ' + type + ' has-icon" style="opacity: 1; transform: translateX(0px);">' +
        '<div>' +
          '<div class="sn-title">' + escapeHtml(title) + '</div>' +
          '<div class="sn-content">' + escapeHtml(content) + '</div>' +
          '<div class="icon">' + (TOAST_ICONS[type] || TOAST_ICONS.info) + '</div>' +
        '</div>' +
        '<div class="sn-progress-loader"><span style="width: 100%; transition: width ' + dur + 'ms linear;"></span></div>' +
      '</div>';

    wrapper.appendChild(el);
    requestAnimationFrame(function () {
      var bar = el.querySelector(".sn-progress-loader span");
      if (bar) bar.style.width = "0%";
    });

    var removed = false;
    function dismiss() {
      if (removed) return;
      removed = true;
      if (el.parentNode) el.parentNode.removeChild(el);
    }
    el.addEventListener("click", dismiss);
    setTimeout(dismiss, dur);
  }

  function showPdfError(docName) {
    showToast(
      "error",
      "Error",
      "Failed to generate " + docName + ". Document generation service is currently unavailable (HTTP 503).",
      5000
    );
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function closeOverlaySelect() {
    var overlay = document.getElementById("cdk-overlay-container");
    if (overlay) overlay.innerHTML = "";
  }

  function openSelectDropdown(triggerEl, options, selectedText, onSelect) {
    closeOverlaySelect();
    var overlay = document.getElementById("cdk-overlay-container");
    if (!overlay) return;

    var rect = triggerEl.getBoundingClientRect();
    var backdrop = document.createElement("div");
    backdrop.className = "cdk-overlay-backdrop iras-backdrop";
    backdrop.addEventListener("click", closeOverlaySelect);

    var pane = document.createElement("div");
    pane.className = "cdk-overlay-pane iras-select-pane";
    pane.style.top = Math.min(rect.bottom + 2, window.innerHeight - 260) + "px";
    pane.style.left = rect.left + "px";
    pane.style.minWidth = Math.max(rect.width, 120) + "px";

    var panel = document.createElement("div");
    panel.className = "iras-select-panel";

    if (!options || !options.length) {
      var empty = document.createElement("div");
      empty.className = "iras-select-empty";
      empty.textContent = "No options available";
      panel.appendChild(empty);
    } else {
      options.forEach(function (opt) {
        var item = document.createElement("mat-option");
        item.className = "mat-mdc-option mdc-list-item" + (opt === selectedText ? " mdc-list-item--selected" : "");
        item.setAttribute("role", "option");
        item.innerHTML = '<span class="mdc-list-item__primary-text">' + escapeHtml(opt) + "</span>";
        item.addEventListener("click", function () {
          closeOverlaySelect();
          onSelect(opt);
        });
        panel.appendChild(item);
      });
    }

    pane.appendChild(panel);
    overlay.appendChild(backdrop);
    overlay.appendChild(pane);
  }

  // ---------------------------------------------------------
  // Login & Forgot Password
  // ---------------------------------------------------------
  function renderUnauthShell(mode) {
    document.body.className = "skin-blue-light sidebar-mini";
    var shell = document.getElementById("app-shell");
    var header =
      '<header class="main-header" _nghost-ng-c2074650378="">' +
        '<a _ngcontent-ng-c2074650378="" href="javascript:void(0)" class="logo">' +
          '<span _ngcontent-ng-c2074650378="" class="logo-lg">' +
            '<img _ngcontent-ng-c2074650378="" src="assets/logo.png" alt="IRAS Logo" class="iras-logo">' +
          '</span>' +
        '</a>' +
        '<nav _ngcontent-ng-c2074650378="" role="navigation" class="navbar navbar-static-top">' +
          '<div _ngcontent-ng-c2074650378="" class="navbar-custom-menu">' +
            '<ul _ngcontent-ng-c2074650378="" class="nav navbar-nav"><li _ngcontent-ng-c2074650378="" style="width: 20px;"></li></ul>' +
          '</div>' +
        '</nav>' +
      '</header>';

    var bodyHtml = mode === "forgot" ? PAGES.forgotPassword : PAGES.login;
    var minH = Math.max(window.innerHeight - 50, 648);

    shell.innerHTML =
      header +
      '<div class="content-wrapper unauth-margin-left" style="min-height: ' + minH + 'px;">' +
        '<router-outlet></router-outlet>' +
        bodyHtml +
      '</div>' +
      '<simple-notifications><div class="simple-notification-wrapper top right"></div></simple-notifications>' +
      '<footer class="main-footer-unauth" _nghost-ng-c2967302425="">' + PAGES.footer + '</footer>';

    bindLoginEvents(mode);
  }

  function bindLoginEvents(mode) {
    if (mode === "forgot") {
      var backBtn = document.querySelector("app-login .go-back");
      var forgotForm = document.querySelector("app-login .form-forgot");
      if (backBtn) {
        backBtn.addEventListener("click", function (e) {
          e.preventDefault();
          renderUnauthShell("login");
        });
      }
      if (forgotForm) {
        forgotForm.addEventListener("submit", function (e) {
          e.preventDefault();
          var uid = forgotForm.querySelector('input[name="userId"]');
          if (!uid || !uid.value.trim()) {
            showToast("warn", "Warning", "Please enter your User Id.", 3500);
          } else {
            showToast("error", "Error", "Password reset service is currently unavailable (HTTP 503).", 4500);
          }
        });
      }
      return;
    }

    var form = document.querySelector("app-login .form-login");
    var forgotLink = document.querySelector("app-login .forgot");
    if (forgotLink) {
      forgotLink.addEventListener("click", function (e) {
        e.preventDefault();
        renderUnauthShell("forgot");
      });
    }
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var uidInput = form.querySelector('input[type="text"]');
        var pwdInput = form.querySelector('input[type="password"]');
        var uid = uidInput ? uidInput.value.trim() : "";
        var pwd = pwdInput ? pwdInput.value : "";

        if (uid === DATA.student.id && pwd === DATA.student.password) {
          setAuthenticated(true);
          window.location.hash = "#/academics";
        } else {
          var existing = form.querySelector(".errorHandler");
          if (!existing) {
            var alertDiv = document.createElement("div");
            alertDiv.setAttribute("_ngcontent-ng-c1391189097", "");
            alertDiv.className = "errorHandler alert alert-warning";
            alertDiv.innerHTML = '<i _ngcontent-ng-c1391189097="" class="fa fa-remove-sign"></i> User-ID and Password combination failed. ';
            form.insertBefore(alertDiv, form.firstChild);
          }
        }
      });
    }
  }

  // ---------------------------------------------------------
  // Authenticated Shell & Sidebar
  // ---------------------------------------------------------
  function buildHeaderHtml() {
    var h = withAvatar(PAGES.header);
    // Ensure both .logo-mini and .logo-lg exist inside <a class="logo"> so AdminLTE collapse swaps cleanly
    h = h.replace(
      '<span _ngcontent-ng-c2074650378="" class="logo-lg">',
      '<span _ngcontent-ng-c2074650378="" class="logo-mini"><img _ngcontent-ng-c2074650378="" src="assets/img/iub-logo.png" alt="IRAS Logo" class="iras-logo"></span><span _ngcontent-ng-c2074650378="" class="logo-lg">'
    );
    return h;
  }

  function renderAuthShell(route) {
    document.body.className = "skin-blue-light sidebar-mini" + (sidebarCollapsed ? " sidebar-collapse" : "");
    var shell = document.getElementById("app-shell");
    if (!shell.querySelector(".main-sidebar")) {
      shell.innerHTML =
        '<header class="main-header" _nghost-ng-c2074650378="">' + buildHeaderHtml() + '</header>' +
        '<aside class="main-sidebar" _nghost-ng-c3428006858="">' + withAvatar(PAGES.sidebar) + '</aside>' +
        '<div class="content-wrapper" id="main-content" style="min-height: ' + Math.max(window.innerHeight - 101, 700) + 'px;"></div>' +
        '<simple-notifications><div class="simple-notification-wrapper top right"></div></simple-notifications>' +
        '<footer class="main-footer" _nghost-ng-c2967302425="">' + PAGES.footer + '</footer>';
      bindShellEvents();
    }
    updateSidebarActive(route);
    renderRouteContent(route);
  }

  function bindShellEvents() {
    var toggleBtn = document.querySelector(".sidebar-toggle");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (window.innerWidth <= 767) {
          // Mobile: slide sidebar over content
          var isOpen = document.body.classList.toggle("sidebar-open");
          // close sidebar when clicking outside
          if (isOpen) {
            setTimeout(function () {
              document.addEventListener("click", closeMobileSidebar);
            }, 10);
          }
        } else {
          // Desktop/tablet: collapse sidebar to 50px icon-only strip
          sidebarCollapsed = !sidebarCollapsed;
          document.body.classList.toggle("sidebar-collapse", sidebarCollapsed);
        }
      });
    }

    function closeMobileSidebar(e) {
      var sidebar = document.querySelector(".main-sidebar");
      var toggleBtn2 = document.querySelector(".sidebar-toggle");
      if (sidebar && !sidebar.contains(e.target) && toggleBtn2 && !toggleBtn2.contains(e.target)) {
        document.body.classList.remove("sidebar-open");
        document.removeEventListener("click", closeMobileSidebar);
      }
    }

    // Close mobile sidebar on any nav link click
    document.querySelectorAll(".sidebar-menu a").forEach(function (link) {
      link.addEventListener("click", function () {
        if (document.body.classList.contains("sidebar-open")) {
          document.body.classList.remove("sidebar-open");
        }
      });
    });

    var userLi = document.querySelector(".dropdown.user.user-menu");
    var userToggle = userLi ? userLi.querySelector(".dropdown-toggle") : null;
    if (userToggle) {
      userToggle.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        var isOpen = userLi.classList.toggle("open");
        var menu = userLi.querySelector(".dropdown-menu");
        if (menu) menu.style.display = isOpen ? "block" : "none";
      });
    }
    document.addEventListener("click", function () {
      if (userLi && userLi.classList.contains("open")) {
        userLi.classList.remove("open");
        var menu = userLi.querySelector(".dropdown-menu");
        if (menu) menu.style.display = "none";
      }
    });

    var cancelBtn = userLi ? userLi.querySelector(".user-footer .pull-left a") : null;
    if (cancelBtn) {
      cancelBtn.addEventListener("click", function (e) {
        e.preventDefault();
        userLi.classList.remove("open");
        var menu = userLi.querySelector(".dropdown-menu");
        if (menu) menu.style.display = "none";
      });
    }

    function doSignOut(e) {
      e.preventDefault();
      setAuthenticated(false);
      window.location.hash = "#/";
    }

    var headerSignOut = userLi ? userLi.querySelector(".user-footer .pull-right a") : null;
    if (headerSignOut) headerSignOut.addEventListener("click", doSignOut);

    var sidebarItems = document.querySelectorAll(".sidebar-menu > li");
    var sidebarSignOut = sidebarItems[sidebarItems.length - 1];
    if (sidebarSignOut) {
      var a = sidebarSignOut.querySelector("a");
      if (a) a.addEventListener("click", doSignOut);
    }

    // Treeview toggles
    document.querySelectorAll(".sidebar-menu > li.treeview > a[href='#']").forEach(function (parentLink) {
      parentLink.addEventListener("click", function (e) {
        e.preventDefault();
        var parentLi = parentLink.parentElement;
        var sub = parentLi.querySelector(".treeview-menu");
        var isOpen = parentLi.classList.contains("active");
        if (sub) {
          if (isOpen) {
            parentLi.classList.remove("active");
            sub.classList.remove("menu-open");
            sub.style.display = "none";
          } else {
            parentLi.classList.add("active");
            sub.classList.add("menu-open");
            sub.style.display = "block";
          }
        }
      });
    });

    // Course Withdraw guard interception
    var cwLink = document.querySelector('.sidebar-menu a[href="#/registration/course-withdraw"]');
    if (cwLink) {
      cwLink.addEventListener("click", function (e) {
        e.preventDefault();
        showToast("warn", "Warning", "You don't have permission of this pages.", 4500);
      });
    }
  }

  function updateSidebarActive(route) {
    document.querySelectorAll(".sidebar-menu li").forEach(function (li) {
      li.classList.remove("active");
    });
    document.querySelectorAll(".sidebar-menu .treeview-menu").forEach(function (ul) {
      ul.classList.remove("menu-open");
      ul.style.display = "none";
    });

    var links = document.querySelectorAll('.sidebar-menu a[href="' + route + '"]');
    links.forEach(function (a) {
      var li = a.parentElement;
      li.classList.add("active");
      var treeUl = li.closest(".treeview-menu");
      if (treeUl) {
        treeUl.classList.add("menu-open");
        treeUl.style.display = "block";
        var treeLi = treeUl.parentElement;
        if (treeLi) treeLi.classList.add("active");
      }
    });
  }

  // ---------------------------------------------------------
  // Route Content Rendering & Interactions
  // ---------------------------------------------------------
  function renderRouteContent(route) {
    var content = document.getElementById("main-content");
    if (!content) return;
    closeOverlaySelect();

    switch (route) {
      case "#/academics":
        content.innerHTML = PAGES.dashboard;
        initDashboard(content);
        break;
      case "#/registration":
        content.innerHTML = PAGES.registration;
        initRegistration(content);
        break;
      case "#/academics/bill":
        content.innerHTML = PAGES.bill;
        initBills(content);
        break;
      case "#/academics/leave-application":
        content.innerHTML = PAGES.leave;
        initLeave(content);
        break;
      case "#/academics/student-services":
        content.innerHTML = PAGES.services;
        initServices(content);
        break;
      case "#/academics/application-status":
        content.innerHTML = PAGES.applicationStatus;
        initApplicationStatus(content);
        break;
      case "#/academics/faculty-evaluation":
        content.innerHTML = PAGES.facultyEvaluation;
        initFacultyEval(content, true);
        break;
      case "#/profile":
        content.innerHTML = withAvatar(PAGES.profilePersonal);
        initProfile(content);
        break;
      case "#/profile/setting":
        content.innerHTML = PAGES.accountSetting;
        initAccountSetting(content);
        break;
      case "#/academics/insurance":
        content.innerHTML = PAGES.insurance;
        initInsurance(content);
        break;
      default:
        content.innerHTML = PAGES.dashboard;
        initDashboard(content);
    }
    window.scrollTo(0, 0);
  }

  // --- Dashboard ---
  function initDashboard(root) {
    // Success Center Guide PDF link
    var guideLink = root.querySelector(".success-link, a[href*='successcenter']");
    if (guideLink) {
      guideLink.addEventListener("click", function (e) {
        e.preventDefault();
        showPdfError("Success Center Guide PDF");
      });
    }

    // Transcript / Admit Card / Attendance Report PDF buttons
    root.querySelectorAll("button.btn-outline").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        var label = btn.textContent.replace("cloud_download", "").trim();
        showPdfError(label + " PDF");
      });
    });

    // Year & Semester selector
    var filterForm = root.querySelector("form.filter-form");
    var yearInput = filterForm ? filterForm.querySelector('input[formcontrolname="registrationYear"]') : null;
    if (yearInput) yearInput.value = "2026";
    var semSelect = filterForm ? filterForm.querySelector("mat-select") : null;
    var semValueSpan = semSelect ? semSelect.querySelector(".mat-mdc-select-min-line") : null;
    var loadBtn = filterForm ? filterForm.querySelector("button") : null;
    var tbody = root.querySelector("table.data-table tbody") || root.querySelector("table tbody");
    var autumnTbodyHtml = tbody ? tbody.innerHTML : "";

    if (semSelect && semValueSpan) {
      semSelect.addEventListener("click", function (e) {
        e.stopPropagation();
        var cur = semValueSpan.textContent.trim();
        openSelectDropdown(semSelect, ["Spring", "Summer", "Autumn"], cur, function (picked) {
          semValueSpan.textContent = picked;
        });
      });
    }

    function applySemesterLoad(e) {
      if (e) e.preventDefault();
      if (!tbody) return;
      var yr = yearInput ? yearInput.value.trim() : "2026";
      var sem = semValueSpan ? semValueSpan.textContent.trim() : "Autumn";
      if (yr === "2026" && sem === "Autumn") {
        tbody.innerHTML = autumnTbodyHtml;
      } else if (yr === "2026" && sem === "Summer") {
        tbody.innerHTML = DATA.summerCourses2026.map(function (c) {
          var pctNum = parseFloat(c.pct);
          var attCls = pctNum >= 60 ? "badge badge-success" : "badge badge-danger";
          var grdCls = c.grade === "W" ? "grade-badge grade-w" : "grade-badge";
          return (
            '<tr _ngcontent-ng-c3358603821="">' +
              '<td _ngcontent-ng-c3358603821="" class="course-code">' + escapeHtml(c.code) + '</td>' +
              '<td _ngcontent-ng-c3358603821="" class="course-name">' + escapeHtml(c.name) + '</td>' +
              '<td _ngcontent-ng-c3358603821="">' + escapeHtml(c.sec) + '</td>' +
              '<td _ngcontent-ng-c3358603821="">' + escapeHtml(c.room) + '</td>' +
              '<td _ngcontent-ng-c3358603821="">' + escapeHtml(c.time) + '</td>' +
              '<td _ngcontent-ng-c3358603821=""><span _ngcontent-ng-c3358603821="" class="' + attCls + '"> ' + escapeHtml(c.att) + ' </span></td>' +
              '<td _ngcontent-ng-c3358603821=""><span _ngcontent-ng-c3358603821="" class="' + attCls + '"> ' + escapeHtml(c.pct) + ' </span></td>' +
              '<td _ngcontent-ng-c3358603821=""><span _ngcontent-ng-c3358603821="" class="' + grdCls + '"> ' + escapeHtml(c.grade) + ' </span></td>' +
            '</tr>'
          );
        }).join("");
      } else {
        tbody.innerHTML =
          '<tr _ngcontent-ng-c3358603821=""><td _ngcontent-ng-c3358603821="" colspan="8" style="text-align:center; padding: 18px; color: #6c757d;">No courses found for the selected semester.</td></tr>';
      }
    }

    if (filterForm) {
      filterForm.addEventListener("submit", applySemesterLoad);
    }
    if (loadBtn) {
      loadBtn.addEventListener("click", applySemesterLoad);
    }

    // Offer Courses 4-tab switcher
    var tabGroup = root.querySelector(".offer-card mat-tab-group, mat-tab-group");
    if (tabGroup) {
      var tabs = tabGroup.querySelectorAll(".mat-mdc-tab");
      var bodyWrapper = tabGroup.querySelector(".mat-mdc-tab-body-wrapper");
      var offerTab0Html = bodyWrapper && bodyWrapper.children[0] ? bodyWrapper.children[0].innerHTML : "";

      tabs.forEach(function (tab, idx) {
        tab.addEventListener("click", function () {
          tabs.forEach(function (t) {
            t.classList.remove("mdc-tab--active", "mdc-tab-indicator--active");
            t.setAttribute("aria-selected", "false");
          });
          tab.classList.add("mdc-tab--active", "mdc-tab-indicator--active");
          tab.setAttribute("aria-selected", "true");

          if (!bodyWrapper) return;
          var panel = bodyWrapper.children[0];
          if (!panel) return;
          if (idx === 0) {
            panel.innerHTML = offerTab0Html;
            bindOfferFilterChips(panel);
          } else if (idx === 1) {
            panel.innerHTML = PAGES.offerFoundation;
          } else if (idx === 2) {
            panel.innerHTML = PAGES.offerMajor;
          } else if (idx === 3) {
            panel.innerHTML = PAGES.offerMinor;
          }
        });
      });

      if (bodyWrapper && bodyWrapper.children[0]) {
        bindOfferFilterChips(bodyWrapper.children[0]);
      }
    }
  }

  function bindOfferFilterChips(panel) {
    var chips = panel.querySelectorAll(".filter-chip");
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        chips.forEach(function (c) { c.classList.remove("active"); });
        chip.classList.add("active");
      });
    });
  }

  // --- Registration ---
  function initRegistration(root) {
    showToast(
      "info",
      "Information",
      "Please find the registration schedule. Follow the credit earned and corresponding registration date/time.",
      5000
    );

    root.querySelectorAll("button").forEach(function (btn) {
      var txt = btn.textContent.trim().toUpperCase();
      if (txt.indexOf("LOAD COURSES") !== -1) {
        btn.addEventListener("click", function () {
          showToast(
            "info",
            "Information",
            "Please find the registration schedule. Follow the credit earned and corresponding registration date/time.",
            4500
          );
        });
      } else if (txt.indexOf("REGISTER") !== -1) {
        btn.addEventListener("click", function () {
          showToast(
            "warn",
            "Warning",
            "You don't have any selected course(s) for Registration or Add/Drop.",
            4500
          );
        });
      } else if (txt.indexOf("ADMISSION BILL") !== -1) {
        btn.addEventListener("click", function () {
          showPdfError("Admission Bill PDF");
        });
      } else if (txt.indexOf("REGISTRATION BILL") !== -1) {
        btn.addEventListener("click", function () {
          showPdfError("Registration Bill PDF");
        });
      }
    });
  }

  // --- Bills ---
  function initBills(root) {
    root.querySelectorAll("button").forEach(function (btn) {
      if (btn.textContent.trim().indexOf("Report") !== -1) {
        btn.addEventListener("click", function () {
          showPdfError("Bill Report PDF");
        });
      }
    });
  }

  // --- Leave Application ---
  function initLeave(root) {
    var semSelect = root.querySelector("mat-select");
    var semVal = semSelect ? semSelect.querySelector(".mat-mdc-select-min-line") : null;
    var fromInput = root.querySelector('input[formcontrolname="fromYearSemester"]');
    var toInput = root.querySelector('input[formcontrolname="toYearSemester"]');
    if (fromInput) fromInput.value = "Spring 2027";
    if (toInput) toInput.value = "Spring 2027";
    var reasonEl = root.querySelector("textarea");
    var submitBtn = root.querySelector('button[type="submit"], button.submit-btn, .form-actions button');

    if (semSelect && semVal) {
      semSelect.addEventListener("click", function (e) {
        e.stopPropagation();
        openSelectDropdown(semSelect, ["1", "2", "3"], semVal.textContent.trim(), function (val) {
          semVal.textContent = val;
          var mapping = DATA.leaveSemesters[val];
          if (mapping) {
            if (fromInput) fromInput.value = mapping.from;
            if (toInput) toInput.value = mapping.to;
          }
        });
      });
    }

    if (submitBtn) {
      submitBtn.addEventListener("click", function (e) {
        e.preventDefault();
        var reason = reasonEl ? reasonEl.value.trim() : "";
        if (!reason) {
          showToast("warn", "Warning", "Please enter a reason for leave.", 4000);
        } else {
          showToast("error", "Error", "Leave submission service is unavailable in offline archive.", 4500);
        }
      });
    }
  }

  // --- Additional Fees ---
  function initServices(root) {
    var billInput = root.querySelector('input[formcontrolname="billAmount"]');
    if (billInput) billInput.value = "0";
    var feeSelect = root.querySelector("mat-select");
    var submitBtn = root.querySelector('button[type="submit"], .form-actions button, button.submit-btn');
    if (feeSelect) {
      feeSelect.addEventListener("click", function (e) {
        e.stopPropagation();
        openSelectDropdown(feeSelect, [], "", function () {});
      });
    }
    if (submitBtn) {
      submitBtn.addEventListener("click", function (e) {
        e.preventDefault();
        showToast("warn", "Warning", "Please select a valid fee type.", 4000);
      });
    }
  }

  // --- Application Status ---
  function initApplicationStatus(root) {
    var sid = root.querySelector('input[formcontrolname="studentId"]');
    if (sid) sid.value = DATA.student.id;
  }

  // --- Faculty Evaluation ---
  function initFacultyEval(root, resetToUnselected) {
    var evalTitle = root.querySelector(".box-success .box-title, .box-title");
    var boxHeaders = root.querySelectorAll(".box-title");
    var secondBox = root.querySelectorAll(".box")[1];

    if (resetToUnselected && secondBox) {
      // Initial state matches step_55_shot_1.png: no checkmark, prompt message
      root.querySelectorAll(".info-box-icon mat-icon").forEach(function (ic) {
        ic.remove();
      });
      var secondBody = secondBox.querySelector(".box-body, .table-responsive, .content");
      var secondHeader = secondBox.querySelector(".box-title");
      if (secondHeader) secondHeader.textContent = "Please select course for facualty evaluation";
      if (secondBody) secondBody.style.display = "none";
    }

    var cards = root.querySelectorAll(".info-box-np");
    cards.forEach(function (card) {
      card.addEventListener("click", function () {
        var h4 = card.querySelector("h4");
        var courseCode = h4 ? h4.textContent.replace("done", "").trim() : "";
        // Restore full evaluation form if hidden
        root.innerHTML = PAGES.facultyEvaluation;
        initFacultyEval(root, false);

        // Update checkmark & header to selected course
        root.querySelectorAll(".info-box-np h4").forEach(function (el) {
          var icon = el.querySelector("mat-icon");
          if (icon) icon.remove();
          if (el.textContent.trim() === courseCode) {
            var chk = document.createElement("mat-icon");
            chk.setAttribute("_ngcontent-ng-c2450639165", "");
            chk.setAttribute("role", "img");
            chk.className = "mat-icon notranslate material-icons mat-ligature-font mat-icon-no-color ng-star-inserted";
            chk.setAttribute("aria-hidden", "true");
            chk.textContent = " done";
            el.insertBefore(chk, el.firstChild);
          }
        });

        var boxes = root.querySelectorAll(".box");
        if (boxes[1]) {
          var t = boxes[1].querySelector(".box-title");
          if (t) t.textContent = "Evaluation for " + courseCode + " in Autumn 2026";
        }
      });
    });

    // Submit button
    var submitBtn = root.querySelector('button[type="submit"], button.btn-info, button.btn-primary');
    root.querySelectorAll("button").forEach(function (btn) {
      if (btn.textContent.trim().toUpperCase().indexOf("SUBMIT") !== -1) {
        btn.addEventListener("click", function (e) {
          e.preventDefault();
          showToast("warn", "Warning", "Please answer all required evaluation questions.", 4000);
        });
      }
    });
  }

  // --- Profile ---
  function initProfile(root) {
    var tabs = root.querySelectorAll("mat-tab-header .mat-mdc-tab");
    var bodyWrapper = root.querySelector(".mat-mdc-tab-body-wrapper");
    var personalHtml = bodyWrapper && bodyWrapper.children[0] ? bodyWrapper.children[0].innerHTML : "";

    function switchTab(idx) {
      tabs.forEach(function (t, i) {
        var active = i === idx;
        t.classList.toggle("mdc-tab--active", active);
        t.classList.toggle("mdc-tab-indicator--active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });
      if (!bodyWrapper || !bodyWrapper.children[0]) return;
      var panel = bodyWrapper.children[0];
      if (idx === 0) {
        panel.innerHTML = personalHtml;
        bindPersonalEditBtn(panel);
      } else if (idx === 1) {
        panel.innerHTML = PAGES.profileFamily;
        bindFamilyTab(panel);
      } else if (idx === 2) {
        panel.innerHTML = PAGES.profileGuarantor;
        bindGuarantorTab(panel);
      } else if (idx === 3) {
        panel.innerHTML = PAGES.profileSpecial;
      }
    }

    function bindPersonalEditBtn(panel) {
      panel.querySelectorAll("button").forEach(function (btn) {
        if (btn.textContent.trim().indexOf("Edit") !== -1) {
          btn.addEventListener("click", function (e) {
            e.preventDefault();
            switchTab(1);
          });
        }
      });
    }

    function bindFamilyTab(panel) {
      panel.querySelectorAll("mat-select").forEach(function (sel) {
        sel.addEventListener("click", function (e) {
          e.stopPropagation();
          var valSpan = sel.querySelector(".mat-mdc-select-min-line") || sel.querySelector(".mat-mdc-select-value-text");
          var cur = valSpan ? valSpan.textContent.trim() : "";
          openSelectDropdown(sel, DATA.eduOptions, cur, function (picked) {
            if (valSpan) valSpan.textContent = picked;
          });
        });
      });
      panel.querySelectorAll('button[type="submit"], button').forEach(function (btn) {
        if (btn.textContent.trim().toLowerCase().indexOf("save") !== -1 || btn.textContent.trim().toLowerCase().indexOf("update") !== -1) {
          btn.addEventListener("click", function (e) {
            e.preventDefault();
            showToast("error", "Error", "Profile update service is unavailable in offline archive.", 4000);
          });
        }
      });
    }

    function bindGuarantorTab(panel) {
      var relSel = panel.querySelector("mat-select");
      if (relSel) {
        relSel.addEventListener("click", function (e) {
          e.stopPropagation();
          var valSpan = relSel.querySelector(".mat-mdc-select-min-line") || relSel.querySelector(".mat-mdc-select-value-text");
          var cur = valSpan ? valSpan.textContent.trim() : "";
          openSelectDropdown(relSel, DATA.relOptions, cur, function (picked) {
            if (valSpan) valSpan.textContent = picked;
          });
        });
      }
      panel.querySelectorAll('button[type="submit"], button').forEach(function (btn) {
        if (btn.textContent.trim().toLowerCase().indexOf("save") !== -1 || btn.textContent.trim().toLowerCase().indexOf("update") !== -1) {
          btn.addEventListener("click", function (e) {
            e.preventDefault();
            showToast("error", "Error", "Guarantor update service is unavailable in offline archive.", 4000);
          });
        }
      });
    }

    tabs.forEach(function (tab, idx) {
      tab.addEventListener("click", function () {
        switchTab(idx);
      });
    });

    if (bodyWrapper && bodyWrapper.children[0]) {
      bindPersonalEditBtn(bodyWrapper.children[0]);
    }
  }

  // --- Account Setting ---
  function initAccountSetting(root) {
    root.querySelectorAll(".input-group").forEach(function (grp) {
      var input = grp.querySelector("input");
      var eyeAddon = grp.querySelector(".input-group-addon:last-child");
      if (input && eyeAddon) {
        eyeAddon.addEventListener("click", function () {
          input.type = input.type === "password" ? "text" : "password";
        });
      }
    });

    var saveBtn = root.querySelector('button[type="submit"], button.btn-primary');
    if (saveBtn) {
      saveBtn.addEventListener("click", function (e) {
        e.preventDefault();
        var inputs = root.querySelectorAll("input");
        var cur = inputs[0] ? inputs[0].value : "";
        var nw = inputs[1] ? inputs[1].value : "";
        var conf = inputs[2] ? inputs[2].value : "";
        if (!cur || !nw || !conf) {
          showToast("warn", "Warning", "Please fill in all password fields.", 3500);
        } else if (nw !== conf) {
          showToast("error", "Error", "New password and Confirm password do not match.", 3500);
        } else {
          showToast("error", "Error", "Password change service is unavailable in offline archive.", 4000);
        }
      });
    }
  }

  // --- Insurance ---
  function initInsurance(root) {
    var btn = root.querySelector("button");
    if (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        showToast("info", "Information", "Insurance terms acknowledgement recorded.", 3500);
      });
    }
  }

  // ---------------------------------------------------------
  // Router
  // ---------------------------------------------------------
  function handleRoute() {
    var hash = window.location.hash || "#/";
    if (hash === "#" || hash === "#/" || hash === "#/login") {
      if (isAuthenticated() && hash === "#/login") {
        setAuthenticated(false);
      }
      if (!isAuthenticated()) {
        renderUnauthShell("login");
        return;
      }
      window.location.hash = "#/academics";
      return;
    }

    if (hash === "#/registration/course-withdraw") {
      if (!isAuthenticated()) setAuthenticated(true);
      renderAuthShell(currentRoute || "#/registration");
      showToast("warn", "Warning", "You don't have permission of this pages.", 4500);
      return;
    }

    if (!isAuthenticated()) {
      setAuthenticated(true);
    }
    currentRoute = hash;
    renderAuthShell(hash);
  }

  window.addEventListener("hashchange", handleRoute);
  window.addEventListener("DOMContentLoaded", handleRoute);
})();
