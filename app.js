/* ═══════════════════════════════════════════════════════
   AI SMART CITY INTELLIGENCE SYSTEM — app.js
   Frontend → Python REST Backend | Chart.js 4 | Vanilla JS
   Backend:  http://localhost:8080/api/
   Fallback: local AIEngine simulator (works offline)
═══════════════════════════════════════════════════════ */

'use strict';

/* ─── BACKEND API CLIENT ─── */
const API_BASE = 'http://localhost:8080/api';
let backendOnline = false;

const apiClient = {
  async get(path) {
    const res = await fetch(API_BASE + path);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  },
  async post(path, body) {
    const res = await fetch(API_BASE + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  },
  async checkBackend() {
    try {
      await fetch(API_BASE + '/cities', { signal: AbortSignal.timeout(1500) });
      backendOnline = true;
    } catch {
      backendOnline = false;
    }
    const el = document.getElementById('backend-status');
    if (el) {
      el.textContent = backendOnline ? '✓ API Connected' : '○ Offline Mode';
      el.style.color = backendOnline ? '#22c55e' : '#f59e0b';
    }
    return backendOnline;
  }
};

/* ─── CITY CONFIGURATIONS ─── */
const CITY_CONFIGS = {
  delhi: {
    name: 'Delhi', flag: '🏛️',
    baseTraffic: 74, baseAQI: 188, baseEnergy: 4800,
    zones: ['Connaught\nPlace', 'Karol\nBagh', 'Noida', 'Gurgaon', 'Lajpat\nNagar', 'Dwarka']
  },
  mumbai: {
    name: 'Mumbai', flag: '🌊',
    baseTraffic: 68, baseAQI: 128, baseEnergy: 5400,
    zones: ['Bandra', 'Andheri', 'Dadar', 'Powai', 'Lower\nParel', 'Thane']
  },
  bangalore: {
    name: 'Bangalore', flag: '🌿',
    baseTraffic: 62, baseAQI: 92, baseEnergy: 3900,
    zones: ['Koramangla', 'Whitefield', 'Indiranagar', 'BTM\nLayout', 'MG Road', 'Hebbal']
  }
};

/* ─── TIME-OF-DAY PATTERNS ─── */
// Traffic congestion pattern (0-100) for each hour 0-23
const TRAFFIC_PATTERN = [
  12, 9, 7, 6, 6, 10, 25, 60, 82, 72, 62, 65,
  70, 66, 62, 66, 75, 88, 78, 62, 52, 42, 32, 22
];

// Energy demand pattern (0-100 normalised) for each hour 0-23
const ENERGY_PATTERN = [
  62, 57, 54, 51, 52, 59, 70, 78, 85, 88, 90, 92,
  90, 87, 88, 90, 92, 94, 90, 84, 78, 73, 68, 64
];

/* ─── APPLICATION STATE ─── */
let currentCity    = 'delhi';
let isWeekendMode  = false;
let currentWeather = 'sunny';
let currentTemp    = 28;
let currentHumidity = 55;
let currentTrafficDensity = 60;
let currentSeason  = 'summer';
let currentActivity = 70;
let trafficHour    = 8;
let energyHour     = 14;
let viewMode       = 'realtime'; // 'realtime' | 'predicted'
let updateInterval = null;
let clockInterval  = null;

const history = { traffic: [], aqi: [], energy: [], ts: [] };
const MAX_HISTORY = 24;

/* ─── AI ENGINE ─── */
const AIEngine = {
  predictTraffic(hour, weekend, weather, cityBase) {
    const pattern   = TRAFFIC_PATTERN[Math.round(hour)] / 100;
    const cityMod   = cityBase / 75;
    const wMods     = { sunny: 1.00, cloudy: 1.06, rainy: 1.38, foggy: 1.28 };
    const dayMod    = weekend ? 0.62 : 1.0;
    const noise     = (Math.random() - 0.5) * 9;
    return clamp(pattern * 100 * cityMod * (wMods[weather] || 1) * dayMod + noise, 3, 100);
  },

  predictAQI(traffic, humidity, temp, cityBase) {
    const base   = traffic * (cityBase / 100) * 2.6;
    const hFact  = humidity > 72 ? 1.45 : humidity > 55 ? 1.15 : 1.0;
    const tFact  = temp > 37 ? 1.28 : temp > 30 ? 1.12 : 1.0;
    const noise  = (Math.random() - 0.5) * 18;
    return clamp(base * hFact * tFact + noise, 8, 500);
  },

  predictEnergy(hour, season, activity, cityBase) {
    const pattern  = ENERGY_PATTERN[Math.round(hour)] / 100;
    const sMods    = { summer: 1.55, monsoon: 1.18, winter: 1.32, spring: 1.02 };
    const actMod   = 0.45 + (activity / 100) * 0.85;
    const noise    = (Math.random() - 0.5) * 90;
    return clamp(cityBase * pattern * (sMods[season] || 1) * actMod + noise, 400, 10000);
  },

  forcast24h(weekend, weather, cityBase) {
    return TRAFFIC_PATTERN.map((_, h) =>
      Math.round(this.predictTraffic(h, weekend, weather, cityBase))
    );
  },

  energy24h(season, activity, cityBase) {
    return ENERGY_PATTERN.map((_, h) =>
      Math.round(this.predictEnergy(h, season, activity, cityBase))
    );
  },

  heatmapData(city, baseTraffic, weather) {
    const wMod = { sunny: 1, cloudy: 1.05, rainy: 1.38, foggy: 1.25 }[weather] || 1;
    return CITY_CONFIGS[city].zones.map((z, i) => {
      const offset = [-5, 8, -3, 12, -8, 6][i] || 0;
      const v = clamp(baseTraffic * wMod + offset + (Math.random() - 0.5) * 12, 0, 100);
      return { zone: z, value: Math.round(v) };
    });
  },

  confidence() {
    return {
      lstm:     clamp(83 + Math.random() * 9, 0, 100),
      gnn:      clamp(74 + Math.random() * 10, 0, 100),
      ensemble: clamp(88 + Math.random() * 7, 0, 100)
    };
  }
};

/* ─── HELPERS ─── */
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

function trafficLevel(v) {
  if (v < 30) return { label: 'Low',      color: '#22C55E', bg: '#DCFCE7', text: '#15803D' };
  if (v < 60) return { label: 'Medium',   color: '#F59E0B', bg: '#FEF3C7', text: '#92400E' };
  if (v < 80) return { label: 'High',     color: '#F97316', bg: '#FFEDD5', text: '#7C2D12' };
  return            { label: 'Critical',  color: '#EF4444', bg: '#FEE2E2', text: '#7F1D1D' };
}

function aqiCategory(v) {
  if (v <= 50)  return { label: 'Good',           color: '#22C55E', bg: '#DCFCE7' };
  if (v <= 100) return { label: 'Satisfactory',   color: '#84CC16', bg: '#ECFCCB' };
  if (v <= 200) return { label: 'Moderate',       color: '#EAB308', bg: '#FEF9C3' };
  if (v <= 300) return { label: 'Poor',           color: '#F97316', bg: '#FFEDD5' };
  if (v <= 400) return { label: 'Very Poor',      color: '#EF4444', bg: '#FEE2E2' };
  return              { label: 'Severe',          color: '#A855F7', bg: '#F3E8FF' };
}

function energyLevel(v, cityBase) {
  const ratio = v / cityBase;
  if (ratio < 0.75) return { label: 'Low',    color: '#22C55E', bg: '#DCFCE7' };
  if (ratio < 1.10) return { label: 'Normal', color: '#3B82F6', bg: '#DBEAFE' };
  if (ratio < 1.35) return { label: 'Peak',   color: '#F59E0B', bg: '#FEF3C7' };
  return               { label: 'Overload',color: '#EF4444', bg: '#FEE2E2' };
}

function fmt(n) { return n.toFixed(0); }
function fmtTime(h) { return `${String(h).padStart(2,'0')}:00`; }
function trend(arr) {
  if (arr.length < 2) return '→ Stable';
  const delta = arr[arr.length-1] - arr[arr.length-6 < 0 ? 0 : arr.length-6];
  if (delta >  5) return '↗ Increasing';
  if (delta < -5) return '↘ Decreasing';
  return '→ Stable';
}

/* ─── CHART INSTANCES ─── */
let charts = {};

/* ─── CHART COLOR HELPERS ─── */
function grad(ctx, c1, c2) {
  const g = ctx.createLinearGradient(0, 0, 0, 300);
  g.addColorStop(0, c1); g.addColorStop(1, c2); return g;
}

const BASE_LINE_OPTS = {
  responsive: true,
  animation: { duration: 600 },
  interaction: { mode: 'index', intersect: false },
  plugins: { legend: { display: false }, tooltip: { backgroundColor: '#1E293B', padding: 10, cornerRadius: 8 } },
  scales: {
    x: { grid: { color: '#F1F5F9' }, ticks: { color: '#94A3B8', font: { size: 11 } } },
    y: { grid: { color: '#F1F5F9' }, ticks: { color: '#94A3B8', font: { size: 11 } }, beginAtZero: false }
  }
};

function mkSparkline(canvasId, color) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  return new Chart(ctx, {
    type: 'line',
    data: { labels: [], datasets: [{ data: [], borderColor: color, borderWidth: 2, pointRadius: 0, fill: true, backgroundColor: color + '22', tension: 0.45 }] },
    options: {
      responsive: true, animation: { duration: 400 },
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: { x: { display: false }, y: { display: false } }
    }
  });
}

