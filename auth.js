// Demo login kept in this browser. It is not real security: anyone using this
// computer can read or change localStorage.
const USERS = 'daamdarpan.users';
const SESSION = 'daamdarpan.session';
const ROLES = ['farmer', 'aggregator', 'wholesaler', 'retailer', 'customer'];
const startPage = (role) => role === 'customer' ? 'verify.html' : role + '.html';

function session() {
  try { return JSON.parse(localStorage.getItem(SESSION)); } catch { return null; }
}

function logout() {
  localStorage.removeItem(SESSION);
  location.href = 'index.html';
}

// On every page except the login page: guard it and show the right menu.
(() => {
  const page = location.pathname.split('/').pop().replace('.html', '') || 'index';
  if (page === 'index') return;
  const user = session();
  const open = page === 'trace' || page === 'verify'; // shoppers need no login
  if (!open && !user) return location.replace('index.html');
  if (ROLES.includes(page) && page !== 'customer' && user && user.role !== page && !open) {
    return location.replace(startPage(user.role));
  }

  const nav = document.querySelector('nav');
  if (!nav) return;
  const allowed = ['trace.html', 'verify.html'];
  if (user) allowed.push('home.html', user.role + '.html');
  document.querySelectorAll('nav a, a.tile').forEach((a) => { if (!allowed.includes(a.getAttribute('href'))) a.remove(); });
  const out = document.createElement('a');
  out.href = 'index.html';
  out.textContent = user ? `Log out (${user.username})` : 'Login';
  out.onclick = (e) => { e.preventDefault(); logout(); };
  nav.append(out);
})();

// Loading spinner on every button: show it briefly, then run the button's action.
(() => {
  const style = document.createElement('style');
  style.textContent = `
    .loading { position: relative; cursor: progress; }
    .loading::after { content: ''; display: inline-block; width: 14px; height: 14px; margin-left: 8px; vertical-align: -2px; flex: none;
      border: 2px solid currentColor; border-right-color: transparent; border-radius: 50%; animation: spin .6s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .loading::after { animation-duration: 2s; } }`;
  document.head.append(style);

  document.addEventListener('click', (e) => {
    const button = e.target.closest('button:not(#eye), a.secondary, a.tile, nav a, a.brand');
    if (!button || button.disabled || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (button.dataset.go) return; // second pass: let the action happen
    e.preventDefault();
    e.stopImmediatePropagation();
    if (button.classList.contains('loading')) return;
    button.classList.add('loading');
    setTimeout(() => {
      button.classList.remove('loading');
      button.dataset.go = '1';
      button.click();
      delete button.dataset.go;
    }, 700);
  }, true);
})();