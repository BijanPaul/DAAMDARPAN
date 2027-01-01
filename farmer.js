// Farmer dashboard. Batch figures are real (from this browser); market prices,
// buyer offers and weather are sample data.
const user = session()?.username || 'farmer';
const name = user.charAt(0).toUpperCase() + user.slice(1);
const OFFERS_KEY = 'daamdarpan.offers.' + user;
let batchId = null;
let tab = 'dashboard';
let lots = [];

const RATES = {
  local: [['🍅 Tomato (Grade A)', 2800, 4.2, 'Nashik Mandi'], ['🧅 Onion (Red)', 3150, 1.8, 'Pimpalgaon'], ['🥔 Potato (Jyoti)', 1650, 0, 'Pune Mandi'], ['🌶️ Green Chilli', 4200, -2.1, 'Nashik Mandi']],
  state: [['🍅 Tomato (Grade A)', 2650, 3.1, 'Maharashtra'], ['🧅 Onion (Red)', 3020, 1.2, 'Maharashtra'], ['🥔 Potato (Jyoti)', 1700, 0.5, 'Maharashtra'], ['🌶️ Green Chilli', 4350, -1.4, 'Maharashtra']],
  nation: [['🍅 Tomato (Grade A)', 2540, 2.4, 'India'], ['🧅 Onion (Red)', 2890, 0.9, 'India'], ['🥔 Potato (Jyoti)', 1580, -0.6, 'India'], ['🌶️ Green Chilli', 4480, 0, 'India']],
};
const OFFERS = [
  { id: 'fresh', buyer: 'FreshMart Aggregators', detail: 'Tomato Grade A · 80 crates @ ₹29.50/kg' },
  { id: 'kisan', buyer: 'Kisan Wholesale Hub', detail: 'Tomato Grade A · 120 crates @ ₹28.00/kg' },
];
const HINDI = {
  dashboard: 'डैशबोर्ड', produce: 'मेरी उपज', rates: 'मंडी भाव', orders: 'खरीदार ऑर्डर', analytics: 'भाव विश्लेषण', weather: 'मौसम और सलाह',
  welcome: 'वापसी पर स्वागत है', sales: 'कुल बिक्री मूल्य', active: 'सक्रिय लिस्टिंग', rate: 'औसत मंडी भाव (टमाटर)', quality: 'गुणवत्ता ग्रेड',
  prices: 'मंडी भाव', tracking: 'मेरी उपज और बैच ट्रैकिंग', offers: 'नए ऑफ़र और सीधे खरीदार', pass: 'डिजिटल पास और QR', advice: 'विशेषज्ञ सलाह',
};

function drawRates(area) {
  $('#rates').replaceChildren(...RATES[area].map(([crop, price, change, market]) => {
    const tr = el('tr');
    const trend = change ? `${change > 0 ? '+' : ''}${change}% ${change > 0 ? '↑' : '↓'}` : 'Stable →';
    tr.append(el('td', crop), el('td', `₹${price.toLocaleString('en-IN')}/Quintal`), el('td', trend, change > 0 ? 'up' : change < 0 ? 'down' : 'flat'), el('td', market));
    return tr;
  }));
  filter();
}

function drawChart() {
  const close = [150, 165, 185, 178, 190, 215, 245, 235, 218, 240, 270, 262, 285, 310, 340];
  const y = (v) => 130 - ((v - 100) / 260) * 120;
  let svg = '<svg viewBox="0 0 300 150" role="img" aria-label="Sample tomato price rising from 150 to 340 rupees over 15 days">';
  for (const v of [100, 150, 200, 250, 300, 350]) {
    svg += `<path d="M30 ${y(v)}H296" stroke="#e8edf3"/><text x="2" y="${y(v) + 3}" font-size="8" fill="#64748b" stroke="none">₹${v}</text>`;
  }
  close.forEach((v, i) => {
    const open = i ? close[i - 1] : 135;
    const x = 38 + i * 18;
    const colour = v >= open ? '#17885f' : '#d64545';
    svg += `<path d="M${x} ${y(Math.max(open, v) + 12)}V${y(Math.min(open, v) - 12)}" stroke="${colour}"/><rect x="${x - 4}" y="${y(Math.max(open, v))}" width="8" height="${Math.max(2, Math.abs(y(v) - y(open)))}" fill="${colour}" stroke="none"/>`;
  });
  svg += `<polyline points="${close.map((v, i) => `${38 + i * 18},${y(v - 30)}`).join(' ')}" stroke="#17b89e" stroke-width="2"/><text x="32" y="146" font-size="8" fill="#64748b" stroke="none">Day 1</text><text x="268" y="146" font-size="8" fill="#64748b" stroke="none">Day 15</text></svg>`;
  $('#chart').innerHTML = svg;
}

