import { NextResponse } from "next/server";
import { getDb, markAllRead, updateRecord } from "@/backend/database/repository";

export async function GET() {
  const db = await getDb();
  return NextResponse.json({ items: db.notifications });
}

export async function PATCH(request) {
  const body = await request.json();
  if (body.markAllRead) {
    return NextResponse.json({ items: await markAllRead("notifications") });
  }
  if (body.id) {
    const updated = await updateRecord("notifications", body.id, { read: true });
    return NextResponse.json({ item: updated });
  }
  return NextResponse.json({ error: "Specify id or markAllRead." }, { status: 400 });
}
