import { cookies } from "next/headers";
import { getDb } from "../database/repository";

export const SESSION_COOKIE = "industr_iq_session";

export async function getCurrentSessionUser() {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(raw));
    const db = await getDb();
    const user = db.users.find((u) => u.email === parsed.email || u.id === parsed.id);
    return user || null;
  } catch {
    return null;
  }
}

export async function getRolePermissions(roleName) {
  const db = await getDb();
  const role = db.roles.find((r) => r.name === roleName);
  return (
    role?.permissions || {
      dashboard: true,
      employees: true,
      surveillance: true,
      aiMonitoring: true,
      incidents: true,
      visitors: true,
      production: true,
      reports: true,
      settings: true,
    }
  );
}
