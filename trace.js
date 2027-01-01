const wanted = new URLSearchParams(location.search).get('id') || '';

function render(batch) {
  $('#status').hidden = false;
  $('#status').replaceChildren(el('h2', `${batch.crop} · Batch ${batch.id}`));
  if (!batch.confirmed) {
    $('#status').append(el('strong', 'Waiting for the farmer to confirm this lot.'));
    return;
  }
  $('#status').append(el('strong', batch.intact
    ? '✔ Records are unchanged'
    : '✖ Warning: a saved record was changed', batch.intact ? 'good' : 'bad'));

  const steps = batch.steps;
  const last = steps[steps.length - 1].pricePerKg;
  $('#status').append(el('div', steps.length === 5
    ? `The farmer received ${Math.round((steps[0].pricePerKg / last) * 100)}% of the ${rupees(last)} shelf price.`
    : `In transit: ${steps.length} of 5 stages recorded.`));

  $('#price').hidden = $('#journey').hidden = false;
  const top = Math.max(...steps.map((s) => s.pricePerKg));
  steps.forEach((s, i) => {
    const added = i ? s.pricePerKg - steps[i - 1].pricePerKg : s.pricePerKg;
    const bar = el('div', '', 'bar');
    bar.style.width = (s.pricePerKg / top) * 100 + '%';
    $('#bars').append(el('div', `${s.stageName}: ${rupees(s.pricePerKg)}/kg (${added >= 0 ? '+' : '−'}${rupees(Math.abs(added))})`), bar);

    const li = el('li');
    li.append(el('strong', `${s.stageName}${s.by ? ' · ' + s.by : ''}`));
    li.append(el('div', `${s.place || ''} · ${s.weightKg} kg · ${s.time ? new Date(s.time).toLocaleString('en-IN') : ''}`));
    if (s.grade) li.append(el('div', 'Grade ' + s.grade));
    if (s.seal) li.append(el('div', 'Seal ' + s.seal));
    if (s.photo && s.photo.startsWith('data:image/jpeg;base64,')) {
      const img = el('img');
      img.src = s.photo;
      img.alt = 'Grade photo';
      li.append(img);
    }
    s.alerts.forEach((a) => li.append(el('div', '⚠ ' + a, 'bad')));
    if (!s.matches) li.append(el('div', '✖ This record was changed after it was saved', 'bad'));
    li.append(el('small', `Block hash ${s.hash.slice(0, 18)}…`));
    $('#steps').append(li);
  });
}

(async () => {
  const list = await api('/api/batches');
  const select = $('#search').elements.id;
  select.replaceChildren(...list.map((b) => new Option(`${b.id} · ${b.crop}`, b.id)));
  const id = wanted || list[0]?.id;
  if (!id) return;
  select.value = id.toUpperCase();
  render(await api('/api/batches/' + encodeURIComponent(id)));
})().catch((err) => {
  $('#status').hidden = false;
  $('#status').replaceChildren(el('strong', err.message, 'bad'));
});

$('#tamper').onclick = () => {
  const id = $('#search').elements.id.value;
  if (tamper(id)) location.href = 'trace.html?id=' + id;
  else alert('Choose a batch that has at least one handoff.');
};

$('#reset').onclick = () => {
  if (!confirm('Delete every batch saved in this browser?')) return;
  resetData();
  location.href = 'trace.html';
};