(function () {
  "use strict";
  // Webhook de Make para el formulario general. Pega aquí la URL cuando esté creado.
  const MAKE_WEBHOOK_URL = "https://hook.us2.make.com/fiipp9nm2cbchsotrmki9bb2qu8r3buw";

  document.documentElement.classList.add("js");

  // ---- Reveal on scroll ----
  // Nota: no usamos IntersectionObserver porque los elementos con máscara (clip-path)
  // cuentan como "no visibles" y nunca se activaban. Medimos su caja directamente.
  function initReveal() {
    let els = Array.from(document.querySelectorAll(".reveal"));
    els.forEach((el) => el.style.setProperty("--d", (el.dataset.delay || 0) + "ms"));
    let raf = null;
    const check = () => {
      raf = null;
      const vh = window.innerHeight;
      els = els.filter((el) => {
        const r = el.getBoundingClientRect();
        if (r.top < vh * 0.94 && r.bottom > 0) { el.classList.add("is-visible"); return false; }
        return true;
      });
      if (!els.length) {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    check();
    setTimeout(check, 300);
    setTimeout(() => els.forEach((el) => el.classList.add("is-visible")), 6000);
  }

  // ---- Hero "marea" al hacer scroll ----
  function initHeroTide() {
    const hero = document.getElementById("hero-in");
    const s2 = document.getElementById("s2");
    if (!hero || !s2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = null, last = -1;
    const update = () => {
      raf = null;
      const range = Math.max(1, s2.offsetTop - 48);
      let p = Math.min(1, Math.max(0, window.scrollY / range));
      p = Math.round(p * 200) / 200; // evita micro-cambios
      if (p === last) return;
      last = p;
      if (p === 0) { hero.style.transform = ""; hero.style.opacity = ""; return; }
      hero.style.transform = "translate3d(0," + p * 18 + "vh,0) scale(" + (1 - p * 0.08) + ")";
      hero.style.opacity = String(1 - p * 0.6);
    };
    window.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    window.addEventListener("resize", () => { last = -1; update(); });
    update();
  }

  // ---- Carrusel de servicios ----
  function initCarousel() {
    const viewport = document.getElementById("viewport");
    const track = document.getElementById("track");
    const dotsEl = document.getElementById("dots");
    if (!viewport || !track) return;
    const cards = track.children.length;
    let idx = 0, maxIdx = 0, paused = false, step = 320;

    function measure() {
      const first = track.children[0];
      step = first.getBoundingClientRect().width + 20;
      const total = cards * step - 20;
      maxIdx = Math.max(0, Math.ceil((total - viewport.clientWidth) / step));
      idx = Math.min(idx, maxIdx);
      dotsEl.innerHTML = "";
      for (let i = 0; i <= maxIdx; i++) {
        const b = document.createElement("button");
        b.setAttribute("aria-label", "Ir a la posición " + (i + 1));
        b.addEventListener("click", () => go(i));
        dotsEl.appendChild(b);
      }
      render();
    }
    function render() {
      track.style.transform = "translateX(-" + idx * step + "px)";
      Array.from(dotsEl.children).forEach((d, i) => d.classList.toggle("on", i === idx));
    }
    function go(i) { idx = Math.max(0, Math.min(maxIdx, i)); render(); }
    document.getElementById("prev").addEventListener("click", () => go(idx <= 0 ? maxIdx : idx - 1));
    document.getElementById("next").addEventListener("click", () => go(idx >= maxIdx ? 0 : idx + 1));
    viewport.addEventListener("mouseenter", () => (paused = true));
    viewport.addEventListener("mouseleave", () => (paused = false));
    viewport.addEventListener("touchstart", () => (paused = true), { passive: true });
    // Deslizar con el dedo
    let x0 = null;
    viewport.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    viewport.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1));
      setTimeout(() => (paused = false), 6000);
    });
    window.addEventListener("resize", measure);
    measure();
    let visible = true;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((es) => { visible = es[0].isIntersecting; }, { threshold: 0.2 }).observe(viewport);
    }
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setInterval(() => {
        if (paused || !visible || document.hidden) return;
        go(idx >= maxIdx ? 0 : idx + 1);
      }, 4200);
    }
  }

  // ---- Formulario ----
  function initForm() {
    const form = document.getElementById("contact-form");
    if (!form) return;
    const success = document.getElementById("contact-success");
    const statusEl = document.getElementById("form-status");
    const waFallback = document.getElementById("whatsapp-fallback");
    const btn = document.getElementById("submit-btn");
    const label = btn.querySelector(".btn-label");
    const original = label.textContent;
    const nameF = document.getElementById("field-name");
    const phoneF = document.getElementById("field-phone");
    const emailF = document.getElementById("field-email");
    const bizF = document.getElementById("field-business");
    const consent = document.getElementById("field-consent");
    const needs = new Set();
    let budget = "";

    document.getElementById("need-chips").addEventListener("click", (e) => {
      const c = e.target.closest("[data-need]"); if (!c) return;
      const v = c.dataset.need, NS = "No estoy segura";
      if (needs.has(v)) needs.delete(v);
      else { if (v === NS) needs.clear(); else needs.delete(NS); needs.add(v); }
      document.querySelectorAll("#need-chips .chip").forEach((b) => b.classList.toggle("is-on", needs.has(b.dataset.need)));
    });
    document.getElementById("budget-chips").addEventListener("click", (e) => {
      const c = e.target.closest("[data-budget]"); if (!c) return;
      budget = budget === c.dataset.budget ? "" : c.dataset.budget;
      document.querySelectorAll("#budget-chips .chip").forEach((b) => b.classList.toggle("is-on", b.dataset.budget === budget));
    });

    function setErr(input, errId, msg) {
      const el = document.getElementById(errId);
      if (input) input.classList.toggle("has-error", !!msg);
      el.textContent = msg || "";
    }
    function setStatus(msg, isErr) {
      statusEl.textContent = msg || "";
      statusEl.classList.toggle("is-error", !!isErr);
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      setErr(nameF, "error-name", ""); setErr(phoneF, "error-phone", ""); setErr(bizF, "error-business", ""); setErr(null, "error-needs", ""); setErr(null, "error-budget", ""); setErr(null, "error-consent", ""); setStatus("");
      let ok = true;
      if (!nameF.value.trim()) { setErr(nameF, "error-name", "Cuéntanos tu nombre."); ok = false; }
      if (phoneF.value.replace(/\D/g, "").length < 7) { setErr(phoneF, "error-phone", "Escribe un WhatsApp válido."); ok = false; }
      if (!bizF.value.trim()) { setErr(bizF, "error-business", "Cuéntanos de tu negocio o tu Instagram."); ok = false; }
      if (needs.size === 0) { setErr(null, "error-needs", "Elige al menos un servicio."); ok = false; }
      if (!budget) { setErr(null, "error-budget", "Elige un rango de presupuesto."); ok = false; }
      if (!consent.checked) { setErr(null, "error-consent", "Necesitamos tu aceptación para continuar."); ok = false; }
      if (!ok) return;

      if (!MAKE_WEBHOOK_URL) {
        setStatus("El formulario aún no está activo. Escríbenos por WhatsApp y te atendemos ya.", true);
        waFallback.hidden = false;
        return;
      }
      const payload = {
        name: nameF.value.trim(),
        phone: phoneF.value.trim(),
        email: emailF.value.trim(),
        business: bizF.value.trim(),
        needs: Array.from(needs).join(", "),
        budget: budget,
      };
      btn.disabled = true; label.textContent = "Enviando...";
      try {
        const res = await fetch(MAKE_WEBHOOK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("HTTP " + res.status);
        form.classList.add("is-leaving");
        setTimeout(() => { form.hidden = true; success.hidden = false; }, 350);
      } catch (err) {
        setStatus("No pudimos enviar el formulario. Escríbenos por WhatsApp y te atendemos ya.", true);
        waFallback.hidden = false;
      } finally {
        btn.disabled = false; label.textContent = original;
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => { initReveal(); initHeroTide(); initCarousel(); initForm(); });
})();
