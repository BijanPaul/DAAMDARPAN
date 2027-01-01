// Used by the aggregator, wholesaler and retailer pages.
const forms = [...document.querySelectorAll('form.hand')];
const role = location.pathname.split('/').pop().replace('.html', '');

async function refresh() {
  let list;
  list = await api('/api/batches');

  // Each form offers only the batches that are ready for its stage.
  forms.forEach((form) => {
    const select = form.elements.id;
    const chosen = select.value;
    const ready = list.filter((b) => b.stages === Number(form.dataset.stage));
    select.replaceChildren(
      new Option(ready.length ? 'Choose a batch' : 'No batch waiting', ''),
      ...ready.map((b) => new Option(`${b.id} · ${b.crop} · ${b.weightKg} kg`, b.id))
    );
    if (ready.some((b) => b.id === chosen)) select.value = chosen;
  });

  const at = (n) => list.filter((b) => b.stages === n);
  const first = Number(forms[0].dataset.stage);
  stat('waiting', at(first).length);
  stat('ready', at(2).length);
  stat('kg', at(first).reduce((n, b) => n + b.weightKg, 0).toFixed(0));
  stat('done', at(5).length);
  stat('alerts', list.reduce((n, b) => n + b.alerts, 0));

  const middle = { aggregator: (b) => b.grade || '–', wholesaler: (b) => b.seal || '–', retailer: (b) => b.farmer }[role];
  fillRows(list.filter((b) => b.stages), [(b) => b.crop, middle, (b) => b.weightKg + ' kg', (b) => rupees(b.pricePerKg), stageText, status]);
}

// Shrink the photo so it stays small enough to store and to queue offline.
async function shrink(file) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 480 / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = img.width * scale;
  canvas.height = img.height * scale;
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.6);
}

forms.forEach((form) => {
  form.onsubmit = async (e) => {
    e.preventDefault();
    const msg = form.parentElement.querySelector('.msg');
    const button = form.querySelector('button');
    button.disabled = true;
    try {
      const { id, photo, ...body } = Object.fromEntries(new FormData(form));
      body.stage = Number(form.dataset.stage);
      if (photo) body.photo = await shrink(photo);
      const view = await api(`/api/batches/${encodeURIComponent(id)}/handoffs`, body);
      const alerts = view.steps[view.steps.length - 1].alerts;
      say(msg, alerts.length ? 'Recorded with ALERT: ' + alerts.join(', ') : 'Recorded.', !alerts.length);
      form.reset();
      refresh();
    } catch (err) {
      say(msg, err.message);
    } finally {
      button.disabled = false;
    }
  };
});

refresh();