function initCharts() {
  // Sparklines
  charts.sparkTraffic = mkSparkline('sparkline-traffic', '#F59E0B');
  charts.sparkAQI     = mkSparkline('sparkline-aqi',     '#10B981');
  charts.sparkEnergy  = mkSparkline('sparkline-energy',  '#8B5CF6');

  // Overview multi-line
  const ovCtx = document.getElementById('chart-overview');
  if (ovCtx) {
    charts.overview = new Chart(ovCtx, {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          { label: 'Traffic %',    data: [], borderColor: '#F59E0B', backgroundColor: 'transparent', borderWidth: 2.5, pointRadius: 0, tension: 0.45 },
          { label: 'AQI / 5',      data: [], borderColor: '#10B981', backgroundColor: 'transparent', borderWidth: 2.5, pointRadius: 0, tension: 0.45, borderDash: [4,4] },
          { label: 'Energy MW/100',data: [], borderColor: '#8B5CF6', backgroundColor: 'transparent', borderWidth: 2.5, pointRadius: 0, tension: 0.45 }
        ]
      },
      options: {
        ...BASE_LINE_OPTS,
        plugins: {
          ...BASE_LINE_OPTS.plugins,
          legend: { display: true, position: 'top', labels: { usePointStyle: true, pointStyle: 'circle', color: '#64748B', font: { size: 11 } } }
        },
        scales: { ...BASE_LINE_OPTS.scales, y: { ...BASE_LINE_OPTS.scales.y, min: 0, max: 110 } }
      }
    });
  }

  // Traffic 24h forecast
  const tCtx = document.getElementById('chart-traffic-line');
  if (tCtx) {
    const labels = Array.from({length: 24}, (_, i) => fmtTime(i));
    charts.trafficLine = new Chart(tCtx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          { label: 'Weekday',  data: [], borderColor: '#4F46E5', backgroundColor: 'rgba(79,70,229,0.08)', borderWidth: 2.5, pointRadius: 0, fill: true, tension: 0.4 },
          { label: 'Selected', data: [], borderColor: '#F59E0B', backgroundColor: 'transparent', borderWidth: 2, borderDash: [5,4], pointRadius: 0, tension: 0.4 }
        ]
      },
      options: {
        ...BASE_LINE_OPTS,
        plugins: { ...BASE_LINE_OPTS.plugins, legend: { display: true, position: 'top', labels: { usePointStyle: true, color: '#64748B', font: { size: 11 } } } },
        scales: { ...BASE_LINE_OPTS.scales, y: { ...BASE_LINE_OPTS.scales.y, min: 0, max: 110, title: { display: true, text: 'Congestion Index', color: '#94A3B8', font: { size: 11 } } } }
      }
    });
  }

  // AQI Trend line
  const aqiCtx = document.getElementById('chart-aqi-trend');
  if (aqiCtx) {
    charts.aqiTrend = new Chart(aqiCtx, {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
          label: 'AQI Level',
          data: [],
          borderColor: '#10B981',
          backgroundColor: (ctx2) => {
            const g = ctx2.chart.ctx.createLinearGradient(0, 0, 0, 250);
            g.addColorStop(0, 'rgba(16,185,129,0.25)');
            g.addColorStop(1, 'rgba(16,185,129,0.01)');
            return g;
          },
          borderWidth: 2.5, pointRadius: 0, fill: true, tension: 0.45
        }]
      },
      options: {
        ...BASE_LINE_OPTS,
        scales: { ...BASE_LINE_OPTS.scales, y: { ...BASE_LINE_OPTS.scales.y, min: 0, title: { display: true, text: 'AQI Level', color: '#94A3B8', font: { size: 11 } } } }
      }
    });
  }

  // Energy Bar (24h)
  const enCtx = document.getElementById('chart-energy-bar');
  if (enCtx) {
    const labels = Array.from({length: 24}, (_, i) => fmtTime(i));
    charts.energyBar = new Chart(enCtx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Energy Demand (MW)',
          data: Array(24).fill(0),
          backgroundColor: labels.map((_, i) => i >= 8 && i <= 21 ? 'rgba(79,70,229,0.75)' : 'rgba(79,70,229,0.35)'),
          borderRadius: 5,
          borderSkipped: false
        }]
      },
      options: {
        ...BASE_LINE_OPTS,
        scales: {
          x: { ...BASE_LINE_OPTS.scales.x, ticks: { font: { size: 10 }, color: '#94A3B8', maxRotation: 45 } },
          y: { ...BASE_LINE_OPTS.scales.y, beginAtZero: true, title: { display: true, text: 'Megawatts (MW)', color: '#94A3B8', font: { size: 11 } } }
        }
      }
    });
  }

  // Energy Live stream
  const elCtx = document.getElementById('chart-energy-live');
  if (elCtx) {
    charts.energyLive = new Chart(elCtx, {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
          label: 'Live MW', data: [],
          borderColor: '#8B5CF6',
          backgroundColor: 'rgba(139,92,246,0.1)',
          borderWidth: 2.5, pointRadius: 0, fill: true, tension: 0.45
        }]
      },
      options: {
        ...BASE_LINE_OPTS,
        scales: { x: { display: false }, y: { ...BASE_LINE_OPTS.scales.y, title: { display: true, text: 'MW', color: '#94A3B8', font: { size: 10 } } } }
      }
    });
  }

  // Draw initial traffic & energy forecasts
  updateTrafficForecast();
  updateEnergyForecast();
}

