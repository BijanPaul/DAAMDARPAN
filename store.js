// All data lives in this browser's localStorage. No server and no database.
// Each record stores the previous record's SHA-256 hash (a simple hash chain,
// like a blockchain), so a later edit to any record is detected.
const KEY = 'daamdarpan.batches';
const STAGES = ['Farm', 'Aggregator', 'Transport', 'Wholesaler', 'Retailer'];
const MARKUP_CAP = [0, 5, 4, 8, 13]; // highest allowed rise in ₹/kg at each stage

const load = () => JSON.parse(localStorage.getItem(KEY) || '{}');

function store(db) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    throw new Error('Browser storage is full. Delete data on the Traceability page.');
  }
}

async function sha256(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function number(value, name) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) throw new Error(`${name} must be more than 0`);
  return n;
}

function text(value, name) {
  const s = String(value ?? '').trim();
  if (!s) throw new Error(`${name} is required`);
  return s.slice(0, 60);
}

async function addBlock(batch, record) {
  const prevHash = batch.records.length ? batch.records[batch.records.length - 1].hash : '0';
  const block = { ...record, prevHash };
  batch.records.push({ ...block, hash: await sha256(block) });
}

async function view(batch) {
  let intact = true;
  let prevHash = '0';
  const steps = [];
  for (const [i, saved] of batch.records.entries()) {
    const { hash, ...block } = saved;
    const matches = block.prevHash === prevHash && (await sha256(block)) === hash;
    if (!matches) intact = false;
    prevHash = hash;

    const before = batch.records[i - 1];
    const alerts = [];
    if (before && before.weightKg - saved.weightKg > before.weightKg * 0.02) alerts.push('Weight gap above 2%');
    if (before && saved.pricePerKg - before.pricePerKg > MARKUP_CAP[i]) alerts.push('Markup above the cap');
    if (i === 3 && saved.seal !== before.seal) alerts.push('Seal number does not match');
    steps.push({ ...saved, stageName: STAGES[i], matches, alerts });
  }
  return { id: batch.id, crop: batch.crop, confirmed: steps.length > 0, intact, steps };
}

function find(db, id) {
  const batch = db[String(id).trim().toUpperCase()];
  if (!batch) throw new Error('Batch not found in this browser');
  return batch;
}

async function createLot(form) {
  const db = load();
  const bytes = crypto.getRandomValues(new Uint8Array(3));
  const id = 'DD-' + [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  const code = String(1000 + (crypto.getRandomValues(new Uint16Array(1))[0] % 9000));
  db[id] = {
    id,
    crop: text(form.crop, 'Crop'),
    code,
    records: [],
    pending: {
      stage: 0,
      by: text(form.farmer, 'Farmer name'),
      place: text(form.village, 'Village'),
      weightKg: number(form.weightKg, 'Weight'),
      pricePerKg: number(form.pricePerKg, 'Price'),
    },
  };
  store(db);
  return { id, demoCode: code };
}

async function confirmLot(id, code) {
  const db = load();
  const batch = find(db, id);
  if (batch.pending) {
    if (String(code).trim() !== batch.code) throw new Error('Wrong code');
    await addBlock(batch, { ...batch.pending, time: new Date().toISOString() });
    delete batch.pending;
    store(db);
  }
  return view(batch);
}

async function handoff(id, body) {
  const db = load();
  const batch = find(db, id);
  const stage = Number(body.stage);
  if (!batch.records.length || stage !== batch.records.length) {
    throw new Error('This batch is not ready for this stage');
  }
  const record = {
    stage,
    by: text(body.by, 'Name'),
    place: text(body.place, 'Place'),
    weightKg: number(body.weightKg, 'Weight'),
    pricePerKg: number(body.pricePerKg, 'Price'),
    time: new Date().toISOString(),
  };
  if (stage === 1) {
    record.grade = text(body.grade, 'Grade');
    record.photo = String(body.photo || '');
    if (!record.photo.startsWith('data:image/jpeg;base64,')) throw new Error('A grade photo is required');
  }
  if (stage === 2 || stage === 3) record.seal = text(body.seal, 'Seal number');
  await addBlock(batch, record);
  store(db);
  return view(batch);
}

async function listLots() {
  const list = [];
  for (const batch of Object.values(load()).reverse()) {
    const v = await view(batch);
    const first = v.steps[0] || batch.pending;
    const last = v.steps[v.steps.length - 1] || batch.pending;
    list.push({
      id: v.id, crop: v.crop, stages: v.steps.length, intact: v.intact,
      farmer: first.by, village: first.place,
      weightKg: last.weightKg, pricePerKg: last.pricePerKg,
      grade: v.steps[1]?.grade || '', seal: v.steps[2]?.seal || '',
      alerts: v.steps.reduce((n, s) => n + s.alerts.length, 0),
    });
  }
  return list;
}

// The pages call api() the same way they would call a server.
async function api(url, body) {
  const [, , , id, action] = url.split('/').map(decodeURIComponent);
  if (!id) return body ? createLot(body) : listLots();
  if (action === 'confirm') return confirmLot(id, body.code);
  if (action === 'handoffs') return handoff(id, body);
  return view(find(load(), id));
}

// Demo for judges: secretly change a saved price without updating its hash.
function tamper(id) {
  const db = load();
  const record = db[id]?.records[1];
  if (!record) return false;
  record.pricePerKg += 5;
  store(db);
  return true;
}

const resetData = () => localStorage.removeItem(KEY);