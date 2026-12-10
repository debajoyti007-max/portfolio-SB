/* ==========================================================================
   Subhendu Sekhar Barman — User-Friendly 3D & GSAP Experience
   ========================================================================== */
(function () {
  "use strict";

  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (typeof gsap !== "undefined") {
    const pluginList = [
      typeof ScrollTrigger !== "undefined" ? ScrollTrigger : null,
      typeof ScrollToPlugin !== "undefined" ? ScrollToPlugin : null,
      typeof SplitText !== "undefined" ? SplitText : null,
      typeof DrawSVGPlugin !== "undefined" ? DrawSVGPlugin : null,
      typeof MorphSVGPlugin !== "undefined" ? MorphSVGPlugin : null,
      typeof ScrambleTextPlugin !== "undefined" ? ScrambleTextPlugin : null,
      typeof Flip !== "undefined" ? Flip : null
    ].filter(Boolean);

    gsap.registerPlugin.apply(gsap, pluginList);
  }

  /* ------------------------------------------------------------------------
     1. LIGHTWEIGHT 60FPS 3D BOTANICAL POLLEN & ORBIT CANVAS
     ------------------------------------------------------------------------ */
  function initBackground3DScene() {
    const canvas = document.getElementById("bg-3d-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    // 55 lightweight 3D pollen motes (fast O(N) loop, zero lag)
    const motes = [];
    for (let i = 0; i < 55; i++) {
      motes.push({
        x: (Math.random() - 0.5) * 1400,
        y: (Math.random() - 0.5) * 900,
        z: Math.random() * 650 - 200,
        r: Math.random() * 2.2 + 0.8,
        drift: Math.random() * Math.PI * 2
      });
    }

    let scrollProg = 0;
    if (typeof ScrollTrigger !== "undefined") {
      ScrollTrigger.create({
        trigger: document.body,
        start: "top top",
        end: "bottom bottom",
        onUpdate: function (self) {
          scrollProg = self.progress;
        }
      });
    }

    let t = 0;
    let rafId = null;

    function renderFrame() {
      if (document.hidden) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      ctx.clearRect(0, 0, width, height);
      if (!prefersReduced) t += 0.004;

      const isLight = document.documentElement.getAttribute("data-theme") === "light";
      const fov = 700;
      const ry = t * 0.45 + scrollProg * Math.PI * 0.8;
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        const x1 = m.x * cosY - m.z * sinY;
        const z1 = m.x * sinY + m.z * cosY;
        const y1 = m.y + Math.sin(t * 1.4 + m.drift) * 16;
        const scale = fov / (fov + z1 + 380);

        if (scale > 0.15) {
          const sx = width * 0.5 + x1 * scale;
          const sy = height * 0.5 + y1 * scale;
          const alpha = Math.max(0.06, Math.min(isLight ? 0.35 : 0.45, scale * 0.4));
          ctx.fillStyle = isLight
            ? "rgba(153, 109, 30, " + alpha.toFixed(3) + ")"
            : "rgba(243, 223, 176, " + alpha.toFixed(3) + ")";
          ctx.beginPath();
          ctx.arc(sx, sy, m.r * scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(renderFrame);
      }
    }

    renderFrame();
    window.addEventListener("beforeunload", function () {
      if (rafId) cancelAnimationFrame(rafId);
    });
  }

  /* ------------------------------------------------------------------------
     2. INSTANT HERO POLISH (NO BLOCKING PRELOADER)
     ------------------------------------------------------------------------ */
  function initHeroAnimations() {
    if (prefersReduced) return;

    if (typeof SplitText !== "undefined") {
      const titleSplit = new SplitText("#hero-title", { type: "lines,words" });
      gsap.from(titleSplit.words, {
        opacity: 0,
        y: 26,
        duration: 0.7,
        stagger: 0.08,
        ease: "power3.out",
        onComplete: function () {
          titleSplit.revert();
        }
      });
    }

    document.querySelectorAll(".counter").forEach(function (el) {
      const target = parseInt(el.getAttribute("data-target") || "0", 10);
      const obj = { val: 0 };
      gsap.to(obj, {
        val: target,
        duration: 1.2,
        ease: "power2.out",
        onUpdate: function () {
          el.textContent = Math.round(obj.val).toString();
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. CALM 3D CARD FLIP (NO JUMPY BUTTONS)
     ------------------------------------------------------------------------ */
  function initMonolithFlip() {
    const inner = document.getElementById("monolith-inner");
    const flipToBack = document.getElementById("flip-to-back");
    const flipToFront = document.getElementById("flip-to-front");

    if (!inner) return;

    if (flipToBack) {
      flipToBack.addEventListener("click", function () {
        inner.classList.add("is-flipped");
        gsap.to(inner, {
          rotationY: 180,
          duration: 0.75,
          ease: "power3.inOut"
        });
      });
    }

    if (flipToFront) {
      flipToFront.addEventListener("click", function () {
        inner.classList.remove("is-flipped");
        gsap.to(inner, {
          rotationY: 0,
          duration: 0.75,
          ease: "power3.inOut"
        });
      });
    }
  }

  /* ------------------------------------------------------------------------
     4. STRATEGIC PILLARS (MORPHSVG)
     ------------------------------------------------------------------------ */
  function initSummaryMorph() {
    const pillarBtns = document.querySelectorAll(".pillar-btn");
    const morphTarget = document.getElementById("morph-target");
    const pillarDesc = document.getElementById("pillar-desc");

    pillarBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        pillarBtns.forEach(function (b) {
          b.classList.remove("is-active");
        });
        btn.classList.add("is-active");

        const targetSelector = btn.getAttribute("data-shape");
        const nextDesc = btn.getAttribute("data-desc") || "";

        if (morphTarget && targetSelector && typeof MorphSVGPlugin !== "undefined" && !prefersReduced) {
          gsap.to(morphTarget, {
            morphSVG: targetSelector,
            duration: 0.6,
            ease: "power3.inOut"
          });
        }

        if (pillarDesc) {
          pillarDesc.innerHTML = nextDesc;
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. TIMELINE PROGRESS, FILTERING & CHRONOLOGICAL / LATEST-FIRST SORT
     ------------------------------------------------------------------------ */
  function initTimelineAndParallax() {
    if (typeof ScrollTrigger !== "undefined") {
      gsap.to("#scroll-progress-bar", {
        width: "100%",
        ease: "none",
        scrollTrigger: {
          trigger: document.body,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.2
        }
      });

      if (!prefersReduced) {
        gsap.to("#agri-photo-hero", {
          yPercent: -8,
          opacity: 0.1,
          ease: "none",
          scrollTrigger: {
            trigger: document.body,
            start: "top top",
            end: "55% top",
            scrub: 0.5
          }
        });

        gsap.fromTo(
          "#agri-photo-crops",
          { opacity: 0, yPercent: 5 },
          {
            opacity: 0.36,
            yPercent: -5,
            ease: "none",
            scrollTrigger: {
              trigger: "#journey",
              start: "top bottom",
              end: "bottom top",
              scrub: 0.6
            }
          }
        );
      }

      if (typeof DrawSVGPlugin !== "undefined") {
        gsap.fromTo(
          "#timeline-draw",
          { drawSVG: "0%" },
          {
            drawSVG: "100%",
            ease: "none",
            scrollTrigger: {
              trigger: "#journey .timeline-wrapper",
              start: "top 72%",
              end: "bottom 75%",
              scrub: 0.35
            }
          }
        );
      }

      gsap.fromTo(
        "#timeline-beacon-dot",
        { top: "0%" },
        {
          top: "100%",
          ease: "none",
          scrollTrigger: {
            trigger: "#journey .timeline-wrapper",
            start: "top 72%",
            end: "bottom 75%",
            scrub: 0.35
          }
        }
      );
    }

    const filterBtns = document.querySelectorAll(".filter-btn");
    const cardsContainer = document.getElementById("timeline-cards");
    const expCards = Array.prototype.slice.call(document.querySelectorAll("#timeline-cards .exp-card"));
    const sortBtn = document.getElementById("sort-toggle");
    let newestFirst = false;

    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const filter = btn.getAttribute("data-filter");
        filterBtns.forEach(function (b) {
          b.classList.remove("is-active");
        });
        btn.classList.add("is-active");

        const state = typeof Flip !== "undefined" ? Flip.getState(expCards) : null;
        expCards.forEach(function (card) {
          const cat = card.getAttribute("data-category");
          const show = filter === "all" || cat === filter;
          card.classList.toggle("is-hidden", !show);
        });

        if (state && typeof Flip !== "undefined" && !prefersReduced) {
          Flip.from(state, { duration: 0.45, ease: "power2.out" });
        }
        if (typeof ScrollTrigger !== "undefined") {
          setTimeout(function () { ScrollTrigger.refresh(); }, 300);
        }
      });
    });

    if (sortBtn && cardsContainer) {
      sortBtn.addEventListener("click", function () {
        newestFirst = !newestFirst;
        sortBtn.textContent = newestFirst ? "Order: Latest First ⇅" : "Order: 1995 → Present ⇅";

        const state = typeof Flip !== "undefined" ? Flip.getState(expCards) : null;
        const sorted = expCards.slice().sort(function (a, b) {
          const oa = parseInt(a.getAttribute("data-order") || "0", 10);
          const ob = parseInt(b.getAttribute("data-order") || "0", 10);
          return newestFirst ? ob - oa : oa - ob;
        });

        sorted.forEach(function (el) {
          cardsContainer.appendChild(el);
        });

        if (state && typeof Flip !== "undefined" && !prefersReduced) {
          Flip.from(state, { duration: 0.5, ease: "power2.out" });
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     6. TERRITORY SELECTOR
     ------------------------------------------------------------------------ */
  function initTerritorySelector() {
    if (!prefersReduced && typeof DrawSVGPlugin !== "undefined" && typeof ScrollTrigger !== "undefined") {
      gsap.from(".route-path", {
        drawSVG: "0%",
        duration: 1.0,
        stagger: 0.1,
        ease: "power2.out",
        scrollTrigger: {
          trigger: "#territory",
          start: "top 75%",
          once: true
        }
      });
    }

    const nodes = document.querySelectorAll(".district-node");
    const pills = document.querySelectorAll(".dist-pill");
    const dName = document.getElementById("dossier-district");
    const dTenure = document.getElementById("dossier-tenure");
    const dHubs = document.getElementById("dossier-hubs");
    const dCompanies = document.getElementById("dossier-companies");

    function selectDistrict(name) {
      let matched = null;
      nodes.forEach(function (n) {
        const hit = n.getAttribute("data-district") === name;
        n.classList.toggle("is-selected", hit);
        if (hit) matched = n;
      });
      pills.forEach(function (p) {
        p.classList.toggle("is-active", p.getAttribute("data-target") === name);
      });
      if (!matched) return;

      if (dName) dName.textContent = name;
      if (dTenure) dTenure.textContent = matched.getAttribute("data-tenure") || "";
      if (dHubs) dHubs.textContent = matched.getAttribute("data-hubs") || "";
      if (dCompanies) dCompanies.textContent = matched.getAttribute("data-companies") || "";
    }

    nodes.forEach(function (n) {
      const name = n.getAttribute("data-district");
      n.addEventListener("click", function () {
        if (name) selectDistrict(name);
      });
      n.addEventListener("keydown", function (e) {
        if ((e.key === "Enter" || e.key === " ") && name) {
          e.preventDefault();
          selectDistrict(name);
        }
      });
    });

    pills.forEach(function (p) {
      p.addEventListener("click", function () {
        const target = p.getAttribute("data-target");
        if (target) selectDistrict(target);
      });
    });
  }

  /* ------------------------------------------------------------------------
     7. THEME SWITCHER, NAVIGATION, BACK-TO-TOP & COPY TOAST
     ------------------------------------------------------------------------ */
  function initThemeAndNavigation() {
    const themeBtn = document.getElementById("theme-toggle");
    const themeIcon = document.getElementById("theme-icon");
    const themeLabel = document.getElementById("theme-label");

    function applyTheme(mode) {
      document.documentElement.setAttribute("data-theme", mode);
      if (themeIcon) themeIcon.textContent = mode === "light" ? "🌙" : "☀️";
      if (themeLabel) themeLabel.textContent = mode === "light" ? "Dark" : "Light";
      try {
        localStorage.setItem("sb_portfolio_theme", mode);
      } catch (e) {}
    }

    try {
      const saved = localStorage.getItem("sb_portfolio_theme");
      if (saved === "light" || saved === "dark") applyTheme(saved);
    } catch (e) {}

    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        const cur = document.documentElement.getAttribute("data-theme") || "dark";
        applyTheme(cur === "dark" ? "light" : "dark");
      });
    }

    const mobileBtn = document.getElementById("mobile-menu-btn");
    const mobileDrawer = document.getElementById("mobile-drawer");
    if (mobileBtn && mobileDrawer) {
      mobileBtn.addEventListener("click", function () {
        const open = mobileDrawer.classList.toggle("is-open");
        mobileBtn.setAttribute("aria-expanded", String(open));
      });
    }

    document.querySelectorAll("[data-scroll-to]").forEach(function (link) {
      link.addEventListener("click", function (e) {
        const target = link.getAttribute("data-scroll-to");
        if (!target) return;
        const el = document.querySelector(target);
        if (!el) return;
        e.preventDefault();

        if (mobileDrawer && mobileDrawer.classList.contains("is-open")) {
          mobileDrawer.classList.remove("is-open");
          if (mobileBtn) mobileBtn.setAttribute("aria-expanded", "false");
        }

        if (typeof ScrollToPlugin !== "undefined") {
          gsap.to(window, {
            scrollTo: { y: el, offsetY: 74 },
            duration: 0.75,
            ease: "power2.inOut"
          });
        } else {
          el.scrollIntoView({ behavior: "smooth" });
        }
      });
    });

    if (typeof ScrollTrigger !== "undefined") {
      const navLinks = document.querySelectorAll(".nav-link");
      ["summary", "journey", "territory", "expertise", "contact"].forEach(function (secId) {
        const sec = document.getElementById(secId);
        if (!sec) return;
        ScrollTrigger.create({
          trigger: sec,
          start: "top 45%",
          end: "bottom 45%",
          onToggle: function (self) {
            if (self.isActive) {
              navLinks.forEach(function (nl) {
                nl.classList.toggle("is-active", nl.getAttribute("href") === "#" + secId);
              });
            }
          }
        });
      });
    }

    // Back-to-top button visibility
    const topBtn = document.getElementById("back-to-top");
    if (topBtn) {
      window.addEventListener("scroll", function () {
        topBtn.classList.toggle("is-visible", window.scrollY > 420);
      }, { passive: true });

      topBtn.addEventListener("click", function () {
        if (typeof ScrollToPlugin !== "undefined") {
          gsap.to(window, { scrollTo: { y: 0 }, duration: 0.7, ease: "power2.inOut" });
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
    }

    // Copy buttons
    const toast = document.getElementById("toast");
    let toastTween = null;
    function showToast(msg) {
      if (!toast) return;
      toast.textContent = msg;
      if (toastTween) toastTween.kill();
      toastTween = gsap.timeline()
        .to(toast, { opacity: 1, y: 0, duration: 0.25, ease: "power2.out" })
        .to(toast, { opacity: 0, y: 20, duration: 0.25, delay: 1.6, ease: "power2.in" });
    }

    document.querySelectorAll(".copy-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const val = btn.getAttribute("data-copy");
        if (!val) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(val).then(function () {
            showToast("Copied: " + val);
          });
        } else {
          showToast(val);
        }
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initBackground3DScene();
    initHeroAnimations();
    initMonolithFlip();
    initSummaryMorph();
    initTimelineAndParallax();
    initTerritorySelector();
    initThemeAndNavigation();
  });
})();
