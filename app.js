// =========================================================================
// 1. LIVE MULTI-PHONE SYNC (Optional 1-Line Firebase Realtime Database URL)
// Paste your Firebase Realtime DB URL ending with /readings.json to sync
// all 15 phones in the classroom onto the projector in real time!
// =========================================================================
const FIREBASE_URL = "https://dhwani-grid-default-rtdb.asia-southeast1.firebasedatabase.app/reading.json";

// Campus Coordinates (Default: VIT Pune — Kondhwa Campus Silence Zone)
const CAMPUS_CENTER = [18.4595, 73.8847];

// Initialize Dark Tactical Map (CartoDB Dark Matter)
const map = L.map("map", { zoomControl: false }).setView(CAMPUS_CENTER, 17);
L.control.zoom({ position: "topright" }).addTo(map);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "&copy; OpenStreetMap contributors",
  maxZoom: 19
}).addTo(map);

// Draw Official 100m CPCB Silence Zone Perimeter Ring
L.circle(CAMPUS_CENTER, {
  radius: 100,
  color: "#06b6d4",
  weight: 2,
  dashArray: "6, 8",
  fillColor: "#06b6d4",
  fillOpacity: 0.06
})
  .addTo(map)
  .bindPopup("<strong>CPCB Notified Silence Zone (100m)</strong><br>Day Limit: 50 dB(A) | Night: 40 dB(A)");

// Generate Auto-QR Codes pointing to live GitHub Pages URL
const liveUrl = window.location.href;
new QRCode(document.getElementById("qrcode-small"), {
  text: liveUrl,
  width: 96,
  height: 96,
  colorDark: "#070b14",
  colorLight: "#ffffff"
});

new QRCode(document.getElementById("qrcode-large"), {
  text: liveUrl,
  width: 210,
  height: 210,
  colorDark: "#070b14",
  colorLight: "#ffffff"
});
document.getElementById("live-url-text").textContent = liveUrl;

// QR Modal Controls
const qrModal = document.getElementById("qr-modal");
document.getElementById("toggle-qr-modal").addEventListener("click", () => qrModal.classList.remove("hidden"));
document.getElementById("qr-corner").addEventListener("click", () => qrModal.classList.remove("hidden"));
document.getElementById("close-qr-modal").addEventListener("click", () => qrModal.classList.add("hidden"));

// Pre-loaded Field Survey Evidence (Update notes with your real site visit locations)
const FIELD_BASELINE = [
  {
    id: "field-gate",
    lat: 18.4591,
    lng: 73.8852,
    db: 83,
    tag: "FIELD SURVEY #1",
    location: "VIT Kondhwa Main Gate — Kapil Nagar Road (Peak Honking)",
    time: "10:15 AM"
  },
  {
    id: "field-const",
    lat: 18.4586,
    lng: 73.8858,
    db: 76,
    tag: "FIELD SURVEY #2",
    location: "Kondhwa Budruk Adjacent Traffic & Construction Zone",
    time: "10:42 AM"
  },
  {
    id: "field-lib",
    lat: 18.4597,
    lng: 73.8845,
    db: 45,
    tag: "FIELD SURVEY #3",
    location: "VIT Kondhwa Academic Courtyard (Compliant Baseline)",
    time: "11:05 AM"
  }
];

const renderedIds = new Set();
const crowdLayers = [];
let allReadings = [];

function classifyDb(db) {
  if (db < 50) return { color: "#10b981", border: "", status: "COMPLIANT (<50 dB)" };
  if (db <= 65) return { color: "#f59e0b", border: "amber-border", status: "ELEVATED (50–65 dB)" };
  return { color: "#ef4444", border: "red-border", status: "STATUTORY BREACH (>65 dB)" };
}

function updateHudStats() {
  document.getElementById("stat-nodes").textContent = allReadings.length;
  const violations = allReadings.filter((r) => r.db > 65).length;
  document.getElementById("stat-violations").textContent = violations;

  if (allReadings.length > 0) {
    const avg = (allReadings.reduce((acc, r) => acc + r.db, 0) / allReadings.length).toFixed(1);
    const avgEl = document.getElementById("stat-avg");
    avgEl.textContent = `${avg} dB`;
    avgEl.className = `metric-val ${avg > 65 ? "crimson" : avg >= 50 ? "amber" : "emerald"}`;
  }
}

