import { NextResponse } from "next/server";
import { addRecord, appendAudit, deleteRecord, getDb, updateRecord } from "@/backend/database/repository";

export async function GET() {
  const db = await getDb();
  return NextResponse.json({ items: db.visitors });
}

export async function POST(request) {
  const body = await request.json();
  if (!body.name || !body.company) {
    return NextResponse.json({ error: "Visitor name and company are required." }, { status: 400 });
  }
  const created = await addRecord("visitors", {
    id: `vis-${Date.now()}`,
    badgeCode: `VIS-${Math.floor(415 + Math.random() * 500)}`,
    name: body.name,
    company: body.company,
    purpose: body.purpose || "Facility Visit",
    host: body.host || "Unassigned",
    zone: body.zone || "General Floor",
    scheduledDate: body.scheduledDate || new Date().toISOString().slice(0, 10),
    entryTime: null,
    exitTime: null,
    status: "Pending",
    safetyBriefed: Boolean(body.safetyBriefed),
    phone: body.phone || "+1 (555) 890-0000",
  });
  await appendAudit({ action: `Registered visitor ${created.name} (${created.company})`, module: "Visitors" });
  return NextResponse.json({ item: created }, { status: 201 });
}

export async function PATCH(request) {
  const body = await request.json();
  const { id, action, data } = body;
  if (!id) return NextResponse.json({ error: "Visitor id is required." }, { status: 400 });

  const nowTime = new Date().toTimeString().slice(0, 5);
  let patch = data || {};
  if (action === "approve") patch = { status: "Approved" };
  if (action === "reject") patch = { status: "Rejected" };
  if (action === "check-in") patch = { status: "Checked In", entryTime: nowTime, safetyBriefed: true };
  if (action === "check-out") patch = { status: "Checked Out", exitTime: nowTime };

  const updated = await updateRecord("visitors", id, patch);
  if (!updated) return NextResponse.json({ error: "Visitor not found." }, { status: 404 });
  await appendAudit({ action: `Visitor ${updated.name} -> ${updated.status}`, module: "Visitors" });
  return NextResponse.json({ item: updated });
}

export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Visitor id is required." }, { status: 400 });
  const ok = await deleteRecord("visitors", id);
  if (!ok) return NextResponse.json({ error: "Visitor not found." }, { status: 404 });
  await appendAudit({ action: `Removed visitor record (${id})`, module: "Visitors" });
  return NextResponse.json({ ok: true });
}
