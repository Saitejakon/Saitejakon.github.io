/**
 * Dynamic Content Renderer
 * Fetches data from the API and falls back to PortfolioConfig.defaults when
 * the backend is disabled or unreachable, then builds the page markup.
 */
import PortfolioConfig from './config.js';

const ICONS = {
    github: '<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>',
    linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>',
    mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    tools: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/>',
    monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
    plug: '<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8z"/>',
    terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>'
};

const SKILL_ICON_MAP = {
    python: 'terminal', java: 'code', c: 'code', html: 'globe', css: 'globe', javascript: 'code',
    ai: 'cpu', api: 'plug', desktop: 'monitor', github: 'github'
};

const PLACEHOLDER = /yourusername|example\.com/i;

export default class ContentRenderer {
    constructor(api, utils) {
        this.api = api;
        this.utils = utils;
        this.defaults = PortfolioConfig.defaults || {};
        this.socialCache = null;
    }

    // ---------- helpers ----------
    esc(v) { return this.utils.escapeHTML(v); }
    svg(name, size = 20) {
        return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.link}</svg>`;
    }
    getIconSVG(name) { return ICONS[name] || ICONS.code; }
    getSkillIconSVG(name) { return ICONS[SKILL_ICON_MAP[name] || name] || ICONS.code; }
    setText(sel, text) { const el = this.utils.$(sel); if (el) el.textContent = text; }
    setHTML(sel, html) { const el = this.utils.$(sel); if (el) el.innerHTML = html; }
    isPlaceholder(url) { return !url || PLACEHOLDER.test(url); }
    safeUrl(url) { return /^(https?:|mailto:|tel:|\/|\.|assets\/|#)/i.test(url || '') ? url : '#'; }

    /** API first, defaults second. */
    async load(key, call) {
        try {
            const res = await call();
            const data = res && res.data !== undefined ? res.data : res;
            if (data == null || data === '') throw new Error('empty');
            if (data.items && Array.isArray(data.items)) return data.items;
            return data;
        } catch {
            return this.utils.deepClone(this.defaults[key]);
        }
    }

    initialsAvatar(name = 'Portfolio') {
        const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ed2932"/><stop offset="1" stop-color="#f07d6f"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-family="Arial,sans-serif" font-size="150" font-weight="700" fill="#fff">${initials}</text></svg>`;
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }

    // ---------- orchestration ----------
    async renderAll() {
        try {
            await Promise.all([
                this.renderProfile(), this.renderAbout(), this.renderSkills(), this.renderProjects(),
                this.renderEducation(), this.renderContact(), this.applyAppearance()
            ]);
            this.renderFooter();
        } catch (e) {
            console.error('Render failed:', e);
            this.renderFallback();
        }
        window.__portfolioRendered = true;
        window.dispatchEvent(new CustomEvent('portfolio:rendered'));
    }

    // ---------- sections ----------
    async renderProfile() {
        const p = await this.load('profile', () => this.api.getProfile());
        const name = p.name || 'Portfolio';
        document.title = `${name} | ${p.headline || 'Portfolio'}`;
        this.setHTML('#hero-title .title-line:first-child', `Hi, I'm <span class="highlight">${this.esc(name)}</span>`);
        this.setText('#hero-title .title-line:last-child', p.headline || '');
        this.setText('#heroSubtitle', p.tagline || '');
        const about = this.defaults.about || {};
        this.setText('#heroDescription p', p.bio || (about.introduction ? this.utils.truncate(about.introduction, 220) : ''));

        const img = this.utils.$('#profileImage');
        if (img) {
            const fallback = this.initialsAvatar(name);
            img.onerror = () => { img.onerror = null; img.src = fallback; };
            const avatarUrl = p.avatar || p.avatar_url || fallback;
            const apiOrigin = new URL(PortfolioConfig.api.baseUrl).origin;
            const isLocalUpload = avatarUrl.startsWith(`${apiOrigin}/uploads/`) &&
                !avatarUrl.includes('?') && !avatarUrl.includes('#');
            img.src = isLocalUpload ? `${avatarUrl}?v=portrait-cutout` : avatarUrl;
            img.alt = name;
        }
        const resume = this.utils.$('#resumeBtn');
        if (resume && (p.resumeUrl || p.resume_url)) resume.href = p.resumeUrl || p.resume_url;

        document.querySelectorAll('[data-site-name]').forEach(el => { el.textContent = name; });
        await this.renderSocialLinks();
    }

    async getSocial() {
        if (!this.socialCache) this.socialCache = await this.load('socialLinks', () => this.api.getSocialLinks());
        return this.socialCache;
    }

    async renderSocialLinks() {
        const links = (await this.getSocial()).filter(l => l.url && !(l.platform !== 'email' && this.isPlaceholder(l.url)));
        const html = links.map(l => {
            const ext = /^https?:/i.test(l.url);
            return `<a class="social-link" href="${this.esc(this.safeUrl(l.url))}" aria-label="${this.esc(l.label || l.platform)}" title="${this.esc(l.label || l.platform)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ''}>${this.svg(l.icon || l.platform, 20)}</a>`;
        }).join('');
        ['#heroSocial', '#contactSocial', '#footerSocial'].forEach(sel => this.setHTML(sel, html));
    }

    async renderAbout() {
        const a = await this.load('about', () => this.api.getAbout());
        this.setHTML('#aboutText', this.formatText(a.introduction));
        if (a.education) {
            const education = {
                ...a.education,
                graduationYear: a.education.graduationYear ?? a.education.graduation_year
            };
            this.renderEducationCard(education);
            const short = (a.education.branch || '').replace(/.*\(([^)]+)\).*/, '$1');
            this.setText('#heroBadgeText', [education.degree, short, education.graduationYear ? `Class of ${education.graduationYear}` : ''].filter(Boolean).join(' · '));
        }
        const interests = a.careerInterests || a.career_interests;
        if (interests) this.renderInterests(interests);
        this.renderHighlights(a.highlights);
    }

    formatText(t = '') {
        return String(t).split(/\n{2,}/).filter(Boolean).map(p => `<p>${this.esc(p)}</p>`).join('');
    }

    renderEducationCard(e) {
        this.setHTML('#educationContent', `<div class="education-item"><span class="education-degree">${this.esc(e.degree)}</span><span class="education-college">${this.esc(e.college)}</span><span class="education-college">${this.esc(e.branch)}</span><span class="education-year">Graduating ${this.esc(e.graduationYear)}</span><span class="education-college">${this.esc(e.location)}</span></div>`);
    }

    renderInterests(items) {
        this.setHTML('#interestsContent', items.map(x => `<div class="interest-item"><span class="interest-name">${this.esc(typeof x === 'string' ? x : x.interest || '')}</span></div>`).join(''));
    }

    renderHighlights(h) {
        const c = this.utils.$('#aboutHighlights');
        if (!c) return;
        if (!h || !h.length) { c.hidden = true; return; }
        c.hidden = false;
        c.innerHTML = h.map(x => `<span class="about-highlight">${this.esc(x)}</span>`).join('');
    }

    async renderSkills() {
        const s = await this.load('skills', () => this.api.getSkills());
        const c = this.utils.$('#skillsContainer');
        if (!c) return;
        if (Array.isArray(s.categories)) {
            s.programming = s.categories.find(x => /programming/i.test(x.name))?.skills || s.programming || [];
            s.web = s.categories.find(x => /web/i.test(x.name))?.skills || s.web || [];
            s.tools = s.categories.find(x => /tool|other/i.test(x.name))?.skills || s.tools || [];
        }
        const cats = [
            { k: 'programming', t: 'Programming Languages', i: 'code' },
            { k: 'web', t: 'Web Development', i: 'globe' },
            { k: 'tools', t: 'Tools & Technologies', i: 'tools' }
        ];
        c.innerHTML = cats.filter(cat => (s[cat.k] || []).length).map((cat, idx) => `
            <div class="skill-category" data-animate="fade-up" style="animation-delay:${idx * 100}ms">
                <div class="skill-category-header">
                    <div class="skill-category-icon">${this.svg(cat.i, 20)}</div>
                    <h3 class="skill-category-title">${cat.t}</h3>
                </div>
                <div class="skill-list">${s[cat.k].map(sk => `<span class="skill-item">${sk.icon ? this.svg(this.getSkillKey(sk.icon), 16) : ''}${this.esc(sk.name)}</span>`).join('')}</div>
            </div>`).join('');
    }
    getSkillKey(icon) { return SKILL_ICON_MAP[icon] || icon; }

    async renderProjects() {
        const list = await this.load('projects', () => this.api.getProjects());
        const projects = [...list].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
        const grid = this.utils.$('#projectsGrid');
        if (!grid) return;

        const statusLabel = { development: 'In Development', completed: 'Completed', planning: 'Planning' };
        const cats = [...new Set(projects.map(p => p.category || p.status).filter(Boolean))];
        this.setHTML('#projectsFilter', cats.length > 1
            ? `<button class="filter-btn active" data-filter="all" aria-pressed="true">All</button>` +
              cats.map(c => `<button class="filter-btn" data-filter="${this.esc(c)}" aria-pressed="false">${this.esc(statusLabel[c] || this.utils.cap(c))}</button>`).join('')
            : '');

        grid.innerHTML = projects.map((p, idx) => {
            const cat = p.category || p.status || 'other';
            const links = [
                !this.isPlaceholder(p.githubUrl || p.github_url) && `<a class="project-link" href="${this.esc(this.safeUrl(p.githubUrl || p.github_url))}" target="_blank" rel="noopener noreferrer">${this.svg('github', 16)} Code</a>`,
                !this.isPlaceholder(p.demoUrl || p.demo_url) && `<a class="project-link" href="${this.esc(this.safeUrl(p.demoUrl || p.demo_url))}" target="_blank" rel="noopener noreferrer">${this.svg('external', 16)} Live Demo</a>`
            ].filter(Boolean).join('');
            const initial = this.esc((p.title || '?')[0]);
            return `
            <article class="project-card" data-category="${this.esc(cat)}" data-animate="fade-up" style="animation-delay:${idx * 100}ms">
                <div class="project-image" style="background:linear-gradient(135deg,var(--color-primary),var(--color-secondary));display:flex;align-items:center;justify-content:center;font-size:4rem;font-weight:700;color:#fff">
                    <span aria-hidden="true">${initial}</span>
                    ${(p.image || p.image_url) ? `<img src="${this.esc(p.image || p.image_url)}" alt="${this.esc(p.title)}" loading="lazy" style="position:absolute;inset:0" onerror="this.remove()">` : ''}
                    ${p.status ? `<span class="project-status ${this.esc(p.status)}">${this.esc(statusLabel[p.status] || p.status)}</span>` : ''}
                </div>
                <div class="project-content">
                    <h3 class="project-title">${this.esc(p.title)}</h3>
                    <p class="project-description">${this.esc(p.description)}</p>
                    <div class="project-tech">${(p.techStack || p.tech_stack || []).map(t => `<span class="tag">${this.esc(t)}</span>`).join('')}</div>
                    ${links ? `<div class="project-links">${links}</div>` : ''}
                </div>
            </article>`;
        }).join('');
    }

    async renderEducation() {
        const list = await this.load('education', () => this.api.getEducation());
        const c = this.utils.$('#educationTimeline');
        if (!c) return;
        c.innerHTML = list.map((e, i) => `
            <div class="timeline-item" style="animation-delay:${i * 150}ms">
                <div class="timeline-content">
                    <span class="timeline-year">${this.esc(e.startYear || e.start_year)} – ${e.current ? 'Present' : this.esc(e.endYear || e.end_year || '')}</span>
                    <h3 class="timeline-degree">${this.esc(e.degree)}</h3>
                    <p class="timeline-college">${this.esc(e.college)}</p>
                    ${e.branch ? `<p class="timeline-branch">${this.esc(e.branch)}</p>` : ''}
                    <p class="timeline-location">${this.esc(e.location)}</p>
                </div>
            </div>`).join('');
    }

    async renderContact() {
        const c = await this.load('contact', () => this.api.getContact());
        const rows = [];
        if (c.email) rows.push({ icon: 'mail', title: 'Email', html: `<a href="mailto:${this.esc(c.email)}" data-copy-email title="Double-click to copy email address">${this.esc(c.email)}</a>` });
        if (c.location) rows.push({ icon: 'pin', title: 'Location', html: `<p>${this.esc(c.location)}</p>` });
        if (c.phone) rows.push({ icon: 'link', title: 'Phone', html: `<a href="tel:${this.esc(c.phone)}">${this.esc(c.phone)}</a>` });
        this.setHTML('#contactInfo', rows.map(r => `<div class="contact-method"><div class="contact-icon">${this.svg(r.icon, 22)}</div><div class="contact-details"><h3>${r.title}</h3>${r.html}</div></div>`).join(''));
    }

    renderFooter() {
        this.setText('#year', new Date().getFullYear());
    }

    async applyAppearance() {
        let a = null;
        try { const res = await this.api.getAppearance(); a = res && res.data !== undefined ? res.data : res; } catch { /* use CSS defaults */ }
        const colors = a && a.colors;
        if (!colors) return;
        const root = document.documentElement;
        const legacyColors = { primary: '#6366f1', secondary: '#0ea5e9', accent: '#f43f5e' };
        const map = { primary: '--color-primary', secondary: '--color-secondary', accent: '--color-accent' };
        Object.entries(map).forEach(([key, property]) => {
            if (/^#[0-9a-f]{6}$/i.test(colors[key] || '') && colors[key].toLowerCase() !== legacyColors[key]) {
                root.style.setProperty(property, colors[key]);
            }
        });
    }

    renderFallback() {
        console.warn('Rendering with built-in fallback content');
    }
}