/* ─── UPDATE CHART DATA ─── */
function pushToChart(chart, label, ...vals) {
  chart.data.labels.push(label);
  chart.data.datasets.forEach((ds, i) => ds.data.push(vals[i] ?? 0));
  if (chart.data.labels.length > MAX_HISTORY) {
    chart.data.labels.shift();
    chart.data.datasets.forEach(ds => ds.shift && ds.data.shift());
  }
  chart.update('none');
}

function setChartData(chart, labels, ...datasets) {
  chart.data.labels = labels;
  datasets.forEach((data, i) => { chart.data.datasets[i].data = data; });
  chart.update();
}

/* ─── AQI GAUGE (custom canvas) ─── */
function drawGauge(value) {
  const canvas = document.getElementById('aqi-gauge');
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  const W = 300, H = 195;
  canvas.width  = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width  = W + 'px';
  canvas.style.height = H + 'px';
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, W, H);

  const cx = W / 2, cy = H * 0.78, r = 105, lw = 22;

  // Track
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI, 2 * Math.PI);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = lw + 5;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Segments: (maxVal, color)
  const segs = [
    [50,  '#22C55E'],
    [100, '#84CC16'],
    [200, '#EAB308'],
    [300, '#F97316'],
    [400, '#EF4444'],
    [500, '#A855F7']
  ];

  let prev = 0, prevAngle = Math.PI;
  for (const [maxVal, color] of segs) {
    const frac = (maxVal - prev) / 500;
    const nextAngle = prevAngle + frac * Math.PI;
    ctx.beginPath();
    ctx.arc(cx, cy, r, prevAngle, nextAngle);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.stroke();
    prev = maxVal;
    prevAngle = nextAngle;
  }

  // Needle
  const clamped = clamp(value, 0, 500);
  const nAngle  = Math.PI + (clamped / 500) * Math.PI;
  const nLen    = r * 0.78;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.18)';
  ctx.shadowBlur  = 5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + nLen * Math.cos(nAngle), cy + nLen * Math.sin(nAngle));
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth   = 3.5;
  ctx.lineCap     = 'round';
  ctx.stroke();
  ctx.restore();

  // Center hub
  ctx.beginPath();
  ctx.arc(cx, cy, lw * 0.48, 0, 2 * Math.PI);
  ctx.fillStyle = '#1E293B'; ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, lw * 0.22, 0, 2 * Math.PI);
  ctx.fillStyle = '#fff'; ctx.fill();

  // Labels
  ctx.font = `bold 13px Inter, sans-serif`;
  ctx.fillStyle = '#94A3B8'; ctx.textAlign = 'left';
  ctx.fillText('0', cx - r - lw - 4, cy + 16);
  ctx.textAlign = 'right';
  ctx.fillText('500', cx + r + lw + 4, cy + 16);

  // Value
  const cat = aqiCategory(value);
  ctx.font = `bold 36px Space Grotesk, Inter, sans-serif`;
  ctx.fillStyle = cat.color;
  ctx.textAlign = 'center';
  ctx.fillText(fmt(value), cx, cy - r * 0.48);
  ctx.font = `500 13px Inter, sans-serif`;
  ctx.fillStyle = '#64748B';
  ctx.fillText('AQI', cx, cy - r * 0.48 + 20);
}

