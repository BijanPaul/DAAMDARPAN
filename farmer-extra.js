// farmer-extra.js: adds Beet + Carrot, crop trends, earnings calculator and animations.
// Load it AFTER farmer.js. Prices are sample data, not live rates.
(() => {
  const $ = s => document.querySelector(s);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CROPS = {
    Beetroot: { icon: "🫜", color: "#b0235f", market: "Barddhaman", data: [21,22,22,23,22,24,25,24,26,25,26,27,27,26,28,29,28,29,30,31] },
    Carrot:   { icon: "🥕", color: "#e36a12", market: "Dhaneakhali", data: [39,38,32,33,31,30,31,30,29,30,29,28,29,28,27,28,27,27,26] }
  };
  const price = c => CROPS[c].data.at(-1);
  const change = c => price(c) - CROPS[c].data.at(-2);
  const trend = c => (change(c) >= 0 ? "▲ +₹" : "▼ -₹") + Math.abs(change(c));

  document.head.insertAdjacentHTML("beforeend", `<style>
  .chips{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
  .chips button{border:1px solid currentColor;background:transparent;color:inherit;border-radius:20px;padding:6px 14px;cursor:pointer;transition:transform .2s}
  .chips button:hover{transform:translateY(-2px)}
  .chips button[aria-pressed=true]{background:var(--c);border-color:var(--c);color:#fff}
  #xChart svg{width:100%;height:170px}
  #xChart path{fill:none;stroke-width:3;stroke-dasharray:1;stroke-dashoffset:0;animation:draw 1.2s ease}
  .calc{display:flex;flex-wrap:wrap;gap:10px}
  .calc label{flex:1;min-width:130px}
  .calc input{display:block;width:100%;box-sizing:border-box;padding:8px}
  #xTotal{font-size:26px;display:block;margin-top:10px}
  .kpi,.xrow{transition:transform .2s}
  .kpi:hover{transform:translateY(-4px)}
  @keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
  @keyframes rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
  main .card{animation:rise .5s ease backwards}
  @media(prefers-reduced-motion:reduce){main .card,#xChart path{animation:none}}
  </style>`);

  // 1. Rate table rows (re-added whenever farmer.js redraws the table)
  const tbody = $("#rates");
  const addRows = () => {
    const words = ($("#search")?.value || "").trim().toLowerCase();
    for (const c in CROPS) {
      const old = tbody.querySelector(`[data-x="${c}"]`);
      const show = c.toLowerCase().includes(words);
      if (show && !old) tbody.insertAdjacentHTML("beforeend",
        `<tr class="xrow" data-x="${c}"><td>${CROPS[c].icon} ${c}</td><td>₹${price(c)}/kg</td><td style="color:${change(c) >= 0 ? "#16804a" : "#c0362c"}">${trend(c)}</td><td>${CROPS[c].market}</td></tr>`);
      if (!show && old) old.remove();
    }
  };
  new MutationObserver(addRows).observe(tbody, { childList: true });
  $("#search")?.addEventListener("input", addRows);
  addRows();

  // 2. Trend chart + earnings calculator
  const host = $(".columns .wide");
  host.insertAdjacentHTML("afterbegin", `
  <section class="card" id="xCard" data-in="dashboard rates analytics">
    <h2><span>Beet and carrot trends</span></h2>
    <p class="sample">prices for demonstration.</p>
    <div class="chips" id="xPick">${Object.keys(CROPS).map(c => `<button type="button" data-c="${c}" style="--c:${CROPS[c].color}">${CROPS[c].icon} ${c}</button>`).join("")}</div>
    <div id="xChart"></div>
    <p id="xTip" role="status"></p>
    <div class="calc">
      <label>Weight (kg)<input id="xKg" type="number" min="0" value="100"></label>
      <label>Transport cost (₹)<input id="xCost" type="number" min="0" value="200"></label>
    </div>
    <strong id="xTotal"></strong>
  </section>`);

  let crop = "Beetroot", shown = 0, frame;
  const countTo = target => {
    cancelAnimationFrame(frame);
    const from = shown, start = performance.now();
    const step = now => {
      const t = calm ? 1 : Math.min((now - start) / 600, 1);
      shown = from + (target - from) * t;
      $("#xTotal").textContent = "Estimated earning: ₹" + Math.round(shown).toLocaleString("en-IN");
      if (t < 1) frame = requestAnimationFrame(step);
    };
    step(start);
  };
  const total = () => countTo(Math.max(0, +$("#xKg").value) * price(crop) - Math.max(0, +$("#xCost").value));
  const draw = () => {
    const { data, color } = CROPS[crop];
    const lo = Math.min(...data), hi = Math.max(...data);
    const d = data.map((v, i) => `${i ? "L" : "M"}${10 + i * 20},${140 - (v - lo) / (hi - lo) * 120}`).join("");
    $("#xChart").innerHTML = `<svg viewBox="0 0 400 160" role="img" aria-label="${crop} price, last 20 days"><path pathLength="1" stroke="${color}" d="${d}"/></svg>`;
    const week = price(crop) - data.at(-8);
    $("#xTip").textContent = `${crop}: ₹${price(crop)}/kg, low ₹${lo}, high ₹${hi} in 20 days. ` +
      (week >= 0 ? "Price is up this week." : "Price is down this week.");
    document.querySelectorAll("#xPick button").forEach(b => b.setAttribute("aria-pressed", b.dataset.c === crop));
    total();
  };
  $("#xPick").onclick = e => { const b = e.target.closest("button"); if (b) { crop = b.dataset.c; draw(); } };
  $("#xKg").oninput = $("#xCost").oninput = total;
  draw();

  // Keep the new card on the right tabs
  document.querySelectorAll("[data-tab]").forEach(t => t.addEventListener("click", () =>
    setTimeout(() => $("#xCard").hidden = !$("#xCard").dataset.in.split(" ").includes(t.dataset.tab))));

  // 3. One-tap crop choice in "New harvest lot"
  const input = $('#farm [name="crop"]');
  if (input) {
    input.closest(".grid").insertAdjacentHTML("beforebegin",
      `<div class="chips" id="xQuick">${["Tomato", "Beetroot", "Carrot"].map(c => `<button type="button">${c}</button>`).join("")}</div>`);
    $("#xQuick").onclick = e => {
      if (e.target.tagName !== "BUTTON") return;
      input.value = e.target.textContent;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    };
  }
})();