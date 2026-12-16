import { NextResponse } from "next/server";

// Game đoán chữ – VIETREE CHRISTMAS MISSION.
// Route này chỉ chuyển tiếp tới Apps Script (Google Sheet quản lý campaign).
// Khoá bí mật XMAS_API_KEY nằm ở server, không bao giờ gửi xuống trình duyệt,
// và từ khoá đáp án chỉ được kiểm tra bên Apps Script.
export const dynamic = "force-dynamic";

const API_URL = process.env.XMAS_API_URL;
const API_KEY = process.env.XMAS_API_KEY;

async function callSheet(params, revalidateSeconds) {
  if (!API_URL || !API_KEY) return { ok: false, error: "not_configured" };
  const qs = new URLSearchParams({ ...params, key: API_KEY });
  const init = revalidateSeconds
    ? { next: { revalidate: revalidateSeconds } }
    : { cache: "no-store" };
  try {
    const res = await fetch(`${API_URL}?${qs.toString()}`, { ...init, redirect: "follow" });
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      return { ok: false, error: "bad_response" };
    }
  } catch {
    return { ok: false, error: "network" };
  }
}

const cleanPin = (s) => String(s || "").replace(/\D/g, "").slice(0, 4);
const cleanCode = (s) => String(s || "").trim().toUpperCase().replace(/\s+/g, "").slice(0, 20);

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const action = searchParams.get("action");
  if (action === "status") {
    // Nhiều người cùng chờ kết quả → cache 5 giây để Apps Script không bị gọi dồn dập
    return NextResponse.json(await callSheet({ action: "status" }, 5));
  }
  if (action === "player") {
    const code = cleanCode(searchParams.get("code"));
    if (!code) return NextResponse.json({ ok: true, found: false });
    return NextResponse.json(await callSheet({ action: "player", code, pin: cleanPin(searchParams.get("pin")) }));
  }
  return NextResponse.json({ ok: false, error: "unknown_action" }, { status: 400 });
}

export async function POST(req) {
  let body = {};
  try { body = await req.json(); } catch { /* */ }
  const code = cleanCode(body.code);
  const word = String(body.word || "").slice(0, 30);
  if (!code || !word) return NextResponse.json({ ok: false, error: "missing" }, { status: 400 });
  return NextResponse.json(await callSheet({ action: "guess", code, word, pin: cleanPin(body.pin) }));
}
