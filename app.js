/* ==========================================================================
   Subhendu Sekhar Barman — 3D Executive Portfolio (GSAP 3.15.1 Engine)
   ========================================================================== */
(function () {
  "use strict";

  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Register available GSAP plugins safely
  if (typeof gsap !== "undefined") {
    const pluginList = [
      typeof ScrollTrigger !== "undefined" ? ScrollTrigger : null,
      typeof ScrollToPlugin !== "undefined" ? ScrollToPlugin : null,
      typeof SplitText !== "undefined" ? SplitText : null,
      typeof DrawSVGPlugin !== "undefined" ? DrawSVGPlugin : null,
      typeof MorphSVGPlugin !== "undefined" ? MorphSVGPlugin : null,
      typeof ScrambleTextPlugin !== "undefined" ? ScrambleTextPlugin : null,
      typeof Flip !== "undefined" ? Flip : null,
      typeof Draggable !== "undefined" ? Draggable : null,
      typeof InertiaPlugin !== "undefined" ? InertiaPlugin : null,
      typeof MotionPathPlugin !== "undefined" ? MotionPathPlugin : null,
      typeof CustomEase !== "undefined" ? CustomEase : null
    ].filter(Boolean);

    gsap.registerPlugin.apply(gsap, pluginList);

    if (typeof CustomEase !== "undefined") {
      CustomEase.create("editorialExpo", "M0,0 C0.16,1 0.3,1 1,1");
    }
  }

  /* ------------------------------------------------------------------------
     1. REAL-TIME 3D PERSPECTIVE CANVAS (GEODESIC WIRE-ORB + STAR LATTICE)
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
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    // Build 3D Fibonacci sphere points + ambient deep field particles
    const spherePoints = [];
    const N = 130;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const radius = 250;

    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const rAtY = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;
      spherePoints.push({
        x: Math.cos(theta) * rAtY * radius,
        y: y * radius,
        z: Math.sin(theta) * rAtY * radius,
        size: i % 5 === 0 ? 2.2 : 1.35
      });
    }

    // Build orbital ring points
    const ringPoints = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      ringPoints.push({
        x: Math.cos(a) * 340,
        y: Math.sin(a) * 58,
        z: Math.sin(a) * 340
      });
    }

    // Ambient depth dust
    const dust = [];
    for (let i = 0; i < 75; i++) {
      dust.push({
        x: (Math.random() - 0.5) * 1600,
        y: (Math.random() - 0.5) * 1100,
        z: Math.random() * 900 - 350,
        r: Math.random() * 1.6 + 0.5
      });
    }

    const cam = { rotX: 0.18, rotY: 0, scrollProgress: 0 };
    const pointer = { targetX: 0, targetY: 0, x: 0, y: 0 };

    window.addEventListener("pointermove", function (e) {
      pointer.targetX = (e.clientX / window.innerWidth - 0.5) * 0.55;
      pointer.targetY = (e.clientY / window.innerHeight - 0.5) * 0.4;
    });

    if (typeof ScrollTrigger !== "undefined") {
      ScrollTrigger.create({
        trigger: document.body,
        start: "top top",
        end: "bottom bottom",
        onUpdate: function (self) {
          cam.scrollProgress = self.progress;
        }
      });
    }

    function project(px, py, pz, cx, cy) {
      const fov = 720;
      const scale = fov / (fov + pz + 420);
      return {
        x: cx + px * scale,
        y: cy + py * scale,
        scale: scale,
        z: pz
      };
    }

    function rotate3D(p, rx, ry) {
      // Rotate Y
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const x1 = p.x * cosY - p.z * sinY;
      const z1 = p.x * sinY + p.z * cosY;
      // Rotate X
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);
      const y2 = p.y * cosX - z1 * sinX;
      const z2 = p.y * sinX + z1 * cosX;
      return { x: x1, y: y2, z: z2 };
    }

    let angle = 0;
    function renderFrame() {
      ctx.clearRect(0, 0, width, height);

      if (!prefersReduced) {
        angle += 0.0022;
      }
      pointer.x += (pointer.targetX - pointer.x) * 0.05;
      pointer.y += (pointer.targetY - pointer.y) * 0.05;

      const rx = cam.rotX + pointer.y + cam.scrollProgress * 0.95;
      const ry = angle + pointer.x + cam.scrollProgress * Math.PI * 1.4;

      const centerX = width * 0.72;
      const centerY = height * 0.46;

      // 1. Dust field
      for (let i = 0; i < dust.length; i++) {
        const d = dust[i];
        const r = rotate3D(d, rx * 0.25, ry * 0.35);
        const pr = project(r.x, r.y, r.z, width * 0.5, height * 0.5);
        if (pr.scale > 0.1) {
          const alpha = Math.max(0.04, Math.min(0.32, pr.scale * 0.35));
          ctx.fillStyle = "rgba(212, 175, 106, " + alpha.toFixed(3) + ")";
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, d.r * pr.scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Geodesic Sphere Projections
      const projected = [];
      for (let i = 0; i < spherePoints.length; i++) {
        const sp = spherePoints[i];
        const rot = rotate3D(sp, rx, ry);
        const pr = project(rot.x, rot.y, rot.z, centerX, centerY);
        pr.size = sp.size;
        projected.push(pr);
      }

      // Connect nearby points in 3D geodesic lattice
      ctx.lineWidth = 0.7;
      for (let i = 0; i < projected.length; i++) {
        const a = projected[i];
        for (let j = i + 1; j < projected.length; j++) {
          const b = projected[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 4900) {
            const depthAlpha = Math.max(0.02, Math.min(0.16, (a.scale + b.scale) * 0.07));
            ctx.strokeStyle = "rgba(212, 175, 106, " + depthAlpha.toFixed(3) + ")";
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Draw sphere nodes
      for (let i = 0; i < projected.length; i++) {
        const p = projected[i];
        const alpha = Math.max(0.12, Math.min(0.65, p.scale * 0.58));
        ctx.fillStyle = "rgba(243, 223, 177, " + alpha.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.scale, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Tilted 3D Orbital Halo Ring
      ctx.strokeStyle = "rgba(212, 175, 106, 0.14)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < ringPoints.length; i++) {
        const r = rotate3D(ringPoints[i], rx + 0.35, -ry * 0.6);
        const pr = project(r.x, r.y, r.z, centerX, centerY);
        if (i === 0) ctx.moveTo(pr.x, pr.y);
        else ctx.lineTo(pr.x, pr.y);
      }
      ctx.closePath();
      ctx.stroke();

      if (!prefersReduced) {
        requestAnimationFrame(renderFrame);
      }
    }

    renderFrame();
  }

  /* ------------------------------------------------------------------------
     2. CUSTOM CURSOR & MAGNETIC BUTTONS
     ------------------------------------------------------------------------ */
  function initCursorAndMagnetics() {
    if (prefersReduced || !window.matchMedia("(pointer: fine)").matches) return;

    const ring = document.getElementById("cursor-ring");
    const dot = document.getElementById("cursor-dot");
    if (ring && dot) {
      const rxTo = gsap.quickTo(ring, "left", { duration: 0.35, ease: "power3.out" });
      const ryTo = gsap.quickTo(ring, "top", { duration: 0.35, ease: "power3.out" });
      const dxTo = gsap.quickTo(dot, "left", { duration: 0.12, ease: "power3.out" });
      const dyTo = gsap.quickTo(dot, "top", { duration: 0.12, ease: "power3.out" });

      window.addEventListener("pointermove", function (e) {
        rxTo(e.clientX);
        ryTo(e.clientY);
        dxTo(e.clientX);
        dyTo(e.clientY);
      });

      const interactiveEls = document.querySelectorAll("a, button, .district-node, .skill-deck-card");
      interactiveEls.forEach(function (el) {
        el.addEventListener("mouseenter", function () {
          ring.classList.add("is-active");
        });
        el.addEventListener("mouseleave", function () {
          ring.classList.remove("is-active");
        });
      });
    }

    document.querySelectorAll(".magnetic").forEach(function (el) {
      const xTo = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3.out" });
      const yTo = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3.out" });

      el.addEventListener("mousemove", function (e) {
        const rect = el.getBoundingClientRect();
        const relX = e.clientX - rect.left - rect.width / 2;
        const relY = e.clientY - rect.top - rect.height / 2;
        xTo(relX * 0.22);
        yTo(relY * 0.22);
      });

      el.addEventListener("mouseleave", function () {
        gsap.to(el, { x: 0, y: 0, duration: 0.65, ease: "elastic.out(1, 0.4)" });
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. PRELOADER & HERO 3D SPLITTEXT CHOREOGRAPHY
     ------------------------------------------------------------------------ */
  function initPreloaderAndHero() {
    const preloader = document.getElementById("preloader");
    const heroEase = CustomEase ? "editorialExpo" : "power4.out";

    function playHeroReveal() {
      if (prefersReduced) {
        if (preloader) preloader.style.display = "none";
        return;
      }

      const tl = gsap.timeline({ defaults: { ease: heroEase } });

      // SplitText 3D characters reveal on hero title
      const goldLine = document.querySelector("#hero-title .title-gold");
      if (typeof SplitText !== "undefined") {
        if (goldLine) goldLine.classList.remove("has-gradient");
        const titleSplit = new SplitText("#hero-title", { type: "lines,chars" });
        tl.from(titleSplit.chars, {
          opacity: 0,
          y: 42,
          rotationX: -65,
          transformOrigin: "50% 50% -20px",
          duration: 0.85,
          stagger: 0.016,
          onComplete: function () {
            titleSplit.revert();
            if (goldLine) goldLine.classList.add("has-gradient");
          }
        });
      } else {
        if (goldLine) goldLine.classList.add("has-gradient");
        tl.from("#hero-title", { opacity: 0, y: 30, duration: 0.8 });
      }

      // Eyebrow ScrambleText decode
      if (typeof ScrambleTextPlugin !== "undefined") {
        gsap.fromTo(
          "#hero-scramble",
          { scrambleText: { text: "1995 – PRESENT • WEST BENGAL AGRI-SALES", chars: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ" } },
          {
            scrambleText: {
              text: "1995 – PRESENT • WEST BENGAL AGRI-SALES",
              chars: "upperCase",
              revealDelay: 0.15,
              speed: 0.45
            },
            duration: 1.1
          }
        );
      }

      tl.from(
        "#hero-eyebrow, .hero-role-row, #hero-lead, .hero-metrics .metric-card, .hero-ctas",
        {
          opacity: 0,
          y: 24,
          duration: 0.75,
          stagger: 0.08
        },
        "-=0.55"
      );

      tl.from(
        "#monolith-stage",
        {
          opacity: 0,
          y: 44,
          rotateY: -14,
          scale: 0.94,
          duration: 1.05
        },
        "-=0.75"
      );

      // Animated counters
      document.querySelectorAll(".counter").forEach(function (el) {
        const target = parseInt(el.getAttribute("data-target") || "0", 10);
        const obj = { val: 0 };
        gsap.to(obj, {
          val: target,
          duration: 1.6,
          delay: 0.2,
          ease: "power2.out",
          onUpdate: function () {
            el.textContent = Math.round(obj.val).toString();
          }
        });
      });

      // Continuous subtle ring orbit rotation
      gsap.to(".orbit-ring-svg", {
        rotation: 360,
        duration: 42,
        repeat: -1,
        ease: "none"
      });
    }

    if (!preloader || prefersReduced) {
      if (preloader) preloader.style.display = "none";
      playHeroReveal();
      return;
    }

    const loaderTl = gsap.timeline({
      onComplete: function () {
        preloader.style.display = "none";
        playHeroReveal();
      }
    });

    if (typeof DrawSVGPlugin !== "undefined") {
      loaderTl.from(".seal-draw", {
        drawSVG: "0%",
        duration: 0.75,
        stagger: 0.12,
        ease: "power2.inOut"
      });
    }

    if (typeof ScrambleTextPlugin !== "undefined") {
      loaderTl.to(
        "#preloader-tag",
        {
          scrambleText: {
            text: "SENIOR SALES OFFICER • 1995 – PRESENT",
            chars: "upperCase",
            speed: 0.6
          },
          duration: 0.55
        },
        "-=0.4"
      );
    }

    loaderTl.to(preloader, {
      yPercent: -100,
      duration: 0.7,
      ease: "power4.inOut"
    });
  }

  /* ------------------------------------------------------------------------
     4. HERO 3D MONOLITH TILT & 180-DEGREE CARD FLIP
     ------------------------------------------------------------------------ */
  function initMonolith3D() {
    const stage = document.getElementById("monolith-stage");
    const card = document.getElementById("monolith-card");
    const inner = document.getElementById("monolith-inner");
    const sheen = document.getElementById("monolith-sheen");
    const flipToBack = document.getElementById("flip-to-back");
    const flipToFront = document.getElementById("flip-to-front");

    if (!stage || !card || !inner) return;

    if (!prefersReduced) {
      const rxTo = gsap.quickTo(card, "rotationX", { duration: 0.45, ease: "power3.out" });
      const ryTo = gsap.quickTo(card, "rotationY", { duration: 0.45, ease: "power3.out" });

      stage.addEventListener("mousemove", function (e) {
        const rect = stage.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        rxTo(-ny * 18);
        ryTo(nx * 20);
        if (sheen) {
          const px = ((e.clientX - rect.left) / rect.width) * 100;
          const py = ((e.clientY - rect.top) / rect.height) * 100;
          sheen.style.background =
            "radial-gradient(circle at " +
            px.toFixed(1) +
            "% " +
            py.toFixed(1) +
            "%, rgba(255,240,200,0.22), transparent 58%)";
        }
      });

      stage.addEventListener("mouseleave", function () {
        rxTo(0);
        ryTo(0);
      });
    }

    if (flipToBack) {
      flipToBack.addEventListener("click", function () {
        inner.classList.add("is-flipped");
        gsap.to(inner, {
          rotationY: 180,
          duration: 0.85,
          ease: "power3.inOut"
        });
      });
    }

    if (flipToFront) {
      flipToFront.addEventListener("click", function () {
        inner.classList.remove("is-flipped");
        gsap.to(inner, {
          rotationY: 0,
          duration: 0.85,
          ease: "power3.inOut"
        });
      });
    }
  }

  /* ------------------------------------------------------------------------
     5. GLOBAL 3D TILT CARDS
     ------------------------------------------------------------------------ */
  function initTiltCards() {
    if (prefersReduced || !window.matchMedia("(pointer: fine)").matches) return;

    document.querySelectorAll("[data-tilt-3d]").forEach(function (card) {
      const rxTo = gsap.quickTo(card, "rotationX", { duration: 0.4, ease: "power3.out" });
      const ryTo = gsap.quickTo(card, "rotationY", { duration: 0.4, ease: "power3.out" });

      card.addEventListener("mousemove", function (e) {
        const rect = card.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        gsap.set(card, { transformPerspective: 1100 });
        rxTo(-ny * 9);
        ryTo(nx * 10);
      });

      card.addEventListener("mouseleave", function () {
        rxTo(0);
        ryTo(0);
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. SUMMARY WORD ILLUMINATION & MORPHSVG PILLARS
     ------------------------------------------------------------------------ */
  function initSummaryAndMorph() {
    if (!prefersReduced && typeof SplitText !== "undefined" && typeof ScrollTrigger !== "undefined") {
      const summarySplit = new SplitText("#summary-split", { type: "words" });
      gsap.fromTo(
        summarySplit.words,
        { opacity: 0.28 },
        {
          opacity: 1,
          stagger: 0.04,
          duration: 0.5,
          scrollTrigger: {
            trigger: "#summary",
            start: "top 75%",
            once: true
          }
        }
      );
    }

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

        if (morphTarget && targetSelector && typeof MorphSVGPlugin !== "undefined") {
          gsap.to(morphTarget, {
            morphSVG: targetSelector,
            duration: 0.7,
            ease: "power3.inOut"
          });
        }

        if (pillarDesc) {
          gsap.to(pillarDesc, {
            opacity: 0,
            y: 6,
            duration: 0.18,
            onComplete: function () {
              pillarDesc.innerHTML = nextDesc;
              gsap.to(pillarDesc, { opacity: 1, y: 0, duration: 0.3 });
            }
          });
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     7. CAREER TIMELINE (DRAW-SVG + SCROLL PROGRESS + FLIP FILTERING)
     ------------------------------------------------------------------------ */
  function initJourneyTimelineAndFlip() {
    // Global top progress bar + agricultural photography 3D parallax crossfade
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

      gsap.to("#agri-photo-hero", {
        yPercent: -10,
        scale: 1.08,
        opacity: 0.12,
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
        { opacity: 0, yPercent: 6, scale: 1.12 },
        {
          opacity: 0.44,
          yPercent: -6,
          scale: 1.04,
          ease: "none",
          scrollTrigger: {
            trigger: "#journey",
            start: "top bottom",
            end: "bottom top",
            scrub: 0.6
          }
        }
      );

      // Timeline spine draw + glowing beacon sync
      if (typeof DrawSVGPlugin !== "undefined") {
        gsap.fromTo(
          "#timeline-draw",
          { drawSVG: "0%" },
          {
            drawSVG: "100%",
            ease: "none",
            scrollTrigger: {
              trigger: "#journey .timeline-wrapper",
              start: "top 70%",
              end: "bottom 75%",
              scrub: 0.4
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
            start: "top 70%",
            end: "bottom 75%",
            scrub: 0.4
          }
        }
      );

      if (!prefersReduced) {
        gsap.from("#timeline-cards .exp-card", {
          opacity: 0,
          y: 34,
          rotationX: 10,
          duration: 0.75,
          stagger: 0.08,
          ease: "power3.out",
          scrollTrigger: {
            trigger: "#timeline-cards",
            start: "top 82%",
            once: true
          }
        });
      }
    }

    // GSAP Flip Filtering
    const filterBtns = document.querySelectorAll(".filter-btn");
    const expCards = document.querySelectorAll("#timeline-cards .exp-card");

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

        if (state && typeof Flip !== "undefined") {
          Flip.from(state, {
            duration: 0.6,
            ease: "power3.inOut",
            stagger: 0.04,
            onEnter: function (elements) {
              return gsap.fromTo(
                elements,
                { opacity: 0, scale: 0.92 },
                { opacity: 1, scale: 1, duration: 0.45 }
              );
            },
            onLeave: function (elements) {
              return gsap.to(elements, { opacity: 0, scale: 0.92, duration: 0.3 });
            }
          });
        }

        if (typeof ScrollTrigger !== "undefined") {
          setTimeout(function () {
            ScrollTrigger.refresh();
          }, 350);
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     8. TERRITORY CONSTELLATION (DRAWSVG + SCRAMBLETEXT DOSSIER)
     ------------------------------------------------------------------------ */
  function initTerritoryConstellation() {
    if (!prefersReduced && typeof DrawSVGPlugin !== "undefined" && typeof ScrollTrigger !== "undefined") {
      gsap.from(".route-path", {
        drawSVG: "0%",
        duration: 1.2,
        stagger: 0.12,
        ease: "power2.out",
        scrollTrigger: {
          trigger: "#territory",
          start: "top 75%",
          once: true
        }
      });
    }

    const nodes = document.querySelectorAll(".district-node");
    const quickPills = document.querySelectorAll(".dist-pill");
    const dName = document.getElementById("dossier-district");
    const dTenure = document.getElementById("dossier-tenure");
    const dHubs = document.getElementById("dossier-hubs");
    const dCompanies = document.getElementById("dossier-companies");

    function selectDistrict(districtName) {
      let matchedNode = null;
      nodes.forEach(function (n) {
        const isMatch = n.getAttribute("data-district") === districtName;
        n.classList.toggle("is-selected", isMatch);
        if (isMatch) matchedNode = n;
      });

      quickPills.forEach(function (p) {
        p.classList.toggle("is-active", p.getAttribute("data-target") === districtName);
      });

      if (!matchedNode) return;
      const tenure = matchedNode.getAttribute("data-tenure") || "";
      const hubs = matchedNode.getAttribute("data-hubs") || "";
      const companies = matchedNode.getAttribute("data-companies") || "";

      if (typeof ScrambleTextPlugin !== "undefined" && !prefersReduced) {
        gsap.to(dName, {
          scrambleText: { text: districtName, chars: "upperCase", speed: 0.6 },
          duration: 0.55
        });
        gsap.to(dTenure, {
          scrambleText: { text: tenure, chars: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ", speed: 0.7 },
          duration: 0.6
        });
      } else {
        if (dName) dName.textContent = districtName;
        if (dTenure) dTenure.textContent = tenure;
      }

      if (dHubs) dHubs.textContent = hubs;
      if (dCompanies) dCompanies.textContent = companies;

      // Subtle pulse on selected SVG ring
      const ring = matchedNode.querySelector(".node-ring");
      if (ring && !prefersReduced) {
        gsap.fromTo(ring, { scale: 0.85, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.45, ease: "back.out(2)" });
      }
    }

    nodes.forEach(function (node) {
      const name = node.getAttribute("data-district");
      node.addEventListener("click", function () {
        if (name) selectDistrict(name);
      });
      node.addEventListener("keydown", function (e) {
        if ((e.key === "Enter" || e.key === " ") && name) {
          e.preventDefault();
          selectDistrict(name);
        }
      });
    });

    quickPills.forEach(function (pill) {
      pill.addEventListener("click", function () {
        const target = pill.getAttribute("data-target");
        if (target) selectDistrict(target);
      });
    });
  }

  /* ------------------------------------------------------------------------
     9. DRAGGABLE + INERTIA 3D COMPETENCY CARD DECK
     ------------------------------------------------------------------------ */
  function initDraggableDeck() {
    const cards = Array.prototype.slice.call(document.querySelectorAll(".skill-deck-card"));
    const prevBtn = document.getElementById("deck-prev");
    const nextBtn = document.getElementById("deck-next");
    const counterEl = document.getElementById("deck-counter");

    if (!cards.length) return;
    let activeIdx = 0;
    const total = cards.length;
    let draggables = [];

    function layoutDeck() {
      cards.forEach(function (card, idx) {
        const offset = (idx - activeIdx + total) % total;
        const isFront = offset === 0;

        gsap.to(card, {
          x: offset * 14,
          y: offset * 10,
          scale: 1 - offset * 0.045,
          rotation: offset === 0 ? 0 : offset * 2.2,
          opacity: offset > 3 ? 0 : 1 - offset * 0.16,
          zIndex: total - offset,
          duration: 0.55,
          ease: "power3.out"
        });

        card.style.pointerEvents = isFront ? "auto" : "none";
      });

      if (counterEl) {
        counterEl.textContent = "0" + (activeIdx + 1) + " / 0" + total;
      }

      if (draggables.length) {
        draggables.forEach(function (d, i) {
          if ((i - activeIdx + total) % total === 0) d.enable();
          else d.disable();
        });
      }
    }

    if (typeof Draggable !== "undefined") {
      draggables = cards.map(function (card) {
        const instance = Draggable.create(card, {
          type: "x,y",
          inertia: typeof InertiaPlugin !== "undefined",
          onDragEnd: function () {
            if (Math.abs(this.x) > 85 || Math.abs(this.y) > 85) {
              const dirX = this.x >= 0 ? 1 : -1;
              gsap.to(card, {
                x: dirX * 260,
                opacity: 0,
                rotation: dirX * 14,
                duration: 0.25,
                onComplete: function () {
                  activeIdx = (activeIdx + 1) % total;
                  gsap.set(card, { x: 0, y: 0, rotation: 0 });
                  layoutDeck();
                }
              });
            } else {
              gsap.to(card, {
                x: 0,
                y: 0,
                rotation: 0,
                duration: 0.5,
                ease: "elastic.out(1, 0.55)"
              });
            }
          }
        })[0];
        return instance;
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        activeIdx = (activeIdx + 1) % total;
        layoutDeck();
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        activeIdx = (activeIdx - 1 + total) % total;
        layoutDeck();
      });
    }

    layoutDeck();
  }

  /* ------------------------------------------------------------------------
     10. NAVIGATION, SCROLLTO & CLIPBOARD TOAST
     ------------------------------------------------------------------------ */
  function initNavAndUtilities() {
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
        const targetEl = document.querySelector(target);
        if (!targetEl) return;
        e.preventDefault();

        if (mobileDrawer && mobileDrawer.classList.contains("is-open")) {
          mobileDrawer.classList.remove("is-open");
          if (mobileBtn) mobileBtn.setAttribute("aria-expanded", "false");
        }

        if (typeof ScrollToPlugin !== "undefined") {
          gsap.to(window, {
            scrollTo: { y: targetEl, offsetY: 72 },
            duration: 1.0,
            ease: "power3.inOut"
          });
        } else {
          targetEl.scrollIntoView({ behavior: "smooth" });
        }
      });
    });

    // Active nav tracking
    if (typeof ScrollTrigger !== "undefined") {
      const navLinks = document.querySelectorAll(".nav-link");
      ["summary", "journey", "territory", "expertise", "awards"].forEach(function (secId) {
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

    // Copy buttons with toast
    const toast = document.getElementById("toast");
    let toastTween = null;

    function showToast(msg) {
      if (!toast) return;
      toast.textContent = msg;
      if (toastTween) toastTween.kill();
      toastTween = gsap.timeline()
        .to(toast, { opacity: 1, y: 0, duration: 0.3, ease: "power3.out" })
        .to(toast, { opacity: 0, y: 20, duration: 0.3, delay: 1.8, ease: "power2.in" });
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

  /* ------------------------------------------------------------------------
     BOOT
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", function () {
    initBackground3DScene();
    initCursorAndMagnetics();
    initPreloaderAndHero();
    initMonolith3D();
    initTiltCards();
    initSummaryAndMorph();
    initJourneyTimelineAndFlip();
    initTerritoryConstellation();
    initDraggableDeck();
    initNavAndUtilities();
  });
})();
