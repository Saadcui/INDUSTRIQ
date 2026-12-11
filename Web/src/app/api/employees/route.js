import { NextResponse } from "next/server";
import { addRecord, appendAudit, deleteRecord, getDb, updateRecord } from "@/backend/database/repository";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || "all";
  const employeeId = searchParams.get("employeeId");
  const status = searchParams.get("status");
  const db = await getDb();

  if (type === "employees") return NextResponse.json({ items: db.employees });
  if (type === "departments") return NextResponse.json({ items: db.departments });
  if (type === "shifts") return NextResponse.json({ items: db.shifts });
  if (type === "leaves" || type === "leave") {
    let leaves = db.leaves || [];
    if (employeeId) leaves = leaves.filter((l) => l.employeeId === employeeId);
    if (status) leaves = leaves.filter((l) => (l.status || "").toLowerCase() === status.toLowerCase());
    return NextResponse.json({ items: leaves });
  }

  return NextResponse.json({
    employees: db.employees,
    departments: db.departments,
    shifts: db.shifts,
    leaves: db.leaves,
    attendance: db.attendance,
  });
}

export async function POST(request) {
  const body = await request.json();
  const rawType = body.type || "employees";
  const type = rawType === "leave" ? "leaves" : rawType;
  const data = body.data || (body.type ? (() => { const { type: _t, ...rest } = body; return rest; })() : body);

  if (!data || Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Payload data is required." }, { status: 400 });
  }

  if (type === "employees") {
    if (!data.name || !data.email) {
      return NextResponse.json({ error: "Employee name and email are required." }, { status: 400 });
    }
    const created = await addRecord("employees", {
      id: `emp-${Date.now()}`,
      employeeCode: data.employeeCode || `IND-${Math.floor(1110 + Math.random() * 800)}`,
      name: data.name,
      email: data.email,
      phone: data.phone || "",
      department: data.department || "Unassigned",
      role: data.role || "Operator",
      shift: data.shift || "Morning",
      zone: data.zone || "General Floor",
      status: data.status || "Active",
      ppeCompliance: Number(data.ppeCompliance || 100),
      avatarColor: "#1d4ed8",
      joinedAt: new Date().toISOString().slice(0, 10),
    });
    await appendAudit({ action: `Added employee ${created.name} (${created.employeeCode})`, module: "Employees" });
    return NextResponse.json({ item: created }, { status: 201 });
  }

  if (type === "departments") {
    const created = await addRecord("departments", {
      id: `dept-${Date.now()}`,
      name: data.name,
      code: (data.code || "NEW").toUpperCase(),
      manager: data.manager || "Unassigned",
      headcount: Number(data.headcount || 0),
      targetAttendance: Number(data.targetAttendance || 95),
      zone: data.zone || "General Floor",
    });
    await appendAudit({ action: `Created department ${created.name}`, module: "Employees" });
    return NextResponse.json({ item: created }, { status: 201 });
  }

  if (type === "shifts") {
    const created = await addRecord("shifts", {
      id: `shift-${Date.now()}`,
      name: data.name,
      code: (data.code || "SH-X").toUpperCase(),
      startTime: data.startTime || "08:00",
      endTime: data.endTime || "16:00",
      supervisor: data.supervisor || "Unassigned",
      assignedCount: Number(data.assignedCount || 0),
      status: data.status || "Standby",
    });
    await appendAudit({ action: `Created shift ${created.name}`, module: "Employees" });
    return NextResponse.json({ item: created }, { status: 201 });
  }

  if (type === "leaves") {
    const created = await addRecord("leaves", {
      id: `lv-${Date.now()}`,
      employeeId: data.employeeId || "",
      employeeName: data.employeeName || "Employee",
      department: data.department || "Unassigned",
      type: data.leaveType || data.type || "Annual Leave",
      startDate: data.startDate || new Date().toISOString().slice(0, 10),
      endDate: data.endDate || new Date().toISOString().slice(0, 10),
      days: Number(data.days || 1),
      reason: data.reason || "",
      status: "Pending",
    });
    await addRecord("notifications", {
      id: `not-${Date.now()}`,
      title: `Leave Request · ${created.employeeName}`,
      message: `${created.employeeName} requested ${created.type} (${created.startDate} to ${created.endDate}).`,
      severity: "Info",
      time: "Just now",
      read: false,
      href: "/employees",
    });
    await appendAudit({ action: `Submitted leave request for ${created.employeeName}`, module: "Employees" });
    return NextResponse.json({ item: created }, { status: 201 });
  }

  return NextResponse.json({ error: "Invalid resource type." }, { status: 400 });
}

export async function PATCH(request) {
  const body = await request.json();
  const rawType = body.type || "employees";
  const type = rawType === "leave" ? "leaves" : rawType;
  const id = body.id;
  const data = body.data || (body.status ? { status: body.status } : null);

  if (!id || !data) {
    return NextResponse.json({ error: "Record id and patch data are required." }, { status: 400 });
  }
  const updated = await updateRecord(type, id, data);
  if (!updated) {
    return NextResponse.json({ error: "Record not found." }, { status: 404 });
  }
  await appendAudit({ action: `Updated ${type} record (${id})`, module: "Employees" });
  return NextResponse.json({ item: updated });
}

export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || "employees";
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Record id is required." }, { status: 400 });
  }
  const removed = await deleteRecord(type, id);
  if (!removed) {
    return NextResponse.json({ error: "Record not found." }, { status: 404 });
  }
  await appendAudit({ action: `Deleted ${type} record (${id})`, module: "Employees" });
  return NextResponse.json({ ok: true });
}
