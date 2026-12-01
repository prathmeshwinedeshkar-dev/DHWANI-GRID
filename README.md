# DHWANI-GRID — Live CPCB Silence Zone Telemetry

**DHWANI-GRID** is a real-time, crowd-sourced acoustic monitoring and environmental mapping platform designed to audit noise pollution around educational institutions and notified **Silence Zones** under India's *Noise Pollution (Regulation and Control) Rules, 2000*.

Instead of relying on static survey charts, DHWANI-GRID turns any smartphone into a calibrated environmental sensor node using browser-native **Web Audio API** and **GPS Geolocation**, plotting live decibel (`dB(A)`) readings onto an interactive dark geospatial heatmap.

---

## Core Environmental Problem
Under Central Pollution Control Board (CPCB) norms, areas within **100 meters** of educational institutions, hospitals, and courts are designated **Silence Zones** with a statutory daytime limit of **50 dB(A)** (and **40 dB(A)** at night). However, rapid urban construction, vehicular honking at campus gates, and loudspeaker usage routinely push ambient noise levels past **75–85 dB(A)**, impacting student concentration and auditory health.

---

## Key Features
* **Browser-Native Acoustic Sensor:** Samples 3 seconds of ambient sound using `AudioContext` and `AnalyserNode`, computing Root Mean Square (RMS) energy to estimate `dB(A)` intensity without requiring app installation.
* **Live 32-Band Frequency Visualizer:** Real-time HTML5 `<canvas>` audio spectrum analyzer providing instant visual feedback during acoustic sampling.
* **100m CPCB Geofence Perimeter:** Maps the statutory 100-meter Silence Zone boundary around the campus using Leaflet.js and CartoDB Dark Matter tiles.
* **Instant QR Crowd-Testing:** Auto-generates a scannable QR code linked to the live deployment URL so classroom participants or field surveyors can contribute simultaneous readings.
* **Automated Violation Alerts:** Flags readings exceeding **65 dB(A)** with expanding crimson shockwave markers, live toast alerts, and dynamic **Average Campus $L_{eq}$** calculations.
* **Field Baseline + Simulator Fallback:** Combines geo-tagged physical field survey logs with a manual intensity simulator for restricted browsers.

---

## Tech Stack
* **Frontend:** HTML5, CSS3 (Glassmorphic Dark Telemetry UI), Vanilla JavaScript (ES6+)
* **Mapping & Geospatial:** Leaflet.js, CartoDB Dark Matter Vector Tiles
* **Audio Processing:** Web Audio API (`getUserMedia`, `AnalyserNode`)
* **QR Generation:** QRCode.js
* **Real-Time Sync (Optional):** Firebase Realtime Database REST API

---

## How to Run & Test Locally or on GitHub Pages
1. Clone or host this repository using **GitHub Pages** (`Settings` $\rightarrow$ `Pages` $\rightarrow$ `Deploy from branch: main`).
2. Open the live HTTPS URL on a laptop (Projector View) and scan the on-screen QR code using a smartphone.
3. Grant **Microphone** and **Location** permissions when prompted.
4. Tap **MEASURE 3s & PIN LOCATION** to capture ambient sound and plot your live node on the map.

---

## Repository Structure
```text
├── index.html   # Main dashboard layout, HUD metrics, and QR projector modal
├── style.css    # Dark obsidian glassmorphic theme, animations, and responsive grid
├── app.js       # Web Audio RMS dB calculation, Leaflet map logic, and live sync
└── README.md    # Project documentation and environmental compliance overview
