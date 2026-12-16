"use client";
import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw, Trophy, Gift, Users, Ticket, MessageSquareText, CheckCircle2, AlertTriangle, ExternalLink } from "lucide-react";

// Tab theo dõi VIETREE CHRISTMAS MISSION (chỉ đọc).
// Chỉ tải khi mở tab hoặc bấm "Tải lại" – không tự gọi liên tục để không làm nghẽn game của người chơi.

const RED = "#8E1B2C";
const GOLD = "#C9A45C";

const ERR = {
  not_configured: "Chưa kết nối Google Sheet: thêm XMAS_API_URL và XMAS_API_KEY trên Vercel rồi Redeploy.",
  unauthorized: "Khoá XMAS_API_KEY trên Vercel không khớp với khoá trong file bí mật.",
  forbidden: "Chỉ chủ tài khoản mới xem được tab này.",
  network: "Không kết nối được Google Sheet. Thử lại sau ít phút.",
};

function Stat({ icon: Icon, label, value, sub }) {
  return (
    <div className="bg-white border border-[#E7E3DA] rounded-xl px-4 py-3">
      <div className="text-[11px] uppercase tracking-widest text-slate-400 flex items-center gap-1.5"><Icon size={13} /> {label}</div>
      <div className="text-2xl font-semibold mt-1">{value}</div>
      {sub && <div className="text-xs text-slate-400 mt-0.5">{sub}</div>}
    </div>
  );
}

