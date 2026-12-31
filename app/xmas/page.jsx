"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Gift, Lock, KeyRound, LogOut, X, ExternalLink, Send, Users, CalendarDays, Sparkles, Trophy, ChevronDown } from "lucide-react";
import Header from "../components/Header";

// LỊCH NHIỆM VỤ – VIETREE CHRISTMAS MISSION
// Ai cũng xem được lịch + quà. Cách chơi chi tiết, link bài, link nộp chỉ hiện
// sau khi nhập mã XMAS + 4 số cuối SĐT (mã đã được duyệt) và từ ngày mở nhiệm vụ.
// Nội dung lấy từ Google Sheet (SETTINGS), sửa trong sheet là trang tự cập nhật.

const RED = "#8E1B2C";
const GOLD = "#C9A45C";
const NAVY = "#0E1A3A";
const CREAM = "#FFFBF4";
const GREEN = "#2F6B4F";
const SERIF = "var(--font-serif), Georgia, serif";
const STORE_KEY = "xmas_login"; // dùng chung với trang đoán chữ
const WD = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const EMOJI = { 1: "👀", 2: "🛍️", 3: "💬", 4: "🔁", 5: "💄" };
// Tên chủ đề quà của từng nhiệm vụ (theo ảnh quà)
const THEME = { 1: "Sweet Candy Mission", 2: "Midnight Snow Mission", 3: "Golden Star Mission", 4: "Jolly Pine Mission", 5: "Santa's Secret Mission" };

// Dự phòng khi chưa kết nối được Google Sheet
const FALLBACK = {
  start: "2026-12-17", end: "2026-12-29", regDeadline: "2026-12-18", finalCheck: "2026-12-30",
  draw: "2026-12-31", drawTime: "12:00 trưa", gameStart: "2026-12-19", gameEnd: "2026-12-29", special: "VIETREE's Christmas Treasure",
  missions: [
    { no: 1, name: "1. Santa's Follow", desc: "Follow 4 tài khoản Threads + 4 tài khoản Instagram của GOODAL, CLIO, NUMBUZIN, VIETREE.", open: "2026-12-17", time: "", phieu: 1, how: "3 ảnh follow Threads VIETREE có số follow đẹp nhất – BTC chọn · Quyết định cuối cùng thuộc về BTC", prizes: ["CLIO Butter Balm Crayon", "fwee 3D Voluming Gloss", "PERIPERA Ink Airy Velvet"] },
    { no: 2, name: "2. Christmas Deal Hunter", desc: "Bình luận bài deal theo hướng dẫn của Vietree.", open: "2026-12-19", time: "", phieu: 2, how: "3 bình luận nhiều tương tác nhất (like + comment) · chỉ tính tương tác hợp lệ (không spam, không buff/mua tim, không xin tim/tim chéo) · Quyết định cuối cùng thuộc về BTC", prizes: ["Tage Cica-Tree Cooling Jelly to Foam Cleanser", "fwee Blurry Smoothie Tinted Lip Balm & Túi đựng mỹ phẩm CLIO", "PERIPERA Mood Glowy Tint Key & Túi đựng mỹ phẩm CLIO"] },
    { no: 3, name: "3. Santa's Comment", desc: "Bình luận bài Threads theo hướng dẫn của Vietree.", open: "2026-12-23", time: "Tối", phieu: 3, how: "3 bình luận nhiều tương tác nhất (like + comment) · chỉ tính tương tác hợp lệ (không spam, không buff/mua tim, không xin tim/tim chéo) · Quyết định cuối cùng thuộc về BTC", prizes: ["numbuzin No.1 Cream & 2 mặt nạ GOODAL Vita-C", "PERIPERA Heart Pocket", "PERIPERA Ink Airy Velvet & Túi đựng mỹ phẩm CLIO"] },
    { no: 4, name: "4. Christmas Sharing", desc: "Chia sẻ bài viết theo hướng dẫn của Vietree trên Threads.", open: "2026-12-25", time: "", phieu: 4, how: "3 bài chia sẻ nhiều tương tác nhất (like + comment) · chỉ tính tương tác hợp lệ (không spam, không buff/mua tim, không xin tim/tim chéo) · Quyết định cuối cùng thuộc về BTC", prizes: ["MENOKIN 30 Seconds Quick Bubble Mask", "GOODAL Green Tangerine Vita C Dark Spot Care Serum Alpha", "GOODAL Green Tangerine Vita C Dark Spot Care Cream Alpha"] },
    { no: 5, name: "5. Beauty Christmas Talk", desc: "Tạo chủ đề thảo luận về làm đẹp trên Threads.", open: "2026-12-28", time: "", phieu: 5, how: "3 bài tạo chủ đề nhiều tương tác nhất (like + comment) · chỉ tính tương tác hợp lệ (không spam, không buff/mua tim, không xin tim/tim chéo) · Quyết định cuối cùng thuộc về BTC", prizes: ["CLIO Pro Eye Palette Air", "numbuzin No.3 No Filter Tone-Up Sun Serum", "fwee All-Day Cover Black Cushion"] },
  ],
};

const ERRORS = {
  not_found: "Không tìm thấy mã tham gia này. Kiểm tra lại mã trong email / tin Zalo nhé.",
  pin_format: "Vui lòng nhập đúng 4 số cuối số điện thoại bạn đã đăng ký.",
  pin_wrong: "Mã tham gia hoặc 4 số cuối SĐT chưa đúng.",
  pin_locked: "Bạn nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.",
  not_configured: "Lịch chưa được kết nối. Vui lòng quay lại sau.",
  network: "Không kết nối được máy chủ. Thử lại sau nhé.",
};

