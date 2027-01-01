const form = document.querySelector('#auth');
const msg = document.querySelector('#msg');
let registering = false;

// Size the page from the visible window, so the picture and login box always fit.
function fitPage() {
  const page = document.querySelector('.page');
  const phone = window.innerWidth <= 860;
  document.documentElement.classList.toggle('phone', phone);
  if (phone) {
    page.style.zoom = page.style.width = page.style.height = '';
    return;
  }
  const fit = Math.min(window.innerWidth / 1344, window.innerHeight / 756);
  page.style.zoom = fit;
  page.style.width = window.innerWidth / fit + 'px';
  page.style.height = Math.min(window.innerHeight / fit, 776) + 'px'; // taller would crop the picture
}
window.addEventListener('resize', fitPage);
fitPage();

// Loading screen: visible for a short moment, then fades to the login page.
setTimeout(() => {
  const loader = document.querySelector('#loader');
  loader.classList.add('done');
  setTimeout(() => loader.remove(), 600);
}, 2500);

async function hash(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const loadUsers = () => JSON.parse(localStorage.getItem(USERS) || '{}');
const saveUsers = (users) => localStorage.setItem(USERS, JSON.stringify(users));

// Creates one demo account per role the first time.
const ready = (async () => {
  const users = loadUsers();
  for (const role of ROLES) {
    if (!users[role]) users[role] = { role, password: await hash(role + ':demo1234') };
  }
  saveUsers(users);
})();

function show(text, good) {
  msg.textContent = text;
  msg.className = 'msg ' + (good ? 'good' : 'bad');
}

form.onsubmit = async (e) => {
  e.preventDefault();
  await ready;
  const username = form.elements.username.value.trim().toLowerCase();
  const password = form.elements.password.value;
  const role = form.elements.role.value;
  if (!username || !password) return show('Enter your username and password.');

  const users = loadUsers();
  const secret = await hash(username + ':' + password);
  if (registering) {
    if (password.length < 6) return show('Password needs at least 6 characters.');
    if (password !== form.elements.confirm.value) return show('The two passwords do not match.');
    if (Object.hasOwn(users, username)) return show('That username is already taken.');
    users[username] = { role, password: secret };
    saveUsers(users);
  } else {
    const user = Object.hasOwn(users, username) ? users[username] : null;
    if (!user || user.password !== secret) return show('Wrong username or password.');
    if (user.role !== role) return show(`This account is a ${user.role} account. Choose that role.`);
  }
  localStorage.setItem(SESSION, JSON.stringify({ username, role }));
  location.href = startPage(role);
};

document.querySelector('#switch').onclick = () => {
  registering = !registering;
  document.querySelector('#heading').textContent = registering ? 'Create Your Account' : 'Login to Your Account';
  document.querySelector('#subheading').textContent = registering ? 'Choose your role, a username and a password' : 'Choose your role and sign in to continue';
  document.querySelector('#submit').textContent = registering ? 'Register' : '→ Login';
  document.querySelector('#switchText').textContent = registering ? 'Already registered?' : 'New User?';
  document.querySelector('#switch').textContent = registering ? 'Login Here' : 'Register Here';
  document.querySelector('#forgot').hidden = registering;
  document.querySelector('#confirmField').hidden = !registering;
  form.elements.password.value = '';
  form.elements.confirm.value = '';
  form.elements.password.autocomplete = registering ? 'new-password' : 'current-password';
  show('', true);
};

document.querySelector('#eye').onclick = (e) => {
  const input = form.elements.password;
  input.type = input.type === 'password' ? 'text' : 'password';
  form.elements.confirm.type = input.type; // the eye shows both boxes
  e.currentTarget.setAttribute('aria-label', input.type === 'password' ? 'Show password' : 'Hide password');
};

document.querySelector('#forgot').onclick = () =>
  show('This demo cannot reset passwords. Register a new account.');