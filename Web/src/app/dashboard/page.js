import { redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/backend/middleware/auth";

const DASHBOARD_BY_ROLE = {
  admin: "/dashboard/admin",
  employee: "/dashboard/employee",
  hr: "/dashboard/hr",
};

export default async function DashboardRoot() {
  const user = await getCurrentSessionUser();
  redirect(user ? DASHBOARD_BY_ROLE[user.role] || "/dashboard/employee" : "/auth?mode=login");
}
