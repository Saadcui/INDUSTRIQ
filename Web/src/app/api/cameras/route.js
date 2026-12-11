import { NextResponse } from "next/server";
import { addRecord, appendAudit, deleteRecord, getDb, updateRecord } from "@/backend/database/repository";

export async function GET() {
  const db = await getDb();
  return NextResponse.json({
    cameras: db.cameras,
    recordings: db.recordings,
    zones: db.zones,
  });
}

export async function POST(request) {
  const body = await request.json();
  if (!body.name || !body.zone) {
    return NextResponse.json({ error: "Camera name and zone are required." }, { status: 400 });
  }
  const db = await getDb();
  const nextNum = String(db.cameras.length + 1).padStart(2, "0");
  const created = await addRecord("cameras", {
    id: body.id || `CAM-${nextNum}`,
    name: body.name,
    zone: body.zone,
    streamUrl: body.streamUrl || `rtsp://10.24.18.1${nextNum}:554/stream1`,
    previewImage: body.previewImage || "/images/cctv-assembly.jpg",
    status: body.status || "Online",
    fps: Number(body.fps || 30),
    resolution: body.resolution || "1920x1080",
    latencyMs: 40,
    uptime: "100.0%",
    aiEnabled: body.aiEnabled || ["Helmet", "Worker"],
    recording: body.recording !== undefined ? Boolean(body.recording) : true,
    lastChecked: "Just now",
    activeDetections: 0,
  });
  await appendAudit({ action: `Added camera ${created.id} (${created.name})`, module: "Cameras" });
  return NextResponse.json({ item: created }, { status: 201 });
}

export async function PATCH(request) {
  const body = await request.json();
  const { id, data } = body;
  if (!id || !data) {
    return NextResponse.json({ error: "Camera id and update data are required." }, { status: 400 });
  }
  const updated = await updateRecord("cameras", id, data);
  if (!updated) return NextResponse.json({ error: "Camera not found." }, { status: 404 });
  await appendAudit({ action: `Updated camera ${id} configuration`, module: "Cameras" });
  return NextResponse.json({ item: updated });
}

export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Camera id is required." }, { status: 400 });
  const ok = await deleteRecord("cameras", id);
  if (!ok) return NextResponse.json({ error: "Camera not found." }, { status: 404 });
  await appendAudit({ action: `Removed camera ${id}`, module: "Cameras" });
  return NextResponse.json({ ok: true });
}
