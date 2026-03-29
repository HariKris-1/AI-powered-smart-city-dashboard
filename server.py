#!/usr/bin/env python3
"""
╔══════════════════════════════════════════════════════════════════╗
║   AI SMART CITY INTELLIGENCE SYSTEM — Backend API Server         ║
║   Pure Python 3 · No dependencies · REST JSON API                ║
║   Endpoints:                                                      ║
║     GET /api/cities            → all city configs                 ║
║     GET /api/live/:city        → live telemetry snapshot          ║
║     POST /api/predict/traffic  → traffic prediction               ║
║     POST /api/predict/aqi      → AQI prediction                   ║
║     POST /api/predict/energy   → energy prediction                ║
║     GET /api/forecast/:city    → 24-h forecast for all metrics    ║
║     GET /api/zones/:city       → zone health data                 ║
║     GET /api/model/confidence  → AI model accuracy scores         ║
╚══════════════════════════════════════════════════════════════════╝
"""

import json
import math
import random
import time
from datetime import datetime
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse, parse_qs

# ─── CONSTANTS ────────────────────────────────────────────────────

PORT = 8080
HOST = "localhost"

CITY_CONFIGS = {
    "delhi": {
        "name": "Delhi", "flag": "🏛️",
        "baseTraffic": 74, "baseAQI": 188, "baseEnergy": 4800,
        "zones": ["Connaught Place", "Karol Bagh", "Noida", "Gurgaon", "Lajpat Nagar", "Dwarka"],
        "lat": 28.6139, "lon": 77.2090
    },
    "mumbai": {
        "name": "Mumbai", "flag": "🌊",
        "baseTraffic": 68, "baseAQI": 128, "baseEnergy": 5400,
        "zones": ["Bandra", "Andheri", "Dadar", "Powai", "Lower Parel", "Thane"],
        "lat": 19.0760, "lon": 72.8777
    },
    "bangalore": {
        "name": "Bangalore", "flag": "🌿",
        "baseTraffic": 62, "baseAQI": 92, "baseEnergy": 3900,
        "zones": ["Koramangala", "Whitefield", "Indiranagar", "BTM Layout", "MG Road", "Hebbal"],
        "lat": 12.9716, "lon": 77.5946
    }
}

# Hourly traffic congestion pattern (0-100) for hours 0-23
TRAFFIC_PATTERN = [
    12, 9, 7, 6, 6, 10, 25, 60, 82, 72, 62, 65,
    70, 66, 62, 66, 75, 88, 78, 62, 52, 42, 32, 22
]

# Hourly energy demand normalised pattern (0-100)
ENERGY_PATTERN = [
    62, 57, 54, 51, 52, 59, 70, 78, 85, 88, 90, 92,
    90, 87, 88, 90, 92, 94, 90, 84, 78, 73, 68, 64
]

WEATHER_MODS = {"sunny": 1.00, "cloudy": 1.06, "rainy": 1.38, "foggy": 1.28}
SEASON_MODS  = {"summer": 1.55, "monsoon": 1.18, "winter": 1.32, "spring": 1.02}

# ─── HELPERS ──────────────────────────────────────────────────────

def clamp(v, lo, hi):
    return max(lo, min(hi, v))

def noise(scale=1.0):
    return (random.random() - 0.5) * 2 * scale

# ─── AI ENGINE (server-side) ──────────────────────────────────────