function parseD(s) {
  const v = String(s || "");
  let m = v.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
  return null;
}
const key = (d) => (d ? `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` : "");
const dm = (d) => (d ? `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}` : "");
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
function readStore() { try { return JSON.parse(window.localStorage.getItem(STORE_KEY) || "null"); } catch { return null; } }
function writeStore(v) { try { v ? window.localStorage.setItem(STORE_KEY, JSON.stringify(v)) : window.localStorage.removeItem(STORE_KEY); } catch { /* */ } }

// Ảnh quà: đặt file vào public/xmas/prizes/nv1-1.jpg … nv5-3.jpg, special.jpg
function PrizeImg({ src, alt, className, fallbackClass }) {
  const [ok, setOk] = useState(true);
  const ref = useRef(null);
  // Ảnh lỗi trước khi trang kịp chạy JS thì onError không bắn → kiểm tra lại khi vừa hiện
  useEffect(() => { const el = ref.current; if (el && el.complete && el.naturalWidth === 0) setOk(false); }, [src]);
  if (!ok) return <div className={`${fallbackClass || className} flex flex-col items-center justify-center gap-1 text-[11px]`} style={{ background: "#F7EFE0", color: "#9A8C6E" }}><Gift size={28} style={{ color: GOLD }} />Ảnh quà sắp cập nhật</div>;
  return <img ref={ref} src={src} alt={alt} className={`${className} object-cover`} onError={() => setOk(false)} />;
}

// Nội dung thể lệ (ngày lấy theo Google Sheet)
function RULES(cal) {
  const D = (k) => dm(parseD(cal[k]));
  const drawTxt = `${cal.drawTime ? cal.drawTime + " " : ""}ngày ${D("draw")}`;
  return [
    [
      { t: "Ai được tham gia", items: [
        `Bạn có tài khoản Threads và Instagram cá nhân, đăng ký qua form trong thời gian ${D("start")} – hết ${D("regDeadline")}.`,
        "Đăng ký được BTC duyệt sẽ nhận MÃ THAM GIA (XMAS…) qua email / Zalo. Mã dùng để nộp nhiệm vụ, mở lịch và chơi game đoán chữ.",
        "Mỗi người chỉ 1 mã. Đăng ký trùng Gmail hoặc trùng tài khoản Threads sẽ không được tính.",
      ] },
      { t: "Cách làm nhiệm vụ", items: [
        "Có 5 nhiệm vụ, mỗi nhiệm vụ mở đúng ngày trên lịch. Hướng dẫn chi tiết xem trên lịch (sau khi nhập mã) và trong nhóm Zalo người chơi.",
        `Làm xong nhiệm vụ nào thì nộp nhiệm vụ đó qua form, ghi đúng mã XMAS và họ tên đã đăng ký. Hạn nộp: 23:59 ngày ${D("end")}.`,
        "Nộp trước ngày mở nhiệm vụ, sai mã hoặc sau hạn chót sẽ KHÔNG HỢP LỆ.",
        "Mỗi nhiệm vụ nộp 1 lần. Riêng NV1 (Follow) được nộp lại nhiều lần, BTC xét lần nộp mới nhất.",
      ] },
      { t: "Lưu ý", items: [
        `Giữ follow đủ 8 tài khoản GOODAL, CLIO, NUMBUZIN, VIETREE (Threads + Instagram) đến hết ngày ${D("finalCheck")}.`,
        "Để tài khoản và bài viết / bình luận ở chế độ công khai, không xoá cho đến khi công bố kết quả.",
        "Dùng tài khoản ảo, mua tương tác hoặc gian lận dưới mọi hình thức sẽ bị huỷ kết quả.",
      ] },
    ],
    [
      { t: "Phiếu hợp lệ", items: [
        "Mỗi nhiệm vụ được BTC duyệt ĐẠT = 1 phiếu, tự cộng vào mã XMAS của bạn. Tối đa 5 phiếu.",
        `NV1 (Follow) được tính phiếu sau khi BTC kiểm tra follow lần cuối ngày ${D("finalCheck")}.`,
      ] },
      { t: "Điều kiện xét giải từng nhiệm vụ", items: [
        "Mỗi nhiệm vụ có Giải 1 – 2 – 3. Để được xét giải của nhiệm vụ nào, bạn cần nhiệm vụ đó ĐẠT và đủ số phiếu:",
        "NV1 – Follow: từ 1 phiếu · NV2: từ 2 phiếu · NV3: từ 3 phiếu · NV4: từ 4 phiếu · NV5: đủ 5 phiếu.",
      ] },
      { t: "Cách chọn người thắng", items: [
        "NV2 – NV5: xếp hạng theo tổng tương tác = LIKE + COMMENT của bài / bình luận bạn nộp (không tính lượt chia sẻ). Cao nhất nhận Giải 1, tiếp theo Giải 2, Giải 3.",
        "NV1: BTC chọn 3 ảnh chụp SỐ NGƯỜI THEO DÕI Threads VIETREE đẹp nhất.",
        "Quà đặc biệt: người ĐẦU TIÊN đoán đúng từ khoá bí mật 6 ký tự trong game đoán chữ.",
        "Chỉ tính tương tác hợp lệ: tim + trả lời thật, phát sinh trước 23:59 ngày 29/12. Không spam, không buff/mua tim, không xin tim hay tim chéo, không dùng tài khoản ảo – bài vi phạm sẽ bị loại.",
        "Một bạn có thể nhận nhiều giải.",
        `BTC kiểm tra follow lần cuối ngày ${D("finalCheck")}, bỏ follow sẽ không được xét quà.`,
        "Quyết định cuối cùng thuộc về BTC.",
      ] },
    ],
    [
      { t: "Cơ cấu giải thưởng", items: [
        "5 nhiệm vụ × 3 giải = 15 giải + 1 giải đặc biệt = 16 phần quà.",
        "Quà từng giải xem ở phần Nhiệm vụ & quà tặng phía trên.",
      ] },
      { t: "Công bố & nhận quà", items: [
        `Công bố kết quả lúc ${drawTxt} trong nhóm Zalo người chơi và trên kênh TikTok VIETREE.`,
        "BTC liên hệ người trúng giải qua Zalo / email đã đăng ký để xác nhận thông tin nhận quà.",
        "Quyết định cuối cùng thuộc về BTC.",
      ] },
    ],
  ];
}

