// ========================================
// Public Portfolio - Components JS
// ========================================
(function () {
  'use strict';

  // ========================================
  // CONFIG & STATE
  // ========================================
  const CONFIG = {
    apiBase: (window.PortfolioConfig && window.PortfolioConfig.api && window.PortfolioConfig.api.baseUrl) || '/api/v1',
    apiEnabled: !!(window.PortfolioConfig && window.PortfolioConfig.api && window.PortfolioConfig.api.enabled),
    storageKeys: {
      theme: 'portfolio_theme',
      preferences: 'portfolio_preferences'
    },
    breakpoints: { mobile: 768, tablet: 1024 },
    animationDuration: 300,
    easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
    scrollOffset: 80,
    intersectionThreshold: 0.1,
    parallaxSpeed: 0.3
  };

  const State = {
    theme: 'dark',
    mobileMenuOpen: false,
    lastScrollY: 0,
    navHidden: false,
    activeSection: 'home',
    projectFilter: 'all',
    contactForm: { submitting: false },
    animationsInitialized: false,
    dynamicSections: [],
    preferences: {
      reducedMotion: false,
      highContrast: false
    }
  };

  // ========================================
  // UTILITIES
  // ========================================
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const createEl = (tag, attrs = {}, children = []) => {
    const el = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (v === false || v == null) return;
      if (k === 'class') el.className = v;
      else if (k === 'innerHTML') el.innerHTML = v;
      else if (k === 'style') { if (typeof v === 'string') el.style.cssText = v; else Object.assign(el.style, v); }
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else el.setAttribute(k, v);
    });
    [].concat(children).forEach(c => {
      if (c == null || c === false || c === '') return;
      el.append(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return el;
  };

  const storage = {
    get: (k, d = null) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
  };

  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const throttle = (fn, ms) => { let t = false; return (...a) => { if (!t) { fn(...a); t = true; setTimeout(() => t = false, ms); } }; };

  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const prefersHighContrast = () => window.matchMedia('(prefers-contrast: more)').matches;

  // ========================================
  // API CLIENT
  // ========================================
  const API = {
    async request(endpoint, opts = {}) {
      if (!CONFIG.apiEnabled) throw new Error('API disabled');
      const { body, headers, ...rest } = opts;
      const res = await fetch(`${CONFIG.apiBase}${endpoint}`, {
        ...rest,
        headers: { 'Content-Type': 'application/json', ...headers },
        body: body && typeof body !== 'string' ? JSON.stringify(body) : body
      });
      if (!res.ok) throw new Error(`API ${res.status}`);
      const type = res.headers.get('content-type') || '';
      return type.includes('json') ? res.json() : null;
    },
    get: (e) => API.request(e),
    async getSections() {
      try { const d = await API.get('/portfolio/sections'); const payload = d && d.data; return payload && Array.isArray(payload.items) ? payload.items : (Array.isArray(payload) ? payload : []); }
      catch { return []; }
    },
    async submitContact(data) {
      return API.request('/portfolio/contact/message', { method: 'POST', body: data });
    }
  };

  // ========================================
  // TOAST SYSTEM
  // ========================================
  const Toast = {
    container: null,
    init() { this.container = $('#toastContainer') || this.createContainer(); },
    createContainer() {
      const c = createEl('div', { id: 'toastContainer', class: 'toast-container', role: 'region', 'aria-live': 'polite', 'aria-label': 'Notifications' });
      document.body.appendChild(c);
      return c;
    },
    show(msg, type = 'info', title = '') {
      this.init();
      const icons = {
        success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>',
        error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>',
        warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',
        info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>'
      };
      const close = () => { t.classList.remove('show'); t.classList.add('hiding'); setTimeout(() => t.remove(), 250); };
      const t = createEl('div', { class: `toast toast-${type}`, role: 'alert' }, [
        createEl('div', { class: 'toast-icon', innerHTML: icons[type] }),
        createEl('div', { class: 'toast-content' }, [
          title ? createEl('div', { class: 'toast-title' }, title) : null,
          createEl('div', { class: 'toast-message' }, msg)
        ]),
        createEl('button', { class: 'toast-close', type: 'button', 'aria-label': 'Dismiss', onclick: close, innerHTML: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>' })
      ]);
      this.container.appendChild(t);
      requestAnimationFrame(() => t.classList.add('show'));
      setTimeout(close, 5000);
    },
    success: (m, t) => Toast.show(m, 'success', t),
    error: (m, t) => Toast.show(m, 'error', t),
    warning: (m, t) => Toast.show(m, 'warning', t),
    info: (m, t) => Toast.show(m, 'info', t)
  };

  // ========================================
  // DOM CACHING
  // ========================================
  const Elements = {
    navbar: null, navToggle: null, mobileMenu: null, navLinks: [],
    themeToggle: null, sections: [], home: null,
    projectFilters: [], projectCards: [],
    contactForm: null, contactInputs: {}, submitBtn: null,
    animatedElements: [], parallaxElements: [], typeElements: [],
    countElements: [], lazyImages: [],
    socialLinks: [], projectImages: [], skillTags: [],
    resumeBtns: [], copyBtns: [], externalLinks: [],
    dynamicContainer: null, performanceObserver: null
  };

  function cacheElements() {
    Elements.navbar = $('.navbar');
    Elements.navToggle = $('#navbarToggle');
    Elements.mobileMenu = $('#mobileMenu');
    Elements.navLinks = $$('.nav-link[data-section]');
    Elements.themeToggle = $('#themeToggle');
    Elements.sections = $$('section[id]');
    Elements.home = $('#home');
    Elements.projectFilters = $$('.filter-btn[data-filter]');
    Elements.projectCards = $$('.project-card[data-category]');
    Elements.contactForm = $('#contactForm');
    Elements.contactInputs = { name: $('#name'), email: $('#email'), subject: $('#subject'), message: $('#message') };
    Elements.submitBtn = Elements.contactForm?.querySelector('button[type="submit"]');
    Elements.animatedElements = $$('[data-animate]');
    Elements.parallaxElements = $$('[data-parallax]');
    Elements.typeElements = $$('[data-type]');
    Elements.countElements = $$('[data-count]');
    Elements.lazyImages = $$('[data-src]');
    Elements.socialLinks = $$('.social-link');
    Elements.projectImages = $$('.project-image img');
    Elements.skillTags = $$('.skill-category .tag, .tag');
    Elements.resumeBtns = $$('[data-action="download-resume"]');
    Elements.copyBtns = $$('[data-copy]');
    Elements.externalLinks = $$('a[href^="http"]:not([href*="' + location.host + '"])');
    Elements.dynamicContainer = $('#dynamic-sections');
  }

  // ========================================
  // THEME MANAGER
  // ========================================
  const ThemeManager = {
    init() {
      State.theme = storage.get(CONFIG.storageKeys.theme, window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
      this.apply(State.theme);
      this.updateIcons(State.theme);
      Elements.themeToggle?.addEventListener('click', () => this.toggle());
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
        if (!storage.get(CONFIG.storageKeys.theme)) { State.theme = e.matches ? 'dark' : 'light'; this.apply(State.theme); }
      });
    },
    toggle() { State.theme = State.theme === 'dark' ? 'light' : 'dark'; this.apply(State.theme); storage.set(CONFIG.storageKeys.theme, State.theme); Toast.info(`Switched to ${State.theme} mode`); },
    apply(theme) { document.documentElement.setAttribute('data-theme', theme); this.updateIcons(theme); },
    updateIcons() { /* icons are switched by CSS via [data-theme] */ }
  };

  // ========================================
  // MOBILE MENU
  // ========================================
  const MobileMenu = {
    focusableElements: [], lastFocused: null,
    init() {
      Elements.navToggle?.addEventListener('click', () => this.toggle());
      Elements.mobileMenu?.querySelectorAll('.nav-link').forEach(l => l.addEventListener('click', () => this.close()));

      document.addEventListener('keydown', e => { if (e.key === 'Escape' && State.mobileMenuOpen) this.close(); });
      window.addEventListener('resize', () => {
        if (window.innerWidth > 860 && State.mobileMenuOpen) {
          State.mobileMenuOpen = false;
          this.update();
        }
      });
    },
    toggle() { State.mobileMenuOpen ? this.close() : this.open(); },
    open() { if (State.mobileMenuOpen) return; State.mobileMenuOpen = true; this.update(); this.lastFocused = document.activeElement; this.trapFocus(); },
    close() { if (!State.mobileMenuOpen) return; State.mobileMenuOpen = false; this.update(); this.lastFocused?.focus(); },
    update() { Elements.navToggle?.setAttribute('aria-expanded', State.mobileMenuOpen); Elements.navToggle?.setAttribute('aria-label', State.mobileMenuOpen ? 'Close menu' : 'Open menu'); Elements.mobileMenu?.classList.toggle('open', State.mobileMenuOpen); Elements.mobileMenu?.classList.toggle('active', State.mobileMenuOpen); document.body.style.overflow = State.mobileMenuOpen ? 'hidden' : ''; },
    trapFocus() {
      const focusable = Elements.mobileMenu?.querySelectorAll('a, button, input, textarea, select, [tabindex]:not([tabindex="-1"])');
      this.focusableElements = Array.from(focusable || []);
      if (this.focusableElements.length) { this.focusableElements[0].focus(); if (!this._tabBound) { this._tabBound = true; Elements.mobileMenu.addEventListener('keydown', e => this.handleTab(e)); } }
    },
    handleTab(e) {
      if (e.key !== 'Tab') return;
      if (!this.focusableElements.length) return; const first = this.focusableElements[0], last = this.focusableElements[this.focusableElements.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };

  // ========================================
  // SMOOTH SCROLL & SCROLL SPY
  // ========================================
  const ScrollManager = {
    init() {
      $$('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', e => {
          const href = anchor.getAttribute('href');
          if (href === '#') return;
          const target = $(href);
          if (target) { e.preventDefault(); this.scrollTo(target); MobileMenu.close(); }
        });
      });
      this.setupScrollSpy();
      this.setupNavbarScroll();
    },
    scrollTo(target) { const offset = target.getBoundingClientRect().top + window.pageYOffset - CONFIG.scrollOffset; window.scrollTo({ top: offset, behavior: 'smooth' }); },
    setupScrollSpy() {
      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => { if (entry.isIntersecting) { const id = entry.target.id; State.activeSection = id; Elements.navLinks.forEach(link => { const active = link.dataset.section === id; link.classList.toggle('active', active); if (active) link.setAttribute('aria-current', 'section'); else link.removeAttribute('aria-current'); }); } });
      }, { threshold: 0.3, rootMargin: `-${CONFIG.scrollOffset}px 0px -60% 0px` });
      Elements.sections.forEach(s => observer.observe(s));
    },
    setupNavbarScroll() {
      const handleScroll = throttle(() => {
        const y = window.pageYOffset;
        if (State.mobileMenuOpen && y > 20) MobileMenu.close();
        if (y > 100) Elements.navbar?.classList.add('scrolled'); else Elements.navbar?.classList.remove('scrolled');
        if (y > State.lastScrollY && y > 200) { if (!State.navHidden) { Elements.navbar?.classList.add('nav-hidden'); State.navHidden = true; } } else { if (State.navHidden) { Elements.navbar?.classList.remove('nav-hidden'); State.navHidden = false; } }
        State.lastScrollY = y;
      }, 16);
      window.addEventListener('scroll', handleScroll, { passive: true });
    }
  };

  // ========================================
  // PROJECT FILTERS
  // ========================================
  const ProjectFilters = {
    init() {
      Elements.projectFilters.forEach(btn => btn.addEventListener('click', () => this.filter(btn.dataset.filter)));
    },
    filter(category) {
      State.projectFilter = category;
      Elements.projectFilters.forEach(btn => { const active = btn.dataset.filter === category; btn.classList.toggle('active', active); btn.setAttribute('aria-pressed', active); });
      Elements.projectCards.forEach(card => {
        const show = category === 'all' || card.dataset.category === category;
        card.hidden = !show;
        if (show) { card.classList.remove('animate-scale-in'); void card.offsetWidth; card.classList.add('animate-scale-in'); }
      });
    }
  };

  // ========================================
  // CONTACT FORM
  // ========================================
  const ContactForm = {
    validators: {
      name: v => v.trim().length >= 2 || 'Name must be at least 2 characters',
      email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || 'Invalid email address',
      subject: v => v.trim().length >= 3 || 'Subject must be at least 3 characters',
      message: v => v.trim().length >= 10 || 'Message must be at least 10 characters'
    },
    init() { if (!Elements.contactForm) return; Object.entries(Elements.contactInputs).forEach(([name, input]) => { if (input) input.addEventListener('blur', () => this.validateField(name)); if (input) input.addEventListener('input', () => this.clearError(name)); }); Elements.contactForm.addEventListener('submit', e => this.handleSubmit(e)); },
    validateField(name) { const input = Elements.contactInputs[name], errorEl = $(`#${name}-error`) || this.createErrorEl(name), validator = this.validators[name]; if (!input || !validator) return true; const error = validator(input.value); if (error) { input.setAttribute('aria-invalid', 'true'); errorEl.textContent = error; errorEl.style.display = 'block'; return false; } input.setAttribute('aria-invalid', 'false'); errorEl.style.display = 'none'; return true; },
    createErrorEl(name) { const input = Elements.contactInputs[name]; const el = createEl('div', { id: `${name}-error`, class: 'form-error', style: 'display:none' }); input?.parentNode?.appendChild(el); return el; },
    clearError(name) { const input = Elements.contactInputs[name], errorEl = $(`#${name}-error`); if (input) input.setAttribute('aria-invalid', 'false'); if (errorEl) errorEl.style.display = 'none'; },
    async handleSubmit(e) {
      e.preventDefault(); if (State.contactForm.submitting) return;
      let valid = true; Object.keys(this.validators).forEach(name => { if (!this.validateField(name)) valid = false; });
      if (!valid) { Toast.error('Please fix the errors above'); return; }
      State.contactForm.submitting = true;
      const btn = Elements.submitBtn, original = btn.innerHTML;
      btn.disabled = true; btn.innerHTML = '<svg class="spinner" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" fill="none" stroke-dasharray="30 60" stroke-linecap="round"></circle></svg> Sending...';
      try {
        const data = Object.fromEntries(new FormData(Elements.contactForm));
        if (CONFIG.apiEnabled) { await API.submitContact(data); Toast.success('Message sent successfully!'); }
        else {
          const to = (window.PortfolioConfig?.defaults?.contact?.email) || '';
          const body = `${data.message}\n\n— ${data.name} (${data.email})`;
          window.location.href = `mailto:${to}?subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(body)}`;
          Toast.info('Opening your email app to send the message.');
        }
        Elements.contactForm.reset();
      } catch (err) { Toast.error(err.message || 'Failed to send message'); } finally { State.contactForm.submitting = false; btn.disabled = false; btn.innerHTML = original; }
    }
  };

  // ========================================
  // ANIMATIONS
  // ========================================
  const Animations = {
    init() {
      if (prefersReducedMotion()) { $$('[data-animate], [data-parallax], [data-type], [data-count]').forEach(el => { el.classList.add('animated', 'active'); el.style.opacity = 1; el.style.transform = 'none'; if (el.dataset.type) this.typeText(el); if (el.dataset.count) this.animateCount(el); }); State.animationsInitialized = true; return; }
      this.initReveal(); this.initParallax(); this.initTyping(); this.initCounters(); this.initLazyLoad(); State.animationsInitialized = true;
    },
    initReveal() {
      const observer = new IntersectionObserver(entries => { entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('active', 'animated'); observer.unobserve(entry.target); } }); }, { threshold: CONFIG.intersectionThreshold, rootMargin: '0px 0px -50px 0px' });
      Elements.animatedElements.forEach(el => observer.observe(el));
    },
    initParallax() {
      if (!Elements.parallaxElements.length) return;
      const update = throttle(() => { Elements.parallaxElements.forEach(el => { const rect = el.getBoundingClientRect(); const speed = parseFloat(el.dataset.parallax) || CONFIG.parallaxSpeed; const y = (rect.top - window.innerHeight) * speed; el.style.transform = `translateY(${y}px)`; }); }, 16);
      window.addEventListener('scroll', update, { passive: true });
    },
    initTyping() { Elements.typeElements.forEach(el => this.typeText(el)); },
    typeText(el) {
      const text = el.dataset.type || el.textContent, speed = parseInt(el.dataset.typeSpeed) || 50; el.textContent = ''; let i = 0;
      const cursor = createEl('span', { class: 'typing-cursor', 'aria-hidden': 'true' }, '|'); el.appendChild(cursor);
      const type = () => { if (i < text.length) { el.insertBefore(document.createTextNode(text[i++]), cursor); setTimeout(type, speed + Math.random() * 50); } else { cursor.style.animation = 'blink 1s infinite'; } };
      const observer = new IntersectionObserver(entries => { if (entries[0].isIntersecting) { type(); observer.unobserve(el); } }, { threshold: 0.5 }); observer.observe(el);
    },
    initCounters() {
      const observer = new IntersectionObserver(entries => { entries.forEach(entry => { if (entry.isIntersecting) { this.animateCount(entry.target); observer.unobserve(entry.target); } }); }, { threshold: 0.5 });
      Elements.countElements.forEach(el => observer.observe(el));
    },
    animateCount(el) { const target = parseInt(el.dataset.count) || 0, duration = parseInt(el.dataset.duration) || 2000, start = performance.now(); const animate = (now) => { const progress = Math.min((now - start) / duration, 1), eased = 1 - Math.pow(1 - progress, 3); el.textContent = Math.floor(eased * target).toLocaleString(); if (progress < 1) requestAnimationFrame(animate); else el.textContent = target.toLocaleString(); }; requestAnimationFrame(animate); },
    initLazyLoad() {
      if (!('IntersectionObserver' in window)) { Elements.lazyImages.forEach(img => { img.src = img.dataset.src; img.removeAttribute('data-src'); }); return; }
      const observer = new IntersectionObserver((entries, obs) => { entries.forEach(entry => { if (entry.isIntersecting) { const img = entry.target; img.src = img.dataset.src; img.removeAttribute('data-src'); img.classList.add('loaded'); obs.unobserve(img); } }); }, { threshold: 0.1, rootMargin: '50px' });
      Elements.lazyImages.forEach(img => observer.observe(img));
    }
  };

  // ========================================
  // INTERACTIONS
  // ========================================
  const Interactions = {
    init() { this.initSocialHover(); this.initProjectZoom(); this.initSkillTags(); this.initResumeDownload(); this.initCopyButtons(); this.initExternalLinks(); },
    initSocialHover() { Elements.socialLinks.forEach(link => { link.addEventListener('mouseenter', () => { link.style.transform = 'translateY(-4px) scale(1.1)'; }); link.addEventListener('mouseleave', () => { link.style.transform = ''; }); }); },
    initProjectZoom() { Elements.projectCards.forEach(card => { const img = card.querySelector('.project-image img'); if (img) { card.addEventListener('mouseenter', () => { img.style.transform = 'scale(1.08)'; }); card.addEventListener('mouseleave', () => { img.style.transform = ''; }); } }); },
    initSkillTags() { Elements.skillTags.forEach(tag => { tag.addEventListener('click', () => { if (tag.classList.contains('selectable')) { tag.classList.toggle('selected'); tag.setAttribute('aria-pressed', tag.classList.contains('selected')); } }); }); },
    initResumeDownload() { Elements.resumeBtns.forEach(btn => { btn.addEventListener('click', e => { e.preventDefault(); Toast.info('Preparing resume download...'); }); }); },
    initCopyButtons() { Elements.copyBtns.forEach(btn => { btn.addEventListener('click', async () => { const text = btn.dataset.copy; try { await navigator.clipboard.writeText(text); Toast.success('Copied to clipboard!'); btn.classList.add('copied'); setTimeout(() => btn.classList.remove('copied'), 2000); } catch { Toast.error('Failed to copy'); } }); }); },
    initExternalLinks() { Elements.externalLinks.forEach(link => { if (!link.hasAttribute('target')) link.setAttribute('target', '_blank'); if (!link.hasAttribute('rel')) link.setAttribute('rel', 'noopener noreferrer'); }); }
  };

  // ========================================
  // DYNAMIC SECTIONS (CMS)
  // ========================================
  const DynamicSections = {
    renderers: {
      text(data) { return createEl('div', { class: 'dynamic-section text-section' }, [ data.title && createEl('h3', { class: 'section-title' }, data.title), createEl('div', { class: 'prose' }, (data.content || '').split(/\n{2,}/).filter(Boolean).map(paragraph => createEl('p', {}, paragraph))) ]); },
      cards(data) { return createEl('div', { class: 'dynamic-section cards-section' }, [ data.title && createEl('h3', { class: 'section-title' }, data.title), createEl('div', { class: 'cards-grid', style: 'display:grid; gap:var(--space-6); grid-template-columns:repeat(auto-fit,minmax(280px,1fr))' }, (data.items || []).map(item => createEl('article', { class: 'card' }, [ item.icon && createEl('div', { class: 'card-icon', innerHTML: item.icon }), item.title && createEl('h4', { class: 'card-title' }, item.title), item.description && createEl('p', { class: 'card-text' }, item.description) ])) ) ]); },
      grid(data) { return createEl('div', { class: 'dynamic-section grid-section' }, [ data.title && createEl('h3', { class: 'section-title' }, data.title), createEl('div', { class: 'dynamic-grid', style: 'display:grid; gap:var(--space-6); grid-template-columns:repeat(auto-fit,minmax(200px,1fr))' }, (data.items || []).map(item => createEl('div', { class: 'grid-item card' }, [ item.image && createEl('img', { src: item.image, alt: item.title, loading: 'lazy' }), item.title && createEl('h4', {}, item.title), item.description && createEl('p', { class: 'text-secondary-color' }, item.description) ])) ) ]); },
      list(data) { return createEl('div', { class: 'dynamic-section list-section' }, [ data.title && createEl('h3', { class: 'section-title' }, data.title), createEl('ul', { class: 'dynamic-list' }, (data.items || []).map(item => createEl('li', { class: 'list-item flex items-center gap-3' }, [ item.icon && createEl('span', { class: 'list-icon', innerHTML: item.icon }), createEl('span', {}, item.text || item.title) ])) ) ]); },
      timeline(data) { return createEl('div', { class: 'dynamic-section timeline-section' }, [ data.title && createEl('h3', { class: 'section-title' }, data.title), createEl('div', { class: 'dynamic-timeline', style: 'position:relative; padding-left:var(--space-8);' }, (data.items || []).map((item, i) => createEl('div', { class: 'timeline-item', style: 'position:relative; margin-bottom:var(--space-8);' }, [ createEl('div', { class: 'timeline-marker', style: 'position:absolute; left:-32px; top:4px; width:16px; height:16px; border-radius:50%; background:var(--color-primary); border:3px solid var(--color-bg);' }), createEl('div', { class: 'timeline-content card' }, [ item.date && createEl('span', { class: 'timeline-date badge badge-primary' }, item.date), item.title && createEl('h4', { class: 'timeline-title' }, item.title), item.description && createEl('p', { class: 'timeline-desc' }, item.description) ])]))) ]); },
      gallery(data) { return createEl('div', { class: 'dynamic-section gallery-section' }, [ data.title && createEl('h3', { class: 'section-title' }, data.title), createEl('div', { class: 'gallery-grid', style: 'display:grid; gap:var(--space-4); grid-template-columns:repeat(auto-fill,minmax(250px,1fr))' }, (data.images || []).map(img => createEl('figure', { class: 'gallery-item' }, [ createEl('img', { src: img.src, alt: img.alt || '', loading: 'lazy', style: 'width:100%; aspect-ratio:4/3; object-fit:cover; border-radius:var(--radius-lg)' }), img.caption && createEl('figcaption', { class: 'text-center text-sm text-secondary-color mt-2' }, img.caption) ])) ) ]); },
      stats(data) { return createEl('div', { class: 'dynamic-section stats-section' }, [ data.title && createEl('h3', { class: 'section-title' }, data.title), createEl('div', { class: 'stats-grid grid-4' }, (data.stats || []).map(s => createEl('div', { class: 'stat-card' }, [ createEl('div', { class: 'stat-icon primary' }, s.icon ? createEl('span', { innerHTML: s.icon }) : ''), createEl('div', { class: 'stat-content' }, [ createEl('div', { class: 'stat-value', 'data-count': s.value }, '0'), createEl('div', { class: 'stat-label' }, s.label) ]) ])) ) ]); },
      links(data) { return createEl('div', { class: 'dynamic-section links-section' }, [ data.title && createEl('h3', { class: 'section-title' }, data.title), createEl('div', { class: 'links-grid', style: 'display:flex; flex-wrap:wrap; gap:var(--space-3)' }, (data.links || []).map(l => createEl('a', { class: 'btn btn-secondary', href: l.url, target: l.external ? '_blank' : '_self', rel: l.external ? 'noopener noreferrer' : '' }, [ l.icon && createEl('span', { innerHTML: l.icon, 'aria-hidden': 'true' }), l.label ])) ) ]); }
    },
    async load() {
      try { const sections = await API.getSections(); State.dynamicSections = sections; this.render(sections); if (State.animationsInitialized) { Animations.initReveal(); Animations.initLazyLoad(); } } catch (e) { console.warn('Failed to load dynamic sections:', e); }
    },
    render(sections) {
      if (!Elements.dynamicContainer) return;
      const fragment = document.createDocumentFragment();
      sections.forEach(s => {
        const blocks = Array.isArray(s.content) ? s.content : [];
        const type = s.type || s.content_type;
        const rendererType = type === 'image' ? 'gallery' : type;
        const items = blocks.map(block => ({
          title: block.title,
          description: block.description,
          text: block.description || block.value,
          date: block.date,
          value: block.value,
          label: block.label || block.title,
          icon: block.icon,
          image: block.image_url,
          src: block.image_url,
          alt: block.title || '',
          caption: block.description,
          url: block.link_url,
          external: /^https?:/i.test(block.link_url || ''),
          link_text: block.link_text
        }));
        const data = s.data || {
          title: s.title,
          content: blocks.map(block => block.description || '').filter(Boolean).join('\n\n') || s.description || '',
          items,
          images: items.filter(item => item.src),
          stats: items,
          links: items.filter(item => item.url).map(item => ({ ...item, label: item.link_text || item.title, url: /^(https?:|mailto:|tel:|\/|#)/i.test(item.url || '') ? item.url : '#' }))
        };
        const renderer = this.renderers[rendererType];
        if (renderer) {
          const el = renderer(data);
          el.dataset.sectionId = s.id;
          fragment.appendChild(el);
        }
      });
      Elements.dynamicContainer.replaceChildren(fragment);
      Appearance.applyToDynamic();
    }
  };

  // ========================================
  // APPEARANCE APPLICATION
  // ========================================
  const Appearance = {
    applyToDynamic() {
      const a = State.appearance || {}, root = document.documentElement;
      const colors = a.colors || {};
      const legacyColors = {
        primary: '#6366f1', secondary: '#0ea5e9', accent: '#f43f5e',
        background: '#020617', surface: '#0f172a', text: '#f8fafc',
        text_secondary: '#94a3b8', border: '#1e293b'
      };
      const mix = (hex, target, amount) => {
        if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return hex;
        const source = [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16));
        const destination = [1, 3, 5].map(index => parseInt(target.slice(index, index + 2), 16));
        return '#' + source.map((value, index) => Math.round(value + (destination[index] - value) * amount).toString(16).padStart(2, '0')).join('');
      };
      const setColor = (name, value) => { if (/^#[0-9a-f]{6}$/i.test(value || '')) root.style.setProperty(name, value); };
      const rgba = (hex, alpha) => /^#[0-9a-f]{6}$/i.test(hex || '')
        ? `rgba(${[1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16)).join(',')}, ${alpha})`
        : null;
      const isCustomized = key => /^#[0-9a-f]{6}$/i.test(colors[key] || '') && colors[key].toLowerCase() !== legacyColors[key];
      if (isCustomized('primary')) {
        setColor('--color-primary', colors.primary);
        setColor('--color-primary-light', mix(colors.primary, '#ffffff', 0.2));
        setColor('--color-primary-dark', mix(colors.primary, '#000000', 0.2));
        if (rgba(colors.primary, 0.15)) root.style.setProperty('--color-primary-alpha', rgba(colors.primary, 0.15));
      }
      if (isCustomized('secondary')) {
        setColor('--color-secondary', colors.secondary);
        setColor('--color-secondary-light', mix(colors.secondary, '#ffffff', 0.2));
        setColor('--color-secondary-dark', mix(colors.secondary, '#000000', 0.2));
      }
      if (isCustomized('accent')) setColor('--color-accent', colors.accent);
      if (isCustomized('background')) {
        setColor('--color-bg-primary', colors.background);
        if (rgba(colors.background, 0.9)) root.style.setProperty('--color-bg-overlay', rgba(colors.background, 0.9));
      }
      if (isCustomized('surface')) {
        setColor('--color-bg-secondary', colors.surface);
        setColor('--color-bg-tertiary', mix(colors.surface, '#ffffff', 0.08));
        setColor('--color-bg-card', colors.surface);
        setColor('--color-bg-card-hover', mix(colors.surface, '#ffffff', 0.12));
        setColor('--color-bg-modal', colors.surface);
      }
      if (isCustomized('text')) setColor('--color-text-primary', colors.text);
      if (isCustomized('text_secondary')) setColor('--color-text-secondary', colors.text_secondary);
      if (isCustomized('border')) {
        setColor('--color-border-primary', colors.border);
        setColor('--color-border-secondary', mix(colors.border, '#ffffff', 0.12));
      }

      const typography = a.typography || {};
      const baseFont = (typography.font_family || '').trim();
      const headingFont = (typography.heading_font_family || '').trim();
      const usesLegacyFont = baseFont.toLowerCase() === 'space grotesk' &&
        (!headingFont || headingFont.toLowerCase() === 'space grotesk');
      if (baseFont && !usesLegacyFont) root.style.setProperty('--font-family-base', `'${baseFont}', sans-serif`);
      const displayFont = headingFont || baseFont;
      if (displayFont && !usesLegacyFont) root.style.setProperty('--font-family-display', `'${displayFont}', sans-serif`);
      if (typography.font_size) root.style.setProperty('--font-size-base', `${typography.font_size}px`);
      const spacing = a.spacing || {};
      if (spacing.section_padding) root.style.setProperty('--section-padding', `${spacing.section_padding}px`);
      if (spacing.container_max_width) root.style.setProperty('--container-max', `${spacing.container_max_width}px`);
      if (a.border_radius != null) {
        root.style.setProperty('--radius-sm', `${Math.round(a.border_radius * 0.5)}px`);
        root.style.setProperty('--radius-md', `${a.border_radius}px`);
        root.style.setProperty('--radius-lg', `${a.border_radius}px`);
        root.style.setProperty('--radius-xl', `${a.border_radius}px`);
        root.style.setProperty('--radius-2xl', `${a.border_radius}px`);
      }
      if (a.theme && !storage.get(CONFIG.storageKeys.theme)) {
        const theme = a.theme === 'system' ? (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : a.theme;
        ThemeManager.apply(theme);
      }
      root.dataset.cardStyle = a.card_style || 'elevated';
      root.dataset.buttonStyle = a.button_style || 'rounded';
    },
    async loadPreferences() {
      try {
        const response = await API.get('/portfolio/appearance');
        const prefs = response && response.data !== undefined ? response.data : response;
        if (prefs) { State.appearance = prefs; this.applyToDynamic(); }
      } catch (error) {
        console.warn('Appearance settings could not be loaded:', error);
      }
    }
  };

  // ========================================
  // PERFORMANCE MONITORING
  // ========================================
  const PerformanceMonitor = {
    init() {
      if (!('PerformanceObserver' in window)) return;
      try {
        new PerformanceObserver(list => { const entries = list.getEntries(), lcp = entries[entries.length - 1]; console.log('LCP:', lcp.startTime.toFixed(2) + 'ms'); this.sendMetric('lcp', lcp.startTime); }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver(list => { list.getEntries().forEach(entry => { console.log('FID:', entry.processingStart - entry.startTime + 'ms'); this.sendMetric('fid', entry.processingStart - entry.startTime); }); }).observe({ type: 'first-input', buffered: true });
        let cls = 0; new PerformanceObserver(list => { list.getEntries().forEach(entry => { if (!entry.hadRecentInput) { cls += entry.value; console.log('CLS:', cls.toFixed(4)); this.sendMetric('cls', cls); } }); }).observe({ type: 'layout-shift', buffered: true });
      } catch (e) { console.warn('Performance monitoring not fully supported'); }
    },
    sendMetric(name, value) { if (CONFIG.apiEnabled && navigator.sendBeacon) navigator.sendBeacon(CONFIG.apiBase + '/analytics/metrics', JSON.stringify({ name, value, url: location.href, ts: Date.now() })); }
  };

  // ========================================
  // ACCESSIBILITY
  // ========================================
  const Accessibility = {
    init() { this.addSkipLink(); this.focusVisible(); if (prefersReducedMotion()) document.documentElement.classList.add('reduce-motion'); if (prefersHighContrast()) document.documentElement.classList.add('high-contrast'); this.announceRegion = createEl('div', { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true', class: 'visually-hidden' }); document.body.appendChild(this.announceRegion); },
    addSkipLink() { document.body.prepend(createEl('a', { href: '#mainContent', class: 'skip-link' }, 'Skip to main content')); },
    focusVisible() { document.addEventListener('keydown', e => { if (e.key === 'Tab') document.body.classList.add('keyboard-nav'); }); document.addEventListener('mousedown', () => { document.body.classList.remove('keyboard-nav'); }); },
    announce(msg) { if (this.announceRegion) this.announceRegion.textContent = msg; }
  };

  // ========================================
  // MAIN INITIALIZATION
  // ========================================
  const App = {
    async init() {
      cacheElements(); Toast.init(); Accessibility.init(); ThemeManager.init(); await Appearance.loadPreferences();
      MobileMenu.init(); ScrollManager.init(); ProjectFilters.init(); ContactForm.init(); Animations.init(); Interactions.init(); DynamicSections.load(); PerformanceMonitor.init();
      this.bindGlobalEvents();
      console.log('Public Portfolio initialized');
    },
    bindGlobalEvents() {
      let emailClickTimer = null;
      let pendingEmailLink = null;
      document.addEventListener('click', event => {
        const link = event.target instanceof Element ? event.target.closest('#contactInfo a[data-copy-email]') : null;
        if (!link) return;
        if (event.detail === 0) return;
        event.preventDefault();

        if (event.detail > 1 && pendingEmailLink === link) {
          clearTimeout(emailClickTimer);
          emailClickTimer = null;
          pendingEmailLink = null;
          this.copyContactEmail(link);
          return;
        }

        clearTimeout(emailClickTimer);
        pendingEmailLink = link;
        emailClickTimer = setTimeout(() => {
          window.location.href = link.href;
          pendingEmailLink = null;
          emailClickTimer = null;
        }, 500);
      });
      window.addEventListener('resize', debounce(() => { if (window.innerWidth > CONFIG.breakpoints.mobile) MobileMenu.close(); }, 250));
      const observer = new IntersectionObserver(entries => { entries.forEach(entry => { if (entry.isIntersecting) { const id = entry.target.id; Accessibility.announce(`${id.charAt(0).toUpperCase() + id.slice(1)} section`); } }); }, { threshold: 0.5 });
      Elements.sections.forEach(s => observer.observe(s));
    },
    async copyContactEmail(link) {
      const email = link.textContent.trim();
      let copied = false;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(email);
          copied = true;
        } catch (error) {
          console.warn('Clipboard API failed; trying the compatibility copy method.', error);
        }
      }

      if (!copied) {
        const input = document.createElement('textarea');
        input.value = email;
        input.setAttribute('readonly', '');
        input.style.cssText = 'position:fixed;left:-9999px;top:0';
        try {
          document.body.appendChild(input);
          input.select();
          copied = document.execCommand('copy');
        } catch (error) {
          console.error('Clipboard copy failed.', error);
        } finally {
          input.remove();
        }
      }

      if (copied) Toast.success('Email copied to clipboard');
      else Toast.error('Could not copy email. Please copy it manually.');
    }
  };

  // Start
  // main.js renders the content first and fires `portfolio:rendered`;
  // we start once the DOM is populated (with a safety timeout).
  let started = false;
  const start = () => { if (started) return; started = true; App.init(); };
  if (window.__portfolioRendered) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start(); }
  else window.addEventListener('portfolio:rendered', start, { once: true });
  const boot = () => setTimeout(start, 4000);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.Portfolio = { State, API, Toast, ThemeManager, Animations, DynamicSections, Appearance };
})();