const offerState = () => JSON.parse(localStorage.getItem(OFFERS_KEY) || '{}');

function drawOffers() {
  const state = offerState();
  $('#offers').replaceChildren(...OFFERS.map((o) => {
    const box = el('div', '', 'offer');
    const info = el('div');
    info.append(el('strong', o.buyer), el('small', o.detail));
    const actions = el('div', '', 'actions');
    if (state[o.id]) {
      actions.append(el('span', state[o.id], 'good'));
    } else {
      for (const [label, result, cls] of [['Accept Offer', 'Accepted', 'solid'], ['Negotiate', 'Negotiation requested', '']]) {
        const button = el('button', label, cls);
        button.type = 'button';
        button.onclick = () => {
          localStorage.setItem(OFFERS_KEY, JSON.stringify({ ...offerState(), [o.id]: result }));
          drawOffers();
          say($('#offerMsg'), `${result}: ${o.buyer} (demo only, nothing is sent).`, true);
        };
        actions.append(button);
      }
    }
    box.append(info, actions);
    return box;
  }));
  const open = OFFERS.filter((o) => !offerState()[o.id]).length;
  $('#offerCount').textContent = open;
  stat('activeSub', `${open} pending offers`);
  filter();
}

function drawQr(node, id, size) {
  node.replaceChildren();
  if (!window.QRCode) return void (node.textContent = 'QR needs internet.');
  new QRCode(node, { text: new URL('verify.html?id=' + id, location.href).href, width: size, height: size, correctLevel: QRCode.CorrectLevel.M });
}

async function refresh() {
  lots = await api('/api/batches');
  const confirmed = lots.filter((b) => b.stages);
  const latest = lots[0];
  // Sale value uses the farm-gate price, which is stored with each batch.
  let total = 0;
  for (const b of confirmed) {
    const first = (await api('/api/batches/' + b.id)).steps[0];
    total += first.weightKg * first.pricePerKg;
  }
  stat('sales', '₹' + Math.round(total).toLocaleString('en-IN'));
  const active = lots.filter((b) => b.stages < 5);
  stat('active', `${active.length} Batch${active.length === 1 ? '' : 'es'}`);
  stat('rate', '₹28 / kg');
  const grade = lots.find((b) => b.grade)?.grade;
  stat('grade', grade ? grade + ' ★' : '–');
  stat('gradeSub', grade ? 'Latest graded batch' : 'Not graded yet');

  fillRows(lots, [(b) => b.crop, (b) => b.farmer, (b) => b.weightKg + ' kg', (b) => rupees(b.pricePerKg), stageText, status]);

  $('#latest').textContent = latest ? `Batch ${latest.id} (${latest.crop} · ${latest.weightKg} kg)` : 'No batch yet';
  $('#progress').replaceChildren(...STAGE_NAMES.map((_, i) => el('i', '', latest && i < latest.stages ? 'on' : '')));
  $('#stageNote').textContent = !latest ? 'Press “Add New Produce” to create your first lot.'
    : latest.stages ? `${STAGE_NAMES.slice(0, latest.stages).join(' → ')} · ${status(latest)}` : 'Waiting for the confirmation code';
  $('#place').textContent = latest?.village ? '📍 ' + latest.village : '';

  const pass = confirmed[0];
  if (pass) drawQr($('#passQr'), pass.id, 64);
  else $('#passQr').replaceChildren();
  $('#passName').textContent = `Farmer Digital Pass · ${name}`;
  $('#passNote').textContent = pass ? `Scan to verify batch ${pass.id}` : 'Your QR appears after your first confirmed batch.';

  const alerts = lots.filter((b) => b.alerts || !b.intact);
  $('#dot').hidden = !alerts.length;
  $('#notes').replaceChildren(...(alerts.length ? alerts.map((b) => el('p', `${b.id}: ${status(b)}`, 'bad')) : [el('p', 'No alerts on your batches.')]));
  filter();
}

