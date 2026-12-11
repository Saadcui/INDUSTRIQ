import { NextResponse } from "next/server";
import { getDb } from "@/backend/database/repository";
import { checkAiServiceHealth } from "@/backend/services/aiService";

export async function GET() {
  const db = await getDb();
  const aiHealth = await checkAiServiceHealth();

  const activeEmployees = db.employees.filter((e) => e.status === "Active").length;
  const totalEmployees = db.employees.length;
  const onlineCameras = db.cameras.filter((c) => c.status === "Online" || c.status === "Alerting").length;
  const openIncidents = db.incidents.filter((i) => i.status !== "Resolved").length;
  const presentToday = db.attendance.filter((a) => a.status === "Present" || a.status === "On Floor" || a.status === "Late").length;
  const attendanceRate = db.attendance.length ? Math.round((presentToday / db.attendance.length) * 100) : 0;
  const totalProduced = db.productionLogs.reduce((sum, r) => sum + r.produced, 0);
  const totalTarget = db.productionLogs.reduce((sum, r) => sum + r.target, 0);
  const avgOee = db.machines.length
    ? (db.machines.reduce((sum, m) => sum + m.oee, 0) / db.machines.length).toFixed(1)
    : "0";

  return NextResponse.json({
    kpis: {
      totalEmployees,
      activeEmployeesRecordCount: activeEmployees,
      totalRecords: totalEmployees,
      onlineCameras,
      totalCameras: db.cameras.length,
      openIncidents,
      aiAlerts24h: db.aiEvents.length,
      attendanceRate,
      totalProduced,
      totalTarget,
      avgOee: Number(avgOee),
      activeVisitors: db.visitors.filter((v) => v.status === "Checked In").length,
    },
    aiHealth,
    recentAiEvents: db.aiEvents.slice(0, 5),
    recentIncidents: db.incidents.slice(0, 4),
    cameras: db.cameras.slice(0, 4),
    machines: db.machines,
    hourlyProduction: [],
    safetyTrend: [],
  });
}
