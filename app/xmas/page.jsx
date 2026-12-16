"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Gift, Lock, KeyRound, Sparkles, Trophy, Ticket, LogOut } from "lucide-react";
import Header from "../components/Header";

// Trang game ĐOÁN CHỮ – quà đặc biệt VIETREE CHRISTMAS MISSION.
// Người chơi nhập mã XMAS → mỗi phiếu mở 1 gợi ý → đoán từ khoá 6 ký tự.
// Người đầu tiên đoán đúng thắng, game khoá ngay cho tất cả mọi người.

const RED = "#B3122E";
const GREEN = "#0F766E";
const LEN = 6;
const STORE_KEY = "xmas_login";

const ERRORS = {
  not_found: "Không tìm thấy mã tham gia này. Kiểm tra lại mã trong email nhé.",
  pin_format: "Vui lòng nhập đúng 4 số cuối số điện thoại bạn đã đăng ký.",
  pin_wrong: "Mã tham gia hoặc 4 số cuối SĐT chưa đúng.",
  pin_locked: "Bạn nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.",
  not_approved: "Mã của bạn chưa được duyệt nên chưa thể đoán. Vui lòng chờ BTC duyệt.",
  length: `Từ khoá gồm đúng ${LEN} ký tự (chữ hoặc số, không cần dấu).`,
  too_fast: "Bạn đoán nhanh quá, đợi vài giây rồi thử lại nhé.",
  closed: "Game đoán chữ hiện đang đóng.",
  busy: "Hệ thống đang bận, thử lại sau vài giây nhé.",
  not_configured: "Game chưa được kết nối. Vui lòng quay lại sau.",
  network: "Không kết nối được máy chủ. Thử lại sau nhé.",
};

