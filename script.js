/* ========================================================================
   MOHAMED ABER HASSAN — PORTFOLIO
   JavaScript: Animations, Typing Effect, Toggle, Navigation
   ======================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initTypingEffect();
    initScrollReveal();
    initNavbar();
    initMobileMenu();
    initExpertiseToggle();
    initSmoothScroll();
    initActiveNavTracking();
});

/* ---------- THEME TOGGLE ---------- */
function initThemeToggle() {
    const toggle = document.getElementById('theme-toggle');
    if (!toggle) return;

    // Check saved preference or OS preference
    const saved = localStorage.getItem('theme');
    if (saved) {
        document.documentElement.setAttribute('data-theme', saved);
    } else if (window.matchMedia('(prefers-color-scheme: light)').matches) {
        document.documentElement.setAttribute('data-theme', 'light');
    }

    toggle.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('theme', next);
    });
}

/* ---------- TYPING EFFECT ---------- */
function initTypingEffect() {
    const roles = [
        'QA Engineer',
        'Full-Stack Developer',
        'Software Engineer',
        'Test Automation Engineer',
        'Problem Solver'
    ];

    const roleElement = document.getElementById('role-text');
    if (!roleElement) return;

    let roleIndex = 0;
    let charIndex = 0;
    let isDeleting = false;
    let isPaused = false;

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

    // Start after a short delay
    setTimeout(type, 1000);
}

/* ---------- SCROLL REVEAL (Intersection Observer) ---------- */
function initScrollReveal() {
    const reveals = document.querySelectorAll('.reveal');

    if (!reveals.length) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry, index) => {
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

    let lastScroll = 0;
    let ticking = false;

    function onScroll() {
        const currentScroll = window.scrollY;

        if (currentScroll > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }

        lastScroll = currentScroll;
        ticking = false;
    }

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

    hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('active');
        navMenu.classList.toggle('active');
        document.body.style.overflow = navMenu.classList.contains('active') ? 'hidden' : '';
    });

    // Close menu on link click
    navMenu.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            hamburger.classList.remove('active');
            navMenu.classList.remove('active');
            document.body.style.overflow = '';
        });
    });

    // Close on escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navMenu.classList.contains('active')) {
            hamburger.classList.remove('active');
            navMenu.classList.remove('active');
            document.body.style.overflow = '';
        }
    });
}

/* ---------- EXPERTISE TOGGLE ---------- */
function initExpertiseToggle() {
    const toggleQA = document.getElementById('toggle-qa');
    const toggleDev = document.getElementById('toggle-dev');
    const slider = document.getElementById('toggle-slider');
    const panelQA = document.getElementById('panel-qa');
    const panelDev = document.getElementById('panel-dev');

    if (!toggleQA || !toggleDev || !slider || !panelQA || !panelDev) return;

    function switchMode(mode) {
        if (mode === 'qa') {
            toggleQA.classList.add('active');
            toggleDev.classList.remove('active');
            slider.classList.remove('right');
            panelQA.classList.add('active');
            panelDev.classList.remove('active');
        } else {
            toggleDev.classList.add('active');
            toggleQA.classList.remove('active');
            slider.classList.add('right');
            panelDev.classList.add('active');
            panelQA.classList.remove('active');
        }

        // Re-trigger reveal animations for newly visible items
        const activePanel = mode === 'qa' ? panelQA : panelDev;
        activePanel.querySelectorAll('.expertise-item').forEach((item, index) => {
            item.classList.remove('visible');
            item.classList.add('reveal');
            setTimeout(() => {
                item.classList.add('visible');
            }, index * 100);
        });
    }

    toggleQA.addEventListener('click', () => switchMode('qa'));
    toggleDev.addEventListener('click', () => switchMode('dev'));
}

/* ---------- SMOOTH SCROLL ---------- */
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = anchor.getAttribute('href');
            if (targetId === '#') return;

            const target = document.querySelector(targetId);
            if (target) {
                const offset = 80; // navbar height
                const elementPosition = target.getBoundingClientRect().top + window.scrollY;
                window.scrollTo({
                    top: elementPosition - offset,
                    behavior: 'smooth'
                });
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
        threshold: 0.2,
        rootMargin: '-80px 0px -50% 0px'
    });

    sections.forEach(section => observer.observe(section));
}
