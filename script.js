/* ========================================================================
   MOHAMED ABER HASSAN — PORTFOLIO
   JavaScript: Theme, Typing Effect, Reveal, Navigation, Expertise Tabs
   ======================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initTypingEffect();
    initScrollReveal();
    initNavbar();
    initMobileMenu();
    initExpertiseToggle();
    initActiveNavTracking();
});

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- THEME TOGGLE ---------- */
function initThemeToggle() {
    const toggle = document.getElementById('theme-toggle');
    if (!toggle) return;

    // The saved theme is applied by an inline script in <head>; light is the default.
    const root = document.documentElement;

    function updateLabel() {
        const next = root.dataset.theme === 'light' ? 'dark' : 'light';
        toggle.setAttribute('aria-label', `Switch to ${next} theme`);
    }

    updateLabel();

    toggle.addEventListener('click', () => {
        root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
        try { localStorage.setItem('theme', root.dataset.theme); } catch (e) { /* storage unavailable */ }
        updateLabel();
    });
}

/* ---------- TYPING EFFECT ---------- */
function initTypingEffect() {
    const roles = [
        'QA Engineer',
        'Test Automation Engineer',
        'AI & LLM Evaluator',
        'Problem Solver'
    ];

    const roleElement = document.getElementById('role-text');
    // With reduced motion, keep the static first role that is already in the HTML.
    if (!roleElement || prefersReducedMotion) return;

    // The first role is already rendered, so start by deleting it.
    let roleIndex = 0;
    let charIndex = roles[0].length;
    let isDeleting = false;
    let isPaused = true;

    function type() {
        const currentRole = roles[roleIndex];

        if (isPaused) {
            isPaused = false;
            isDeleting = true;
            setTimeout(type, 50);
            return;
        }

        if (!isDeleting) {
            roleElement.textContent = currentRole.substring(0, charIndex + 1);
            charIndex++;

            if (charIndex === currentRole.length) {
                isPaused = true;
                setTimeout(type, 2000); // Pause at end
                return;
            }
            setTimeout(type, 80 + Math.random() * 40); // Typing speed
        } else {
            roleElement.textContent = currentRole.substring(0, charIndex);
            charIndex--;

            if (charIndex === 0) {
                isDeleting = false;
                roleIndex = (roleIndex + 1) % roles.length;
                setTimeout(type, 400); // Pause before next word
                return;
            }
            setTimeout(type, 40); // Deleting speed
        }
    }

    // Start after the first role has been on screen for a moment
    setTimeout(type, 2500);
}

/* ---------- SCROLL REVEAL (Intersection Observer) ---------- */
function initScrollReveal() {
    const reveals = document.querySelectorAll('.reveal');

    if (!reveals.length) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                // Stagger the animation for sibling reveals
                const siblings = entry.target.parentElement?.querySelectorAll('.reveal');
                let staggerIndex = 0;
                if (siblings) {
                    staggerIndex = Array.from(siblings).indexOf(entry.target);
                }

                setTimeout(() => {
                    entry.target.classList.add('visible');
                }, staggerIndex * 100);

                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });

    reveals.forEach(el => observer.observe(el));
}

/* ---------- NAVBAR SCROLL STATE ---------- */
function initNavbar() {
    const navbar = document.getElementById('navbar');
    if (!navbar) return;

    let ticking = false;

    function onScroll() {
        navbar.classList.toggle('scrolled', window.scrollY > 50);
        ticking = false;
    }

    onScroll();

    window.addEventListener('scroll', () => {
        if (!ticking) {
            requestAnimationFrame(onScroll);
            ticking = true;
        }
    }, { passive: true });
}

/* ---------- MOBILE MENU ---------- */
function initMobileMenu() {
    const hamburger = document.getElementById('hamburger');
    const navMenu = document.getElementById('nav-menu');

    if (!hamburger || !navMenu) return;

    function setOpen(open) {
        hamburger.classList.toggle('active', open);
        navMenu.classList.toggle('active', open);
        hamburger.setAttribute('aria-expanded', String(open));
        hamburger.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
        document.body.style.overflow = open ? 'hidden' : '';
    }

    hamburger.addEventListener('click', () => {
        setOpen(!navMenu.classList.contains('active'));
    });

    // Close menu on link click
    navMenu.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => setOpen(false));
    });

    // Close on Escape and return focus to the toggle
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navMenu.classList.contains('active')) {
            setOpen(false);
            hamburger.focus();
        }
    });

    // Reset if the viewport grows past the mobile breakpoint while open
    window.matchMedia('(min-width: 769px)').addEventListener('change', (e) => {
        if (e.matches) setOpen(false);
    });
}

/* ---------- EXPERTISE TOGGLE (accessible tabs) ---------- */
function initExpertiseToggle() {
    const slider = document.getElementById('toggle-slider');
    const tabs = {
        qa: { button: document.getElementById('toggle-qa'), panel: document.getElementById('panel-qa') },
        dev: { button: document.getElementById('toggle-dev'), panel: document.getElementById('panel-dev') }
    };

    if (!slider || Object.values(tabs).some(t => !t.button || !t.panel)) return;

    function switchMode(mode, focus = false) {
        Object.entries(tabs).forEach(([key, { button, panel }]) => {
            const selected = key === mode;
            button.classList.toggle('active', selected);
            button.setAttribute('aria-selected', String(selected));
            button.tabIndex = selected ? 0 : -1;
            panel.classList.toggle('active', selected);
            panel.hidden = !selected;
        });
        slider.classList.toggle('right', mode === 'dev');
        if (focus) tabs[mode].button.focus();

        // Re-trigger reveal animations for newly visible items
        tabs[mode].panel.querySelectorAll('.expertise-item').forEach((item, index) => {
            item.classList.remove('visible');
            item.classList.add('reveal');
            setTimeout(() => item.classList.add('visible'), index * 100);
        });
    }

    Object.entries(tabs).forEach(([mode, { button }]) => {
        button.addEventListener('click', () => switchMode(mode));
        button.addEventListener('keydown', (e) => {
            if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
                e.preventDefault();
                const target = e.key === 'Home' ? 'qa'
                    : e.key === 'End' ? 'dev'
                    : mode === 'qa' ? 'dev' : 'qa';
                switchMode(target, true);
            }
        });
    });
}

/* ---------- ACTIVE NAV LINK TRACKING ---------- */
function initActiveNavTracking() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link[href^="#"]');

    if (!sections.length || !navLinks.length) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const id = entry.target.getAttribute('id');
                navLinks.forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === `#${id}`) {
                        link.classList.add('active');
                    }
                });
            }
        });
    }, {
        // A thin band across the upper middle of the viewport: the section crossing it is the current one.
        threshold: 0,
        rootMargin: '-35% 0px -60% 0px'
    });

    sections.forEach(section => observer.observe(section));
}
