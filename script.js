/* ===========================================================
   Riya Pathak — Portfolio Interactions
   Vanilla JavaScript only (no frameworks or external libraries)
   =========================================================== */
(function () {
    "use strict";

    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------- Safe storage helpers (work on file:// too) ---------- */
    function getStored(key) {
        try { return localStorage.getItem(key); } catch (e) { return null; }
    }
    function setStored(key, value) {
        try { localStorage.setItem(key, value); } catch (e) { /* storage blocked */ }
    }

    /* ---------- Footer year ---------- */
    const yearEl = $("#year");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    /* ---------- Theme toggle ---------- */
    const themeToggle = $("#theme-toggle");
    const savedTheme = getStored("riya-theme");
    if (savedTheme === "light" || savedTheme === "dark") {
        document.documentElement.dataset.theme = savedTheme;
    }
    if (themeToggle) {
        const isLight = () => document.documentElement.dataset.theme !== "dark";
        const updateThemeLabel = () => {
            const label = isLight() ? "Switch to dark theme" : "Switch to light theme";
            themeToggle.setAttribute("aria-label", label);
            themeToggle.title = label;
        };
        updateThemeLabel();
        themeToggle.addEventListener("click", () => {
            const next = isLight() ? "dark" : "light";
            document.documentElement.dataset.theme = next;
            setStored("riya-theme", next);
            updateThemeLabel();
        });
    }

    /* ---------- Sticky header & reading progress ---------- */
    const header = $("#site-header");
    const progress = $("#scroll-progress");

    function onScroll() {
        const y = window.scrollY;
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        if (header) header.classList.toggle("is-scrolled", y > 24);
        if (progress) {
            const pct = scrollable > 0 ? Math.min(100, (y / scrollable) * 100) : 0;
            progress.style.width = pct.toFixed(1) + "%";
        }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    /* ---------- Mobile navigation ---------- */
    const menuToggle = $("#menu-toggle");
    const navLinks = $("#nav-links");

    function closeMenu() {
        if (!menuToggle || !navLinks) return;
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation menu");
        navLinks.classList.remove("is-open");
    }

    if (menuToggle && navLinks) {
        menuToggle.addEventListener("click", () => {
            const willOpen = menuToggle.getAttribute("aria-expanded") !== "true";
            menuToggle.setAttribute("aria-expanded", String(willOpen));
            menuToggle.setAttribute("aria-label", willOpen ? "Close navigation menu" : "Open navigation menu");
            navLinks.classList.toggle("is-open", willOpen);
        });

        $$("a", navLinks).forEach((link) => link.addEventListener("click", closeMenu));

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") closeMenu();
        });

        document.addEventListener("click", (e) => {
            if (navLinks.classList.contains("is-open") &&
                !navLinks.contains(e.target) && !menuToggle.contains(e.target)) {
                closeMenu();
            }
        });

        window.addEventListener("resize", () => {
            if (window.innerWidth > 860) closeMenu();
        });
    }

    /* ---------- Active section highlight ---------- */
    const sections = $$("main section[id]");
    const navAnchors = $$(".nav-link");

    if ("IntersectionObserver" in window && sections.length) {
        const sectionObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const id = "#" + entry.target.id;
                navAnchors.forEach((link) => {
                    link.classList.toggle("is-active", link.getAttribute("href") === id);
                });
            });
        }, { rootMargin: "-35% 0px -55% 0px", threshold: 0 });

        sections.forEach((section) => sectionObserver.observe(section));
    }

    /* ---------- Scroll reveal, skill bars & counters ---------- */
    const reveals = $$(".reveal");
    const skillItems = $$(".skill-item");
    const counters = $$("[data-count]");

    function animateBar(item) {
        const fill = $(".skill-bar span", item);
        const level = Math.max(0, Math.min(100, Number(item.dataset.level) || 0));
        if (fill) fill.style.width = level + "%";
    }

    function animateCounter(el) {
        const target = Number(el.dataset.count) || 0;
        if (prefersReducedMotion) { el.textContent = String(target); return; }
        const duration = 900;
        const start = performance.now();
        function step(now) {
            const progress = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            el.textContent = String(Math.round(target * eased));
            if (progress < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    }

    if ("IntersectionObserver" in window && !prefersReducedMotion) {
        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("is-visible");
                $$(".skill-item", entry.target).forEach(animateBar);
                $$("[data-count]", entry.target).forEach(animateCounter);
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

        reveals.forEach((el) => revealObserver.observe(el));
        // Animate skills even if placed inside a non-reveal container
        skillItems.forEach((item) => {
            if (!item.closest(".reveal")) {
                const obs = new IntersectionObserver((entries, o) => {
                    entries.forEach((entry) => {
                        if (entry.isIntersecting) { animateBar(item); o.disconnect(); }
                    });
                }, { threshold: 0.4 });
                obs.observe(item);
            }
        });
    } else {
        reveals.forEach((el) => el.classList.add("is-visible"));
        skillItems.forEach(animateBar);
    }

    /* ---------- Project category filter ---------- */
    const filterButtons = $$(".filter-btn");
    const projects = $$(".project");
    const emptyState = $("#empty-state");

    filterButtons.forEach((button) => {
        button.addEventListener("click", () => {
            const filter = button.dataset.filter;
            filterButtons.forEach((btn) => {
                const active = btn === button;
                btn.classList.toggle("is-active", active);
                btn.setAttribute("aria-pressed", String(active));
            });

            let visible = 0;
            projects.forEach((project) => {
                const show = filter === "all" || project.dataset.category === filter;
                project.classList.toggle("is-hidden", !show);
                if (show) {
                    // Filtered cards may have missed the scroll-reveal observer while hidden
                    project.classList.add("is-visible");
                    visible++;
                }
            });
            if (emptyState) emptyState.hidden = visible !== 0;
        });
    });

    /* ---------- Project detail modal ---------- */
    const modal = $("#project-modal");
    const modalImage = $("#modal-image");
    const modalTitle = $("#modal-title");
    const modalDesc = $("#modal-description");
    const modalTags = $("#modal-tags");
    const modalCategory = $("#modal-category");
    const modalDemo = $("#modal-demo");
    let lastFocused = null;

    function openModal(project) {
        if (!modal) return;
        lastFocused = document.activeElement;

        const img = $("img", project);
        modalImage.src = img ? img.src : "";
        modalImage.alt = img ? img.alt : "";
        modalTitle.textContent = project.dataset.title || $("h3", project)?.textContent || "Project";
        modalDesc.textContent = project.dataset.description || $("p", project)?.textContent || "";
        modalCategory.textContent = project.dataset.category === "academic" ? "Academic" : "Web & UI";
        modalCategory.dataset.category = project.dataset.category || "web";

        modalTags.innerHTML = "";
        (project.dataset.tags || "").split(",").map((t) => t.trim()).filter(Boolean).forEach((tag) => {
            const span = document.createElement("span");
            span.textContent = tag;
            modalTags.appendChild(span);
        });

        const demoUrl = (project.dataset.demo || "").trim();
        if (demoUrl && modalDemo) {
            modalDemo.href = demoUrl;
            modalDemo.hidden = false;
        } else if (modalDemo) {
            modalDemo.hidden = true;
            modalDemo.removeAttribute("href");
        }

        modal.hidden = false;
        document.body.style.overflow = "hidden";
        $(".modal-close", modal)?.focus();
    }

    function closeModal() {
        if (!modal || modal.hidden) return;
        modal.hidden = true;
        document.body.style.overflow = "";
        if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
    }

    projects.forEach((project) => {
        const trigger = $(".project-btn", project);
        if (trigger) {
            trigger.addEventListener("click", () => openModal(project));
        }
    });

    if (modal) {
        $$("[data-close-modal]", modal).forEach((el) => el.addEventListener("click", closeModal));
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") closeModal();
            if (e.key === "Tab" && !modal.hidden) {
                const focusables = $$("button, a[href]", modal).filter((el) => !el.hidden);
                if (!focusables.length) return;
                const first = focusables[0];
                const last = focusables[focusables.length - 1];
                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
        });
    }

    /* ---------- Resume print / save as PDF ---------- */
    const printBtn = $("#print-resume");
    if (printBtn) {
        printBtn.addEventListener("click", () => window.print());
    }

    /* ---------- Toast helper ---------- */
    const toast = $("#toast");
    let toastTimer;
    function showToast(message) {
        if (!toast) return;
        toast.textContent = message;
        toast.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { toast.hidden = true; }, 5000);
    }

    /* ---------- Contact form validation + mailto ---------- */
    const form = $("#contact-form");
    if (form) {
        const RECIPIENT = "reeyapathak@gmail.com";
        const rules = {
            name: (v) => v.trim().length >= 2 || "Please enter your name (at least 2 characters).",
            email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || "Please enter a valid email address.",
            subject: (v) => v.trim().length >= 3 || "Please enter a short subject.",
            message: (v) => v.trim().length >= 10 || "Please write at least 10 characters."
        };

        function validateField(field) {
            const check = rules[field.name];
            if (!check) return true;
            const result = check(field.value);
            const errorEl = $("#" + field.name + "-error");
            if (errorEl) errorEl.textContent = result === true ? "" : result;
            field.classList.toggle("is-invalid", result !== true);
            field.setAttribute("aria-invalid", String(result !== true));
            return result === true;
        }

        $$("input, textarea", form).forEach((field) => {
            field.addEventListener("blur", () => validateField(field));
            field.addEventListener("input", () => {
                if (field.classList.contains("is-invalid")) validateField(field);
            });
        });

        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const fields = $$("input, textarea", form);
            const valid = fields.map(validateField).every(Boolean);
            if (!valid) {
                const firstInvalid = fields.find((f) => f.classList.contains("is-invalid"));
                firstInvalid?.focus();
                showToast("Please fix the highlighted fields before sending.");
                return;
            }

            const data = {
                name: $("#name").value.trim(),
                email: $("#email").value.trim(),
                subject: $("#subject").value.trim(),
                message: $("#message").value.trim()
            };
            const body = `${data.message}\n\n---\nFrom: ${data.name} (${data.email})`;
            const mailto = `mailto:${RECIPIENT}?subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(body)}`;

            showToast("Opening your email app with the message prefilled...");
            window.location.href = mailto;
        });
    }
})();
