import PortfolioConfig from './config.js?v=portfolio-v2-github-access';
import portfolioAPI from './api.js';

const feed = document.getElementById('blogFeed');
const accountToggle = document.getElementById('accountMenuToggle');
const accountDropdown = document.getElementById('accountDropdown');
const adminLink = document.getElementById('adminPanelLink');
const adminNotice = document.getElementById('adminPanelNotice');
const visitorStorageKey = 'portfolio_blog_visitor_id';

function visitorId() {
    let id = localStorage.getItem(visitorStorageKey);
    if (!id) {
        id = typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : Array.from(crypto.getRandomValues(new Uint8Array(24)), byte => byte.toString(16).padStart(2, '0')).join('');
        localStorage.setItem(visitorStorageKey, id);
    }
    return id;
}

function dateLabel(value) {
    if (!value) return '';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function imageUrl(path) {
    if (/^https?:\/\//i.test(path)) return path;
    if (path.startsWith('/uploads/')) {
        return new URL(path, new URL(PortfolioConfig.api.baseUrl, window.location.href).origin).href;
    }
    return new URL(path, window.location.href).href;
}

function renderComment(comment) {
    const item = makeElement('article', 'blog-comment');
    item.append(makeElement('strong', '', comment.author_name || 'Visitor'));
    item.append(makeElement('p', '', comment.content || ''));
    return item;
}

function renderPost(post) {
    const card = makeElement('article', 'blog-post');
    card.id = `blog-post-${encodeURIComponent(post.id)}`;
    const header = makeElement('header', 'blog-post-header');
    const avatar = makeElement('div', 'blog-author-avatar');
    const name = post.author_name || 'Portfolio author';
    if (post.author_avatar) {
        const image = document.createElement('img');
        image.src = imageUrl(post.author_avatar);
        image.alt = '';
        image.loading = 'lazy';
        avatar.append(image);
    } else {
        avatar.textContent = name.trim().charAt(0).toUpperCase() || 'P';
    }
    const authorMeta = makeElement('div', 'blog-author-meta');
    authorMeta.append(makeElement('span', 'blog-author-name', name));
    authorMeta.append(makeElement('time', 'blog-post-date', dateLabel(post.published_at || post.created_at)));
    header.append(avatar, authorMeta);
    card.append(header);

    if (post.title) card.append(makeElement('h3', 'blog-post-title', post.title));
    if (post.description) card.append(makeElement('p', 'blog-post-description', post.description));
    if (post.content) card.append(makeElement('div', 'blog-post-content', post.content));

    if (Array.isArray(post.image_urls) && post.image_urls.length) {
        const images = makeElement('div', 'blog-post-images');
        post.image_urls.forEach((url, index) => {
            const image = document.createElement('img');
            image.src = imageUrl(url);
            image.alt = `Post image ${index + 1}`;
            image.loading = 'lazy';
            images.append(image);
        });
        card.append(images);
    }

    if (Array.isArray(post.hashtags) && post.hashtags.length) {
        const tags = makeElement('div', 'blog-hashtags');
        post.hashtags.forEach(tag => tags.append(makeElement('span', 'blog-hashtag', `#${tag}`)));
        card.append(tags);
    }

    const actions = makeElement('div', 'blog-actions');
    const like = makeElement('button', 'blog-action-button', `${post.liked_by_viewer ? 'Liked' : 'Like'} · ${post.like_count || 0}`);
    like.type = 'button';
    like.setAttribute('aria-pressed', String(Boolean(post.liked_by_viewer)));
    like.addEventListener('click', async () => {
        like.disabled = true;
        try {
            await portfolioAPI.request(`/blog/posts/${encodeURIComponent(post.id)}/likes`, {
                method: 'PUT',
                body: JSON.stringify({ visitor_id: visitorId(), liked: !post.liked_by_viewer })
            });
            await loadPosts();
        } catch (error) {
            showPostStatus(card, `Could not update like: ${error.message}`);
        } finally {
            like.disabled = false;
        }
    });

    const commentCount = Array.isArray(post.comments) ? post.comments.length : (post.comment_count || 0);
    const commentsButton = makeElement('button', 'blog-action-button', `Hide comments · ${commentCount}`);
    commentsButton.type = 'button';
    commentsButton.setAttribute('aria-expanded', 'true');
    commentsButton.addEventListener('click', () => {
        const section = card.querySelector('.blog-post-comments');
        if (section) {
            section.hidden = !section.hidden;
            commentsButton.setAttribute('aria-expanded', String(!section.hidden));
            commentsButton.textContent = `${section.hidden ? 'Show' : 'Hide'} comments · ${commentCount}`;
        }
    });

    const share = makeElement('button', 'blog-action-button', 'Share');
    share.type = 'button';
    share.addEventListener('click', async () => {
        const url = `${window.location.origin}${window.location.pathname}#${card.id}`;
        try {
            if (navigator.share) await navigator.share({ title: post.title || 'Portfolio post', url });
            else if (navigator.clipboard) {
                await navigator.clipboard.writeText(url);
                showPostStatus(card, 'Link copied to clipboard.');
            } else {
                showPostStatus(card, 'Sharing is not available in this browser.');
            }
        } catch (error) {
            if (error.name !== 'AbortError') showPostStatus(card, `Could not share this post: ${error.message}`);
        }
    });
    actions.append(like, commentsButton, share);
    card.append(actions);

    const comments = makeElement('section', 'blog-post-comments');
    comments.setAttribute('aria-label', 'Comments');
    const list = makeElement('div', 'blog-comments-list');
    (Array.isArray(post.comments) ? post.comments : []).forEach(comment => list.append(renderComment(comment)));
    comments.append(list);

    const form = makeElement('form', 'blog-comment-form');
    const fields = makeElement('div', 'blog-comment-fields');
    const author = document.createElement('input');
    author.name = 'author_name';
    author.placeholder = 'Your name';
    author.required = true;
    author.minLength = 2;
    author.maxLength = 80;
    author.setAttribute('aria-label', 'Your name');
    const content = document.createElement('textarea');
    content.name = 'content';
    content.placeholder = 'Write a comment...';
    content.required = true;
    content.maxLength = 1200;
    content.setAttribute('aria-label', 'Write a comment');
    fields.append(author, content);
    const submit = makeElement('button', 'blog-comment-submit', 'Comment');
    submit.type = 'submit';
    const status = makeElement('p', 'blog-status');
    status.setAttribute('role', 'status');
    form.append(fields, submit, status);
    form.addEventListener('submit', async event => {
        event.preventDefault();
        submit.disabled = true;
        status.textContent = 'Posting comment...';
        try {
            await portfolioAPI.request(`/blog/posts/${encodeURIComponent(post.id)}/comments`, {
                method: 'POST',
                body: JSON.stringify({ author_name: author.value.trim(), content: content.value.trim() })
            });
            await loadPosts();
        } catch (error) {
            status.textContent = `Could not post comment: ${error.message}`;
        } finally {
            submit.disabled = false;
        }
    });
    comments.append(form);
    card.append(comments);
    return card;
}

function showPostStatus(card, message) {
    let status = card.querySelector('.blog-status');
    if (!status) {
        status = makeElement('p', 'blog-status');
        status.setAttribute('role', 'status');
        card.append(status);
    }
    status.textContent = message;
}

async function loadPosts() {
    if (!feed) return;
    if (!PortfolioConfig.api.enabled) {
        feed.replaceChildren(makeElement('p', 'blog-empty', 'Blog posts will appear here when the portfolio API is connected.'));
        return;
    }

    feed.replaceChildren(makeElement('p', 'blog-empty', 'Loading posts...'));
    try {
        const response = await portfolioAPI.request(`/blog/posts?visitor_id=${encodeURIComponent(visitorId())}`);
        const posts = response && Array.isArray(response.data) ? response.data : [];
        if (!posts.length) {
            feed.replaceChildren(makeElement('p', 'blog-empty', 'No posts yet. Check back soon.'));
            return;
        }
        feed.replaceChildren(...posts.map(renderPost));
        const linkedPost = document.getElementById(window.location.hash.slice(1));
        if (linkedPost && linkedPost.classList.contains('blog-post')) {
            requestAnimationFrame(() => linkedPost.scrollIntoView({ behavior: 'smooth', block: 'start' }));
        }
    } catch (error) {
        console.error('Unable to load public blog posts:', error);
        feed.replaceChildren(makeElement('p', 'blog-empty', `Blog posts could not be loaded: ${error.message}`));
    }
}

function initializeAccountMenu() {
    if (!accountToggle || !accountDropdown || !adminLink) return;
    const panelUrl = PortfolioConfig.adminPanelUrl;
    adminLink.textContent = PortfolioConfig.adminPanelLabel;
    if (panelUrl) {
        adminLink.href = panelUrl;
        adminLink.target = '_blank';
        adminLink.rel = 'noopener noreferrer';
        if (PortfolioConfig.adminPanelNotice) {
            adminNotice.hidden = false;
            adminNotice.textContent = PortfolioConfig.adminPanelNotice;
        }
    } else {
        adminLink.setAttribute('aria-disabled', 'true');
        adminNotice.hidden = false;
        adminNotice.textContent = 'The private admin panel is not configured for this hosted site.';
    }

    const closeMenu = () => {
        accountDropdown.hidden = true;
        accountToggle.setAttribute('aria-expanded', 'false');
    };
    accountToggle.addEventListener('click', () => {
        const isOpen = accountToggle.getAttribute('aria-expanded') === 'true';
        accountDropdown.hidden = isOpen;
        accountToggle.setAttribute('aria-expanded', String(!isOpen));
    });
    adminLink.addEventListener('click', event => {
        if (!panelUrl) {
            event.preventDefault();
            return;
        }
        closeMenu();
    });
    document.addEventListener('click', event => {
        if (!event.target.closest('.account-menu')) closeMenu();
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            closeMenu();
            accountToggle.focus();
        }
    });
}

initializeAccountMenu();
loadPosts();
