import { NextResponse } from "next/server";
import { addRecord, appendAudit, deleteRecord, getDb, updateRecord } from "@/backend/database/repository";
import { getCurrentSessionUser } from "@/backend/middleware/auth";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const reporterId = searchParams.get("reporterId");
  const source = searchParams.get("source");
  const db = await getDb();

  let items = db.incidents || [];
  if (reporterId) {
    items = items.filter((item) => item.reporterId === reporterId);
  }
  if (source && source !== "all") {
    items = items.filter((item) => (item.source || "manual") === source);
  }

  return NextResponse.json({
    items,
    cameras: db.cameras || [],
    users: db.users || [],
    zones: db.zones || [],
  });
}

export async function POST(request) {
  const body = await request.json();
  const sessionUser = await getCurrentSessionUser();

  if (!body.title || !body.title.trim()) {
    return NextResponse.json({ error: "Complaint / incident title is required." }, { status: 400 });
  }

  const source = body.source || (sessionUser?.role === "employee" ? "employee" : "manual");
  const reporterName = body.reporterName || body.reporter || sessionUser?.name || "Staff Member";
  const reporterId = body.reporterId || sessionUser?.id || null;
  const reporterEmail = body.reporterEmail || sessionUser?.email || "";
  const now = new Date();
  const timestamp = now.toISOString().replace("T", " ").slice(0, 16);

  const created = await addRecord("incidents", {
    id: `INC-${now.getFullYear()}-${Math.floor(100 + Math.random() * 899)}`,
    title: body.title.trim(),
    category: body.category || "Workplace Safety",
    severity: body.severity || "Medium",
    status: "Open",
    source,
    cameraId: body.cameraId || "",
    zone: body.zone || "General Floor",
    detectedAt: timestamp,
    assignee: body.assignee || "Unassigned",
    reporter: reporterName,
    reporterId,
    reporterName,
    reporterEmail,
    evidenceImage: body.evidenceImage || null,
    description: (body.description || "").trim() || "Submitted for supervisor review.",
    notes: [
      {
        author: reporterName,
        time: now.toTimeString().slice(0, 5),
        text: source === "employee" ? "Complaint registered by employee." : "Incident ticket opened.",
      },
    ],
  });

  await addRecord("notifications", {
    id: `not-${Date.now()}`,
    title: source === "employee" ? `New Complaint · ${created.category}` : `New Incident · ${created.title}`,
    message: `${reporterName} reported "${created.title}" (${created.severity}) in ${created.zone}.`,
    severity: created.severity,
    time: "Just now",
    read: false,
    href: "/incidents",
  });

  await appendAudit({
    actor: reporterName,
    role: sessionUser?.role || "user",
    action: `Registered ${source === "employee" ? "complaint" : "incident"} ${created.id}: ${created.title}`,
    module: "Incidents",
  });

  return NextResponse.json({ item: created }, { status: 201 });
}

export async function PATCH(request) {
  const body = await request.json();
  const sessionUser = await getCurrentSessionUser();
  const { id, note, data } = body;
  if (!id) return NextResponse.json({ error: "Incident id is required." }, { status: 400 });

  const db = await getDb();
  const current = db.incidents.find((i) => i.id === id);
  if (!current) return NextResponse.json({ error: "Incident not found." }, { status: 404 });

  const patch = { ...(data || {}) };
  if (note && note.text?.trim()) {
    patch.notes = [
      ...(current.notes || []),
      {
        author: note.author || sessionUser?.name || "Supervisor",
        time: new Date().toTimeString().slice(0, 5),
        text: note.text.trim(),
      },
    ];
  }

  const updated = await updateRecord("incidents", id, patch);
  await appendAudit({
    actor: sessionUser?.name || "System",
    role: sessionUser?.role || "admin",
    action: `Updated incident ${id} (${updated.status})`,
    module: "Incidents",
  });

  return NextResponse.json({ item: updated });
}

export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Incident id is required." }, { status: 400 });
  const ok = await deleteRecord("incidents", id);
  if (!ok) return NextResponse.json({ error: "Incident not found." }, { status: 404 });
  await appendAudit({ action: `Deleted incident ${id}`, module: "Incidents" });
  return NextResponse.json({ ok: true });
}
