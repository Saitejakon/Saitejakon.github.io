/**
 * API Client for the public portfolio.
 * When config.api.enabled is false every call rejects immediately and the
 * renderer falls back to the defaults in config.js, so the site works as a
 * plain static page.
 */
import PortfolioConfig from './config.js';

export class PortfolioAPI {
    constructor(config = {}) {
        const api = PortfolioConfig.api || {};
        this.config = {
            enabled: config.enabled ?? api.enabled ?? false,
            baseUrl: config.baseUrl || api.baseUrl || '/api/v1',
            timeout: config.timeout || api.timeout || 10000,
            endpoints: { ...(api.endpoints || {}), ...(config.endpoints || {}) },
            headers: { 'Content-Type': 'application/json', ...config.headers }
        };
        this.cache = new Map();
        this.cacheTimeout = 5 * 60 * 1000;
    }

    ep(name, fallback) { return this.config.endpoints[name] || fallback; }

    async request(endpoint, options = {}) {
        if (!this.config.enabled) throw new Error('API disabled');
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);
        try {
            const response = await fetch(`${this.config.baseUrl}${endpoint}`, {
                headers: this.config.headers,
                signal: controller.signal,
                ...options
            });
            if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            const type = response.headers.get('content-type') || '';
            return type.includes('application/json') ? await response.json() : await response.text();
        } catch (error) {
            if (error.name === 'AbortError') throw new Error('Request timeout');
            throw error;
        } finally {
            clearTimeout(timeoutId);
        }
    }

    async get(endpoint, useCache = true) {
        const key = `GET:${endpoint}`;
        const hit = this.cache.get(key);
        if (useCache && hit && Date.now() - hit.timestamp < this.cacheTimeout) return hit.data;
        const data = await this.request(endpoint, { method: 'GET' });
        if (useCache) this.cache.set(key, { data, timestamp: Date.now() });
        return data;
    }

    post(endpoint, body) { return this.request(endpoint, { method: 'POST', body: JSON.stringify(body) }); }
    put(endpoint, body) { return this.request(endpoint, { method: 'PUT', body: JSON.stringify(body) }); }
    delete(endpoint) { return this.request(endpoint, { method: 'DELETE' }); }

    clearCache(pattern = null) {
        if (!pattern) return this.cache.clear();
        for (const key of this.cache.keys()) if (key.includes(pattern)) this.cache.delete(key);
    }

    getProfile()     { return this.get(this.ep('profile', '/portfolio/profile')); }
    getAbout()       { return this.get(this.ep('about', '/portfolio/about')); }
    getSkills()      { return this.get(this.ep('skills', '/portfolio/skills')); }
    getEducation()   { return this.get(this.ep('education', '/portfolio/education')); }
    getContact()     { return this.get(this.ep('contact', '/portfolio/contact')); }
    getSocialLinks() { return this.get(this.ep('socialLinks', '/portfolio/social-links')); }
    getAppearance()  { return this.get(this.ep('appearance', '/portfolio/appearance')); }
    getProjects(params = {}) {
        const qs = new URLSearchParams(params).toString();
        return this.get(`${this.ep('projects', '/portfolio/projects')}${qs ? `?${qs}` : ''}`);
    }
    getProject(id)   { return this.get(`${this.ep('projects', '/portfolio/projects')}/${id}`); }
    getSections(params = {}) {
        const qs = new URLSearchParams(params).toString();
        return this.get(`${this.ep('sections', '/portfolio/sections')}${qs ? `?${qs}` : ''}`);
    }
    submitContactForm(data) { return this.post('/portfolio/contact/message', data); }
    async getResumeUrl() {
        const data = await this.get(this.ep('resume', '/portfolio/resume'));
        return data.url || data.downloadUrl;
    }
}

export const portfolioAPI = new PortfolioAPI();
window.portfolioAPI = portfolioAPI;
export default portfolioAPI;
