// fake-discount.js: drop-in "Fake discount detector" card. Sample data only.
(() => {
  const BIG = 30; // a banner of 30% off or more counts as "high"
  const items = [ // prices = earlier daily prices (₹/kg); replace with real 30-day history
    { name: "Tomato",   now: 42, off: 50, prices: Array(30).fill(32) },
    { name: "Beetroot", now: 28, off: 40, prices: Array(30).fill(31) },
    { name: "Carrot",   now: 36, off: 35, prices: Array(30).fill(29) },
    { name: "Potato",   now: 22, off: 10, prices: Array(30).fill(21) },
    { name: "Onion",    now: 30, off: 25, prices: Array(30).fill(28) }
  ];
  const avg = a => a.reduce((s, v) => s + v, 0) / a.length;
  const judge = ({ now, off, mean }) => {
    if (off >= BIG && now > mean) return ["Fake discount", "bad"];
    if (now > mean) return ["Above average", "warn"];
    return ["No red flag", "ok"];
  };

  document.head.insertAdjacentHTML("beforeend", `<style>
  #fd{margin:18px 0;animation:fdIn .45s ease backwards}
  #fd .wrap{overflow-x:auto}
  #fd table{width:100%;border-collapse:collapse}
  #fd th,#fd td{text-align:left;padding:8px}
  #fd .bad td{background:rgba(192,54,44,.16)}
  #fd .bad td:last-child{font-weight:700;color:#c0362c}
  #fd .warn td:last-child{color:#a86b00}
  #fd form{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}
  #fd input{flex:1;min-width:130px;padding:8px}
  @keyframes fdIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
  #fdOut{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(90,8,8,.88);animation:fdFade .25s ease}
  #fdOut div{max-width:360px;text-align:center;background:#fff;color:#1a1a1a;border:6px solid #c0362c;border-radius:16px;padding:28px;animation:fdShake .6s ease,fdGlow 1.4s ease-in-out .6s 3}
  #fdOut b{display:block;font-size:64px;line-height:1}
  #fdOut h2{color:#c0362c;font-size:30px;margin:8px 0}
  #fdOut button{background:#c0362c;color:#fff;border:0;border-radius:8px;padding:10px 22px;cursor:pointer}
  #fd .bad{cursor:pointer}
  @keyframes fdFade{from{opacity:0}}
  @keyframes fdShake{0%{transform:scale(.6)}30%{transform:translateX(-14px)}50%{transform:translateX(12px)}70%{transform:translateX(-8px)}85%{transform:translateX(5px)}}
  @keyframes fdGlow{50%{box-shadow:0 0 45px 12px #ff4d3d}}
  @media(prefers-reduced-motion:reduce){#fd,#fdOut,#fdOut div{animation:none}}
  </style>`);

  const host = document.querySelector("main") || document.body;
  host.insertAdjacentHTML("beforeend", `
  <section class="card" id="fd">
    <h2>Fake discount detector</h2>
    <p>Flags an item when the banner says ${BIG}% off or more, but the price is above its 30-day average. Sample data.</p>
    <div class="wrap"><table><thead><tr><th>Item</th><th>Price now</th><th>30-day average</th><th>Banner</th><th>Result</th></tr></thead><tbody></tbody></table></div>
    <form>
      <input name="item" placeholder="Item name" aria-label="Item name" required>
      <input name="now" type="number" step="0.01" min="0.01" placeholder="Price now (₹)" aria-label="Price now" required>
      <input name="mean" type="number" step="0.01" min="0.01" placeholder="30-day average (₹)" aria-label="30-day average" required>
      <input name="off" type="number" min="0" max="99" placeholder="Banner % off" aria-label="Banner percent off" required>
      <button>Check item</button>
    </form>
  </section>`);

  const warn = name => {
    document.querySelector("#fdOut")?.remove();
    const box = document.createElement("div");
    box.id = "fdOut";
    box.setAttribute("role", "alertdialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Fake discount caught");
    box.innerHTML = '<div><b aria-hidden="true">🚫</b><h2>Caught! You\'re out</h2><p></p><button type="button">Close</button></div>';
    box.querySelector("p").textContent = `Fake discount on ${name}. This listing is removed.`;
    const close = () => box.remove();
    box.querySelector("button").onclick = close;
    box.onkeydown = e => { if (e.key === "Escape") close(); };
    document.body.append(box);
    box.querySelector("button").focus();
  };

  const tbody = document.querySelector("#fd tbody");
  const add = item => {
    const [label, cls] = judge(item);
    const row = tbody.insertRow();
    row.className = cls;
    [item.name, `₹${item.now}`, `₹${item.mean.toFixed(2)}`, `${item.off}% off`, label]
      .forEach(text => row.insertCell().textContent = text);
    if (cls === "bad") {
      row.cells[4].textContent = "Fake discount: removed";
      row.tabIndex = 0;
      row.onclick = () => warn(item.name);
      row.onkeydown = e => { if (e.key === "Enter") warn(item.name); };
    }
    return cls;
  };
  items.forEach(i => add({ ...i, mean: avg(i.prices) }));

  document.querySelector("#fd form").addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target.elements;
    const name = f.item.value;
    const result = add({ name, now: +f.now.value, mean: +f.mean.value, off: +f.off.value });
    e.target.reset();
    if (result === "bad") warn(name);
  });
})();