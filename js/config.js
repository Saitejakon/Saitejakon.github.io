/**
 * Public Portfolio Configuration
 * Centralized configuration for API endpoints, defaults, and settings
 */

const useLocalApi = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const configuredApiBase = window.PORTFOLIO_API_BASE_URL;
const useGitHubAdmin = !window.PORTFOLIO_ADMIN_URL && !useLocalApi && !configuredApiBase;
const apiBaseUrl = (configuredApiBase || (useLocalApi
    ? `${window.location.protocol}//${window.location.hostname}:8000/api/v1`
    : 'http://127.0.0.1:8000/api/v1')).replace(/\/+$/, '');
const adminPanelUrl = window.PORTFOLIO_ADMIN_URL || (useLocalApi
    ? `${window.location.protocol}//${window.location.hostname}:8000/admin/`
    : configuredApiBase
        ? `${new URL(configuredApiBase, window.location.href).origin}/admin/`
        : 'https://github.com/Saitejakon/portfolio-project');

const PortfolioConfig = {
    adminPanelUrl,
    adminPanelLabel: useGitHubAdmin ? 'Manage via GitHub' : 'Admin Panel',
    adminPanelNotice: useGitHubAdmin
        ? 'Sign in to GitHub with access to the private source repository. The CMS dashboard needs a hosted backend.'
        : '',
    // API Configuration
    api: {
        enabled: useLocalApi || Boolean(configuredApiBase),
        baseUrl: apiBaseUrl,
        timeout: 10000,
        endpoints: {
            profile: '/portfolio/profile',
            about: '/portfolio/about',
            skills: '/portfolio/skills',
            projects: '/portfolio/projects',
            education: '/portfolio/education',
            contact: '/portfolio/contact',
            socialLinks: '/portfolio/social-links',
            sections: '/portfolio/sections',
            appearance: '/portfolio/appearance',
            resume: '/portfolio/resume',
            blog: '/blog'
        }
    },

    // Default portfolio data (fallback when API is unavailable)
    defaults: {
        profile: {
            name: 'Konda Sai Teja Goud',
            headline: 'AI & Software Developer',
            tagline: 'Aspiring Developer | ECE Student',
            avatar: 'assets/images/profile-2026-12-20.png',
            resumeUrl: 'assets/resume.pdf'
        },
        about: {
            introduction: 'I\'m a B.Tech Electronics and Communication Engineering student at TKR College of Engineering & Technology, passionate about Artificial Intelligence, Machine Learning, and Software Development. I love building intelligent applications that solve real-world problems.',
            education: {
                degree: 'B.Tech',
                branch: 'Electronics and Communication Engineering (ECE)',
                college: 'TKR College of Engineering & Technology',
                graduationYear: 2027,
                location: 'Hyderabad, Telangana, India'
            },
            careerInterests: [
                'Artificial Intelligence and Machine Learning',
                'Software Development'
            ]
        },
        skills: {
            programming: [
                { name: 'Python', icon: 'python', level: 90 },
                { name: 'Java', icon: 'java', level: 80 },
                { name: 'C', icon: 'c', level: 85 }
            ],
            web: [
                { name: 'HTML', icon: 'html', level: 90 },
                { name: 'CSS', icon: 'css', level: 85 },
                { name: 'JavaScript', icon: 'javascript', level: 80 }
            ],
            tools: [
                { name: 'AI Integration', icon: 'ai', level: 75 },
                { name: 'API Integration', icon: 'api', level: 80 },
                { name: 'Desktop App Development', icon: 'desktop', level: 70 }
            ]
        },
        projects: [
            { id: 'nova-ai', title: 'NOVA AI', description: 'An upcoming AI-powered desktop assistant project built with Python and PySide6. Currently in active development.', techStack: ['Python', 'PySide6', 'OpenAI API'], image: 'assets/projects/nova-ai.svg', githubUrl: '', status: 'development', featured: true, order: 1 },
            { id: 'virtual-tryon', title: 'Virtual Try-On', description: 'A project involving AI integration using the Gemini API for virtual clothing try-on experiences.', techStack: ['Python', 'Gemini API', 'Computer Vision'], image: 'assets/projects/virtual-tryon.svg', githubUrl: '', status: 'completed', featured: true, order: 2 }
        ],
        education: [ { id: 'btech-ece', degree: 'B.Tech in Electronics and Communication Engineering', college: 'TKR College of Engineering & Technology', location: 'Hyderabad, Telangana, India', startYear: 2023, endYear: 2027, current: true } ],
        contact: { email: 'kondastj@gmail.com', location: 'Hyderabad, Telangana, India' },
        socialLinks: [ { platform: 'github', url: 'https://github.com/Saitejakon', label: 'GitHub', icon: 'github' }, { platform: 'linkedin', url: 'https://www.linkedin.com/in/konda-sai-teja-goud-1b441a423/', label: 'LinkedIn', icon: 'linkedin' }, { platform: 'email', url: 'mailto:kondastj@gmail.com', label: 'Email', icon: 'mail' } ],
        appearance: { theme: 'dark', colors: { primary: '#ed2932', secondary: '#f07d6f', accent: '#ff545d', background: '#080809', surface: '#141416', text: '#f5f2f2', textSecondary: '#c3bfc0', border: '#2a292c' } }
    },
    animations: { enabled: true, reducedMotion: false, staggerDelay: 100, durations: { fast: 150, base: 200, slow: 300, slower: 500 } },
    features: { dynamicSections: true, themeToggle: true, contactForm: true, projectFilter: true, smoothScroll: true, lazyLoading: true, toastNotifications: true },
    toast: { defaultDuration: 5000, maxVisible: 5, position: 'bottom-right' },
    validation: { name: { minLength: 2, maxLength: 100 }, email: { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ }, subject: { minLength: 5, maxLength: 200 }, message: { minLength: 10, maxLength: 5000 } },
    breakpoints: { sm: 640, md: 768, lg: 1024, xl: 1280, '2xl': 1536 }
};

window.PortfolioConfig = PortfolioConfig;
export default PortfolioConfig;