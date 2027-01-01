// Helpers shared by every page.
const $ = (s) => document.querySelector(s);
const STAGE_NAMES = ['Farm', 'Aggregator', 'Transport', 'Wholesaler', 'Retailer'];
const rupees = (n) => '₹' + Number(Number(n).toFixed(2));

const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text !== undefined && text !== '') node.textContent = text;
  if (cls) node.className = cls;
  return node;
};

function say(node, message, good) {
  node.textContent = message;
  node.className = 'msg ' + (good ? 'good' : 'bad');
}

const stat = (id, value) => { const node = document.getElementById(id); if (node) node.textContent = value; };
const status = (b) => !b.intact ? 'Tampered' : b.alerts ? `${b.alerts} alert(s)` : b.stages ? 'Verified' : 'Waiting for code';
const stageText = (b) => b.stages ? STAGE_NAMES[b.stages - 1] : 'Not confirmed';

// Fills the table; "columns" picks what each cell shows.
function fillRows(list, columns) {
  $('#rows').replaceChildren(...list.map((b) => {
    const tr = el('tr');
    const link = el('a', b.id);
    link.href = 'trace.html?id=' + b.id;
    const first = el('td');
    first.append(link);
    tr.append(first, ...columns.map((c) => el('td', c(b))));
    tr.lastChild.className = !b.intact || b.alerts ? 'bad' : 'good';
    return tr;
  }));
}