// 1 ảnh / nhiệm vụ (gồm cả 3 giải): public/xmas/prizes/nv1.jpg … nv5.jpg
function PrizeBlock({ m, compact }) {
  const names = (m.prizes || []).map((x, i) => [i + 1, x]).filter(([, x]) => x);
  return (
    <div className={`rounded-xl overflow-hidden bg-white ${compact ? "" : "max-w-md"}`} style={{ border: "1px solid #EADDC2" }}>
      <PrizeImg src={`/xmas/prizes/nv${m.no}.jpg`} alt={`Quà nhiệm vụ ${m.no} – Giải 1, 2, 3`} className="w-full h-auto block" fallbackClass="w-full aspect-[16/9]" />
      {names.length > 0 && (
        <div className="px-3 py-2 grid gap-0.5">
          {names.map(([r, x]) => (
            <div key={r} className="text-xs text-slate-700"><b style={{ color: GOLD }}>Giải {r}:</b> {x}</div>
          ))}
        </div>
      )}
    </div>
  );
}

function SectionTitle({ kicker, children }) {
  return (
    <div className="text-center mb-6">
      {kicker && <div className="text-[11px] tracking-[0.35em] uppercase mb-2" style={{ color: GOLD }}>{kicker}</div>}
      <h2 style={{ fontFamily: SERIF }} className="text-2xl sm:text-3xl text-white">{children}</h2>
      <div className="flex items-center justify-center gap-2 mt-2" style={{ color: GOLD }}>
        <span className="h-px w-10" style={{ background: GOLD }} />✦<span className="h-px w-10" style={{ background: GOLD }} />
      </div>
    </div>
  );
}

