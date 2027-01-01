// Customer page: scan the crate QR (camera or photo) or type the batch ID.
const idFrom = (text) => (String(text).match(/DD-[0-9A-F]{6}/i) || [])[0];

async function verify(id) {
  const box = $('#result');
  box.hidden = false;
  try {
    const b = await api('/api/batches/' + encodeURIComponent(id));
    if (!b.confirmed) throw new Error('This lot is not confirmed by the farmer yet.');
    const farm = b.steps[0];
    const last = b.steps[b.steps.length - 1];
    const alerts = b.steps.reduce((n, s) => n + s.alerts.length, 0);

    const list = el('dl');
    const row = (k, v) => list.append(el('dt', k), el('dd', v));
    row('Product', b.crop);
    row('Grown by', farm.by);
    row('Origin', farm.place);
    row('Grade', b.steps[1]?.grade || 'Not graded yet');
    row('Latest stage', last.stageName);
    row('Farmer got', rupees(farm.pricePerKg) + '/kg');
    row('Price now', rupees(last.pricePerKg) + '/kg');
    row('Alerts', alerts ? String(alerts) : 'None');

    const more = el('a', 'See the full journey');
    more.href = 'trace.html?id=' + b.id;
    box.replaceChildren(
      el('div', b.intact ? '✔ Verified' : '✖ Records were changed', 'badge ' + (b.intact ? 'good' : 'bad')),
      el('p', b.intact ? 'These records are unchanged.' : 'A saved record was changed.'),
      list, more
    );
  } catch (err) {
    box.replaceChildren(el('div', err.message, 'bad'));
  }
}

function found(text) {
  const id = idFrom(text);
  if (!id) return say($('#scanMsg'), 'This is not a DaamDarpan QR code.');
  say($('#scanMsg'), 'Found ' + id.toUpperCase(), true);
  verify(id);
}

$('#camera').onclick = async () => {
  if (!window.Html5Qrcode) return say($('#scanMsg'), 'Scanning needs internet. Type the batch ID instead.');
  const scanner = new Html5Qrcode('reader');
  $('#camera').disabled = true;
  try {
    await scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: 220 }, async (text) => {
      await scanner.stop().catch(() => {});
      $('#camera').disabled = false;
      found(text);
    });
  } catch {
    $('#camera').disabled = false;
    say($('#scanMsg'), 'Camera not available here. Choose a photo of the QR instead.');
  }
};

$('#photo').onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    found(await new Html5Qrcode('reader').scanFile(file, false));
  } catch {
    say($('#scanMsg'), 'No QR code found in that photo.');
  }
};

$('#manual').onsubmit = (e) => {
  e.preventDefault();
  found(e.target.elements.id.value);
};

const fromLink = new URLSearchParams(location.search).get('id');
if (fromLink) verify(fromLink);