// Tiny DOM helpers, icons, modals and toasts.

export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k === 'html') el.innerHTML = v; // only used with constant icon markup
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    }
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

// Inline SVG icons (constant markup).
export const ICON = {
  trophy: '<svg viewBox="0 0 24 24"><path d="M7 4h10v4a5 5 0 01-10 0z" fill="#ffd23f"/><path d="M7 5H4v2a3 3 0 003 3M17 5h3v2a3 3 0 01-3 3" stroke="#ffd23f" stroke-width="1.8" fill="none"/><path d="M10.5 13h3v3h-3zM8 17h8v3H8z" fill="#f0a22a"/></svg>',
  gold: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#f5b72d"/><circle cx="12" cy="12" r="7" fill="#ffd45e"/><path d="M12 7v10M9.5 9.5h4a1.5 1.5 0 010 3h-3a1.5 1.5 0 000 3h4" stroke="#b77d12" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
  crystal: '<svg viewBox="0 0 24 24"><path d="M12 2l7 7-7 13L5 9z" fill="#6fd8ff"/><path d="M12 2l7 7H5z" fill="#b6f0ff"/><path d="M12 22L5 9h14z" fill="#2fa8e0" opacity=".55"/></svg>',
  scroll: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="16" rx="2" fill="#f2deb0"/><rect x="3" y="3" width="18" height="4" rx="2" fill="#c99a52"/><rect x="3" y="17" width="18" height="4" rx="2" fill="#c99a52"/><path d="M8 10h8M8 13h6" stroke="#9a7440" stroke-width="1.5"/></svg>',
  mana: '<svg viewBox="0 0 24 24"><path d="M12 2C9 7 6 10 6 14a6 6 0 0012 0c0-4-3-7-6-12z" fill="#59b8ff"/><path d="M10 13a3 3 0 003 4" stroke="#d8f0ff" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>',
  key: '<svg viewBox="0 0 24 24"><circle cx="8" cy="12" r="4.5" fill="none" stroke="#ffd45e" stroke-width="2.5"/><path d="M12 12h9M18 12v3M21 12v2" stroke="#ffd45e" stroke-width="2.5" stroke-linecap="round"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2" fill="#9aa3b5"/><path d="M8 11V8a4 4 0 018 0v3" stroke="#9aa3b5" stroke-width="2.4" fill="none"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M12 8a4 4 0 100 8 4 4 0 000-8zm8.5 4l2-1.5-2-3.5-2.4.8a7 7 0 00-1.7-1L16 4h-4l-.4 2.8a7 7 0 00-1.7 1l-2.4-.8-2 3.5 2 1.5a7 7 0 000 2l-2 1.5 2 3.5 2.4-.8a7 7 0 001.7 1L12 22h4l.4-2.8a7 7 0 001.7-1l2.4.8 2-3.5-2-1.5a7 7 0 000-2z" fill="currentColor" transform="translate(-2 -1)"/></svg>',
  sword: '<svg viewBox="0 0 24 24"><path d="M14 3h7v7L10 21l-3-3z" fill="currentColor" opacity=".9"/><path d="M4 16l4 4M3 21l3-3" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M12 3l8 9h-5v9H9v-9H4z" fill="currentColor"/></svg>',
  card: '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="13" height="17" rx="2" fill="currentColor" opacity=".55" transform="rotate(-10 10 12)"/><rect x="7" y="4" width="13" height="17" rx="2" fill="currentColor"/></svg>',
  wand: '<svg viewBox="0 0 24 24"><path d="M4 20L15 9" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M17 2l1.2 2.8L21 6l-2.8 1.2L17 10l-1.2-2.8L13 6l2.8-1.2z" fill="currentColor"/></svg>',
  cave: '<svg viewBox="0 0 24 24"><path d="M2 21c0-8 4-15 10-15s10 7 10 15z" fill="currentColor" opacity=".9"/><path d="M8 21c0-4 2-7 4-7s4 3 4 7z" fill="#151a2e"/></svg>',
  list: '<svg viewBox="0 0 24 24"><path d="M9 6h12M9 12h12M9 18h12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>',
  shop: '<svg viewBox="0 0 24 24"><path d="M4 8h16l-1.5 12h-13z" fill="currentColor"/><path d="M8 8a4 4 0 018 0" stroke="currentColor" stroke-width="2.2" fill="none"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>',
  merge: '<svg viewBox="0 0 24 24"><circle cx="8" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="16" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z" fill="currentColor"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>',
  chest: '<svg viewBox="0 0 24 24"><rect x="3" y="9" width="18" height="11" rx="2" fill="#c98a3a"/><path d="M3 11a9 5 0 0118 0z" fill="#e0a24a"/><rect x="10" y="11" width="4" height="5" rx="1" fill="#ffd45e"/></svg>',
  portal: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="7" ry="10" fill="none" stroke="currentColor" stroke-width="2.4"/><ellipse cx="12" cy="12" rx="3.5" ry="6" fill="currentColor" opacity=".6"/></svg>',
};

export function icon(name, cls = 'ico') {
  return h('span', { class: cls, html: ICON[name] || '' });
}

export function cost(kind, amount, text) {
  return h('span', { class: 'cost' }, icon(kind), text ?? amount);
}

let modalStack = [];

export function modal({ title, body, buttons = [], dismissable = true, className = '' }) {
  const close = () => {
    overlay.remove();
    modalStack = modalStack.filter((m) => m !== overlay);
  };
  const btns = buttons.map((b) =>
    h(
      'button',
      {
        class: `btn ${b.kind || ''}`,
        disabled: b.disabled,
        onClick: async () => {
          if (b.close !== false) close();
          if (b.onClick) await b.onClick();
        },
      },
      b.icon ? icon(b.icon) : null,
      b.label,
    ),
  );
  const panel = h(
    'div',
    { class: `modal ${className}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title || 'Dialog' },
    title ? h('h2', null, title) : null,
    h('div', { class: 'modal-body' }, body),
    btns.length ? h('div', { class: 'modal-actions' }, btns) : null,
  );
  const overlay = h('div', { class: 'overlay' }, panel);
  if (dismissable) {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });
  }
  document.body.append(overlay);
  modalStack.push(overlay);
  const first = panel.querySelector('button:not([disabled])');
  if (first) first.focus({ preventScroll: true });
  return { close, el: panel };
}

export function closeAllModals() {
  for (const m of modalStack) m.remove();
  modalStack = [];
}

export function toast(msg, kind = '') {
  let host = document.getElementById('toasts');
  if (!host) {
    host = h('div', { id: 'toasts', 'aria-live': 'polite' });
    document.body.append(host);
  }
  const t = h('div', { class: `toast ${kind}` }, msg);
  host.append(t);
  setTimeout(() => t.classList.add('out'), 1800);
  setTimeout(() => t.remove(), 2300);
}

export function progressBar(frac, cls = '') {
  return h('div', { class: `bar ${cls}` }, h('div', { class: 'fill', style: { width: `${Math.max(0, Math.min(1, frac)) * 100}%` } }));
}

export function portraitCanvas(def, draw, cls = 'portrait', opts) {
  const c = h('canvas', { class: cls, 'aria-hidden': 'true' });
  requestAnimationFrame(() => draw(c, def, opts));
  return c;
}
