# 🏙️ AI Smart City Intelligence System

> A real-time, AI-powered smart city dashboard for monitoring **Traffic Congestion**, **Air Quality (AQI)**, and **Energy Consumption** across major Indian cities — built with a Python REST backend and a pure JavaScript frontend.

![Live](https://img.shields.io/badge/Status-Live-22c55e?style=flat-square)
![Python](https://img.shields.io/badge/Backend-Python%203-3776AB?style=flat-square&logo=python)
![JavaScript](https://img.shields.io/badge/Frontend-Vanilla%20JS-F7DF1E?style=flat-square&logo=javascript)
![No Dependencies](https://img.shields.io/badge/Dependencies-Zero-brightgreen?style=flat-square)
![Cities](https://img.shields.io/badge/Cities-Delhi%20%7C%20Mumbai%20%7C%20Bangalore-orange?style=flat-square)

---

## 📌 Table of Contents

1. [Project Overview](#-project-overview)
2. [Live Demo & Screenshots](#-live-demo--screenshots)
3. [Key Features](#-key-features)
4. [Project Architecture](#-project-architecture)
5. [How It Works — The AI Engine](#-how-it-works--the-ai-engine)
6. [Tech Stack](#-tech-stack)
7. [Project Structure](#-project-structure)
8. [REST API Reference](#-rest-api-reference)
9. [Getting Started (Run Locally)](#-getting-started-run-locally)
10. [Free Deployment Guide](#-free-deployment-guide)
11. [Interview Talking Points](#-interview-talking-points)

---

## 🎯 Project Overview

This project is a **prototype of an AI-powered Smart City Intelligence Platform** — the kind of system that city governments, urban planners, and civic authorities could use to monitor and predict city-wide metrics in real time.

### The Problem It Solves

Indian cities like Delhi, Mumbai, and Bangalore face massive challenges:
- **Traffic congestion** costing billions in lost productivity
- **Air quality (AQI)** reaching hazardous levels, harming public health
- **Energy grid overloads** during peak demand causing power cuts

This dashboard simulates what a **real-time AI monitoring system** would look like — with predictive analytics, live sensor feeds, and zone-level health monitoring — all in one interface.

### Why This Is a Prototype

Real Smart City systems would connect to **actual IoT sensors, government APIs, and satellite data**. This prototype simulates that data pipeline using a mathematically modelled AI engine that mimics realistic city behaviour patterns (rush hours, seasonal energy spikes, weather effects on AQI, etc.).

---

## 🖥️ Live Demo & Screenshots

Run the project locally (instructions below) and open:

```
http://localhost:8080
```

The dashboard has **4 tabs**: Overview, Traffic, Air Quality, and Energy.

---

## ✨ Key Features

| Feature | Description |
|---------|-------------|
| **Real-Time Data Stream** | Dashboard auto-refreshes every 3 seconds with new simulated sensor data |
| **AI Prediction Engine** | LSTM + GNN hybrid model simulation for traffic, AQI, and energy forecasting |
| **24-Hour Forecast** | Hourly forecasts for both traffic and energy consumption |
| **Multi-City Support** | Switch between Delhi, Mumbai, and Bangalore — each with unique base profiles |
| **Zone Health Grid** | Per-neighbourhood breakdown (e.g. Connaught Place, Bandra, Koramangala) |
| **Interactive Controls** | Sliders and dropdowns to adjust weather, time, season, and activity level |
| **AQI Gauge Meter** | Custom hand-drawn semicircular gauge using the HTML5 Canvas API |
| **AI Model Confidence** | Live LSTM / GNN / Ensemble accuracy scores that refresh periodically |
| **REST API Backend** | Full Python REST API serving all prediction and telemetry data as JSON |
| **Offline Fallback** | Works without the backend — falls back to local JS simulation automatically |
| **Backend Status Indicator** | Shows `✓ API Connected` or `○ Offline Mode` in the pipeline bar |

---

## 🏗️ Project Architecture

```
┌─────────────────────────────────────────────────────────┐
│                        BROWSER                          │
│                                                         │
│   index.html ──── styles.css ──── app.js                │
│        │                              │                 │
│   UI Structure               Logic + Chart.js           │
│                                   │                     │
│                          fetch() every 3s               │
└───────────────────────────────────┼─────────────────────┘
                                    │ HTTP / JSON
┌───────────────────────────────────▼─────────────────────┐
│                    server.py (Python 3)                 │
│                                                         │
│   ┌──────────────────┐    ┌───────────────────────┐     │
│   │  Static File     │    │   REST API Router     │     │
│   │  Server          │    │   /api/*              │     │
│   │  (index.html,    │    │                       │     │
│   │   styles.css,    │    │   SmartCityHandler    │     │
│   │   app.js)        │    │                       │     │
│   └──────────────────┘    └──────────┬────────────┘     │
│                                      │                  │
│                           ┌──────────▼────────────┐     │
│                           │     AI Engine         │     │
│                           │                       │     │
│                           │  predict_traffic()    │     │
│                           │  predict_aqi()        │     │
│                           │  predict_energy()     │     │
│                           │  zone_health()        │     │
│                           │  model_confidence()   │     │
│                           └───────────────────────┘     │
└─────────────────────────────────────────────────────────┘
```

### Data Flow (Step by Step)

1. User runs `python3 server.py` → server starts on `http://localhost:8080`
2. User opens browser → Python serves `index.html`, `styles.css`, `app.js`
3. `app.js` boots → calls `/api/cities` to check if backend is alive
4. Status bar shows **✓ API Connected** (green) or **○ Offline Mode** (amber)
5. Every **3 seconds**, `app.js` calls `/api/live/<city>` and `/api/zones/<city>`
6. Python's AI Engine computes values → returns JSON
7. Charts, KPI cards, and zone grid update automatically
8. User interactions (sliders, dropdowns) call `/api/predict/*` POST endpoints
9. Backend status is re-checked every **15 seconds**

---

## 🧠 How It Works — The AI Engine

The AI Engine is the heart of the backend. It simulates a **Hybrid LSTM + Graph Neural Network (GNN)** model that would exist in a real system.

### Why LSTM?
**Long Short-Term Memory (LSTM)** networks are a type of neural network that excel at learning **time-series patterns** — perfect for traffic (rush hours), energy (day/night cycles), and air quality (daily pollution build-up).

### Why GNN?
**Graph Neural Networks (GNN)** model **spatial relationships** — e.g. how traffic in Connaught Place affects Karol Bagh nearby.

In this prototype, the AI is **mathematically simulated** using:

#### Traffic Prediction Formula
```
traffic = HOURLY_PATTERN[hour] × city_base_factor × weather_modifier × day_type + noise
```
- `HOURLY_PATTERN` — a 24-value array modelling rush hours (peaks at 8AM and 6PM)
- `city_base_factor` — Delhi is busier than Bangalore
- `weather_modifier` — Rain increases congestion by 38%, fog by 28%
- `day_type` — Weekends reduce traffic by 38%
- `noise` — small random variation to simulate real sensor jitter

#### AQI Prediction Formula
```
aqi = traffic × (city_base/100) × 2.6 × humidity_factor × temperature_factor + noise
```
- Higher traffic → more pollution
- High humidity traps particulates (factor: 1.45x above 72% humidity)
- High temperature accelerates chemical reactions (factor: 1.28x above 37°C)

#### Energy Prediction Formula
```
energy = city_base × HOURLY_PATTERN[hour] × season_modifier × activity_level + noise
```
- Summer peaks highest (AC usage) — 1.55x multiplier
- Winter is second (heating) — 1.32x multiplier
- Activity level simulates population density

---

## 🛠️ Tech Stack

### Frontend

| Tool | Version | Purpose |
|------|---------|---------|
| **HTML5** | — | Semantic page structure (header, nav, main, aside, footer) |
| **Vanilla CSS** | — | All styling: CSS variables, flexbox, grid, animations, glassmorphism |
| **Vanilla JavaScript** | ES2022 | Async/await, fetch API, DOM, event listeners, setInterval |
| **Chart.js** | v4.4.0 | Line charts, bar charts, sparklines — loaded via jsDelivr CDN |
| **Google Fonts** | — | `Inter` for body text, `Space Grotesk` for numbers — via CDN |
| **Canvas API** | Built-in | Custom-drawn AQI semicircular gauge (no library used) |

> **No React. No Vue. No Angular. No webpack. No npm. No build step.**
> The entire frontend is 3 files: `index.html`, `styles.css`, `app.js`.

### Backend

| Tool | Version | Purpose |
|------|---------|---------|
| **Python 3** | ≥ 3.7 | Server language — pre-installed on macOS/Linux |
| **`http.server`** | stdlib | Runs the HTTP server — handles GET and POST requests |
| **`json`** | stdlib | Serialises data to JSON for API responses |
| **`math`** | stdlib | Mathematical clamping and calculations |
| **`random`** | stdlib | Adds realistic noise to predictions |
| **`datetime`** | stdlib | Timestamps, current hour detection for patterns |
| **`urllib.parse`** | stdlib | Parses query string parameters in GET requests |

> **Zero pip installs. Zero external dependencies. Just Python 3.**

### External APIs Used
**None.** All data is generated internally by the AI Engine. This was a deliberate design choice — no API keys, no rate limits, no costs.

---

## 📁 Project Structure

```
ai powered- prototype/
│
├── index.html          # Main HTML — all UI structure, tabs, cards, canvases
├── styles.css          # All CSS — layout, colours, animations, responsiveness
├── app.js              # Frontend logic — charts, API client, event handlers
├── server.py           # Python backend — HTTP server + AI Engine + REST API
└── README.md           # This file
```

### File Responsibilities

**`index.html`** — Defines the skeleton:
- Header with city selector and live clock
- Tab navigation (Overview / Traffic / AQI / Energy)
- Pipeline status bar with backend status indicator
- KPI cards, chart canvases, input panels, zone grid
- Footer

**`styles.css`** — Defines the look:
- CSS custom properties (design tokens for colours, spacing)
- Responsive grid layouts using CSS Grid and Flexbox
- Glassmorphism card effects, animated LIVE pulse dot
- Slider gradient styling, badge colours, sparkline containers

**`app.js`** — Defines the behaviour:
- `apiClient` — fetches data from Python backend; falls back gracefully
- `AIEngine` — local JS fallback simulation engine
- `initCharts()` — creates all Chart.js instances
- `runUpdate()` — the main loop, called every 3 seconds
- Tab switching, slider interactions, city change handling

**`server.py`** — Defines the backend:
- `SmartCityHandler` — HTTP request router (GET/POST/OPTIONS)
- `AIEngine` class — all prediction formulas
- Static file serving (serves the frontend files)
- CORS headers (allows browser fetch from same machine)
- Full REST API with 8 endpoints

---

## 🔌 REST API Reference

Base URL: `http://localhost:8080/api`

All endpoints return `Content-Type: application/json` with CORS headers.

---

### `GET /api/cities`
Returns configuration for all supported cities.

**Response:**
```json
{
  "cities": {
    "delhi": {
      "name": "Delhi",
      "baseTraffic": 74,
      "baseAQI": 188,
      "baseEnergy": 4800,
      "zones": ["Connaught Place", "Karol Bagh", "..."]
    }
  }
}
```

---

### `GET /api/live/:city`
Returns a live telemetry snapshot for the given city.

**Example:** `GET /api/live/delhi`

**Response:**
```json
{
  "city": "delhi",
  "timestamp": "2026-03-29T19:27:01.419000",
  "hour": 19,
  "traffic": 61.49,
  "aqi": 291.74,
  "energy": 6532.4,
  "trafficLevel": "High",
  "aqiCategory": "Poor",
  "energyLevel": "Overload"
}
```

---

### `GET /api/forecast/:city`
Returns 24-hour hourly forecast arrays for traffic and energy.

**Query params:** `weather`, `weekend`, `season`, `activity`

**Example:** `GET /api/forecast/mumbai?weather=rainy&weekend=true`

**Response:**
```json
{
  "city": "mumbai",
  "hours": ["00:00", "01:00", "...", "23:00"],
  "traffic": [12.4, 8.1, "...", 21.3],
  "energy": [3200, 3050, "...", 4100]
}
```

---

### `GET /api/zones/:city`
Returns per-neighbourhood zone health data.

**Example:** `GET /api/zones/delhi?weather=sunny`

**Response:**
```json
{
  "city": "delhi",
  "zones": [
    { "zone": "Connaught Place", "value": 68.2, "level": "Medium" },
    { "zone": "Gurgaon",         "value": 82.5, "level": "Critical" }
  ],
  "timestamp": "2026-03-29T19:27:01.419000"
}
```

---

### `GET /api/model/confidence`
Returns current AI model accuracy scores.

**Response:**
```json
{
  "lstm": 87.3,
  "gnn": 79.8,
  "ensemble": 91.2,
  "average": 86.1,
  "timestamp": "2026-03-29T19:27:01.419000"
}
```

---

### `POST /api/predict/traffic`
Predicts traffic congestion for given parameters.

**Request body:**
```json
{
  "city": "delhi",
  "hour": 8,
  "weekend": false,
  "weather": "rainy"
}
```

**Response:**
```json
{
  "city": "delhi",
  "hour": 8,
  "traffic": 84.3,
  "level": "Critical",
  "timestamp": "..."
}
```

---

### `POST /api/predict/aqi`
Predicts AQI for given environmental conditions.

**Request body:**
```json
{
  "city": "delhi",
  "traffic": 80,
  "humidity": 72,
  "temp": 35
}
```

**Response:**
```json
{
  "aqi": 318.5,
  "category": "Very Poor",
  "timestamp": "..."
}
```

---

### `POST /api/predict/energy`
Predicts energy demand for given inputs.

**Request body:**
```json
{
  "city": "mumbai",
  "hour": 14,
  "season": "summer",
  "activity": 85
}
```

**Response:**
```json
{
  "energy": 7842.1,
  "level": "Peak",
  "breakdown": {
    "industrial": 2744.7,
    "residential": 2195.8,
    "commercial": 1725.3,
    "transport": 1176.3
  },
  "timestamp": "..."
}
```

---

## 🚀 Getting Started (Run Locally)

### Prerequisites
- **Python 3.7+** (pre-installed on macOS and most Linux systems)
- A modern web browser (Chrome, Firefox, Safari, Edge)

### Steps

```bash
# 1. Navigate to the project folder
cd "ai powered- prototype"

# 2. Start the backend server
python3 server.py

# 3. Open your browser and go to:
#    http://localhost:8080
```

You should see the server output:
```
============================================================
  AI Smart City Intelligence System — Backend API
============================================================
  Server running at:  http://localhost:8080
  Dashboard UI:       http://localhost:8080/index.html
  ...
============================================================
```

### Stop the Server
Press `Ctrl + C` in the terminal.

### Test the API Directly
```bash
# Live snapshot for Delhi
curl http://localhost:8080/api/live/delhi

# 24-hour forecast for Mumbai (rainy, weekend)
curl "http://localhost:8080/api/forecast/mumbai?weather=rainy&weekend=true"

# Predict traffic via POST
curl -X POST http://localhost:8080/api/predict/traffic \
  -H "Content-Type: application/json" \
  -d '{"city":"delhi","hour":8,"weekend":false,"weather":"rainy"}'
```

---

## 🌐 Free Deployment Guide

### Option 1 — Render.com (Full Stack — Recommended ⭐)
Runs the Python backend + serves frontend. Free tier.

1. Push your project to a GitHub repository
2. Sign up at [render.com](https://render.com) (no credit card needed)
3. Click **New → Web Service** → connect your GitHub repo
4. Configure:
   - **Runtime:** Python 3
   - **Start Command:** `python3 server.py`
5. Before deploying, update `server.py`:
   ```python
   PORT = int(os.environ.get("PORT", 8080))
   HOST = "0.0.0.0"   # required on cloud
   ```
6. Deploy → get a free `https://your-app.onrender.com` URL

> Free tier sleeps after 15 min of inactivity. Wakes on first request (~30s).

---

### Option 2 — GitHub Pages (Frontend Only — Simplest)
Frontend only — runs in offline/JS simulation mode.

1. Push `index.html`, `styles.css`, `app.js` to a GitHub repo
2. Go to **Settings → Pages → Source → main → / (root)**
3. Live at: `https://<username>.github.io/<repo-name>`

---

### Option 3 — Railway.app (Full Stack)
1. Go to [railway.app](https://railway.app) → Login with GitHub
2. **New Project → Deploy from GitHub repo**
3. Set Start Command: `python3 server.py`
4. Add env var: `PORT = 3000` and update `server.py` (same as Option 1)
5. Live `https://your-app.up.railway.app` URL

---

### Deployment Comparison

| Platform | Frontend | Backend (Python) | Always On | Cost |
|----------|:--------:|:----------------:|:---------:|------|
| Render.com | ✅ | ✅ | ❌ (sleeps) | Free |
| Railway.app | ✅ | ✅ | ✅ | ~Free |
| GitHub Pages | ✅ | ❌ | ✅ | Free |
| Vercel | ✅ | ❌ | ✅ | Free |

---

## 🎤 Interview Talking Points

Use these when explaining your project to an interviewer.

---

### "What does this project do?"
> "It's a real-time smart city dashboard that monitors traffic congestion, air quality (AQI), and energy consumption across Delhi, Mumbai, and Bangalore. It uses a Python REST API as the backend to serve predictions computed by a simulated AI engine, and the frontend renders everything as live charts that update every 3 seconds."

---

### "What's the tech stack and why did you choose it?"
> "The frontend is built with plain HTML, CSS, and JavaScript — no frameworks — which means zero build complexity and instant load times. Chart.js handles all the data visualisation. The backend is pure Python 3 using only the standard library, so there's nothing to install. I chose this stack deliberately to show that you can build a production-quality prototype without any heavy dependencies."

---

### "How does the AI work?"
> "The AI engine simulates an LSTM + GNN hybrid model. LSTM is ideal for time-series data like traffic patterns across the day. GNN models spatial relationships between city zones. In this prototype, I've implemented the mathematical intuition behind these models — hourly patterns, city-specific base values, weather modifiers, and seasonal factors — rather than training an actual neural network. This lets the demo run entirely offline with no GPU or cloud ML service needed."

---

### "Why no external APIs?"
> "It was a deliberate choice. Real smart city IoT APIs are expensive, rate-limited, and require government partnerships. By building an internal AI engine, the prototype is fully self-contained, always available, and demonstrates the system design without being blocked by API restrictions. In production, you'd simply swap the prediction functions to call real sensor APIs — everything else stays the same."

---

### "How would you scale this for production?"
> "Several ways: Replace the Python `http.server` with FastAPI or Flask for better performance and async support. Swap the simulated AI engine with a real trained LSTM model using TensorFlow or PyTorch. Connect IoT sensor APIs (e.g. CPCB for AQI, Smart City data portals for traffic). Add a time-series database like InfluxDB for historical data. Use WebSockets instead of polling for true real-time streaming. Deploy on AWS/GCP with horizontal scaling."

---

### "What problem does this solve?"
> "Urban decision-makers currently rely on delayed, manual reports to manage city infrastructure. A real AI dashboard like this would give them live situational awareness, predictive alerts before congestion or grid overloads happen, and a single interface covering traffic, air quality, and energy together. This prototype demonstrates the UX and data pipeline architecture for exactly that."

---

## 📄 License

MIT — Free to use, modify, and deploy.

---

*Built as a Smart City AI Prototype for urban planning demonstration purposes.*