/* ─── ALERT SYSTEM (disabled — notifications removed) ─── */

/* ─── ZONE HEALTH GRID ─── */
function renderZoneHealth(heatmapData) {
  const grid = document.getElementById('zone-health-grid');
  if (!grid) return;
  grid.innerHTML = '';
  heatmapData.forEach(({ zone, value }) => {
    const lv = trafficLevel(value);
    const cell = document.createElement('div');
    cell.className = 'zone-cell';
    cell.style.cssText = `background:${lv.bg};`;
    cell.innerHTML = `
      <span class="zone-name" style="color:${lv.text}">${zone.replace('\n', ' ')}</span>
      <span class="zone-score" style="color:${lv.color}">${value}</span>
      <span class="zone-label" style="color:${lv.text}">${lv.label}</span>
    `;
    grid.appendChild(cell);
  });
}

/* ─── TRAFFIC HEATMAP ─── */
function renderHeatmap(data) {
  const container = document.getElementById('traffic-heatmap');
  if (!container) return;
  container.innerHTML = '';
  data.forEach(({ zone, value }) => {
    const lv = trafficLevel(value);
    const cell = document.createElement('div');
    cell.className = 'heatmap-cell';
    cell.style.cssText = `background:${lv.bg};`;
    cell.innerHTML = `
      <span class="heatmap-zone" style="color:${lv.text}">${zone.replace('\n', '<br>')}</span>
      <span class="heatmap-val" style="color:${lv.color}">${value}</span>
      <span class="heatmap-level" style="color:${lv.text}">${lv.label}</span>
    `;
    container.appendChild(cell);
  });
}