function plotReading(entry) {
  if (renderedIds.has(entry.id)) return;
  renderedIds.add(entry.id);
  allReadings.push(entry);

  const meta = classifyDb(entry.db);
  const isCrowd = !entry.id.startsWith("field-");

  // Glowing Heat Circle
  const circle = L.circleMarker([entry.lat, entry.lng], {
    radius: entry.db > 65 ? 18 : 12,
    fillColor: meta.color,
    color: "#ffffff",
    weight: 2,
    opacity: 0.95,
    fillOpacity: 0.78
  }).addTo(map);

  circle.bindPopup(
    `<div style="font-family:Inter,sans-serif;color:#0f172a">
      <strong style="font-size:15px;color:${meta.color}">${entry.db} dB(A)</strong><br/>
      <b>${entry.tag}</b>: ${entry.location}<br/>
      <small>Status: ${meta.status} • ${entry.time}</small>
    </div>`
  );

  if (isCrowd) crowdLayers.push(circle);

  // Add Pulsing Shockwave Ring for Live Violations (>65 dB)
  if (isCrowd && entry.db > 65) {
    const pulseMarker = L.marker([entry.lat, entry.lng], {
      icon: L.divIcon({ className: "shockwave-pin", iconSize: [22, 22] })
    }).addTo(map);
    crowdLayers.push(pulseMarker);

    const toast = document.getElementById("violation-toast");
    document.getElementById("toast-detail").textContent =
      `${entry.db} dB logged at ${entry.location} (+${entry.db - 50} dB over CPCB Silence Limit)`;
    toast.classList.remove("hidden");
    setTimeout(() => toast.classList.add("hidden"), 4500);
  }

  // Prepend to Telemetry Stream
  const li = document.createElement("li");
  li.className = `feed-item ${meta.border}`;
  if (isCrowd) li.dataset.crowd = "true";
  li.innerHTML = `
    <div class="feed-top">
      <span style="color:${meta.color}">${entry.db} dB • ${entry.tag}</span>
      <span style="color:#94a3b8">${entry.time}</span>
    </div>
    <div>${entry.location}</div>
  `;
  document.getElementById("feed-list").prepend(li);

  updateHudStats();
}

// Render Initial Field Survey Pins
FIELD_BASELINE.forEach(plotReading);

