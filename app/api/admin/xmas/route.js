import { NextResponse } from "next/server";
import { getAuthContext } from "../../../../lib/authz";
import { callXmasSheet } from "../../../../lib/xmas";

// Tab "Xmas Mission" trong /admin – chỉ chủ tài khoản, chỉ đọc.
// Dữ liệu lấy từ Google Sheet (không tốn lượt đọc Firestore), cache 30 giây.
export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.isOwner) return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  return NextResponse.json(await callXmasSheet({ action: "admin" }, 30));
}
