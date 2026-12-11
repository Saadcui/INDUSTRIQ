import { NextResponse } from "next/server";
import { addRecord, appendAudit, getDb, updateRecord } from "@/backend/database/repository";

export async function GET() {
  const db = await getDb();
  return NextResponse.json({
    machines: db.machines,
    productionLogs: db.productionLogs,
    downtimeLogs: db.downtimeLogs,
  });
}

export async function POST(request) {
  const body = await request.json();
  const { type = "production", data } = body;
  if (!data) return NextResponse.json({ error: "Payload data is required." }, { status: 400 });

  if (type === "downtime") {
    const created = await addRecord("downtimeLogs", {
      id: `dwn-${Date.now()}`,
      machineId: data.machineId || "MCH-01",
      machineName: data.machineName || "KUKA Assembly Cell A1",
      reason: data.reason || "Routine inspection",
      category: data.category || "Planned",
      durationMin: Number(data.durationMin || 15),
      startedAt: new Date().toISOString().replace("T", " ").slice(0, 16),
      technician: data.technician || "Unassigned",
      status: data.status || "Active",
    });
    await appendAudit({ action: `Logged downtime for ${created.machineName}`, module: "Production" });
    return NextResponse.json({ item: created }, { status: 201 });
  }

  const created = await addRecord("productionLogs", {
    id: `prd-${Date.now()}`,
    shift: data.shift || "Morning Shift (A)",
    line: data.line || "Line A · Precision Assembly",
    productCode: data.productCode || "TRB-440 Housing",
    produced: Number(data.produced || 0),
    target: Number(data.target || 500),
    defects: Number(data.defects || 0),
    downtimeMin: Number(data.downtimeMin || 0),
    date: new Date().toISOString().slice(0, 10),
  });
  await appendAudit({ action: `Recorded production batch ${created.productCode} (${created.produced} units)`, module: "Production" });
  return NextResponse.json({ item: created }, { status: 201 });
}

export async function PATCH(request) {
  const body = await request.json();
  const { type = "machines", id, data } = body;
  if (!id || !data) return NextResponse.json({ error: "Id and data required." }, { status: 400 });
  const collection = type === "downtime" ? "downtimeLogs" : "machines";
  const updated = await updateRecord(collection, id, data);
  if (!updated) return NextResponse.json({ error: "Record not found." }, { status: 404 });
  await appendAudit({ action: `Updated ${collection} (${id})`, module: "Production" });
  return NextResponse.json({ item: updated });
}