class AIEngine:

    @staticmethod
    def predict_traffic(hour, weekend, weather, city_base):
        hour = int(round(hour)) % 24
        pattern   = TRAFFIC_PATTERN[hour] / 100
        city_mod  = city_base / 75
        w_mod     = WEATHER_MODS.get(weather, 1.0)
        day_mod   = 0.62 if weekend else 1.0
        n         = noise(4.5)
        return round(clamp(pattern * 100 * city_mod * w_mod * day_mod + n, 3, 100), 2)

    @staticmethod
    def predict_aqi(traffic, humidity, temp, city_base):
        base   = traffic * (city_base / 100) * 2.6
        h_fact = 1.45 if humidity > 72 else (1.15 if humidity > 55 else 1.0)
        t_fact = 1.28 if temp > 37 else (1.12 if temp > 30 else 1.0)
        n      = noise(9)
        return round(clamp(base * h_fact * t_fact + n, 8, 500), 2)

    @staticmethod
    def predict_energy(hour, season, activity, city_base):
        hour   = int(round(hour)) % 24
        pattern = ENERGY_PATTERN[hour] / 100
        s_mod  = SEASON_MODS.get(season, 1.0)
        a_mod  = 0.45 + (activity / 100) * 0.85
        n      = noise(45)
        return round(clamp(city_base * pattern * s_mod * a_mod + n, 400, 10000), 2)

    @staticmethod
    def forecast_traffic_24h(weekend, weather, city_base):
        return [AIEngine.predict_traffic(h, weekend, weather, city_base) for h in range(24)]

    @staticmethod
    def forecast_energy_24h(season, activity, city_base):
        return [AIEngine.predict_energy(h, season, activity, city_base) for h in range(24)]

    @staticmethod
    def zone_health(city_key, base_traffic, weather):
        offsets = [-5, 8, -3, 12, -8, 6]
        w_mod   = {"sunny":1,"cloudy":1.05,"rainy":1.38,"foggy":1.25}.get(weather, 1)
        city    = CITY_CONFIGS[city_key]
        result  = []
        for i, zone in enumerate(city["zones"]):
            offset = offsets[i] if i < len(offsets) else 0
            val    = clamp(base_traffic * w_mod + offset + noise(6), 0, 100)
            result.append({"zone": zone, "value": round(val, 1)})
        return result

    @staticmethod
    def model_confidence():
        return {
            "lstm":     round(clamp(83 + random.random() * 9, 0, 100), 1),
            "gnn":      round(clamp(74 + random.random() * 10, 0, 100), 1),
            "ensemble": round(clamp(88 + random.random() * 7, 0, 100), 1)
        }

# ─── LIVE SNAPSHOT ────────────────────────────────────────────────

def live_snapshot(city_key, weather="sunny", weekend=False,
                  humidity=55, temp=28, season="summer", activity=70):
    city  = CITY_CONFIGS[city_key]
    hour  = datetime.now().hour
    t     = AIEngine.predict_traffic(hour, weekend, weather, city["baseTraffic"])
    a     = AIEngine.predict_aqi(t, humidity, temp, city["baseAQI"])
    e     = AIEngine.predict_energy(hour, season, activity, city["baseEnergy"])
    return {
        "city":      city_key,
        "timestamp": datetime.now().isoformat(),
        "hour":      hour,
        "traffic":   t,
        "aqi":       a,
        "energy":    e,
        "weather":   weather,
        "weekend":   weekend
    }

# ─── CATEGORIES ───────────────────────────────────────────────────

def traffic_level(v):
    if v < 30:  return "Low"
    if v < 60:  return "Medium"
    if v < 80:  return "High"
    return "Critical"

def aqi_category(v):
    if v <= 50:  return "Good"
    if v <= 100: return "Satisfactory"
    if v <= 200: return "Moderate"
    if v <= 300: return "Poor"
    if v <= 400: return "Very Poor"
    return "Severe"

def energy_level(v, base):
    r = v / base
    if r < 0.75: return "Low"
    if r < 1.10: return "Normal"
    if r < 1.35: return "Peak"
    return "Overload"

# ─── HTTP HANDLER ─────────────────────────────────────────────────