function filter() {
  const q = $('#search').value.trim().toLowerCase();
  document.querySelectorAll('#rates tr, #rows tr, .offer').forEach((row) => { row.hidden = !!q && !row.textContent.toLowerCase().includes(q); });
}

function show(next) {
  tab = next;
  document.querySelectorAll('.tabs button').forEach((b) => b.toggleAttribute('aria-current', b.dataset.tab === tab));
  document.querySelector('.tabs [aria-current]').setAttribute('aria-current', 'page');
  document.querySelectorAll('[data-in]').forEach((s) => { s.hidden = !s.dataset.in.split(' ').includes(tab); });
  // The new-lot form stays closed on the dashboard until asked for.
  if (tab === 'produce') $('#newLot').hidden = false;
  document.querySelector('.narrow').hidden = !document.querySelector('.narrow [data-in]:not([hidden])');
  document.querySelector('.wide').hidden = !document.querySelector('.wide > [data-in]:not([hidden])');
}

$('#farm').onsubmit = async (e) => {
  e.preventDefault();
  try {
    const { id, demoCode } = await api('/api/batches', Object.fromEntries(new FormData(e.target)));
    batchId = id;
    $('#codeNote').textContent = `Lot ${id} created. Demo code: ${demoCode}`;
    $('#confirm').hidden = false;
    $('#label').hidden = true;
    say($('#farmMsg'), '', true);
    refresh();
  } catch (err) { say($('#farmMsg'), err.message); }
};

$('#confirm').onsubmit = async (e) => {
  e.preventDefault();
  try {
    await api(`/api/batches/${batchId}/confirm`, { code: e.target.code.value });
    drawQr($('#qrBox'), batchId, 220);
    $('#qrId').textContent = batchId;
    $('#label').hidden = false;
    $('#confirm').hidden = true;
    e.target.reset();
    say($('#farmMsg'), `${batchId} is saved. Print the QR and fix it to the crate.`, true);
    refresh();
  } catch (err) { say($('#farmMsg'), err.message); }
};

document.querySelectorAll('.tabs button').forEach((b) => { b.onclick = () => show(b.dataset.tab); });
$('#viewOffers').onclick = () => show('orders');
$('#add').onclick = () => { $('#newLot').hidden = false; $('#newLot').scrollIntoView({ behavior: 'smooth' }); };
$('#print').onclick = () => window.print();
$('#search').oninput = filter;
$('#bell').onclick = () => { $('#notes').hidden = !$('#notes').hidden; };
$('#logout').onclick = logout;
document.querySelectorAll('[data-area]').forEach((b) => {
  b.onclick = () => {
    document.querySelectorAll('[data-area]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    drawRates(b.dataset.area);
  };
});
const english = {};
document.querySelectorAll('[data-i18n]').forEach((n) => { english[n.dataset.i18n] = n.textContent; });
$('#lang').onclick = () => {
  const toHindi = document.documentElement.lang !== 'hi';
  document.documentElement.lang = toHindi ? 'hi' : 'en';
  document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = (toHindi ? HINDI : english)[n.dataset.i18n]; });
  $('#lang').textContent = toHindi ? 'English' : 'हिन्दी';
};

$('#userName').textContent = $('#hello').textContent = name;
$('#avatar').textContent = name.charAt(0);
$('#today').textContent = '📅 ' + new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
show('dashboard');
drawRates('local');
drawChart();
drawOffers();
refresh();