/* ─── KPI CARDS UPDATE ─── */
function updateKPICards(traffic, aqi, energy) {
  const city   = CITY_CONFIGS[currentCity];
  const tLv    = trafficLevel(traffic);
  const aLv    = aqiCategory(aqi);
  const eLv    = energyLevel(energy, city.baseEnergy);

  setText('kpi-traffic-value', fmt(traffic));
  setText('kpi-aqi-value',     fmt(aqi));
  setText('kpi-energy-value',  fmt(energy));

  const tBadge = document.getElementById('kpi-traffic-badge');
  const aBadge = document.getElementById('kpi-aqi-badge');
  const eBadge = document.getElementById('kpi-energy-badge');
  if (tBadge) { tBadge.textContent = tLv.label; tBadge.style.cssText = `background:${tLv.bg};color:${tLv.text};`; }
  if (aBadge) { aBadge.textContent = aLv.label; aBadge.style.cssText = `background:${aLv.bg};color:${aLv.color};`; }
  if (eBadge) { eBadge.textContent = eLv.label; eBadge.style.cssText = `background:${eLv.bg};color:${eLv.color};`; }

  setText('kpi-city-traffic', city.name);
  setText('kpi-city-aqi',     city.name);
  setText('kpi-city-energy',  city.name);

  setText('kpi-traffic-trend', trend(history.traffic));
  setText('kpi-aqi-trend',     trend(history.aqi));
  setText('kpi-energy-trend',  trend(history.energy));
}

/* ─── SPARKLINES UPDATE ─── */
function updateSparklines(traffic, aqi, energy) {
  function push(chart, val) {
    if (!chart) return;
    chart.data.labels.push('');
    chart.data.datasets[0].data.push(val);
    if (chart.data.labels.length > 20) {
      chart.data.labels.shift();
      chart.data.datasets[0].data.shift();
    }
    chart.update('none');
  }
  push(charts.sparkTraffic, traffic);
  push(charts.sparkAQI,     aqi);
  push(charts.sparkEnergy,  energy / 50); // scale for visual
}

/* ─── OVERVIEW CHART UPDATE ─── */
function updateOverviewChart(traffic, aqi, energy) {
  if (!charts.overview) return;
  const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  charts.overview.data.labels.push(now);
  charts.overview.data.datasets[0].data.push(+traffic.toFixed(1));
  charts.overview.data.datasets[1].data.push(+(aqi / 5).toFixed(1));
  charts.overview.data.datasets[2].data.push(+(energy / 50).toFixed(1));
  if (charts.overview.data.labels.length > MAX_HISTORY) {
    charts.overview.data.labels.shift();
    charts.overview.data.datasets.forEach(ds => ds.data.shift());
  }
  charts.overview.update('none');
}

/* ─── TRAFFIC MODULE ─── */
function updateTrafficModule() {
  const city    = CITY_CONFIGS[currentCity];
  const hour    = parseInt(document.getElementById('traffic-time')?.value ?? 8);
  const weather = document.getElementById('traffic-weather')?.value ?? 'sunny';
  const pred    = AIEngine.predictTraffic(hour, isWeekendMode, weather, city.baseTraffic);
  const lv      = trafficLevel(pred);

  setText('traffic-pred-value', fmt(pred));
  const badge = document.getElementById('traffic-pred-badge');
  if (badge) { badge.textContent = lv.label; badge.style.cssText = `background:${lv.bg};color:${lv.text};`; }
  setText('traffic-pred-detail', `Based on ${weather} weather at ${fmtTime(hour)} ${isWeekendMode ? '(weekend)' : '(weekday)'}`);

  // Heatmap data
  const hmData = AIEngine.heatmapData(currentCity, pred, weather);
  renderHeatmap(hmData);
}

async function updateTrafficForecast() {
  if (!charts.trafficLine) return;
  const city    = CITY_CONFIGS[currentCity];
  const weather = document.getElementById('traffic-weather')?.value ?? 'sunny';
  if (backendOnline) {
    try {
      const fd = await apiClient.get(`/forecast/${currentCity}?weather=${weather}&weekend=${isWeekendMode}`);
      const weekday = AIEngine.forcast24h(false, weather, city.baseTraffic);
      setChartData(charts.trafficLine,
        Array.from({length:24}, (_,i) => fmtTime(i)),
        weekday, fd.traffic
      );
      return;
    } catch(e) {}
  }
  const weekday  = AIEngine.forcast24h(false, weather, city.baseTraffic);
  const selected = AIEngine.forcast24h(isWeekendMode, weather, city.baseTraffic);
  setChartData(charts.trafficLine,
    Array.from({length: 24}, (_, i) => fmtTime(i)),
    weekday, selected
  );
}

