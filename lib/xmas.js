// Kết nối tới Apps Script (Google Sheet) của VIETREE CHRISTMAS MISSION.
// XMAS_API_URL / XMAS_API_KEY chỉ nằm ở server.
// revalidateSeconds > 0: dùng cache của Vercel để nhiều người cùng xem không gọi dồn vào Google Sheet.
async function callXmasSheet(params, revalidateSeconds) {
  const API_URL = process.env.XMAS_API_URL;
  const API_KEY = process.env.XMAS_API_KEY;
  if (!API_URL || !API_KEY) return { ok: false, error: "not_configured" };
  const qs = new URLSearchParams({ ...params, key: API_KEY });
  const init = revalidateSeconds ? { next: { revalidate: revalidateSeconds } } : { cache: "no-store" };
  try {
    const res = await fetch(`${API_URL}?${qs.toString()}`, { ...init, redirect: "follow" });
    const text = await res.text();
    try { return JSON.parse(text); } catch { return { ok: false, error: "bad_response" }; }
  } catch {
    return { ok: false, error: "network" };
  }
}

module.exports = { callXmasSheet };