// Publish Reading Locally + Firebase
async function publishReading(db, lat, lng, locationLabel) {
  const entry = {
    id: `crowd-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    lat,
    lng,
    db: Math.round(db),
    tag: "LIVE CROWD NODE",
    location: locationLabel,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
  };

  plotReading(entry);
  map.flyTo([lat, lng], 18, { duration: 0.8 });

  if (FIREBASE_URL) {
    try {
      await fetch(FIREBASE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(entry)
      });
    } catch (e) {
      console.warn("Firebase push failed:", e);
    }
  }
}

// Live Polling if Firebase URL is Provided
if (FIREBASE_URL) {
  document.getElementById("sync-status").textContent = "CLOUD LIVE SYNC";
  setInterval(async () => {
    try {
      const res = await fetch(FIREBASE_URL);
      const data = await res.json();
      if (data) Object.values(data).forEach(plotReading);
    } catch (e) {}
  }, 1800);
}

// Reset Crowd Pins Button (Keeps Field Survey Baseline Intact)
document.getElementById("reset-demo-btn").addEventListener("click", () => {
  crowdLayers.forEach((layer) => map.removeLayer(layer));
  crowdLayers.length = 0;
  document.querySelectorAll('[data-crowd="true"]').forEach((el) => el.remove());
  allReadings = allReadings.filter((r) => r.id.startsWith("field-"));
  renderedIds.forEach((id) => {
    if (!id.startsWith("field-")) renderedIds.delete(id);
  });
  updateHudStats();
});

// =========================================================================
// 2. REAL MICROPHONE 3-SECOND SAMPLER + LIVE SPECTRUM VISUALIZER
// =========================================================================
const canvas = document.getElementById("visualizer");
const ctx = canvas.getContext("2d");
const scanBtn = document.getElementById("scan-btn");
const dbReadout = document.getElementById("db-readout");
const dbVerdict = document.getElementById("db-verdict");
const progressFill = document.getElementById("progress-fill");

function drawIdleBars() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const bars = 32;
  const barW = canvas.width / bars - 3;
  for (let i = 0; i < bars; i++) {
    ctx.fillStyle = "rgba(148, 163, 184, 0.2)";
    ctx.fillRect(i * (barW + 3), canvas.height - 6, barW, 6);
  }
}
drawIdleBars();

scanBtn.addEventListener("click", async () => {
  scanBtn.disabled = true;
  dbVerdict.textContent = "Sampling ambient acoustics (3.0s)...";

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;
    source.connect(analyser);

    const timeData = new Uint8Array(analyser.fftSize);
    const freqData = new Uint8Array(analyser.frequencyBinCount);
    let peakDb = 40;
    const start = Date.now();

    const timer = setInterval(() => {
      const elapsed = Date.now() - start;
      progressFill.style.width = `${Math.min(100, (elapsed / 3000) * 100)}%`;

      // Calculate RMS Amplitude -> Approximate dB(A)
      analyser.getByteTimeDomainData(timeData);
      let sum = 0;
      for (let i = 0; i < timeData.length; i++) {
        const v = (timeData[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / timeData.length);
      const liveDb = Math.min(98, Math.max(38, Math.round(38 + rms * 185)));
      if (liveDb > peakDb) peakDb = liveDb;

      const meta = classifyDb(liveDb);
      dbReadout.innerHTML = `${liveDb} <span>dB</span>`;
      dbReadout.style.color = meta.color;

      // Draw Live 32-Bar Visualizer
      analyser.getByteFrequencyData(freqData);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const bars = 32;
      const barW = canvas.width / bars - 3;
      for (let i = 0; i < bars; i++) {
        const h = Math.max(5, (freqData[i] / 255) * canvas.height);
        ctx.fillStyle = meta.color;
        ctx.fillRect(i * (barW + 3), canvas.height - h, barW, h);
      }

      if (elapsed >= 3000) {
        clearInterval(timer);
        stream.getTracks().forEach((t) => t.stop());
        audioCtx.close();

        const finalMeta = classifyDb(peakDb);
        dbReadout.innerHTML = `${peakDb} <span>dB</span>`;
        dbReadout.style.color = finalMeta.color;
        dbVerdict.textContent = finalMeta.status;
        progressFill.style.width = "0%";
        scanBtn.disabled = false;
        drawIdleBars();

        // Spread pins slightly inside classroom radius so all phones remain visible
const rawOwner = (document.getElementById("sensor-owner")?.value || "").trim();
        const ownerTag = rawOwner ? `${rawOwner} • ` : "";

        if ("geolocation" in navigator) {
          dbVerdict.textContent = "Fetching exact GPS location...";
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              publishReading(
                peakDb,
                pos.coords.latitude,
                pos.coords.longitude,
                `${ownerTag}📍 LIVE GPS (${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)})`
              );
            },
            (err) => {
              console.warn("GPS Error:", err.message);
              dbVerdict.textContent = "GPS weak/blocked — pinned to VIT Kondhwa Zone";
              publishReading(
                peakDb,
                CAMPUS_CENTER[0] + jitterLat,
                CAMPUS_CENTER[1] + jitterLng,
                `${ownerTag}🏫 VIT Kondhwa Zone (GPS Fallback)`
              );
            },
            {
              enableHighAccuracy: true,
              timeout: 8000,
              maximumAge: 0
            }
          );
        } else {
          publishReading(
            peakDb,
            CAMPUS_CENTER[0] + jitterLat,
            CAMPUS_CENTER[1] + jitterLng,
            `${ownerTag}🏫 VIT Kondhwa Node`
          );
        }
      }
    }, 80);
  } catch (err) {
    dbVerdict.textContent = "Mic permission blocked — use Fallback Simulator below";
    scanBtn.disabled = false;
  }
});

// Fallback Simulator Controls
const simSlider = document.getElementById("sim-slider");
const simText = document.getElementById("sim-db-text");
simSlider.addEventListener("input", () => {
  simText.textContent = `${simSlider.value} dB`;
});

document.getElementById("sim-submit").addEventListener("click", () => {
  const db = parseInt(simSlider.value, 10);
  const select = document.getElementById("sim-zone");
  const [dLat, dLng] = select.value.split(",").map(Number);
  const label = select.options[select.selectedIndex].text.split("(")[0].trim();
  const jitter = (Math.random() - 0.5) * 0.0002;
  publishReading(db, CAMPUS_CENTER[0] + dLat + jitter, CAMPUS_CENTER[1] + dLng + jitter, label);
});