/* ─── AQI MODULE ─── */
function updateAQIModule() {
  const city    = CITY_CONFIGS[currentCity];
  const temp    = parseInt(document.getElementById('aqi-temp')?.value ?? 28);
  const humidity = parseInt(document.getElementById('aqi-humidity')?.value ?? 55);
  const density = parseInt(document.getElementById('aqi-traffic-density')?.value ?? 60);
  const pred    = AIEngine.predictAQI(density, humidity, temp, city.baseAQI);
  const cat     = aqiCategory(pred);

  setText('aqi-pred-value', fmt(pred));
  const badge = document.getElementById('aqi-pred-badge');
  if (badge) { badge.textContent = cat.label; badge.style.cssText = `background:${cat.bg};color:${cat.color};`; }
  const gcb = document.getElementById('gauge-cat-badge');
  if (gcb) { gcb.textContent = cat.label; gcb.style.cssText = `background:${cat.bg};color:${cat.color};border-radius:20px;padding:3px 10px;font-size:11.5px;font-weight:600;`; }
  setText('aqi-pred-detail', `Temp: ${temp}°C | Humidity: ${humidity}% | Traffic: ${density}%`);

  drawGauge(pred);
}

/* ─── ENERGY MODULE ─── */
function updateEnergyModule() {
  const city     = CITY_CONFIGS[currentCity];
  const hour     = parseInt(document.getElementById('energy-time')?.value ?? 14);
  const season   = document.getElementById('energy-season')?.value ?? 'summer';
  const activity = parseInt(document.getElementById('energy-activity')?.value ?? 70);
  const pred     = AIEngine.predictEnergy(hour, season, activity, city.baseEnergy);
  const lv       = energyLevel(pred, city.baseEnergy);

  setText('energy-pred-value', fmt(pred) + ' MW');
  const badge = document.getElementById('energy-pred-badge');
  if (badge) { badge.textContent = lv.label; badge.style.cssText = `background:${lv.bg};color:${lv.color};`; }
  setText('energy-pred-detail', `${season.charAt(0).toUpperCase()+season.slice(1)} season at ${fmtTime(hour)}, activity ${activity}%`);

  // Sector breakdown (simple proportions)
  const total = pred;
  setText('energy-industrial',  fmt(total * 0.35) + ' MW');
  setText('energy-residential', fmt(total * 0.28) + ' MW');
  setText('energy-commercial',  fmt(total * 0.22) + ' MW');
  setText('energy-transport',   fmt(total * 0.15) + ' MW');

  updateEnergyForecast(season, activity);
}

function updateEnergyForecast(season, activity) {
  if (!charts.energyBar) return;
  season   = season   ?? document.getElementById('energy-season')?.value ?? 'summer';
  activity = activity ?? parseInt(document.getElementById('energy-activity')?.value ?? 70);
  const city = CITY_CONFIGS[currentCity];
  const data = AIEngine.energy24h(season, activity, city.baseEnergy);
  const peak = Math.max(...data);
  setChartData(charts.energyBar,
    Array.from({length: 24}, (_, i) => fmtTime(i)), data
  );
  // Color bars: highlight current hour
  const h = new Date().getHours();
  charts.energyBar.data.datasets[0].backgroundColor = data.map((v, i) =>
    i === h ? 'rgba(239,68,68,0.85)' : v > city.baseEnergy * 1.2 ? 'rgba(249,115,22,0.7)' : 'rgba(79,70,229,0.65)'
  );
  charts.energyBar.update();
  const pb = document.getElementById('energy-peak-badge');
  if (pb) pb.textContent = `Peak: ${fmt(peak)} MW`;
}

/* ─── AI MODEL CONFIDENCE ─── */
function updateModelConfidence() {
  const conf = AIEngine.confidence();
  animBar('lstm-bar', 'lstm-pct', conf.lstm);
  animBar('gnn-bar',  'gnn-pct',  conf.gnn);
  animBar('ensemble-bar', 'ensemble-pct', conf.ensemble);
  const avg = ((conf.lstm + conf.gnn + conf.ensemble) / 3).toFixed(1);
  setText('avg-accuracy', avg + '%');
}

function animBar(barId, pctId, val) {
  const bar = document.getElementById(barId);
  const pct = document.getElementById(pctId);
  if (bar) bar.style.width = val.toFixed(0) + '%';
  if (pct) pct.textContent = val.toFixed(0) + '%';
}

