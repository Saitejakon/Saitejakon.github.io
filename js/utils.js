/**
 * Utility Functions for Public Portfolio
 */

const Utils = {
    debounce(f, w, i) { let t; return (...a) => { const l = () => { t=null; if(!i)f.apply(this,a); }; const c=i&&!t; clearTimeout(t); t=setTimeout(l,w); if(c)f.apply(this,a); }; },
    throttle(f, l) { let t; return (...a) => { if(!t){ f.apply(this,a); t=setTimeout(()=>t=null,l); } }; },
    deepClone(o) { if(!o||typeof o!='object')return o; if(o instanceof Date)return new Date(o); if(Array.isArray(o))return o.map(x=>this.deepClone(x)); const r={}; for(const k in o)if(o.hasOwnProperty(k))r[k]=this.deepClone(o[k]); return r; },
    deepMerge(t, s) { const r=this.deepClone(t); for(const k in s)if(s[k]&&typeof s[k]=='object'&&!Array.isArray(s[k]))r[k]=this.deepMerge(r[k]||{},s[k]);else r[k]=s[k]; return r; },
    formatDate(d, o={}) { return new Date(d).toLocaleDateString('en-US', {year:'numeric',month:'long',...o}); },
    getRelativeTime(d) { const ms=Date.now()-new Date(d), s=ms/1e3|0, m=s/60|0, h=m/60|0, d2=h/24|0, mo=d2/30|0, y=mo/12|0; return s<60?'just now':m<60?`${m}m ago`:h<24?`${h}h ago`:d2<30?`${d2}d ago`:mo<12?`${mo}mo ago`:y+'y ago'; },
    genId(p='') { return p+Date.now()+'-'+Math.random().toString(36).slice(2,11); },
    sanitize(h) { const d=document.createElement('div'); d.textContent=h; return d.innerHTML; },
    escape(h) { return Utils.escapeHTML(h); },
    escapeHTML(h) { return String(h ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); },
    createEl(tag, a={}, c=[]) { const e=document.createElement(tag); for(const[k,v] of Object.entries(a)){ if(k=='class')e.className=v; else if(k=='style'&&typeof v=='object')Object.assign(e.style,v); else if(k.startsWith('data-'))e.setAttribute(k,v); else if(k.startsWith('on')&&typeof v=='function')e.addEventListener(k.slice(2).toLowerCase(),v); else e.setAttribute(k,v); } c.forEach(ch=>e.appendChild(typeof ch=='string'?document.createTextNode(ch):ch)); return e; },
    $(s, c=document) { return c.querySelector(s); },
    $$(s, c=document) { return [...c.querySelectorAll(s)]; },
    on(el, ev, fn, o={}) { el.addEventListener(ev,fn,o); return ()=>el.removeEventListener(ev,fn,o); },
    toggleClass(el, c, f) { return el.classList.toggle(c,f); },
    hasClass(el, c) { return el.classList.contains(c); },
    getCSSVar(n, el=document.documentElement) { return getComputedStyle(el).getPropertyValue(n).trim(); },
    setCSSVar(n, v, el=document.documentElement) { el.style.setProperty(n,v); },
    async copy(text) { try{await navigator.clipboard.writeText(text);return true;}catch{const t=document.createElement('textarea');t.value=text;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();const r=document.execCommand('copy');document.body.removeChild(t);return r;} },
    download(blob, name) { const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();document.body.removeChild(a);URL.revokeObjectURL(u); },
    getImgDim(src) { return new Promise((r,j)=>{const i=new Image();i.onload=()=>r({w:i.naturalWidth,h:i.naturalHeight});i.onerror=j;i.src=src;}); },
    lazyLoad(sel='img[data-src]', rm='50px') { const imgs=this.$$(sel); const load=i=>{i.src=i.dataset.src;i.removeAttribute('data-src');}; if(!('IntersectionObserver' in window)){imgs.forEach(load);return;} const obs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){load(e.target);obs.unobserve(e.target);}}),{rootMargin:rm}); imgs.forEach(i=>obs.observe(i)); },
    scrollTo(el, off=0) { if(!el)return; window.scrollTo({top:el.getBoundingClientRect().top+pageYOffset-off,behavior:'smooth'}); },
    inView(el, t=0) { const r=el.getBoundingClientRect(); return r.top<=(innerHeight||document.documentElement.clientHeight)*(1-t)&&r.bottom>=0; },
    fmtNum(n) { return new Intl.NumberFormat().format(n); },
    truncate(t, l=100) { return t.length<=l?t:t.slice(0,l).trim()+'...'; },
    cap(s) { return s[0].toUpperCase()+s.slice(1); },
    titleCase(s) { return s.replace(/\w\S*/g,t=>t[0].toUpperCase()+t.slice(1).toLowerCase()); },

    genColorVars(hex) { const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16); const l=a=>{const nr=Math.min(255,Math.round(r+(255-r)*a)),ng=Math.min(255,Math.round(g+(255-g)*a)),nb=Math.min(255,Math.round(b+(255-b)*a));return `#${nr.toString(16).padStart(2,'0')}${ng.toString(16).padStart(2,'0')}${nb.toString(16).padStart(2,'0')}`;}; const d=a=>{const nr=Math.max(0,Math.round(r*(1-a))),ng=Math.max(0,Math.round(g*(1-a))),nb=Math.max(0,Math.round(b*(1-a)));return `#${nr.toString(16).padStart(2,'0')}${ng.toString(16).padStart(2,'0')}${nb.toString(16).padStart(2,'0')}`;}; return {light:l(.2),lighter:l(.4),dark:d(.2),darker:d(.4)}; },
    hexToRgb(hex) { const m=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex); return m?{r:parseInt(m[1],16),g:parseInt(m[2],16),b:parseInt(m[3],16)}:null; },
    rgbToHex(r,g,b) { return '#'+[r,g,b].map(x=>{const h=x.toString(16);return h.length==1?'0'+h:h;}).join(''); },
    contrastColor(hex) { const rgb=this.hexToRgb(hex); return rgb?(0.299*rgb.r+0.587*rgb.g+0.114*rgb.b)/255>0.5?'#000':'#fff':'#000'; },
    validEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); },
    validURL(u) { try{new URL(u);return true;}catch{return false;} },
    getURLParams(url=location.href) { const p=new URLSearchParams(new URL(url).search),r={}; for(const[k,v] of p)r[k]=v; return r; },
    setURLParam(k,v) { const u=new URL(location.href);u.searchParams.set(k,v);history.replaceState({},'',u); },
    removeURLParam(k) { const u=new URL(location.href);u.searchParams.delete(k);history.replaceState({},'',u); },
    storage: { get(k,d=null){try{return JSON.parse(localStorage.getItem(k))??d;}catch{return d;}}, set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}}, remove(k){localStorage.removeItem(k);}, clear(){localStorage.clear();} },
    session: { get(k,d=null){try{return JSON.parse(sessionStorage.getItem(k))??d;}catch{return d;}}, set(k,v){try{sessionStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}}, remove(k){sessionStorage.removeItem(k);} }
};

export { Utils };
export default Utils;