const norm = (s) =>
  String(s || "").toUpperCase().replace(/Đ/g, "D").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Z0-9]/g, "");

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
    if (winner) return undefined;
    const t = setInterval(loadStatus, 8000);
    return () => clearInterval(t);
  }, [winner, loadStatus]);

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
    <div>
      <Header companyName={settings.companyName} logoDataUrl={settings.logoDataUrl} />
      <style>{`@keyframes xshake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}`}</style>

      <div className="max-w-lg mx-auto px-4 sm:px-6 pt-8 pb-16">
        <div className="text-xs tracking-widest uppercase mb-1" style={{ color: RED }}>{status?.campaign || "VIETREE CHRISTMAS MISSION"}</div>
        <h1 style={{ fontFamily: "var(--font-serif), Georgia, serif" }} className="text-2xl font-medium mb-2 flex items-center gap-2">
          <Gift size={22} style={{ color: RED }} /> Quà đặc biệt – Đoán chữ
        </h1>
        <p className="text-sm text-slate-500 mb-5">
          Nhập mã tham gia (XMAS…) và 4 số cuối số điện thoại đã đăng ký để vào game. Mỗi phiếu nhiệm vụ mở 1 gợi ý. Đoán từ khoá gồm {LEN} ký tự,
          không giới hạn số lần. <b>Người đầu tiên đoán đúng sẽ nhận quà đặc biệt</b>{status?.prize ? `: ${status.prize}` : ""}.
        </p>

        {winner && (
          <div className="rounded-xl p-5 mb-5 text-white" style={{ background: `linear-gradient(135deg, ${RED}, #7A0C1F)` }}>
            <div className="flex items-center gap-2 font-semibold mb-1"><Trophy size={18} /> Đã có người đoán đúng!</div>
            <div className="text-sm opacity-95">
              Người thắng: <b className="font-mono">{winner.code}</b>{winner.name ? ` – ${winner.name}` : ""} · lúc {winner.time}
            </div>
            <div className="mt-3 flex gap-1.5">
              {String(winner.word || "").split("").map((ch, i) => (
                <span key={i} className="w-9 h-11 rounded-md bg-white/95 flex items-center justify-center font-bold text-lg" style={{ color: RED }}>{ch}</span>
              ))}
            </div>
            <div className="text-xs mt-3 opacity-90">Game đã khoá. Cảm ơn bạn đã tham gia VIETREE CHRISTMAS MISSION!</div>
          </div>
        )}

        {status && !status.open && !winner && (
          <div className="text-sm bg-[#FEF3C7] text-[#92400E] px-4 py-3 rounded-lg mb-5">Game đoán chữ chưa mở, bạn quay lại sau nhé.</div>
        )}

        {!player && (
          <div className="flex flex-wrap gap-2 mb-4">
            <input value={codeInput} onChange={(e) => setCodeInput(e.target.value)} placeholder="Mã tham gia, VD: XMAS012"
              onKeyDown={(e) => e.key === "Enter" && login()}
              className="flex-1 min-w-[150px] border border-[#E7E3DA] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#5B4CFF] bg-white font-mono tracking-wide uppercase" />
            <input value={pinInput} onChange={(e) => setPinInput(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="4 số cuối SĐT" inputMode="numeric"
              onKeyDown={(e) => e.key === "Enter" && login()}
              className="w-32 border border-[#E7E3DA] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#5B4CFF] bg-white font-mono tracking-widest" />
            <button disabled={loading || !canLogin} onClick={login}
              style={{ background: RED }} className="text-white px-5 py-2.5 rounded-lg flex items-center gap-1.5 disabled:opacity-50">
              <KeyRound size={15} /> Vào game
            </button>
          </div>
        )}

        {player && (
          <div className="bg-white border border-[#E7E3DA] rounded-xl p-5 mb-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="font-mono font-semibold tracking-wide">{player.code}</div>
                <div className="text-sm text-slate-500">{player.name}</div>
              </div>
              <button onClick={logout} className="text-xs text-slate-400 flex items-center gap-1 hover:text-slate-600"><LogOut size={13} /> Đổi mã</button>
            </div>
            <div className="flex gap-3 text-sm mb-4">
              <div className="flex-1 rounded-lg bg-[#FAF9F6] border border-[#EFEBE2] px-3 py-2">
                <div className="text-[11px] uppercase tracking-widest text-slate-400">Phiếu nhiệm vụ</div>
                <div className="font-semibold flex items-center gap-1"><Ticket size={14} style={{ color: RED }} /> {player.phieu}/5</div>
              </div>
              <div className="flex-1 rounded-lg bg-[#FAF9F6] border border-[#EFEBE2] px-3 py-2">
                <div className="text-[11px] uppercase tracking-widest text-slate-400">Gợi ý đã mở</div>
                <div className="font-semibold flex items-center gap-1"><Sparkles size={14} style={{ color: GREEN }} /> {player.unlocked}/5</div>
              </div>
            </div>
            {!player.approved && (
              <div className="text-sm bg-[#FEF3C7] text-[#92400E] px-3 py-2 rounded-lg mb-3">{ERRORS.not_approved}</div>
            )}
            <div className="space-y-2">
              {(player.hints || []).map((h, i) => (
                <div key={i} className={`flex items-start gap-2 text-sm rounded-lg px-3 py-2.5 border ${h ? "bg-[#F0FDF4] border-[#BBF7D0]" : "bg-[#FAF9F6] border-dashed border-[#E7E3DA] text-slate-400"}`}>
                  {h ? <Sparkles size={15} className="mt-0.5 shrink-0" style={{ color: GREEN }} /> : <Lock size={14} className="mt-0.5 shrink-0" />}
                  <div><span className="font-medium">Gợi ý {i + 1}:</span> {h || `cần ${i + 1} phiếu để mở`}</div>
                </div>
              ))}
            </div>
            <div className="text-xs text-slate-400 mt-2">Phiếu Follow (NV1) được tính gợi ý ngay khi bạn đạt kiểm tra follow lần đầu.</div>
          </div>
        )}

        {player && player.approved && open && (
          <div className="bg-white border border-[#E7E3DA] rounded-xl p-5 mb-4">
            <div className="text-sm font-medium mb-3">Nhập từ khoá {LEN} ký tự</div>
            <div className="flex gap-1.5 justify-center mb-3 cursor-text" onClick={() => inputRef.current?.focus()}
              style={shake ? { animation: "xshake .45s" } : undefined}>
              {tiles.map((ch, i) => (
                <span key={i} className="w-11 sm:w-12 rounded-lg border-2 flex items-center justify-center font-bold text-xl"
                  style={{ height: 52, borderColor: ch.trim() ? RED : "#E7E3DA", color: RED, background: ch.trim() ? "#FFF5F6" : "#FFFFFF" }}>
                  {ch.trim()}
                </span>
              ))}
            </div>
            <input ref={inputRef} value={word} autoComplete="off" autoCapitalize="characters" spellCheck={false}
              onChange={(e) => setWord(norm(e.target.value).slice(0, LEN))}
              onKeyDown={(e) => e.key === "Enter" && !loading && submitGuess()}
              placeholder="Gõ đáp án tại đây"
              className="w-full border border-[#E7E3DA] rounded-lg px-3 py-2.5 text-center text-sm focus:outline-none focus:border-[#5B4CFF] bg-white font-mono tracking-[0.4em] uppercase mb-3" />
            <button disabled={loading || norm(word).length !== LEN} onClick={submitGuess}
              style={{ background: RED }} className="w-full text-white py-2.5 rounded-lg font-medium disabled:opacity-50">
              {loading ? "Đang kiểm tra..." : "Gửi đáp án"}
            </button>
            {history.length > 0 && (
              <div className="mt-4">
                <div className="text-[11px] uppercase tracking-widest text-slate-400 mb-1.5">Bạn đã thử</div>
                <div className="flex flex-wrap gap-1.5">
                  {history.map((h, i) => <span key={i} className="font-mono text-xs px-2 py-1 rounded bg-[#F1F5F9] text-slate-500 line-through">{h}</span>)}
                </div>
              </div>
            )}
          </div>
        )}

        {msg && (
          <div className={`text-sm px-4 py-3 rounded-lg ${msg.type === "win" ? "bg-[#CCFBF1] text-[#0F766E] font-medium" : msg.type === "info" ? "bg-[#EEF2FF] text-[#4338CA]" : "bg-[#FEF2F2] text-red-500"}`}>
            {msg.text}
          </div>
        )}

        <div className="text-xs text-slate-400 mt-8 leading-relaxed">
          Từ khoá không phân biệt hoa thường và không cần dấu. Kết quả cuối cùng do BTC quyết định.
        </div>
      </div>
    </div>
  );
}