/* ─── DATA PIPELINE ─── */
function generateLiveData() {
  const now  = new Date();
  const city = CITY_CONFIGS[currentCity];
  const hour = now.getHours();

  const traffic = AIEngine.predictTraffic(hour, isWeekendMode, currentWeather, city.baseTraffic);
  const aqi     = AIEngine.predictAQI(traffic, currentHumidity, currentTemp, city.baseAQI);
  const energy  = AIEngine.predictEnergy(hour, currentSeason, currentActivity, city.baseEnergy);

  const ts = now.toLocaleTimeString('en-IN', {hour:'2-digit', minute:'2-digit', second:'2-digit'});
  history.traffic.push(+traffic.toFixed(1));
  history.aqi.push(+aqi.toFixed(1));
  history.energy.push(+energy.toFixed(1));
  history.ts.push(ts);

  if (history.traffic.length > MAX_HISTORY) {
    history.traffic.shift(); history.aqi.shift(); history.energy.shift(); history.ts.shift();
  }

  return { traffic, aqi, energy, ts };
}

function updatePipelineStatus() {
  const now = new Date();
  const ts  = now.toLocaleTimeString('en-IN', {hour:'2-digit', minute:'2-digit', second:'2-digit'});
  setText('last-update', `Updated: ${ts}`);
}

/* ─── AQI TREND CHART UPDATE ─── */
function updateAQITrendChart(aqi) {
  if (!charts.aqiTrend) return;
  const now = new Date().toLocaleTimeString('en-IN', {hour:'2-digit', minute:'2-digit', second:'2-digit'});
  charts.aqiTrend.data.labels.push(now);
  charts.aqiTrend.data.datasets[0].data.push(+aqi.toFixed(1));
  if (charts.aqiTrend.data.labels.length > MAX_HISTORY) {
    charts.aqiTrend.data.labels.shift();
    charts.aqiTrend.data.datasets[0].data.shift();
  }
  charts.aqiTrend.update('none');
}

function updateEnergyLiveChart(energy) {
  if (!charts.energyLive) return;
  const now = new Date().toLocaleTimeString('en-IN', {hour:'2-digit', minute:'2-digit', second:'2-digit'});
  charts.energyLive.data.labels.push(now);
  charts.energyLive.data.datasets[0].data.push(+energy.toFixed(0));
  if (charts.energyLive.data.labels.length > MAX_HISTORY) {
    charts.energyLive.data.labels.shift();
    charts.energyLive.data.datasets[0].data.shift();
  }
  charts.energyLive.update('none');
}

/* ─── FULL UPDATE CYCLE ─── */
/* ─── FULL UPDATE CYCLE ─── */
async function runUpdate() {
  if (backendOnline) {
    try {
      const d = await apiClient.get(`/live/${currentCity}`);
      const traffic = d.traffic;
      const aqi     = d.aqi;
      const energy  = d.energy;
      const ts = new Date().toLocaleTimeString('en-IN', {hour:'2-digit',minute:'2-digit',second:'2-digit'});
      history.traffic.push(+traffic.toFixed(1));
      history.aqi.push(+aqi.toFixed(1));
      history.energy.push(+energy.toFixed(1));
      history.ts.push(ts);
      if (history.traffic.length > MAX_HISTORY) {
        history.traffic.shift(); history.aqi.shift(); history.energy.shift(); history.ts.shift();
      }
      updateKPICards(traffic, aqi, energy);
      updateSparklines(traffic, aqi, energy);
      updateOverviewChart(traffic, aqi, energy);
      updateAQITrendChart(aqi);
      updateEnergyLiveChart(energy);
      updatePipelineStatus();
      // Zone health from API
      const zd = await apiClient.get(`/zones/${currentCity}?weather=${currentWeather}`);
      if (zd.zones) renderZoneHealth(zd.zones);
      if (Math.random() < 0.1) {
        const conf = await apiClient.get('/model/confidence');
        if (conf) {
          animBar('lstm-bar', 'lstm-pct', conf.lstm);
          animBar('gnn-bar',  'gnn-pct',  conf.gnn);
          animBar('ensemble-bar', 'ensemble-pct', conf.ensemble);
          setText('avg-accuracy', conf.average + '%');
        }
      }
      return;
    } catch (e) {
      console.warn('Backend fetch failed, falling back to local:', e.message);
    }
  }
  // Local fallback
  const d = generateLiveData();
  updateKPICards(d.traffic, d.aqi, d.energy);
  updateSparklines(d.traffic, d.aqi, d.energy);
  updateOverviewChart(d.traffic, d.aqi, d.energy);
  updateAQITrendChart(d.aqi);
  updateEnergyLiveChart(d.energy);
  updatePipelineStatus();
  const hmData = AIEngine.heatmapData(currentCity, d.traffic, currentWeather);
  renderZoneHealth(hmData);
  if (Math.random() < 0.1) updateModelConfidence();
}

/* ─── CLOCK ─── */
function updateClock() {
  const now = new Date();
  const time = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const date = now.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  setText('live-clock', time);
  setText('live-date',  date);
}

