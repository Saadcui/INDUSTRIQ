import { NextResponse } from "next/server";
import { addRecord, appendAudit, deleteRecord, getDb, saveSystemSettings, updateRecord } from "@/backend/database/repository";

export async function GET() {
  const db = await getDb();
  return NextResponse.json({
    users: db.users,
    roles: db.roles,
    zones: db.zones,
    cameras: db.cameras,
    systemSettings: db.systemSettings,
    auditLogs: db.auditLogs,
  });
}

export async function POST(request) {
  const body = await request.json();
  const { type, data } = body;
  if (!data) return NextResponse.json({ error: "Data required." }, { status: 400 });

  if (type === "users") {
    const created = await addRecord("users", {
      id: `usr-${Date.now()}`,
      name: data.name,
      email: data.email,
      password: data.password || "changeme123",
      role: data.role || "employee",
      department: data.department || "Unassigned",
      status: data.status || "active",
      lastLogin: "Never",
    });
    await appendAudit({ action: `Created platform user ${created.email} (${created.role})`, module: "Settings" });
    return NextResponse.json({ item: created }, { status: 201 });
  }

  if (type === "zones") {
    const created = await addRecord("zones", {
      id: `zone-${Date.now()}`,
      name: data.name,
      code: (data.code || "ZN-X").toUpperCase(),
      floor: data.floor || "Ground Floor",
      riskLevel: data.riskLevel || "Medium",
      capacity: Number(data.capacity || 30),
      activeCameras: Number(data.activeCameras || 0),
      supervisor: data.supervisor || "Unassigned",
    });
    await appendAudit({ action: `Added factory zone ${created.name}`, module: "Settings" });
    return NextResponse.json({ item: created }, { status: 201 });
  }

  return NextResponse.json({ error: "Unsupported settings entity." }, { status: 400 });
}

export async function PATCH(request) {
  const body = await request.json();
  const { type, id, data } = body;
  const db = await getDb();

  if (type === "systemSettings") {
    db.systemSettings = { ...db.systemSettings, ...data };
    await saveSystemSettings(db.systemSettings);
    await appendAudit({ action: "Updated global system configuration", module: "Settings" });
    return NextResponse.json({ systemSettings: db.systemSettings });
  }

  if (!id || !data) return NextResponse.json({ error: "Id and data required." }, { status: 400 });
  const updated = await updateRecord(type, id, data);
  if (!updated) return NextResponse.json({ error: "Record not found." }, { status: 404 });
  await appendAudit({ action: `Updated ${type} (${id})`, module: "Settings" });
  return NextResponse.json({ item: updated });
}

export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || "users";
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Id required." }, { status: 400 });
  const ok = await deleteRecord(type, id);
  if (!ok) return NextResponse.json({ error: "Record not found." }, { status: 404 });
  await appendAudit({ action: `Deleted ${type} (${id})`, module: "Settings" });
  return NextResponse.json({ ok: true });
}
