"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Gift, Lock, KeyRound, Sparkles, Trophy, Ticket, LogOut } from "lucide-react";
import Header from "../../components/Header";

// Trang game ĐOÁN CHỮ – quà đặc biệt VIETREE CHRISTMAS MISSION.
// Người chơi nhập mã XMAS → mỗi phiếu mở 1 gợi ý → đoán từ khoá 6 ký tự.
// Người đầu tiên đoán đúng thắng, game khoá ngay cho tất cả mọi người.

const RED = "#8E1B2C";      // đỏ đô như xe tuần lộc trong key visual
const GOLD = "#C9A45C";     // vàng ánh kim của chữ MISSION
const NAVY = "#0E1A3A";     // trời đêm
const CREAM = "#FFFBF4";
const GREEN = "#2F6B4F";
const SERIF = "var(--font-serif), Georgia, serif";
const LEN = 6;
const STORE_KEY = "xmas_login";

const ERRORS = {
  not_found: "Không tìm thấy mã tham gia này. Kiểm tra lại mã trong email nhé.",
  pin_format: "Vui lòng nhập đúng 4 số cuối số điện thoại bạn đã đăng ký.",
  pin_wrong: "Mã tham gia hoặc 4 số cuối SĐT chưa đúng.",
  pin_locked: "Bạn nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.",
  not_approved: "Mã của bạn chưa được duyệt nên chưa thể đoán. Vui lòng chờ BTC duyệt.",
  blocked: "Bạn đã nhận quà đặc biệt ở vòng trước nên vòng này nhường cơ hội cho các bạn khác nha 🎁",
  length: `Từ khoá gồm đúng ${LEN} ký tự (chữ hoặc số, không cần dấu).`,
  too_fast: "Bạn đoán nhanh quá, đợi vài giây rồi thử lại nhé.",
  closed: "Game đoán chữ hiện đang đóng.",
  busy: "Hệ thống đang bận, thử lại sau vài giây nhé.",
  not_configured: "Game chưa được kết nối. Vui lòng quay lại sau.",
  network: "Không kết nối được máy chủ. Thử lại sau nhé.",
};

const norm = (s) =>
  String(s || "").toUpperCase().replace(/Đ/g, "D").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Z0-9]/g, "");

function readStore() { try { return JSON.parse(window.localStorage.getItem(STORE_KEY) || "null"); } catch { return null; } }
function writeStore(v) { try { v ? window.localStorage.setItem(STORE_KEY, JSON.stringify(v)) : window.localStorage.removeItem(STORE_KEY); } catch { /* */ } }