class SmartCityHandler(BaseHTTPRequestHandler):

    def log_message(self, format, *args):
        ts = datetime.now().strftime("%H:%M:%S")
        print(f"[{ts}]  {self.command:<6}  {self.path}")

    def send_json(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def send_error_json(self, msg, status=400):
        self.send_json({"error": msg}, status)

    def read_body_json(self):
        length = int(self.headers.get("Content-Length", 0))
        if length == 0:
            return {}
        return json.loads(self.rfile.read(length))

    # ── Route dispatcher ──────────────────────────────────────────

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        path   = parsed.path.rstrip("/")
        parts  = [p for p in path.split("/") if p]

        # Static file serving
        if not path.startswith("/api"):
            self._serve_static(path)
            return

        # API routes
        try:
            if path == "/api/cities":
                self._get_cities()

            elif len(parts) == 3 and parts[0] == "api" and parts[1] == "live":
                self._get_live(parts[2])

            elif len(parts) == 3 and parts[0] == "api" and parts[1] == "forecast":
                self._get_forecast(parts[2], parse_qs(parsed.query))

            elif len(parts) == 3 and parts[0] == "api" and parts[1] == "zones":
                self._get_zones(parts[2], parse_qs(parsed.query))

            elif path == "/api/model/confidence":
                self._get_model_confidence()

            else:
                self.send_error_json("Not found", 404)
        except Exception as ex:
            self.send_error_json(str(ex), 500)

    def do_POST(self):
        parsed = urlparse(self.path)
        path   = parsed.path.rstrip("/")

        try:
            if path == "/api/predict/traffic":
                self._post_predict_traffic()
            elif path == "/api/predict/aqi":
                self._post_predict_aqi()
            elif path == "/api/predict/energy":
                self._post_predict_energy()
            else:
                self.send_error_json("Not found", 404)
        except Exception as ex:
            self.send_error_json(str(ex), 500)

    # ── Static file serving ───────────────────────────────────────

    def _serve_static(self, path):
        import os
        MIME = {
            ".html": "text/html",
            ".css":  "text/css",
            ".js":   "application/javascript",
            ".png":  "image/png",
            ".ico":  "image/x-icon",
            ".json": "application/json",
        }
        base_dir = os.path.dirname(os.path.abspath(__file__))
        if path == "/" or path == "":
            path = "/index.html"
        file_path = os.path.join(base_dir, path.lstrip("/"))

        if not os.path.isfile(file_path):
            self.send_response(404)
            self.end_headers()
            self.wfile.write(b"404 Not Found")
            return

        ext  = os.path.splitext(file_path)[1]
        mime = MIME.get(ext, "application/octet-stream")
        with open(file_path, "rb") as f:
            content = f.read()
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    # ── API route handlers ─────────────────────────────────────────

    def _get_cities(self):
        self.send_json({"cities": CITY_CONFIGS})

    def _get_live(self, city_key):
        if city_key not in CITY_CONFIGS:
            return self.send_error_json(f"Unknown city: {city_key}", 404)
        snap = live_snapshot(city_key)
        city = CITY_CONFIGS[city_key]
        snap["trafficLevel"]  = traffic_level(snap["traffic"])
        snap["aqiCategory"]   = aqi_category(snap["aqi"])
        snap["energyLevel"]   = energy_level(snap["energy"], city["baseEnergy"])
        self.send_json(snap)

    def _get_forecast(self, city_key, qs):
        if city_key not in CITY_CONFIGS:
            return self.send_error_json(f"Unknown city: {city_key}", 404)
        city    = CITY_CONFIGS[city_key]
        weather = qs.get("weather", ["sunny"])[0]
        weekend = qs.get("weekend", ["false"])[0].lower() == "true"
        season  = qs.get("season", ["summer"])[0]
        activity = int(qs.get("activity", ["70"])[0])
        hours   = [f"{h:02d}:00" for h in range(24)]
        t_data  = AIEngine.forecast_traffic_24h(weekend, weather, city["baseTraffic"])
        e_data  = AIEngine.forecast_energy_24h(season, activity, city["baseEnergy"])
        self.send_json({
            "city": city_key, "hours": hours,
            "traffic": t_data, "energy": e_data
        })

    def _get_zones(self, city_key, qs):
        if city_key not in CITY_CONFIGS:
            return self.send_error_json(f"Unknown city: {city_key}", 404)
        city    = CITY_CONFIGS[city_key]
        weather = qs.get("weather", ["sunny"])[0]
        hour    = datetime.now().hour
        base_t  = AIEngine.predict_traffic(hour, False, weather, city["baseTraffic"])
        zones   = AIEngine.zone_health(city_key, base_t, weather)
        for z in zones:
            z["level"] = traffic_level(z["value"])
        self.send_json({"city": city_key, "zones": zones, "timestamp": datetime.now().isoformat()})

    def _get_model_confidence(self):
        conf = AIEngine.model_confidence()
        avg  = round((conf["lstm"] + conf["gnn"] + conf["ensemble"]) / 3, 1)
        self.send_json({**conf, "average": avg, "timestamp": datetime.now().isoformat()})

    def _post_predict_traffic(self):
        body    = self.read_body_json()
        city    = body.get("city", "delhi")
        if city not in CITY_CONFIGS:
            return self.send_error_json(f"Unknown city: {city}", 400)
        hour    = float(body.get("hour", datetime.now().hour))
        weekend = bool(body.get("weekend", False))
        weather = str(body.get("weather", "sunny"))
        base    = CITY_CONFIGS[city]["baseTraffic"]
        val     = AIEngine.predict_traffic(hour, weekend, weather, base)
        self.send_json({
            "city": city, "hour": hour, "weekend": weekend, "weather": weather,
            "traffic": val, "level": traffic_level(val),
            "timestamp": datetime.now().isoformat()
        })

    def _post_predict_aqi(self):
        body     = self.read_body_json()
        city     = body.get("city", "delhi")
        if city not in CITY_CONFIGS:
            return self.send_error_json(f"Unknown city: {city}", 400)
        traffic  = float(body.get("traffic", 60))
        humidity = float(body.get("humidity", 55))
        temp     = float(body.get("temp", 28))
        base     = CITY_CONFIGS[city]["baseAQI"]
        val      = AIEngine.predict_aqi(traffic, humidity, temp, base)
        self.send_json({
            "city": city, "traffic": traffic, "humidity": humidity, "temp": temp,
            "aqi": val, "category": aqi_category(val),
            "timestamp": datetime.now().isoformat()
        })

    def _post_predict_energy(self):
        body     = self.read_body_json()
        city     = body.get("city", "delhi")
        if city not in CITY_CONFIGS:
            return self.send_error_json(f"Unknown city: {city}", 400)
        hour     = float(body.get("hour", datetime.now().hour))
        season   = str(body.get("season", "summer"))
        activity = float(body.get("activity", 70))
        base     = CITY_CONFIGS[city]["baseEnergy"]
        val      = AIEngine.predict_energy(hour, season, activity, base)
        self.send_json({
            "city": city, "hour": hour, "season": season, "activity": activity,
            "energy": val, "level": energy_level(val, base),
            "breakdown": {
                "industrial":  round(val * 0.35, 1),
                "residential": round(val * 0.28, 1),
                "commercial":  round(val * 0.22, 1),
                "transport":   round(val * 0.15, 1)
            },
            "timestamp": datetime.now().isoformat()
        })

# ─── ENTRY POINT ──────────────────────────────────────────────────

if __name__ == "__main__":
    server = HTTPServer((HOST, PORT), SmartCityHandler)
    print("=" * 60)
    print("  AI Smart City Intelligence System — Backend API")
    print("=" * 60)
    print(f"  Server running at:  http://{HOST}:{PORT}")
    print(f"  Dashboard UI:       http://{HOST}:{PORT}/index.html")
    print(f"  API Base:           http://{HOST}:{PORT}/api/")
    print()
    print("  Available endpoints:")
    print("    GET  /api/cities")
    print("    GET  /api/live/<city>")
    print("    GET  /api/forecast/<city>")
    print("    GET  /api/zones/<city>")
    print("    GET  /api/model/confidence")
    print("    POST /api/predict/traffic")
    print("    POST /api/predict/aqi")
    print("    POST /api/predict/energy")
    print()
    print("  Press Ctrl+C to stop")
    print("=" * 60)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n  Server stopped.")
        server.server_close()