export default function XmasAdmin() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const r = await fetch("/api/admin/xmas");
      const j = await r.json();
      if (!j.ok) setErr(ERR[j.error] || `Lỗi: ${j.error || "không xác định"}`);
      else setData(j);
    } catch {
      setErr(ERR.network);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const st = data?.status;
  const phaseText = !st ? "" : st.winner ? "Đã có người thắng – game đã khoá"
    : st.phase === "before" ? `Chưa mở – mở từ ${st.startLabel} đến hết ${st.endLabel}`
    : st.phase === "ended" ? `Đã kết thúc ngày ${st.endLabel}`
    : st.open ? `Đang mở (đến hết ${st.endLabel})` : "Đang trong thời gian mở nhưng chưa sẵn sàng (xem mục Chuẩn bị)";

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 style={{ fontFamily: "var(--font-serif), Georgia, serif" }} className="text-xl font-medium">Xmas Mission – Game đoán chữ</h2>
          <div className="text-xs text-slate-400 mt-0.5">
            Chỉ xem. Chỉnh sửa trong Google Sheet. {data?.updatedAt ? `Dữ liệu lúc ${data.updatedAt} (làm mới tối đa mỗi 30 giây).` : ""}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <a href="/xmas" target="_blank" rel="noreferrer" className="text-sm px-3 py-2 rounded-lg border border-[#E7E3DA] text-slate-600 flex items-center gap-1.5 hover:bg-[#EFEBE2]"><ExternalLink size={14} /> Trang người chơi</a>
          <button onClick={load} disabled={loading} className="text-sm px-3 py-2 rounded-lg text-white flex items-center gap-1.5 disabled:opacity-60" style={{ background: "#5B4CFF" }}>
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Tải lại
          </button>
        </div>
      </div>

      {err && <div className="text-sm bg-[#FEF2F2] text-red-500 px-4 py-3 rounded-lg mb-5">{err}</div>}
      {!data && !err && <div className="text-sm text-slate-400">Đang tải…</div>}

      {data && (
        <div className="space-y-6">
          {st?.winner ? (
            <div className="rounded-xl p-5 text-white" style={{ background: `linear-gradient(135deg, ${RED}, #5A0F1C)`, border: `1px solid ${GOLD}` }}>
              <div className="flex items-center gap-2 font-semibold"><Trophy size={18} style={{ color: GOLD }} /> Người thắng quà đặc biệt</div>
              <div className="mt-1 text-sm"><b className="font-mono">{st.winner.code}</b> – {st.winner.name} · lúc {st.winner.time} · từ khoá <b className="font-mono">{st.winner.word}</b></div>
            </div>
          ) : (
            <div className="rounded-xl px-4 py-3 bg-white border border-[#E7E3DA] text-sm flex items-center gap-2">
              <Gift size={16} style={{ color: RED }} /> Trạng thái game: <b>{phaseText}</b>
            </div>
          )}

          <div className="bg-white border border-[#E7E3DA] rounded-xl px-4 py-3 text-sm">
            <div className="text-[11px] uppercase tracking-widest text-slate-400 mb-2">Chuẩn bị</div>
            <div className="flex flex-wrap gap-x-6 gap-y-1.5">
              {[
                [data.setup.wordSet, "Đã có từ khoá 6 ký tự (trong file bí mật)"],
                [data.setup.hintsReady === 5, `Gợi ý đã điền: ${data.setup.hintsReady}/5`],
                [data.setup.gameOn, "SETTINGS: Mở game đoán chữ = CÓ"],
              ].map(([ok, t]) => (
                <span key={t} className={`flex items-center gap-1.5 ${ok ? "text-[#0F766E]" : "text-[#B45309]"}`}>
                  {ok ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />} {t}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Stat icon={Users} label="Đăng ký có mã" value={data.counts.registered} sub={`${data.counts.approved} đã duyệt`} />
            <Stat icon={Ticket} label="Đủ 5 phiếu" value={data.dist[5]} sub={`${data.dist.slice(1).reduce((a, b) => a + b, 0)} người có từ 1 phiếu`} />
            <Stat icon={MessageSquareText} label="Lượt đoán" value={data.counts.guesses} />
            <Stat icon={Users} label="Người đã đoán" value={data.counts.guessers} />
          </div>

          <div className="bg-white border border-[#E7E3DA] rounded-xl p-4">
            <div className="text-sm font-medium mb-3">Phân bố số phiếu (người đã duyệt)</div>
            <div className="flex items-end gap-3 h-28">
              {data.dist.map((n, i) => {
                const max = Math.max(1, ...data.dist);
                return (
                  <div key={i} className="flex-1 flex flex-col items-center justify-end h-full">
                    <div className="text-xs text-slate-500 mb-1">{n}</div>
                    <div className="w-full rounded-t-md" style={{ height: `${Math.max(4, (n / max) * 80)}%`, background: i === 5 ? RED : "#C7C2F5" }} />
                    <div className="text-xs text-slate-400 mt-1">{i} phiếu</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-white border border-[#E7E3DA] rounded-xl overflow-hidden">
              <div className="px-4 py-3 text-sm font-medium border-b border-[#EFEBE2]">Lượt đoán gần nhất</div>
              {data.recent.length === 0 ? <div className="px-4 py-6 text-sm text-slate-400">Chưa có lượt đoán.</div> : (
                <table className="w-full text-sm">
                  <tbody>
                    {data.recent.map((g, i) => (
                      <tr key={i} className="border-b border-[#F4F1EA] last:border-0">
                        <td className="px-4 py-2 text-xs text-slate-400 whitespace-nowrap">{g.time}</td>
                        <td className="px-2 py-2 font-mono">{g.code}</td>
                        <td className="px-2 py-2 font-mono">{g.word}</td>
                        <td className={`px-4 py-2 text-xs ${g.result.indexOf("ĐÚNG") >= 0 ? "text-[#0F766E] font-semibold" : "text-slate-400"}`}>{g.result}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="bg-white border border-[#E7E3DA] rounded-xl overflow-hidden">
              <div className="px-4 py-3 text-sm font-medium border-b border-[#EFEBE2]">Người chơi theo số phiếu</div>
              {data.players.length === 0 ? <div className="px-4 py-6 text-sm text-slate-400">Chưa có ai có phiếu.</div> : (
                <div className="max-h-96 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="text-[11px] uppercase tracking-widest text-slate-400">
                      <tr><th className="text-left px-4 py-2">Mã</th><th className="text-left px-2 py-2">Họ tên</th><th className="px-2 py-2">Phiếu</th><th className="px-2 py-2">Gợi ý</th></tr>
                    </thead>
                    <tbody>
                      {data.players.map((p) => (
                        <tr key={p.code} className="border-t border-[#F4F1EA]">
                          <td className="px-4 py-2 font-mono">{p.code}</td>
                          <td className="px-2 py-2">{p.name}<div className="text-[11px] text-slate-400">{p.tiers}</div></td>
                          <td className="px-2 py-2 text-center font-semibold">{p.phieu}</td>
                          <td className="px-2 py-2 text-center">{p.hints}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
