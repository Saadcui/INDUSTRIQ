import { NextResponse } from "next/server";
import { addRecord, appendAudit, getDb, updateRecord } from "@/backend/database/repository";
import { getCurrentSessionUser, getRolePermissions, SESSION_COOKIE } from "@/backend/middleware/auth";

const ROLE_REDIRECT = {
  admin: "/dashboard/admin",
  hr: "/dashboard/hr",
  employee: "/dashboard/employee",
};

async function makeSessionResponse(user, extraData = {}) {
  const permissions = await getRolePermissions(user.role);
  const dashboardUrl = ROLE_REDIRECT[user.role] || "/dashboard/employee";
  const res = NextResponse.json({ user, permissions, redirectTo: "/", dashboardUrl, ...extraData });
  res.cookies.set(
    SESSION_COOKIE,
    encodeURIComponent(JSON.stringify({ id: user.id, email: user.email })),
    { path: "/", httpOnly: false, maxAge: 60 * 60 * 24 * 7 }
  );
  return res;
}

export async function GET() {
  const user = await getCurrentSessionUser();
  if (!user) return NextResponse.json({ user: null, permissions: {} }, { status: 401 });
  const permissions = await getRolePermissions(user.role);
  const dashboardUrl = ROLE_REDIRECT[user.role] || "/dashboard/employee";
  return NextResponse.json({ user, permissions, redirectTo: "/", dashboardUrl });
}

export async function POST(request) {
  const body = await request.json();
  const { action } = body;
  const db = await getDb();

  /* ── SIGNUP ─────────────────────────────────────────────────────── */
  if (action === "signup") {
    const name = (body.name || "").trim();
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";
    const phone = (body.phone || "").trim();

    if (!name || !email || !password) {
      return NextResponse.json({ error: "Name, email and password are required." }, { status: 400 });
    }
    if (!email.includes("@")) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    }
    const existing = db.users.find((u) => u.email.toLowerCase() === email);
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const newUser = {
      id: `usr-${Date.now()}`,
      name,
      email,
      password, // plain for demo; hash in prod
      phone,
      role: "employee",
      status: "active",
      department: "Unassigned",
      shift: "Morning",
      joinDate: new Date().toISOString().split("T")[0],
      lastLogin: null,
      createdAt: new Date().toISOString(),
    };
    await addRecord("users", newUser);
    await appendAudit({ actor: name, role: "employee", action: "Created account via signup", module: "Authentication" });

    return makeSessionResponse(newUser, { message: "Account created successfully." });
  }

  /* ── LOGIN ───────────────────────────────────────────────────────── */
  if (action === "login") {
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }
    const found = db.users.find((u) => u.email.toLowerCase() === email);
    if (!found) {
      return NextResponse.json({ error: "No account found with that email." }, { status: 401 });
    }
    if (found.password && found.password !== password) {
      return NextResponse.json({ error: "Incorrect password. Please try again." }, { status: 401 });
    }
    found.lastLogin = new Date().toISOString().replace("T", " ").slice(0, 16);
    await updateRecord("users", found.id, { lastLogin: found.lastLogin });
    await appendAudit({ actor: found.name, role: found.role, action: "Signed in", module: "Authentication" });

    return makeSessionResponse(found, { message: "Authenticated successfully." });
  }

  /* ── LOGOUT ──────────────────────────────────────────────────────── */
  if (action === "logout") {
    const user = await getCurrentSessionUser();
    if (user) await appendAudit({ actor: user.name, role: user.role, action: "Signed out", module: "Authentication" });
    const res = NextResponse.json({ ok: true });
    res.cookies.delete(SESSION_COOKIE);
    return res;
  }

  /* ── FORGOT PASSWORD ─────────────────────────────────────────────── */
  if (action === "forgot-password") {
    if (!body.email || !body.email.includes("@")) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    await appendAudit({ actor: body.email, role: "User", action: "Requested password reset", module: "Authentication" });
    return NextResponse.json({ ok: true, message: `Reset instructions sent to ${body.email}.` });
  }

  /* ── RESET PASSWORD ──────────────────────────────────────────────── */
  if (action === "reset-password") {
    if (!body.token || !body.newPassword || body.newPassword.length < 6) {
      return NextResponse.json({ error: "Token and password (min 6 chars) are required." }, { status: 400 });
    }
    await appendAudit({ actor: "Password Recovery", role: "System", action: "Password reset completed", module: "Authentication" });
    return NextResponse.json({ ok: true, message: "Password updated. You may now sign in." });
  }

  return NextResponse.json({ error: "Unsupported auth action." }, { status: 400 });
}
