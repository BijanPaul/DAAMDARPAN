/* ==========================================================================
   Dhaniakhali Kisan Mandi — Drop-in Addon Logic for DaamDarpan Farmer Portal
   Fully scoped IIFE so it never collides with auth.js / store.js / farmer.js.
   ========================================================================== */

(function () {
  "use strict";

  const root = document.getElementById("dkmSuite");
  if (!root) return;

  const MARKET_META = {
    all: {
      kicker: "3-Market Wholesale Comparison",
      title: "Dhaniakhali, Habra & Howrah Snapshot",
      desc: "Compare modal wholesale prices (₹/Quintal) across South Bengal's key agricultural mandis.",
      stats: [
        { label: "Total Arrivals", value: "3,480 qtl", sub: "3 active mandis" },
        { label: "Active Traders", value: "412", sub: "Morning auction open" },
        { label: "Highest Spread", value: "₹310 / qtl", sub: "Golden Jute (Paat)" },
        { label: "Peak Demand", value: "Fresh Sabzi", sub: "Howrah Hub +8.2%" }
      ],
      weather: {
        location: "Hooghly & Lower Bengal",
        temp: "24°C",
        cond: "Morning Sun & Light Breeze",
        humidity: "62%",
        wind: "11 km/h",
        rain: "10%",
        mood: "sunny",
        tip: "Dry morning air is ideal for open grain grading and jute bundle transport."
      }
    },
    dhaniakhali: {
      kicker: "Hooghly District • Home Mandi",
      title: "Dhaniakhali Kisan Mandi",
      desc: "Live farm-gate wholesale arrivals and modal rates from Dhaniakhali's morning paddy and Jyoti potato yards.",
      stats: [
        { label: "Daily Arrivals", value: "1,190 qtl", sub: "Potato +420 qtl today" },
        { label: "Active Traders", value: "136", sub: "Cold storage buyers" },
        { label: "Top Commodity", value: "Jyoti Aloo", sub: "Strong farm-gate rate" },
        { label: "Auction Hours", value: "Open", sub: "5:30 AM – 2:00 PM" }
      ],
      weather: {
        location: "Dhaniakhali, Hooghly",
        temp: "23°C",
        cond: "Clear Harvest Sun",
        humidity: "58%",
        wind: "9 km/h",
        rain: "5%",
        mood: "sunny",
        tip: "Low moisture today—ideal for bagging and weighing Jyoti potatoes."
      }
    },
    habra: {
      kicker: "North 24 Parganas • Morning Yard",
      title: "Habra Kisan Mandi",
      desc: "Regional wholesale rates from Habra Kisan Mandi featuring golden jute, paddy, and fresh greens.",
      stats: [
        { label: "Daily Arrivals", value: "980 qtl", sub: "Jute & paddy heavy" },
        { label: "Active Traders", value: "118", sub: "Mill agents bidding" },
        { label: "Top Commodity", value: "Golden Jute", sub: "TD-4 grade steady" },
        { label: "Auction Hours", value: "Open", sub: "6:00 AM – 3:00 PM" }
      ],
      weather: {
        location: "Habra, N 24 Parganas",
        temp: "25°C",
        cond: "Partly Cloudy Breeze",
        humidity: "66%",
        wind: "13 km/h",
        rain: "15%",
        mood: "cloudy",
        tip: "Light cloud cover keeps leafy vegetables crisp during mid-morning auctions."
      }
    },
    howrah: {
      kicker: "Howrah Terminal • Wholesale Hub",
      title: "Howrah Market",
      desc: "High-volume metropolitan produce terminal setting benchmark rates for Bengal vegetables and jute.",
      stats: [
        { label: "Daily Arrivals", value: "1,310 qtl", sub: "High crate turnover" },
        { label: "Active Traders", value: "158", sub: "City & regional buyers" },
        { label: "Top Commodity", value: "Fresh Sabzi", sub: "Strong urban demand" },
        { label: "Auction Hours", value: "Open", sub: "4:00 AM – 4:00 PM" }
      ],
      weather: {
        location: "Howrah Wholesale Hub",
        temp: "26°C",
        cond: "Humid & River Breeze",
        humidity: "72%",
        wind: "15 km/h",
        rain: "20%",
        mood: "humid",
        tip: "Use ventilated crates and shaded tarps for sabzi loads arriving after 10 AM."
      }
    }
  };

  const CROPS = [
    {
      name: "Aman/Boro Paddy (Dhan)",
      short: "Paddy (Dhan)",
      bn: "আমন / বোরো ধান",
      grade: "Grade A • FAQ",
      img: "assets/images/hooghly-paddy-rice-harvest.jpg",
      fallback: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=900&q=80",
      rates: { dhaniakhali: 2340, habra: 2295, howrah: 2410 },
      deltas: { dhaniakhali: 35, habra: 20, howrah: 45 },
      arrivals: { dhaniakhali: "410 qtl", habra: "320 qtl", howrah: "290 qtl" }
    },
    {
      name: "Jyoti Potato (Aloo)",
      short: "Jyoti Potato",
      bn: "জ্যোতি আলু",
      grade: "50mm+ Sorted",
      img: "assets/images/dhaniakhali-jyoti-potato-sack.jpg",
      fallback: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=900&q=80",
      rates: { dhaniakhali: 1480, habra: 1420, howrah: 1590 },
      deltas: { dhaniakhali: 25, habra: -15, howrah: 40 },
      arrivals: { dhaniakhali: "420 qtl", habra: "210 qtl", howrah: "340 qtl" }
    },
    {
      name: "Golden Jute (Paat)",
      short: "Golden Jute",
      bn: "সোনালী পাট",
      grade: "TD-4 Raw Fiber",
      img: "assets/images/bengal-golden-jute-fiber.jpg",
      fallback: "https://images.unsplash.com/photo-1595246140625-573b715d11dc?auto=format&fit=crop&w=900&q=80",
      rates: { dhaniakhali: 5420, habra: 5610, howrah: 5730 },
      deltas: { dhaniakhali: 60, habra: 85, howrah: 95 },
      arrivals: { dhaniakhali: "160 qtl", habra: "245 qtl", howrah: "190 qtl" }
    },
    {
      name: "Fresh Vegetables (Sabzi)",
      short: "Fresh Sabzi",
      bn: "তাজা সবজি",
      grade: "Morning Basket",
      img: "assets/images/fresh-bengal-mandi-vegetables.jpg",
      fallback: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80",
      rates: { dhaniakhali: 2680, habra: 2790, howrah: 2940 },
      deltas: { dhaniakhali: -20, habra: 50, howrah: 75 },
      arrivals: { dhaniakhali: "200 qtl", habra: "205 qtl", howrah: "490 qtl" }
    }
  ];

  const LABELS = { dhaniakhali: "Dhaniakhali", habra: "Habra", howrah: "Howrah" };
  let active = "all";
  let timer = null;

  const $ = (id) => document.getElementById(id);
  const tabs = Array.from(root.querySelectorAll(".dkm-tab"));
  const indicator = $("dkmTabIndicator");
  const fmt = (n) => "₹" + n.toLocaleString("en-IN");
  const avg = (obj) => Math.round((obj.dhaniakhali + obj.habra + obj.howrah) / 3);
  const best = (crop) => Object.entries(crop.rates).sort((a, b) => b[1] - a[1])[0][0];

  function moveIndicator(btn) {
    if (!btn || !indicator) return;
    indicator.style.width = `${btn.offsetWidth}px`;
    indicator.style.transform = `translateX(${btn.offsetLeft}px)`;
  }

  function renderTicker(flash) {
    $("dkmTicker").innerHTML = CROPS.map((c) => {
      const rate = active === "all" ? avg(c.rates) : c.rates[active];
      const delta = active === "all" ? avg(c.deltas) : c.deltas[active];
      const up = delta >= 0;
      const cls = flash ? (up ? "is-flashing" : "is-flashing-down") : "";
      return `<span class="dkm-ticker-item dkm-flash-host ${cls}">
        <span>${c.short}</span>
        <strong>${fmt(rate)}</strong>
        <span class="dkm-ticker-delta ${up ? "dkm-ticker-delta--up" : "dkm-ticker-delta--down"}">${up ? "+" : "-"}₹${Math.abs(delta)}</span>
      </span>`;
    }).join("");
  }

  function renderOverview() {
    const m = MARKET_META[active];
    $("dkmKicker").textContent = m.kicker;
    $("dkmHeading").textContent = m.title;
    $("dkmSub").textContent = m.desc;
    $("dkmStatsGrid").innerHTML = m.stats
      .map(
        (s, i) => `<div class="dkm-stat dkm-card-reveal" style="animation-delay:${i * 50}ms">
          <span class="dkm-stat-label">${s.label}</span>
          <strong class="dkm-stat-val">${s.value}</strong>
          <span class="dkm-stat-sub">${s.sub}</span>
        </div>`
      )
      .join("");

    const w = m.weather;
    const wCard = $("dkmWeather");
    wCard.className = `dkm-weather is-${w.mood}`;
    $("dkmWeatherLoc").textContent = w.location;
    $("dkmWeatherTemp").textContent = w.temp;
    $("dkmWeatherCond").textContent = w.cond;
    $("dkmWeatherHum").textContent = w.humidity;
    $("dkmWeatherWind").textContent = w.wind;
    $("dkmWeatherRain").textContent = w.rain;
    $("dkmWeatherTip").textContent = w.tip;
  }

  function renderChart() {
    const max = Math.ceil(Math.max(...CROPS.flatMap((c) => Object.values(c.rates))) / 500) * 500;
    $("dkmBarChart").innerHTML = CROPS.map((c, gi) => {
      const bars = ["dhaniakhali", "habra", "howrah"]
        .map((m, bi) => {
          const pct = Math.max(15, Math.round((c.rates[m] / max) * 100));
          return `<div class="dkm-bar-col" title="${c.short} — ${LABELS[m]}: ${fmt(c.rates[m])}/qtl">
            <span class="dkm-bar-val">${fmt(c.rates[m])}</span>
            <div class="dkm-bar-fill dkm-bar-fill--${m} is-animating" style="height:${pct}%;animation-delay:${gi * 80 + bi * 55}ms"></div>
          </div>`;
        })
        .join("");
      return `<div class="dkm-chart-group"><div class="dkm-chart-bars">${bars}</div><span class="dkm-chart-label">${c.short}</span></div>`;
    }).join("");
  }

  function renderTable() {
    $("dkmTableBody").innerHTML = CROPS.map((c) => {
      const b = best(c);
      return `<tr>
        <td><strong>${c.short}</strong><span class="dkm-bn" lang="bn">${c.bn}</span></td>
        <td class="${b === "dhaniakhali" ? "dkm-best-rate" : ""}">${fmt(c.rates.dhaniakhali)}</td>
        <td class="${b === "habra" ? "dkm-best-rate" : ""}">${fmt(c.rates.habra)}</td>
        <td class="${b === "howrah" ? "dkm-best-rate" : ""}">${fmt(c.rates.howrah)}</td>
        <td><span class="dkm-best-badge dkm-best-badge--${b}">${LABELS[b]}</span></td>
      </tr>`;
    }).join("");
  }

  function renderSkeletons() {
    $("dkmCropsGrid").innerHTML = Array.from({ length: 4 })
      .map(
        () => `<div class="dkm-skeleton" aria-hidden="true">
          <div class="dkm-skel-box dkm-skel-media"></div>
          <div class="dkm-skel-box dkm-skel-line"></div>
          <div class="dkm-skel-box dkm-skel-line dkm-skel-line--sm"></div>
        </div>`
      )
      .join("");
  }

  function renderCrops(flash) {
    $("dkmCropsGrid").innerHTML = CROPS.map((c, i) => {
      const price = active === "all" ? avg(c.rates) : c.rates[active];
      const delta = active === "all" ? avg(c.deltas) : c.deltas[active];
      const up = delta >= 0;
      const arr = active === "all"
        ? parseInt(c.arrivals.dhaniakhali, 10) + parseInt(c.arrivals.habra, 10) + parseInt(c.arrivals.howrah, 10) + " qtl"
        : c.arrivals[active];
      const cls = flash ? (up ? "is-flashing" : "is-flashing-down") : "";
      const right = active === "all" ? `Best: <strong>${LABELS[best(c)]}</strong>` : `Mandi: <strong>${LABELS[active]}</strong>`;

      return `<article class="dkm-crop-card dkm-card-reveal" style="animation-delay:${i * 65}ms">
        <div class="dkm-media">
          <img src="${c.img}" alt="${c.name}" loading="lazy" onerror="this.onerror=null;this.src='${c.fallback}';">
          <span class="dkm-tag">${c.grade}</span>
          <span class="dkm-delta-pill ${up ? "dkm-delta-pill--up" : "dkm-delta-pill--down"}">${up ? "▲ +" : "▼ -"}₹${Math.abs(delta)}</span>
        </div>
        <div class="dkm-card-body">
          <h4>${c.name}<span class="dkm-bn" lang="bn">${c.bn}</span></h4>
          <div class="dkm-flash-host ${cls}"><span class="dkm-price">${fmt(price)}</span> <span class="dkm-unit">/ Quintal</span></div>
          <div class="dkm-card-foot"><span>Arrivals: <strong>${arr}</strong></span><span>${right}</span></div>
        </div>
      </article>`;
    }).join("");
  }

  function selectMarket(key, scroll) {
    active = key;
    tabs.forEach((btn) => {
      const on = btn.dataset.dkmMarket === key;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-selected", String(on));
      if (on) moveIndicator(btn);
    });
    $("dkmCompare").classList.toggle("is-hidden", key !== "all");
    renderOverview();
    renderTicker(false);
    if (key === "all") { renderChart(); renderTable(); }
    if (timer) window.clearTimeout(timer);
    renderSkeletons();
    timer = window.setTimeout(() => renderCrops(false), 200);
    if (scroll) $("dkmFilterBar").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function refreshRates() {
    const btn = $("dkmRefreshBtn");
    btn.classList.remove("is-spinning");
    void btn.offsetWidth;
    btn.classList.add("is-spinning");
    CROPS.forEach((c) => {
      ["dhaniakhali", "habra", "howrah"].forEach((m) => {
        const d = (Math.floor(Math.random() * 5) - 2) * 15 || 15;
        c.rates[m] = Math.max(900, c.rates[m] + d);
        c.deltas[m] = d;
      });
    });
    renderTicker(true);
    renderCrops(true);
    if (active === "all") { renderChart(); renderTable(); }
  }

  tabs.forEach((btn) => btn.addEventListener("click", () => {
    if (btn.dataset.dkmMarket !== active) selectMarket(btn.dataset.dkmMarket, false);
  }));
  root.querySelectorAll("[data-dkm-jump]").forEach((btn) =>
    btn.addEventListener("click", () => selectMarket(btn.dataset.dkmJump, true))
  );
  $("dkmRefreshBtn").addEventListener("click", refreshRates);
  window.addEventListener("resize", () => moveIndicator(root.querySelector(".dkm-tab.is-active")));

  renderOverview();
  renderTicker(false);
  renderChart();
  renderTable();
  renderCrops(false);
  requestAnimationFrame(() => moveIndicator(root.querySelector(".dkm-tab.is-active")));
  window.setInterval(refreshRates, 12000);
})();
