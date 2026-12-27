/* Resume reader: hash-routed views and a small off-canvas directory. */
(() => {
  "use strict";

  const body = document.body;
  const ageLabel = document.querySelector("time.identity-age");

  /* Recalculate the displayed age from the stored birthday on every visit. */
  function updateAge() {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ageLabel?.getAttribute("datetime") || "");
    if (!match) return;

    const birthYear = Number(match[1]);
    const birthMonth = Number(match[2]);
    const birthDay = Number(match[3]);
    const today = new Date();
    let age = today.getFullYear() - birthYear;
    const birthdayPending =
      today.getMonth() + 1 < birthMonth ||
      (today.getMonth() + 1 === birthMonth && today.getDate() < birthDay);

    if (birthdayPending) age -= 1;
    if (age >= 0) ageLabel.textContent = `${age} 岁`;
  }

  updateAge();

  const views = Array.from(document.querySelectorAll(".view[data-view]"));
  const viewsByName = new Map(views.map((view) => [view.dataset.view, view]));
  const navLinks = Array.from(document.querySelectorAll(".resume-nav [data-view-target]"));
  const allRouteLinks = Array.from(document.querySelectorAll("a[data-view-target]"));

  const meta = {
    summary: {
      label: "简介",
      title: "王择雨 · 简历",
      hint: "A4 · 一页 · 可打印",
      htmlTitle: "王择雨 · 简历"
    },
    experience: {
      label: "工作经历",
      title: "工作经历 · 王择雨",
      hint: "详细内容 · 打印时输出简介",
      htmlTitle: "工作经历 · 王择雨"
    },
    projects: {
      label: "项目经历",
      title: "项目经历 · 王择雨",
      hint: "详细内容 · 打印时输出简介",
      htmlTitle: "项目经历 · 王择雨"
    },
    skills: {
      label: "专业能力",
      title: "专业能力 · 王择雨",
      hint: "详细内容 · 打印时输出简介",
      htmlTitle: "专业能力 · 王择雨"
    },
    education: {
      label: "教育背景",
      title: "教育背景 · 王择雨",
      hint: "详细内容 · 打印时输出简介",
      htmlTitle: "教育背景 · 王择雨"
    },
    honors: {
      label: "荣誉证书",
      title: "荣誉证书 · 王择雨",
      hint: "详细内容 · 打印时输出简介",
      htmlTitle: "荣誉证书 · 王择雨"
    }
  };

  const viewLabel = document.getElementById("current-view-label");
  const viewHint = document.getElementById("current-view-hint");
  let activeView = "summary";

  function routeName() {
    const name = decodeURIComponent(window.location.hash.replace(/^#/, ""));
    return viewsByName.has(name) ? name : "summary";
  }

  function paintView(name) {
    views.forEach((view) => {
      const isActive = view.dataset.view === name;
      view.classList.toggle("is-active", isActive);
      view.setAttribute("aria-hidden", String(!isActive));
      view.inert = !isActive;
    });

    navLinks.forEach((link) => {
      const isActive = link.dataset.viewTarget === name;
      link.classList.toggle("is-active", isActive);
      if (isActive) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });

    const copy = meta[name] || meta.summary;
    if (viewLabel) viewLabel.textContent = copy.label;
    if (viewHint) viewHint.textContent = copy.hint;
    document.title = copy.title;
    activeView = name;
  }

  function showView(name) {
    const next = viewsByName.has(name) ? name : "summary";
    paintView(next);
    window.scrollTo(0, 0);
  }

  /* ---------- Sidebar / mobile directory ---------- */

  const sidebar = document.getElementById("resume-sidebar");
  const backdrop = document.getElementById("sidebar-backdrop");
  const menuToggle = document.getElementById("menu-toggle");
  const menuClose = document.getElementById("sidebar-close");
  const mobileQuery = window.matchMedia("(max-width: 1120px)");

  function setMenu(open, restoreFocus = true) {
    if (!menuToggle || !sidebar) return;
    const wasOpen = body.classList.contains("nav-open");
    if (open && !mobileQuery.matches) return;

    body.classList.toggle("nav-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));

    if (open) {
      // The drawer remains visibility:hidden until its slide-in finishes.
      window.setTimeout(() => {
        if (!body.classList.contains("nav-open")) return;
        const firstFocusable = sidebar.querySelector(".sidebar-close, .nav-link");
        if (firstFocusable) firstFocusable.focus({ preventScroll: true });
      }, 230);
    } else if (wasOpen && restoreFocus) {
      menuToggle.focus({ preventScroll: true });
    }
  }

  if (menuToggle && sidebar) {
    menuToggle.addEventListener("click", () => setMenu(!body.classList.contains("nav-open")));
    if (menuClose) menuClose.addEventListener("click", () => setMenu(false));
    if (backdrop) backdrop.addEventListener("click", () => setMenu(false));

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && body.classList.contains("nav-open")) {
        setMenu(false);
        return;
      }

      if (event.key !== "Tab" || !body.classList.contains("nav-open")) return;
      const focusable = Array.from(
        sidebar.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
      ).filter((element) => element.offsetParent !== null || element === document.activeElement);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    mobileQuery.addEventListener("change", (event) => {
      if (!event.matches && body.classList.contains("nav-open")) setMenu(false, false);
    });
  }

  /* Close the directory after following a hash link, or bump to top if it is
     already the active route. The hashchange handler below swaps the view. */
  allRouteLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (body.classList.contains("nav-open")) setMenu(false, false);
      const next = link.dataset.viewTarget;
      if (next === activeView) {
        window.scrollTo(0, 0);
      }
    });
  });

  window.addEventListener("hashchange", () => showView(routeName()));

  const skipLink = document.querySelector("[data-skip-link]");
  if (skipLink) {
    skipLink.addEventListener("click", (event) => {
      event.preventDefault();
      const viewer = document.getElementById("viewer");
      if (viewer) {
        viewer.focus({ preventScroll: true });
        viewer.scrollIntoView({ block: "start" });
      }
    });
  }

  /* Load directly on the route in the URL (e.g. index.html#projects). */
  const firstRoute = routeName();
  if (!window.location.hash || !viewsByName.has(firstRoute)) {
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }
  paintView(firstRoute);

  /* Make sure the current route survives reloads without depending on form state. */
  window.addEventListener("beforeprint", () => {
    document.documentElement.dataset.printingView = activeView;
  });
  window.addEventListener("afterprint", () => {
    delete document.documentElement.dataset.printingView;
  });
})();