/* ─── TAB NAVIGATION ─── */
function switchTab(tabName) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
  const tc = document.getElementById(`tab-${tabName}`);
  const tb = document.getElementById(`tab-btn-${tabName}`);
  if (tc) tc.classList.add('active');
  if (tb) tb.classList.add('active');
  // Resize charts after tab switch (Chart.js responsive)
  setTimeout(() => { Object.values(charts).forEach(c => c && c.resize && c.resize()); }, 50);
}

/* ─── SLIDER UPDATE HELPERS ─── */
function updateSliderGradient(el) {
  const pct = ((el.value - el.min) / (el.max - el.min)) * 100;
  el.style.background = `linear-gradient(90deg, #4F46E5 ${pct}%, #E2E8F0 ${pct}%)`;
}

/* ─── HELPERS ─── */
function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

/* ─── MODE SETTERS (called inline from HTML) ─── */
function setDayType(weekend) {
  isWeekendMode = weekend;
  document.getElementById('weekday-btn')?.classList.toggle('active', !weekend);
  document.getElementById('weekend-btn')?.classList.toggle('active',  weekend);
  updateTrafficModule();
  updateTrafficForecast();
}

function setViewMode(mode) {
  viewMode = mode;
  document.getElementById('realtime-btn')?.classList.toggle('active', mode === 'realtime');
  document.getElementById('predicted-btn')?.classList.toggle('active', mode === 'predicted');
}

/* ─── EVENT LISTENERS ─── */
function setupEvents() {
  // Tab navigation
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // City selector
  document.getElementById('citySelect')?.addEventListener('change', e => {
    currentCity = e.target.value;
    // Rerun pipeline
    for (let i = 0; i < 5; i++) generateLiveData();
    runUpdate();
    updateTrafficModule();
    updateTrafficForecast();
    updateAQIModule();
    updateEnergyModule();
  });

  // Traffic inputs
  const tSlider = document.getElementById('traffic-time');
  if (tSlider) {
    tSlider.addEventListener('input', e => {
      trafficHour = parseInt(e.target.value);
      setText('traffic-time-display', fmtTime(trafficHour));
      updateSliderGradient(e.target);
      updateTrafficModule();
      updateTrafficForecast();
    });
    updateSliderGradient(tSlider);
  }

  document.getElementById('traffic-weather')?.addEventListener('change', () => {
    currentWeather = document.getElementById('traffic-weather').value;
    updateTrafficModule();
    updateTrafficForecast();
  });

  // AQI inputs
  function bindAQISlider(id, displayId, suffix, callback) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', e => {
      setText(displayId, e.target.value + suffix);
      updateSliderGradient(e.target);
      if (callback) callback(parseInt(e.target.value));
      updateAQIModule();
    });
    updateSliderGradient(el);
  }

  bindAQISlider('aqi-temp',            'aqi-temp-display',     '°C', v => currentTemp     = v);
  bindAQISlider('aqi-humidity',        'aqi-humidity-display', '%',  v => currentHumidity = v);
  bindAQISlider('aqi-traffic-density', 'aqi-density-display',  '%',  v => currentTrafficDensity = v);

  // Energy inputs
  const eSlider = document.getElementById('energy-time');
  if (eSlider) {
    eSlider.addEventListener('input', e => {
      energyHour = parseInt(e.target.value);
      setText('energy-time-display', fmtTime(energyHour));
      updateSliderGradient(e.target);
      updateEnergyModule();
    });
    updateSliderGradient(eSlider);
  }

  document.getElementById('energy-season')?.addEventListener('change', () => {
    currentSeason = document.getElementById('energy-season').value;
    updateEnergyModule();
  });

  const aSlider = document.getElementById('energy-activity');
  if (aSlider) {
    aSlider.addEventListener('input', e => {
      currentActivity = parseInt(e.target.value);
      setText('energy-activity-display', currentActivity + '%');
      updateSliderGradient(e.target);
      updateEnergyModule();
    });
    updateSliderGradient(aSlider);
  }
}

/* ─── INIT ─── */
async function init() {
  // Check backend availability
  await apiClient.checkBackend();

  // Pre-fill history
  for (let i = 0; i < 10; i++) generateLiveData();

  initCharts();
  setupEvents();
  updateClock();
  updateModelConfidence();
  updateTrafficModule();
  updateAQIModule();
  updateEnergyModule();

  // Initial full update
  runUpdate();

  // Live data stream: every 3 seconds
  updateInterval = setInterval(runUpdate, 3000);
  clockInterval  = setInterval(updateClock, 1000);

  // Model confidence refresh
  setInterval(updateModelConfidence, 28000);

  // Re-check backend status every 15 seconds
  setInterval(() => apiClient.checkBackend(), 15000);
}

document.addEventListener('DOMContentLoaded', init);
