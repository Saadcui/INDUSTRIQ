import { NextResponse } from "next/server";
import { addRecord, appendAudit, getDb, updateRecord } from "@/backend/database/repository";
import { getCurrentSessionUser } from "@/backend/middleware/auth";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const employeeId = searchParams.get("employeeId");
  const db = await getDb();

  let items = db.attendance || [];
  if (employeeId) {
    items = items.filter((a) => a.employeeId === employeeId);
  }
  return NextResponse.json({ items });
}

export async function POST(request) {
  const body = await request.json();
  const sessionUser = await getCurrentSessionUser();
  const { action, employeeId, id, gate = "Main Gate" } = body;
  const db = await getDb();
  const nowTime = new Date().toTimeString().slice(0, 5);

  if (action === "check-out" && id) {
    const existing = db.attendance.find((a) => a.id === id);
    if (!existing) return NextResponse.json({ error: "Attendance record not found." }, { status: 404 });

    let hoursWorked = "Completed";
    if (existing.checkIn) {
      const [h1, m1] = existing.checkIn.split(":").map(Number);
      const [h2, m2] = nowTime.split(":").map(Number);
      const diffMin = Math.max(0, h2 * 60 + m2 - (h1 * 60 + m1));
      hoursWorked = `${Math.floor(diffMin / 60)}h ${diffMin % 60}m`;
    }

    const updated = await updateRecord("attendance", id, {
      checkOut: nowTime,
      status: "Present",
      hoursWorked,
    });
    await appendAudit({ action: `Recorded check-out for ${updated.employeeName}`, module: "Attendance" });
    return NextResponse.json({ item: updated });
  }

  const targetId = employeeId || sessionUser?.id;
  const emp =
    db.employees.find((e) => e.id === targetId) ||
    db.users.find((u) => u.id === targetId) ||
    sessionUser;

  if (!emp) {
    return NextResponse.json({ error: "Employee account not found." }, { status: 404 });
  }

  const created = await addRecord("attendance", {
    id: `att-${Date.now()}`,
    employeeId: emp.id,
    employeeCode: emp.employeeCode || emp.id.toUpperCase().slice(0, 8),
    employeeName: emp.name,
    department: emp.department || "Unassigned",
    shift: emp.shift || "Morning",
    date: new Date().toISOString().slice(0, 10),
    checkIn: nowTime,
    checkOut: null,
    status: "On Floor",
    hoursWorked: "Active",
    gate,
  });
  await appendAudit({ action: `Checked in ${emp.name} at ${gate}`, module: "Attendance" });
  return NextResponse.json({ item: created }, { status: 201 });
}
