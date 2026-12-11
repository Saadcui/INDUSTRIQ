// Adapter for the Python FastAPI AI Inference Service (port 8000 by default)
// Falls back to deterministic industrial detection simulation when FASTAPI_AI_URL is offline.

const FASTAPI_URL = process.env.FASTAPI_AI_URL || "http://127.0.0.1:8000";

export async function checkAiServiceHealth() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1200);
    const res = await fetch(`${FASTAPI_URL}/health`, { signal: controller.signal, cache: "no-store" });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      return { connected: true, endpoint: FASTAPI_URL, details: data };
    }
  } catch {
    // FastAPI service offline — use local edge simulation mode
  }
  return {
    connected: false,
    endpoint: FASTAPI_URL,
    mode: "Edge Simulation Mode",
    details: { modelsLoaded: 5, avgLatencyMs: 17 },
  };
}

export async function runAiInference({ cameraId, cameraName, zone, category, snapshot }) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(`${FASTAPI_URL}/api/detection/infer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ camera_id: cameraId, category }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // Graceful fallback simulation
  }

  const presets = {
    fire: {
      type: "Thermal Flame Signature",
      model: "PyroGuard-YOLOv9",
      confidence: 0.93,
      severity: "Critical",
      boxes: [{ label: "Flame Hotspot 93%", x: 54, y: 40, w: 18, h: 24, color: "#dc2626" }],
      summary: `Simulated FastAPI PyroGuard scan on ${cameraName}: localized thermal flare detected.`,
    },
    smoke: {
      type: "Particulate Smoke Haze",
      model: "SmokePlume-Net",
      confidence: 0.87,
      severity: "High",
      boxes: [{ label: "Smoke Plume 87%", x: 42, y: 20, w: 26, h: 22, color: "#d97706" }],
      summary: `Simulated FastAPI SmokePlume scan on ${cameraName}: particulate density above baseline.`,
    },
    helmet: {
      type: "Missing Safety Helmet",
      model: "HardHat-Vision",
      confidence: 0.92,
      severity: "High",
      boxes: [{ label: "No Helmet 92%", x: 45, y: 30, w: 14, h: 34, color: "#ea580c" }],
      summary: `Simulated FastAPI HardHat-Vision scan on ${cameraName}: operator detected without helmet.`,
    },
    ppe: {
      type: "Improper PPE (Missing Vest)",
      model: "PPE-Shield MultiClass",
      confidence: 0.89,
      severity: "Medium",
      boxes: [{ label: "Missing Vest 89%", x: 52, y: 36, w: 15, h: 35, color: "#d97706" }],
      summary: `Simulated FastAPI PPE-Shield scan on ${cameraName}: missing reflective safety vest.`,
    },
    worker: {
      type: "Worker Activity & Zone Count",
      model: "WorkerTrack-ByteSORT",
      confidence: 0.97,
      severity: "Info",
      boxes: [
        { label: "Worker #1 97%", x: 24, y: 34, w: 13, h: 36, color: "#2563eb" },
        { label: "Worker #2 95%", x: 58, y: 38, w: 12, h: 34, color: "#16a34a" },
      ],
      summary: `Simulated FastAPI WorkerTrack scan on ${cameraName}: 2 active workers tracked in ${zone}.`,
    },
  };

  const preset = presets[category] || presets.worker;
  const now = new Date();
  return {
    id: `EVT-${Math.floor(9050 + Math.random() * 900)}`,
    category,
    type: preset.type,
    cameraId,
    cameraName,
    zone,
    confidence: preset.confidence,
    severity: preset.severity,
    status: preset.severity === "Critical" || preset.severity === "High" ? "Open Alert" : "Normal",
    model: preset.model,
    timestamp: now.toISOString(),
    displayTime: now.toTimeString().slice(0, 8),
    snapshot: snapshot || "/images/cctv-assembly.jpg",
    boxes: preset.boxes,
    summary: preset.summary,
  };
}