export default function XmasCalendarPage() {
  const [settings, setSettings] = useState({ companyName: "", logoDataUrl: null });
  const [cal, setCal] = useState(FALLBACK);
  const [me, setMe] = useState(null);
  const [codeInput, setCodeInput] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState(null);
  const [openNo, setOpenNo] = useState(null);
  const [dayInfo, setDayInfo] = useState(null);
  const [ruleTab, setRuleTab] = useState(0);

  const loadMe = useCallback(async (code, pin) => {
    setLoading(true);
    setMsg(null);
    try {
      const r = await fetch(`/api/public/xmas?action=calendar_me&code=${encodeURIComponent(code)}&pin=${encodeURIComponent(pin)}`);
      const j = await r.json();
      if (!j.ok || !j.found) { setMsg(ERRORS[j.error] || ERRORS.not_found); setMe(null); writeStore(null); return; }
      setMe(j);
      writeStore({ code: j.code, pin });
    } catch {
      setMsg(ERRORS.network);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/public/data").then((r) => r.json()).then((d) => d?.settings && setSettings(d.settings)).catch(() => {});
    fetch("/api/public/xmas?action=calendar").then((r) => r.json()).then((j) => {
      // Ô nào trong sheet đang trống / sai định dạng ngày thì giữ giá trị mặc định
      if (j?.ok && j.missions?.length) { const merged = { ...FALLBACK, ...Object.fromEntries(Object.entries(j).filter(([, v]) => v !== "" && v != null)) }; merged.missions = merged.missions.map((m) => { const f = FALLBACK.missions.find((x) => x.no === m.no); return f ? { ...m, how: f.how } : m; }); setCal(merged); }
    }).catch(() => {});
    const saved = readStore();
    if (saved?.code && saved?.pin) { setCodeInput(saved.code); loadMe(saved.code, saved.pin); }
  }, [loadMe]);

  const today = useMemo(() => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }, []);
  const missions = cal.missions || [];
  const detail = (no) => me?.missions?.find((x) => x.no === no) || null;

  // Sự kiện theo ngày
  const events = useMemo(() => {
    const ev = {};
    const add = (d, e) => { if (!d) return; const k = key(d); (ev[k] = ev[k] || []).push(e); };
    const s = parseD(cal.start), rd = parseD(cal.regDeadline);
    if (s && rd) for (let d = s; d <= rd; d = addDays(d, 1)) add(d, { type: "reg", label: "Đăng ký" });
    missions.forEach((m) => add(parseD(m.open), { type: "mission", no: m.no, label: `NV${m.no}` }));
    add(parseD(cal.gameStart), { type: "game", label: "Mở game" });
    add(parseD(cal.end), { type: "deadline", label: "Hạn nộp" });
    add(parseD(cal.finalCheck), { type: "check", label: "Check follow" });
    add(parseD(cal.draw), { type: "draw", label: "Công bố" });
    return ev;
  }, [cal, missions]);

  // Lưới lịch: từ thứ Hai của tuần bắt đầu đến Chủ nhật của tuần công bố
  const grid = useMemo(() => {
    const s = parseD(cal.start) || new Date(2026, 11, 17);
    const e = parseD(cal.draw) || parseD(cal.finalCheck) || new Date(2026, 11, 31);
    const first = addDays(s, -((s.getDay() + 6) % 7));
    const last = addDays(e, 6 - ((e.getDay() + 6) % 7));
    const out = [];
    for (let d = first; d <= last; d = addDays(d, 1)) out.push({ d, inRange: d >= s && d <= e });
    return out;
  }, [cal]);

  const missionState = (m) => {
    const o = parseD(m.open);
    if (!o) return "open";
    if (key(o) === key(today)) return "today";
    return o > today ? "soon" : "open";
  };

  const logout = () => { setMe(null); setCodeInput(""); setPinInput(""); setMsg(null); writeStore(null); };
  const canLogin = codeInput.trim() && pinInput.length === 4;
  const login = () => canLogin && loadMe(codeInput.trim(), pinInput);
  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  const openDay = (d) => {
    const list = events[key(d)] || [];
    const mis = list.find((x) => x.type === "mission");
    if (mis) { setOpenNo(mis.no); return; }
    if (list.length) setDayInfo({ d, list });
  };

  const cur = missions.find((m) => m.no === openNo);
  const curDetail = cur ? detail(cur.no) : null;
  const stateChip = (st) => st === "today"
    ? <span className="text-[11px] px-2 py-0.5 rounded-full text-white" style={{ background: RED }}>Hôm nay</span>
    : st === "soon"
      ? <span className="text-[11px] px-2 py-0.5 rounded-full" style={{ background: "#EFE6D3", color: "#7A6A48" }}>Sắp mở</span>
      : <span className="text-[11px] px-2 py-0.5 rounded-full text-white" style={{ background: GREEN }}>Đang mở</span>;

  const DAY_TEXT = {
    reg: "📝 Nhận đăng ký tham gia (form tự đóng 23:59 ngày cuối).",
    game: "🔤 Mở game đoán chữ bí mật – quà đặc biệt.",
    deadline: "⛔ Hạn chót nộp nhiệm vụ: 23:59. Game đoán chữ cũng đóng hôm nay.",
    check: "🔍 BTC kiểm tra follow lần cuối – bỏ follow sẽ không được xét quà.",
    draw: `🎁 Công bố kết quả${cal.drawTime ? ` lúc ${cal.drawTime}` : ""} trong nhóm Zalo và trên TikTok VIETREE.`,
  };

  return (
    <div style={{ background: `linear-gradient(180deg, ${NAVY} 0%, #1B2B57 40%, #2A3B6B 100%)` }} className="min-h-screen">
      <Header companyName={settings.companyName} logoDataUrl={settings.logoDataUrl} />
      <style>{`
        @keyframes xsnow{0%{transform:translateY(-10vh)}100%{transform:translateY(110vh)}}
        .xsnow{position:fixed;top:0;color:#fff;opacity:.5;pointer-events:none;animation:xsnow linear infinite;z-index:0}
        @keyframes xglow{0%,100%{box-shadow:0 0 0 0 rgba(201,164,92,.7)}50%{box-shadow:0 0 0 6px rgba(201,164,92,0)}}
        .xtoday{animation:xglow 2s ease-in-out infinite}
      `}</style>
      {Array.from({ length: 18 }).map((_, i) => (
        <span key={i} className="xsnow" style={{ left: `${(i * 53) % 100}%`, fontSize: 8 + (i % 4) * 3, animationDuration: `${9 + (i % 7) * 2}s`, animationDelay: `${-(i * 1.7)}s` }}>•</span>
      ))}

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-16">
        {/* VIDEO TEAM VIETREE */}
        <SectionTitle kicker="Xem cho vui">Team Vietree giới thiệu 🎬</SectionTitle>
        <div className="flex justify-center mb-14">
          <video src="/xmas/video/team-vietree.mp4" poster="/xmas/video/team-vietree.jpg" controls playsInline preload="metadata"
            className="rounded-3xl shadow-2xl ring-1 ring-white/10 w-full max-w-[340px] aspect-[9/16] bg-black object-cover" />
        </div>

        {/* HERO */}
        <div className="grid md:grid-cols-2 gap-5 items-center mb-12">
          <div className="rounded-3xl p-6 sm:p-8 shadow-2xl order-2 md:order-1" style={{ background: CREAM, border: `1px solid ${GOLD}66` }}>
            <div className="text-[11px] tracking-[0.35em] uppercase mb-2" style={{ color: GOLD }}>Vietree Christmas Mission</div>
            <h1 style={{ fontFamily: SERIF, color: RED }} className="text-4xl sm:text-5xl leading-tight mb-4">Lịch Nhiệm Vụ<br />Giáng Sinh</h1>
            <p className="font-semibold text-slate-800 mb-2">Chào mừng bạn đến với mùa Giáng sinh cùng GOODAL · CLIO · NUMBUZIN · VIETREE!</p>
            <p className="text-sm text-slate-600 mb-2">5 nhiệm vụ trải dài từ {dm(parseD(cal.start))} đến {dm(parseD(cal.end))}. Mỗi nhiệm vụ mở một ô lịch, hoàn thành để tích phiếu và săn quà.</p>
            <p className="text-sm text-slate-600 mb-5"><b style={{ color: RED }}>5 nhiệm vụ × 3 giải = 15 giải</b> + <b style={{ color: RED }}>1 giải đặc biệt</b> đang chờ chủ nhân!</p>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => scrollTo("lich")} className="text-white px-7 py-3 rounded-full font-semibold tracking-wide shadow-lg" style={{ background: RED }}>MỞ LỊCH NGAY!</button>
              <button onClick={() => scrollTo("the-le")} className="px-6 py-3 rounded-full font-semibold tracking-wide" style={{ border: `2px solid ${RED}`, color: RED }}>XEM THỂ LỆ</button>
            </div>
            <a href="/xmas/doan-chu" className="mt-3 flex items-center justify-between gap-2 rounded-2xl px-4 py-3 text-white shadow-lg" style={{ background: `linear-gradient(135deg, ${NAVY}, #2A3B6B)`, border: `1px solid ${GOLD}` }}>
              <span className="flex items-center gap-2">
                <span className="flex gap-0.5">{["?", "?", "?"].map((q, i) => <span key={i} className="w-6 h-7 rounded text-sm font-bold flex items-center justify-center" style={{ background: RED, border: `1px solid ${GOLD}` }}>{q}</span>)}</span>
                <span className="text-sm"><b style={{ color: GOLD }}>Ô chữ quà đặc biệt</b><br /><span className="text-xs opacity-80">Bấm để vào game đoán chữ</span></span>
              </span>
              <Sparkles size={18} style={{ color: GOLD }} />
            </a>
          </div>
          <div className="order-1 md:order-2 flex justify-center">
            <video src="/xmas/video/nhiem-vu.mp4" poster="/xmas/video/nhiem-vu.jpg" autoPlay muted loop playsInline controls preload="metadata"
              className="rounded-3xl shadow-2xl ring-1 ring-white/10 w-full max-w-[340px] aspect-[9/16] bg-black object-cover" />
          </div>
        </div>

        {/* LỊCH */}
        <div id="lich" className="scroll-mt-20" />
        <SectionTitle kicker="Mỗi ô một bất ngờ">Lịch Christmas Mission</SectionTitle>

        <div className="rounded-2xl p-4 mb-4 shadow-xl max-w-2xl mx-auto" style={{ background: CREAM, border: `1px solid ${GOLD}66` }}>
          {!me ? (
            <>
              <div className="text-sm text-slate-600 mb-2 flex items-center gap-1.5"><KeyRound size={15} style={{ color: RED }} /> Nhập mã để mở cách chơi & link từng nhiệm vụ</div>
              <div className="flex flex-wrap gap-2">
                <input value={codeInput} onChange={(e) => setCodeInput(e.target.value)} placeholder="Mã tham gia (XMAS…)" onKeyDown={(e) => e.key === "Enter" && login()}
                  className="flex-1 min-w-[150px] border border-[#E7DCC4] rounded-lg px-3 py-2.5 text-sm focus:outline-none bg-white font-mono tracking-wide uppercase" />
                <input value={pinInput} onChange={(e) => setPinInput(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="4 số cuối SĐT" inputMode="numeric" onKeyDown={(e) => e.key === "Enter" && login()}
                  className="w-36 border border-[#E7DCC4] rounded-lg px-3 py-2.5 text-sm focus:outline-none bg-white font-mono" />
                <button disabled={loading || !canLogin} onClick={login} style={{ background: RED }} className="w-full sm:w-auto text-white px-5 py-2.5 rounded-lg disabled:opacity-50">
                  {loading ? "Đang mở..." : "Mở lịch"}
                </button>
              </div>
              {msg && <div className="text-sm mt-2 px-3 py-2 rounded-lg" style={{ background: "#FDECEC", color: "#B42318" }}>{msg}</div>}
            </>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="font-mono font-semibold" style={{ color: RED }}>{me.code}</span>
                <span className="text-sm text-slate-500"> · {me.name}</span>
                <div className="text-xs mt-0.5" style={{ color: me.approved ? GREEN : "#92400E" }}>
                  {me.approved ? "✓ Đã mở khoá cách chơi & link các nhiệm vụ đã tới ngày" : "Mã của bạn chưa được BTC duyệt, chờ duyệt rồi quay lại nhé."}
                </div>
              </div>
              <button onClick={logout} className="text-xs text-slate-400 flex items-center gap-1 hover:text-slate-600 shrink-0"><LogOut size={13} /> Đổi mã</button>
            </div>
          )}
        </div>

        <div className="rounded-3xl p-3 sm:p-5 shadow-2xl mb-3" style={{ background: CREAM, border: `1px solid ${GOLD}66` }}>
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2 mb-1.5">
            {WD.map((w) => <div key={w} className="text-center text-[11px] sm:text-xs font-semibold tracking-wider" style={{ color: w === "CN" ? RED : "#7A6A48" }}>{w}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {grid.map(({ d, inRange }) => {
              const list = events[key(d)] || [];
              const mis = list.find((x) => x.type === "mission");
              const m = mis && missions.find((x) => x.no === mis.no);
              const isToday = key(d) === key(today);
              const past = d < today;
              const future = d > today;
              const other = list.filter((x) => x.type !== "mission");
              const base = "relative rounded-xl aspect-[3/4] sm:aspect-square p-1 sm:p-2 flex flex-col items-center justify-start text-center transition";
              if (!inRange) return <div key={key(d)} className={base} style={{ background: "#F3ECDD", opacity: 0.45 }}><span className="text-xs sm:text-sm text-slate-400">{d.getDate()}</span></div>;
              const style = mis
                ? { background: future ? "#FFFFFF" : `linear-gradient(160deg, ${RED}, #5A0F1C)`, border: `2px solid ${GOLD}`, color: future ? RED : "#fff" }
                : { background: "#FFFFFF", border: "1px solid #EADDC2", color: "#3B3427" };
              return (
                <button key={key(d)} onClick={() => openDay(d)} disabled={!list.length}
                  className={`${base} ${list.length ? "hover:-translate-y-0.5 hover:shadow-lg cursor-pointer" : "cursor-default"} ${isToday ? "xtoday" : ""}`}
                  style={{ ...style, ...(past && !mis ? { opacity: 0.7 } : {}) }}>
                  <span className={`text-sm sm:text-lg font-bold leading-none ${isToday && !mis ? "text-white rounded-full w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center" : ""}`}
                    style={isToday && !mis ? { background: RED } : undefined}>{d.getDate()}</span>
                  {mis && (
                    <>
                      <span className="text-base sm:text-2xl mt-0.5 sm:mt-1">{future ? "🎁" : EMOJI[mis.no]}</span>
                      <span className="text-[9px] sm:text-[11px] font-bold tracking-wide leading-tight" style={{ color: future ? RED : GOLD }}>NV{mis.no}</span>
                      {m?.time && <span className="text-[8px] sm:text-[10px] leading-tight opacity-90">{m.time}</span>}
                      {future && <Lock size={10} className="absolute top-1 right-1 opacity-60" />}
                    </>
                  )}
                  {!mis && other.length > 0 && (
                    <span className="mt-1 text-[8px] sm:text-[10px] leading-tight font-medium px-1 py-0.5 rounded"
                      style={{ background: other[0].type === "deadline" ? "#FDECEC" : other[0].type === "draw" ? "#F3E3BF" : "#EEF2FA", color: other[0].type === "deadline" ? "#B42318" : other[0].type === "draw" ? RED : "#2A3B6B" }}>
                      {other[0].label}
                    </span>
                  )}
                  {mis && other.length > 0 && <span className="text-[8px] sm:text-[10px] leading-tight opacity-80 hidden sm:block">+ {other.map((x) => x.label).join(", ")}</span>}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] text-white/70 mb-14">
          <span>🎁 Ô nhiệm vụ sắp mở</span><span><span className="inline-block w-2.5 h-2.5 rounded-sm align-middle mr-1" style={{ background: RED, border: `1px solid ${GOLD}` }} />Nhiệm vụ đã mở</span><span>✨ Ô sáng = hôm nay</span><span>Bấm vào ô để xem chi tiết</span>
        </div>

        {/* 5 NHIỆM VỤ */}
        <SectionTitle kicker="5 nhiệm vụ · 15 giải">Nhiệm vụ & quà tặng</SectionTitle>
        <div className="space-y-4 mb-14">
          {missions.map((m) => {
            const st = missionState(m);
            const o = parseD(m.open);
            return (
              <div key={m.no} className="rounded-2xl p-4 sm:p-5 shadow-xl" style={{ background: CREAM, border: `1px solid ${GOLD}55` }}>
                <div className="flex items-start gap-3 sm:gap-4">
                  <div className="shrink-0 w-14 sm:w-16 rounded-xl text-center py-2 text-white" style={{ background: RED, border: `2px solid ${GOLD}` }}>
                    <div className="text-[10px] tracking-widest opacity-80">NV{m.no}</div>
                    <div className="text-xl font-bold leading-none">{o ? o.getDate() : "–"}</div>
                    <div className="text-[10px] opacity-80">{o ? `Th${o.getMonth() + 1}` : ""}</div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span style={{ fontFamily: SERIF, color: RED }} className="text-lg sm:text-xl">{EMOJI[m.no]} {m.name.replace(/^\d+\.\s*/, "")}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold tracking-wide" style={{ background: "#F3E3BF", color: RED }}>🎁 {THEME[m.no]}</span>
                      {stateChip(st)}
                    </div>
                    <div className="text-xs text-slate-500 mb-1">Mở {m.time ? `${m.time.toLowerCase()} ` : ""}{dm(o)} · hạn nộp 23:59 {dm(parseD(cal.end))}</div>
                    <div className="text-sm text-slate-700 mb-3">{m.desc}</div>
                    <div className="mb-3"><PrizeBlock m={m} /></div>
                    <div className="text-xs text-slate-500 mb-3"><Trophy size={12} className="inline mr-1" style={{ color: GOLD }} />Điều kiện: có từ <b>{m.phieu} phiếu</b> + NV{m.no} ĐẠT · {m.how}</div>
                    <button onClick={() => setOpenNo(m.no)} className="text-sm px-4 py-2 rounded-full text-white" style={{ background: st === "soon" ? "#9A8C6E" : RED }}>
                      {st === "soon" ? <><Lock size={13} className="inline mr-1" />Xem trước</> : "Xem cách chơi"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* CÁCH THAM GIA */}
        <SectionTitle kicker="Bắt đầu thôi">Cách tham gia</SectionTitle>
        <div className="grid sm:grid-cols-3 gap-4 mb-14">
          {[
            ["Nhận mã XMAS", "Đăng ký và được BTC duyệt, bạn nhận mã tham gia qua email / Zalo. Nhập mã + 4 số cuối SĐT ở lịch bên dưới để mở cách chơi."],
            ["Mở ô lịch – làm nhiệm vụ", "Mỗi nhiệm vụ mở đúng ngày trên lịch. Bấm vào ô để xem cách chơi, link tham gia và nút nộp bài."],
            ["Tích phiếu – rinh quà", "Mỗi nhiệm vụ ĐẠT = 1 phiếu (tối đa 5). Phiếu giúp bạn đủ điều kiện xét giải và mở gợi ý game đoán chữ."],
          ].map(([t, d], i) => (
            <div key={i} className="rounded-2xl p-5 text-center shadow-xl" style={{ background: CREAM, border: `1px solid ${GOLD}55` }}>
              <div className="w-11 h-11 rounded-full mx-auto mb-3 flex items-center justify-center text-white font-bold text-lg" style={{ background: RED, border: `2px solid ${GOLD}` }}>{i + 1}</div>
              <div style={{ fontFamily: SERIF, color: RED }} className="text-lg mb-1">{t}</div>
              <div className="text-sm text-slate-600 leading-relaxed">{d}</div>
            </div>
          ))}
        </div>

        {/* THỂ LỆ */}
        <div id="the-le" className="scroll-mt-20" />
        <SectionTitle kicker="Đọc kỹ trước khi chơi">Thể lệ chương trình</SectionTitle>
        <div className="rounded-3xl shadow-2xl mb-14 overflow-hidden" style={{ background: CREAM, border: `1px solid ${GOLD}66` }}>
          <div className="grid grid-cols-3 text-center text-[13px] sm:text-sm font-semibold" style={{ borderBottom: `1px solid ${GOLD}55` }}>
            {["Quy tắc tham gia", "Quy chế trúng giải", "Giải thưởng"].map((t, i) => (
              <button key={t} onClick={() => setRuleTab(i)} className="px-2 py-3 transition"
                style={ruleTab === i ? { background: RED, color: "#fff" } : { color: RED }}>{t}</button>
            ))}
          </div>
          <div className="p-5 sm:p-7">
            {RULES(cal)[ruleTab].map((sec, i) => (
              <div key={i} className="mb-5 last:mb-0">
                <div style={{ fontFamily: SERIF, color: RED }} className="text-lg mb-2">{sec.t}</div>
                <ul className="space-y-1.5">
                  {sec.items.map((x, j) => (
                    <li key={j} className="flex gap-2 text-sm text-slate-700 leading-relaxed">
                      <span className="shrink-0 mt-1.5 w-1.5 h-1.5 rounded-full" style={{ background: GOLD }} />
                      <span>{x}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* MỐC QUAN TRỌNG */}
        <SectionTitle kicker="Đừng bỏ lỡ">Mốc quan trọng</SectionTitle>
        <div className="grid sm:grid-cols-3 gap-3 mb-14">
          {[
            [dm(parseD(cal.end)), "23:59 – hạn nộp nhiệm vụ", "⛔"],
            [dm(parseD(cal.finalCheck)), "BTC kiểm tra follow lần cuối", "🔍"],
            [dm(parseD(cal.draw)), `${cal.drawTime || ""} – công bố kết quả (nhóm Zalo + TikTok VIETREE)`, "🎁"],
          ].map(([d, t, e], i) => (
            <div key={i} className="rounded-2xl p-4 text-center" style={{ background: "rgba(255,251,244,.08)", border: `1px solid ${GOLD}55` }}>
              <div className="text-2xl">{e}</div>
              <div style={{ fontFamily: SERIF, color: GOLD }} className="text-2xl">{d}</div>
              <div className="text-sm text-white/80">{t}</div>
            </div>
          ))}
        </div>
        {/* QUÀ ĐẶC BIỆT */}
        <SectionTitle kicker="Giải đặc biệt">Đoán chữ bí mật</SectionTitle>
        <div className="rounded-3xl p-5 sm:p-7 shadow-2xl mb-14 text-white" style={{ background: `linear-gradient(135deg, ${RED}, #5A0F1C)`, border: `2px solid ${GOLD}` }}>
          <div className="grid sm:grid-cols-[260px_1fr] gap-5 items-center">
            <PrizeImg src="/xmas/prizes/special.jpg" alt="Quà đặc biệt" className="w-full h-auto rounded-2xl" fallbackClass="w-full aspect-square rounded-2xl" />
            <div>
              <div className="text-[11px] tracking-[0.35em] uppercase mb-1" style={{ color: GOLD }}>Giải đặc biệt</div>
              <div style={{ fontFamily: SERIF }} className="text-2xl mb-1">{cal.special || "VIETREE's Christmas Treasure"}</div>
              <div className="text-sm opacity-90 mb-2">Dành cho người đầu tiên đoán đúng chữ bí mật</div>
              <ul className="text-sm space-y-1 opacity-95 mb-4">
                <li>🔤 Từ khoá 6 ký tự, có 5 gợi ý</li>
                <li>🎟 1 phiếu mở 1 gợi ý, đủ 5 phiếu xem hết 5 gợi ý</li>
                <li>📅 Chơi từ {dm(parseD(cal.gameStart))} đến hết {dm(parseD(cal.gameEnd))}, đoán không giới hạn</li>
                <li>🏆 Người ĐẦU TIÊN đoán đúng thắng, game khoá ngay</li>
              </ul>
              <a href="/xmas/doan-chu" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full font-semibold" style={{ background: GOLD, color: NAVY }}><Sparkles size={15} /> Vào game đoán chữ</a>
            </div>
          </div>
        </div>

        <div className="text-xs text-white/50 leading-relaxed text-center">
          Một bạn có thể nhận nhiều giải. Kết quả cuối cùng do BTC quyết định.
          <div className="mt-1 tracking-[0.3em] uppercase" style={{ color: GOLD }}>Mini game Giáng sinh 2026</div>
        </div>
      </div>

      {/* POPUP NHIỆM VỤ */}
      {cur && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" style={{ background: "rgba(8,12,30,.7)" }} onClick={() => setOpenNo(null)}>
          <div className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl" style={{ background: CREAM }} onClick={(e) => e.stopPropagation()}>
            <div className="p-5 text-white relative" style={{ background: `linear-gradient(135deg, ${RED}, #5A0F1C)` }}>
              <button onClick={() => setOpenNo(null)} className="absolute top-3 right-3 opacity-80 hover:opacity-100"><X size={20} /></button>
              <div className="text-[11px] tracking-[0.3em] uppercase mb-1" style={{ color: GOLD }}>Nhiệm vụ {cur.no} · {cur.time ? `${cur.time} ` : ""}{dm(parseD(cur.open))}</div>
              <div style={{ fontFamily: SERIF }} className="text-2xl pr-6">{EMOJI[cur.no]} {cur.name.replace(/^\d+\.\s*/, "")}</div>
              <div className="text-sm opacity-90 mt-1">{cur.desc}</div>
            </div>
            <div className="p-5">
              {!me ? (
                <div className="rounded-xl p-4 mb-4 text-center" style={{ background: "#F7EFE0", border: `1px dashed ${GOLD}` }}>
                  <Lock size={20} className="mx-auto mb-1" style={{ color: RED }} />
                  <div className="text-sm text-slate-700 mb-2">Nhập mã XMAS + 4 số cuối SĐT để xem cách chơi chi tiết, link tham gia và link nộp bài.</div>
                  <button onClick={() => { setOpenNo(null); scrollTo("lich"); }} className="text-sm px-4 py-2 rounded-full text-white" style={{ background: RED }}>Nhập mã</button>
                </div>
              ) : !me.approved ? (
                <div className="text-sm bg-[#FEF3C7] text-[#92400E] px-3 py-2 rounded-lg mb-4">Mã của bạn chưa được BTC duyệt nên chưa xem được chi tiết.</div>
              ) : !curDetail?.opened ? (
                <div className="rounded-xl p-4 mb-4 text-center" style={{ background: "#F7EFE0", border: `1px dashed ${GOLD}` }}>
                  <Lock size={20} className="mx-auto mb-1" style={{ color: RED }} />
                  <div className="text-sm text-slate-700">Nhiệm vụ mở {cur.time ? `${cur.time.toLowerCase()} ` : ""}ngày <b>{dm(parseD(cur.open))}</b>. Quay lại đúng ngày để xem cách chơi nhé! Hướng dẫn cũng sẽ gửi trong nhóm Zalo.</div>
                </div>
              ) : (
                <div className="mb-4">
                  <div className="text-xs font-bold tracking-widest mb-2" style={{ color: GOLD }}>CÁCH CHƠI</div>
                  {curDetail.guide ? (
                    <ol className="space-y-2 mb-3">
                      {curDetail.guide.split(/\n+/).filter((x) => x.trim()).map((line, i) => (
                        <li key={i} className="flex gap-2 text-sm text-slate-700">
                          <span className="shrink-0 w-5 h-5 rounded-full text-[11px] text-white flex items-center justify-center mt-0.5" style={{ background: RED }}>{i + 1}</span>
                          <span>{line.replace(/^[-•\d.\s]+/, "")}</span>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <div className="text-sm text-slate-600 mb-3">Hướng dẫn chi tiết đã gửi trong nhóm Zalo người chơi.</div>
                  )}
                  {curDetail.accounts?.length > 0 && (
                    <div className="mb-3">
                      <div className="text-xs font-bold tracking-widest mb-2" style={{ color: GOLD }}>TÀI KHOẢN CẦN FOLLOW</div>
                      <div className="grid grid-cols-2 gap-2">
                        {curDetail.accounts.map((a) => (
                          a.url
                            ? <a key={a.name} href={a.url} target="_blank" rel="noopener noreferrer" className="text-xs px-3 py-2 rounded-lg bg-white flex items-center justify-between gap-1 hover:shadow" style={{ border: "1px solid #EADDC2", color: "#3B3427" }}>{a.name}<ExternalLink size={12} style={{ color: RED }} /></a>
                            : <span key={a.name} className="text-xs px-3 py-2 rounded-lg bg-white text-slate-400" style={{ border: "1px solid #EADDC2" }}>{a.name}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {curDetail.req && <div className="text-xs text-slate-500 mb-3">⚠️ {curDetail.req}</div>}
                  <div className="flex flex-col sm:flex-row gap-2">
                    {curDetail.link && <a href={curDetail.link} target="_blank" rel="noopener noreferrer" className="flex-1 text-center text-sm px-4 py-2.5 rounded-full text-white flex items-center justify-center gap-1.5" style={{ background: NAVY }}><ExternalLink size={14} /> Link tham gia</a>}
                    {me.submitUrl && <a href={me.submitUrl} target="_blank" rel="noopener noreferrer" className="flex-1 text-center text-sm px-4 py-2.5 rounded-full text-white flex items-center justify-center gap-1.5" style={{ background: RED }}><Send size={14} /> Nộp nhiệm vụ</a>}
                  </div>
                  {me.group && <a href={me.group} target="_blank" rel="noopener noreferrer" className="mt-2 text-xs flex items-center justify-center gap-1 text-slate-500 hover:underline"><Users size={12} /> Nhóm Zalo người chơi</a>}
                </div>
              )}

              <div className="text-xs font-bold tracking-widest mb-2" style={{ color: GOLD }}>QUÀ NHIỆM VỤ {cur.no} · {THEME[cur.no].toUpperCase()}</div>
              <div className="mb-2"><PrizeBlock m={cur} compact /></div>
              <div className="text-xs text-slate-500">Điều kiện: có từ <b>{cur.phieu} phiếu</b> + NV{cur.no} ĐẠT · {cur.how}</div>
            </div>
          </div>
        </div>
      )}

      {/* POPUP NGÀY THƯỜNG */}
      {dayInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(8,12,30,.7)" }} onClick={() => setDayInfo(null)}>
          <div className="w-full max-w-sm rounded-2xl p-5 shadow-2xl" style={{ background: CREAM }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <div style={{ fontFamily: SERIF, color: RED }} className="text-xl flex items-center gap-2"><CalendarDays size={18} /> Ngày {dm(dayInfo.d)}</div>
              <button onClick={() => setDayInfo(null)} className="text-slate-400"><X size={18} /></button>
            </div>
            <ul className="space-y-2 text-sm text-slate-700">
              {dayInfo.list.map((x, i) => <li key={i}>{DAY_TEXT[x.type] || x.label}</li>)}
            </ul>
            {dayInfo.list.some((x) => x.type === "game") && <a href="/xmas/doan-chu" className="mt-4 inline-flex items-center gap-1.5 text-sm px-4 py-2 rounded-full text-white" style={{ background: RED }}><Sparkles size={14} /> Vào game đoán chữ</a>}
          </div>
        </div>
      )}

      <button onClick={() => scrollTo("lich")} className="fixed bottom-4 right-4 z-40 sm:hidden w-11 h-11 rounded-full shadow-xl flex items-center justify-center text-white" style={{ background: RED, border: `2px solid ${GOLD}` }} aria-label="Về lịch">
        <ChevronDown size={18} className="rotate-180" />
      </button>
    </div>
  );
}