export default function XmasGuessPage() {
  const [settings, setSettings] = useState({ companyName: "", logoDataUrl: null });
  const [status, setStatus] = useState(null);
  const [codeInput, setCodeInput] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [pin, setPin] = useState("");
  const [player, setPlayer] = useState(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState(null);
  const [word, setWord] = useState("");
  const [history, setHistory] = useState([]);
  const [shake, setShake] = useState(false);
  const inputRef = useRef(null);

  const winner = status?.winner || null;
  const open = !!status?.open && !winner;

  const loadStatus = useCallback(async () => {
    try {
      const r = await fetch("/api/public/xmas?action=status");
      const j = await r.json();
      if (j.ok) setStatus(j.status);
    } catch { /* */ }
  }, []);

  const loadPlayer = useCallback(async (code, pinValue) => {
    setLoading(true);
    setMsg(null);
    try {
      const r = await fetch(`/api/public/xmas?action=player&code=${encodeURIComponent(code)}&pin=${encodeURIComponent(pinValue)}`);
      const j = await r.json();
      if (!j.ok) { setMsg({ type: "err", text: ERRORS[j.error] || "Có lỗi xảy ra, thử lại nhé." }); setPlayer(null); writeStore(null); return; }
      if (j.status) setStatus(j.status);
      if (!j.found) { setMsg({ type: "err", text: ERRORS.not_found }); setPlayer(null); writeStore(null); return; }
      setPlayer(j);
      setPin(pinValue);
      writeStore({ code: j.code, pin: pinValue });
    } catch {
      setMsg({ type: "err", text: ERRORS.network });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/public/data").then((r) => r.json()).then((d) => d?.settings && setSettings(d.settings)).catch(() => {});
    loadStatus();
    const saved = readStore();
    if (saved && saved.code && saved.pin) { setCodeInput(saved.code); loadPlayer(saved.code, saved.pin); }
  }, [loadStatus, loadPlayer]);

  // Theo dõi liên tục: có người thắng là cả trang báo ngay
  useEffect(() => {
    // Chỉ theo dõi khi game đang mở và tab đang hiển thị, 20 giây/lần → ít gọi máy chủ
    if (winner) return undefined;
    // Game chưa mở thì vẫn kiểm tra lại mỗi 30 giây, mở là trang tự chuyển
    const t = setInterval(() => { if (!document.hidden) loadStatus(); }, status?.open ? 20000 : 30000);
    return () => clearInterval(t);
  }, [winner, status?.open, loadStatus]);

  const submitGuess = async () => {
    const w = norm(word);
    if (w.length !== LEN) { setMsg({ type: "err", text: ERRORS.length }); return; }
    setLoading(true);
    setMsg(null);
    try {
      const r = await fetch("/api/public/xmas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: player.code, pin, word: w }),
      });
      const j = await r.json();
      if (j.status) setStatus(j.status);
      if (!j.ok) { setMsg({ type: "err", text: ERRORS[j.error] || "Có lỗi xảy ra, thử lại nhé." }); return; }
      if (j.closed) { setMsg({ type: "info", text: "Rất tiếc, đã có người đoán đúng trước bạn!" }); return; }
      if (j.correct) {
        setMsg({ type: "win", text: "🎉 CHÍNH XÁC! Bạn là người đầu tiên đoán đúng từ khoá. BTC sẽ liên hệ trao quà đặc biệt cho bạn!" });
      } else {
        setHistory((h) => [w, ...h].slice(0, 12));
        setMsg({ type: "err", text: `"${w}" chưa đúng, thử lại nhé!` });
        setShake(true);
        setTimeout(() => setShake(false), 450);
      }
      setWord("");
      inputRef.current?.focus();
    } catch {
      setMsg({ type: "err", text: ERRORS.network });
    } finally {
      setLoading(false);
    }
  };

  const logout = () => { setPlayer(null); setCodeInput(""); setPinInput(""); setPin(""); setHistory([]); setMsg(null); writeStore(null); };
  const canLogin = codeInput.trim() && pinInput.length === 4;
  const login = () => canLogin && loadPlayer(codeInput.trim(), pinInput);
  const tiles = norm(word).slice(0, LEN).padEnd(LEN, " ").split("");

  return (
    <div style={{ background: `linear-gradient(180deg, ${NAVY} 0%, #1B2B57 45%, #2A3B6B 100%)` }} className="min-h-screen">
      <Header companyName={settings.companyName} logoDataUrl={settings.logoDataUrl} />
      <style>{`
        @keyframes xshake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}
        @keyframes xsnow{0%{transform:translateY(-10vh)}100%{transform:translateY(110vh)}}
        .xsnow{position:fixed;top:0;color:#fff;opacity:.55;pointer-events:none;animation:xsnow linear infinite;z-index:0}
      `}</style>
      {Array.from({ length: 18 }).map((_, i) => (
        <span key={i} className="xsnow" style={{ left: `${(i * 53) % 100}%`, fontSize: 8 + (i % 4) * 3, animationDuration: `${9 + (i % 7) * 2}s`, animationDelay: `${-(i * 1.7)}s` }}>•</span>
      ))}

      <div className="relative z-10 max-w-lg mx-auto px-4 sm:px-6 pt-6 pb-16">
        {/* Key visual */}
        <div className="rounded-2xl overflow-hidden shadow-2xl ring-1 ring-white/10 mb-6">
          <img src="/xmas/key-visual.jpg" alt="VIETREE Christmas Mission – Hoàn thành nhiệm vụ, rinh quà xinh" className="w-full h-auto block" />
        </div>

        <div className="text-center mb-6">
          <div className="text-[11px] tracking-[0.35em] uppercase mb-2" style={{ color: GOLD }}>Quà đặc biệt</div>
          <h1 style={{ fontFamily: SERIF }} className="text-3xl text-white mb-2">Đoán chữ bí mật</h1>
          <div className="flex items-center justify-center gap-2 mb-3" style={{ color: GOLD }}>
            <span className="h-px w-10" style={{ background: GOLD }} />✦<span className="h-px w-10" style={{ background: GOLD }} />
          </div>
          <ul className="text-sm text-white/80 leading-relaxed text-left space-y-1.5 max-w-md mx-auto">
            <li>🔤 Từ khoá bí mật gồm <b className="text-white">{LEN} ký tự</b>, có tất cả <b className="text-white">5 gợi ý</b>.</li>
            <li>🎟 Mỗi nhiệm vụ bạn hoàn thành và được BTC duyệt ĐẠT, mã tham gia của bạn <b className="text-white">tự động được cộng 1 phiếu hợp lệ</b>.</li>
            <li>✨ Mỗi phiếu mở thêm 1 gợi ý: 1 phiếu = 1 gợi ý, đủ 5 phiếu = xem được cả 5 gợi ý.</li>
            <li>🔑 Nhập mã tham gia + 4 số cuối SĐT đã đăng ký để vào game, đoán không giới hạn số lần{status?.startLabel ? ` (từ ${status.startLabel} đến hết ${status.endLabel})` : ""}.</li>
            <li>🏆 <b className="text-white">Người đầu tiên đoán đúng</b> nhận quà đặc biệt{status?.prize ? <> <span style={{ color: GOLD }}>{status.prize}</span></> : null}, game tự khoá ngay.</li>
          </ul>
        </div>

        {winner && (
          <div className="rounded-2xl p-5 mb-5 text-white shadow-xl" style={{ background: `linear-gradient(135deg, ${RED}, #5A0F1C)`, border: `1px solid ${GOLD}` }}>
            <div className="flex items-center gap-2 font-semibold mb-1" style={{ fontFamily: SERIF }}><Trophy size={18} style={{ color: GOLD }} /> Đã có người đoán đúng!</div>
            <div className="text-sm opacity-95">
              Người thắng: <b className="font-mono">{winner.code}</b>{winner.name ? ` – ${winner.name}` : ""} · lúc {winner.time}
            </div>
            <div className="mt-3 flex gap-1.5">
              {String(winner.word || "").split("").map((ch, i) => (
                <span key={i} className="w-10 h-12 rounded-md flex items-center justify-center font-bold text-xl" style={{ background: CREAM, color: RED, border: `2px solid ${GOLD}` }}>{ch}</span>
              ))}
            </div>
            <div className="text-xs mt-3 opacity-90">Game đã khoá. Cảm ơn bạn đã tham gia VIETREE Christmas Mission!</div>
          </div>
        )}

        {status && !status.open && !winner && (
          <div className="text-sm px-4 py-3 rounded-xl mb-5 text-center" style={{ background: "rgba(201,164,92,.15)", color: "#F3E3BF", border: `1px solid ${GOLD}55` }}>
            {status.phase === "before"
              ? `🎄 Game đoán chữ mở từ ${status.startLabel} đến hết ${status.endLabel}. Bạn vẫn có thể vào xem số phiếu của mình.`
              : status.phase === "ended"
                ? `Game đoán chữ đã kết thúc ngày ${status.endLabel}. Cảm ơn bạn đã tham gia!`
                : "🎄 Game đoán chữ sắp mở, bạn quay lại sau nhé!"}
          </div>
        )}

        {!player && (
          <div className="rounded-2xl p-4 mb-4 shadow-xl" style={{ background: CREAM, border: `1px solid ${GOLD}66` }}>
            <div className="flex flex-wrap gap-2">
              <input value={codeInput} onChange={(e) => setCodeInput(e.target.value)} placeholder="Mã tham gia (XMAS…)"
                onKeyDown={(e) => e.key === "Enter" && login()}
                className="flex-1 min-w-[150px] border border-[#E7DCC4] rounded-lg px-3 py-2.5 text-sm focus:outline-none bg-white font-mono tracking-wide uppercase" style={{ outlineColor: GOLD }} />
              <input value={pinInput} onChange={(e) => setPinInput(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="4 số cuối SĐT" inputMode="numeric"
                onKeyDown={(e) => e.key === "Enter" && login()}
                className="w-36 border border-[#E7DCC4] rounded-lg px-3 py-2.5 text-sm focus:outline-none bg-white font-mono" />
              <button disabled={loading || !canLogin} onClick={login}
                style={{ background: RED }} className="w-full sm:w-auto text-white px-5 py-2.5 rounded-lg flex items-center justify-center gap-1.5 disabled:opacity-50">
                <KeyRound size={15} /> Vào game
              </button>
            </div>
          </div>
        )}

        {player && (
          <div className="rounded-2xl p-5 mb-5 shadow-xl" style={{ background: CREAM, border: `1px solid ${GOLD}66` }}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="font-mono font-semibold tracking-wide" style={{ color: RED }}>{player.code}</div>
                <div className="text-sm text-slate-500">{player.name}</div>
              </div>
              <button onClick={logout} className="text-xs text-slate-400 flex items-center gap-1 hover:text-slate-600"><LogOut size={13} /> Đổi mã</button>
            </div>
            <div className="flex gap-3 text-sm mb-4">
              <div className="flex-1 rounded-lg px-3 py-2" style={{ background: "#F7EFE0", border: "1px solid #EADDC2" }}>
                <div className="text-[11px] uppercase tracking-widest text-slate-500">Phiếu nhiệm vụ</div>
                <div className="font-semibold flex items-center gap-1"><Ticket size={14} style={{ color: RED }} /> {player.phieu}/5</div>
              </div>
              <div className="flex-1 rounded-lg px-3 py-2" style={{ background: "#F7EFE0", border: "1px solid #EADDC2" }}>
                <div className="text-[11px] uppercase tracking-widest text-slate-500">Gợi ý đã mở</div>
                <div className="font-semibold flex items-center gap-1"><Sparkles size={14} style={{ color: GOLD }} /> {player.unlocked}/5</div>
              </div>
            </div>
            {!player.approved && (
              <div className="text-sm bg-[#FEF3C7] text-[#92400E] px-3 py-2 rounded-lg mb-3">{ERRORS.not_approved}</div>
            )}
            <div className="space-y-2">
              {(player.hints || []).map((h, i) => (
                <div key={i} className="flex items-start gap-2 text-sm rounded-lg px-3 py-2.5"
                  style={h ? { background: "#FFFFFF", border: `1px solid ${GOLD}`, color: "#1C1B1F" } : { background: "transparent", border: "1px dashed #D9CCB0", color: "#9A917F" }}>
                  {h ? <Gift size={15} className="mt-0.5 shrink-0" style={{ color: RED }} /> : <Lock size={14} className="mt-0.5 shrink-0" />}
                  <div><span className="font-medium">Gợi ý {i + 1}:</span> {h || (status?.phase === "before" ? `mở từ ${status.startLabel}` : `cần ${i + 1} phiếu để mở`)}</div>
                </div>
              ))}
            </div>
            <div className="text-xs text-slate-400 mt-2">Phiếu Follow (NV1) được tính gợi ý ngay khi bạn đạt kiểm tra follow lần đầu.</div>
          </div>
        )}

        {player && player.approved && player.blocked && open && (
          <div className="text-sm px-4 py-3 rounded-xl mb-4 text-center" style={{ background: "#F3E3BF", color: RED, border: `1px solid ${GOLD}` }}>{ERRORS.blocked}</div>
        )}

        {player && player.approved && !player.blocked && open && (
          <div className="rounded-2xl p-5 mb-4 shadow-xl" style={{ background: CREAM, border: `1px solid ${GOLD}66` }}>
            <div className="text-sm font-medium mb-3 text-center" style={{ fontFamily: SERIF, color: RED }}>Nhập từ khoá {LEN} ký tự</div>
            <div className="flex gap-1.5 justify-center mb-3 cursor-text" onClick={() => inputRef.current?.focus()}
              style={shake ? { animation: "xshake .45s" } : undefined}>
              {tiles.map((ch, i) => (
                <span key={i} className="w-11 sm:w-12 rounded-lg border-2 flex items-center justify-center font-bold text-xl"
                  style={{ height: 52, borderColor: ch.trim() ? GOLD : "#E7DCC4", color: RED, background: "#FFFFFF" }}>
                  {ch.trim()}
                </span>
              ))}
            </div>
            <input ref={inputRef} value={word} autoComplete="off" autoCapitalize="characters" spellCheck={false}
              onChange={(e) => setWord(norm(e.target.value).slice(0, LEN))}
              onKeyDown={(e) => e.key === "Enter" && !loading && submitGuess()}
              placeholder="Gõ đáp án tại đây"
              className="w-full border border-[#E7DCC4] rounded-lg px-3 py-2.5 text-center text-sm focus:outline-none bg-white font-mono tracking-[0.4em] uppercase mb-3" />
            <button disabled={loading || norm(word).length !== LEN} onClick={submitGuess}
              style={{ background: RED }} className="w-full text-white py-2.5 rounded-lg font-medium disabled:opacity-50">
              {loading ? "Đang kiểm tra..." : "Gửi đáp án"}
            </button>
            {history.length > 0 && (
              <div className="mt-4">
                <div className="text-[11px] uppercase tracking-widest text-slate-400 mb-1.5">Bạn đã thử</div>
                <div className="flex flex-wrap gap-1.5">
                  {history.map((h, i) => <span key={i} className="font-mono text-xs px-2 py-1 rounded bg-[#F1ECE2] text-slate-500 line-through">{h}</span>)}
                </div>
              </div>
            )}
          </div>
        )}

        {msg && (
          <div className={`text-sm px-4 py-3 rounded-xl shadow ${msg.type === "win" ? "font-medium" : ""}`}
            style={msg.type === "win" ? { background: "#F3E3BF", color: RED, border: `1px solid ${GOLD}` }
              : msg.type === "info" ? { background: "#E8ECF8", color: "#2A3B6B" }
              : { background: "#FDECEC", color: "#B42318" }}>
            {msg.text}
          </div>
        )}

        <a href="/xmas" className="mt-6 block text-center text-sm px-4 py-3 rounded-xl" style={{ background: "rgba(201,164,92,.15)", color: "#F3E3BF", border: `1px solid ${GOLD}55` }}>
          📅 Xem lịch 5 nhiệm vụ, cách chơi & quà từng nhiệm vụ →
        </a>

        <div className="text-xs text-white/50 mt-8 leading-relaxed text-center">
          Từ khoá không phân biệt hoa thường và không cần dấu. Kết quả cuối cùng do BTC quyết định.
          <div className="mt-1 tracking-[0.3em] uppercase" style={{ color: GOLD }}>Mini game Giáng sinh 2026</div>
        </div>
      </div>
    </div>
  );
}
