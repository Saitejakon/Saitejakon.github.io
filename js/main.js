/**
 * Main Entry Point - Public Portfolio
 * Initializes the portfolio application
 */

import PortfolioConfig from './config.js';
import { portfolioAPI } from './api.js';
import Utils from './utils.js';
import ContentRenderer from './renderer.js?v=portrait-cutout';

class PortfolioApp {
    constructor() {
        this.config = PortfolioConfig;
        this.api = portfolioAPI;
        this.utils = Utils;
        this.renderer = new ContentRenderer(this.api, this.utils);
        this.initialized = false;
    }

    async init() {
        if (this.initialized) return;

        try {
            // Set initial theme
            this.initTheme();

            // Show loading state
            this.showLoading();

            // Render all content
            await this.renderer.renderAll();

            // Hide loading state
            this.hideLoading();

            this.initialized = true;
            console.log('Portfolio initialized successfully');
        } catch (error) {
            console.error('Failed to initialize portfolio:', error);
            this.hideLoading();
            this.renderer.renderFallback();
            window.__portfolioRendered = true;
            window.dispatchEvent(new CustomEvent('portfolio:rendered'));
        }
    }

    initTheme() {
        const savedTheme = this.utils.storage.get('portfolio_theme');
        if (savedTheme) {
            document.documentElement.setAttribute('data-theme', savedTheme);
        } else if (window.matchMedia('(prefers-color-scheme: light)').matches) {
            document.documentElement.setAttribute('data-theme', 'light');
        } else {
            document.documentElement.setAttribute('data-theme', 'dark');
        }
    }

    showLoading() {
        document.body.classList.add('loading');
    }

    hideLoading() {
        document.body.classList.remove('loading');
        document.body.classList.add('loaded');
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', async () => {
    const app = new PortfolioApp();
    await app.init();

    // Make app globally accessible for debugging
    window.portfolioApp = app;
});

// Handle page visibility changes
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        // Refresh data when page becomes visible
        if (window.portfolioApp?.renderer) {
            window.portfolioApp.renderer.applyAppearance();
        }
    }
});


export default PortfolioApp;