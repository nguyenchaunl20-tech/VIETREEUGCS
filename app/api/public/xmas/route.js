import { NextResponse } from "next/server";
import { callXmasSheet } from "../../../../lib/xmas";

// Game đoán chữ – VIETREE CHRISTMAS MISSION.
// Route này chỉ chuyển tiếp tới Apps Script (Google Sheet quản lý campaign).
// Khoá bí mật nằm ở server, từ khoá đáp án chỉ được kiểm tra bên Apps Script.
export const dynamic = "force-dynamic";

const cleanPin = (s) => String(s || "").replace(/\D/g, "").slice(0, 4);
const cleanCode = (s) => String(s || "").trim().toUpperCase().replace(/\s+/g, "").slice(0, 20);

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const action = searchParams.get("action");
  if (action === "status") {
    // Mọi người chơi dùng chung 1 kết quả, làm mới tối đa mỗi 15 giây
    return NextResponse.json(await callXmasSheet({ action: "status" }, 15));
  }
  if (action === "player") {
    const code = cleanCode(searchParams.get("code"));
    if (!code) return NextResponse.json({ ok: true, found: false });
    // Cache 20 giây cho cùng mã + PIN: tải lại trang liên tục không gọi lại Google Sheet
    return NextResponse.json(await callXmasSheet({ action: "player", code, pin: cleanPin(searchParams.get("pin")) }, 20));
  }
  if (action === "calendar") {
    // Lịch nhiệm vụ công khai: ngày, mô tả chung, quà – mọi người dùng chung, làm mới mỗi 60 giây
    return NextResponse.json(await callXmasSheet({ action: "calendar" }, 60));
  }
  if (action === "calendar_me") {
    // Hướng dẫn chi tiết + link: chỉ trả về khi đúng mã + 4 số cuối SĐT và mã đã được duyệt
    const code = cleanCode(searchParams.get("code"));
    if (!code) return NextResponse.json({ ok: true, found: false });
    return NextResponse.json(await callXmasSheet({ action: "calendar_me", code, pin: cleanPin(searchParams.get("pin")) }, 30));
  }
  return NextResponse.json({ ok: false, error: "unknown_action" }, { status: 400 });
}

export async function POST(req) {
  let body = {};
  try { body = await req.json(); } catch { /* */ }
  const code = cleanCode(body.code);
  const word = String(body.word || "").slice(0, 30);
  if (!code || !word) return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
  return NextResponse.json(await callXmasSheet({ action: "guess", code, word, pin: cleanPin(body.pin) }));
}
