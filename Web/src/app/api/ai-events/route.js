import { NextResponse } from "next/server";
import { addRecord, appendAudit, getDb, updateRecord } from "@/backend/database/repository";
import { checkAiServiceHealth, runAiInference } from "@/backend/services/aiService";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const db = await getDb();
  const health = await checkAiServiceHealth();

  const events = category && category !== "all"
    ? db.aiEvents.filter((e) => e.category === category)
    : db.aiEvents;

  return NextResponse.json({
    events,
    models: db.aiModels,
    cameras: db.cameras,
    health,
  });
}

export async function POST(request) {
  const body = await request.json();
  const db = await getDb();
  const camera = db.cameras.find((c) => c.id === body.cameraId) || db.cameras[0];
  if (!camera) {
    return NextResponse.json(
      { error: "No cameras configured yet. Add a camera in Surveillance first." },
      { status: 400 }
    );
  }
  const category = body.category || "helmet";

  const event = await runAiInference({
    cameraId: camera.id,
    cameraName: camera.name,
    zone: camera.zone,
    category,
    snapshot: camera.previewImage,
  });

  await addRecord("aiEvents", event);
  await appendAudit({
    actor: event.model,
    role: "AI Engine",
    action: `Ran ${category.toUpperCase()} detection on ${camera.id} -> ${event.type}`,
    module: "AI Events",
  });

  if (event.severity === "Critical" || event.severity === "High") {
    await addRecord("notifications", {
      id: `not-${Date.now()}`,
      title: `${event.type} · ${camera.id}`,
      message: `${event.model} flagged ${Math.round(event.confidence * 100)}% confidence in ${camera.zone}.`,
      severity: event.severity,
      time: "Just now",
      read: false,
      href: "/ai-monitoring",
    });
  }

  return NextResponse.json({ event }, { status: 201 });
}

export async function PATCH(request) {
  const body = await request.json();
  const { target = "event", id, data } = body;
  if (!id || !data) {
    return NextResponse.json({ error: "Target id and update payload required." }, { status: 400 });
  }
  const collection = target === "model" ? "aiModels" : "aiEvents";
  const updated = await updateRecord(collection, id, data);
  if (!updated) return NextResponse.json({ error: "Record not found." }, { status: 404 });
  await appendAudit({ action: `Updated ${target} (${id})`, module: "AI Events" });
  return NextResponse.json({ item: updated });
}
