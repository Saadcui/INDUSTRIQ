import { NextResponse } from "next/server";
import { getDb } from "@/backend/database/repository";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind") || "summary";
  const format = searchParams.get("format") || "json";
  const db = await getDb();

  const summary = {
    attendance: {
      totalRecords: db.attendance.length,
      presentRate: db.attendance.length
        ? Math.round((db.attendance.filter((record) => ["Present", "On Floor", "Late"].includes(record.status)).length / db.attendance.length) * 100)
        : 0,
      onLeave: db.leaves.filter((l) => l.status === "Approved").length,
      records: db.attendance,
    },
    safety: {
      avgPpeCompliance: db.employees.length
        ? Math.round(db.employees.reduce((sum, employee) => sum + Number(employee.ppeCompliance || 0), 0) / db.employees.length)
        : 0,
      totalDetections: db.aiEvents.length,
      criticalAlerts: db.aiEvents.filter((e) => e.severity === "Critical").length,
      events: db.aiEvents,
    },
    incidents: {
      total: db.incidents.length,
      resolved: db.incidents.filter((i) => i.status === "Resolved").length,
      open: db.incidents.filter((i) => i.status !== "Resolved").length,
      items: db.incidents,
    },
    production: {
      totalProduced: db.productionLogs.reduce((s, p) => s + p.produced, 0),
      totalTarget: db.productionLogs.reduce((s, p) => s + p.target, 0),
      totalDefects: db.productionLogs.reduce((s, p) => s + p.defects, 0),
      logs: db.productionLogs,
      machines: db.machines,
    },
  };

  if (format === "csv") {
    let rows = [];
    if (kind === "attendance") {
      rows = [["Code", "Name", "Department", "Shift", "Date", "Check In", "Check Out", "Status"]];
      db.attendance.forEach((a) => rows.push([a.employeeCode, a.employeeName, a.department, a.shift, a.date, a.checkIn || "-", a.checkOut || "-", a.status]));
    } else if (kind === "incidents") {
      rows = [["ID", "Title", "Category", "Severity", "Status", "Zone", "Assignee", "Detected At"]];
      db.incidents.forEach((i) => rows.push([i.id, i.title, i.category, i.severity, i.status, i.zone, i.assignee, i.detectedAt]));
    } else if (kind === "production") {
      rows = [["Shift", "Line", "Product", "Produced", "Target", "Defects", "Downtime (min)", "Date"]];
      db.productionLogs.forEach((p) => rows.push([p.shift, p.line, p.productCode, p.produced, p.target, p.defects, p.downtimeMin, p.date]));
    } else {
      rows = [["Event ID", "Category", "Type", "Camera", "Zone", "Confidence", "Severity", "Time"]];
      db.aiEvents.forEach((e) => rows.push([e.id, e.category, e.type, e.cameraId, e.zone, `${Math.round(e.confidence * 100)}%`, e.severity, e.displayTime]));
    }
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="industr-iq-${kind}-report.csv"`,
      },
    });
  }

  return NextResponse.json(summary);
}
