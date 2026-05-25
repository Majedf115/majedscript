import React, { useEffect, useState } from "react";
import api from "../lib/api";
import { toast } from "sonner";
import { TrendingUp, TrendingDown, Clock, DollarSign } from "lucide-react";
import { LineChart, Line, ResponsiveContainer, YAxis, Tooltip } from "recharts";
import { useAuth } from "../contexts/AuthContext";

export default function Market() {
  const { refreshUser } = useAuth();
  const [data, setData] = useState({ items: [], next_update_at: null });
  const [inv, setInv] = useState({});
  const [selected, setSelected] = useState(null);
  const [sellQty, setSellQty] = useState(1);
  const [now, setNow] = useState(new Date());

  const load = async () => {
    try {
      const [m, i] = await Promise.all([api.get("/market"), api.get("/inventory")]);
      setData(m.data);
      setInv(i.data.items || {});
      if (!selected && m.data.items[0]) setSelected(m.data.items[0].id);
    } catch (e) {
      toast.error("فشل تحميل السوق");
    }
  };

  useEffect(() => {
    load();
    const r = setInterval(load, 30000);
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => { clearInterval(r); clearInterval(t); };
  }, []);

  const sell = async () => {
    if (!selected || sellQty < 1) return;
    try {
      const { data: r } = await api.post("/market/sell", { item: selected, qty: sellQty });
      toast.success(`بعت بـ $${r.earned.toLocaleString()} 💰`);
      load();
      refreshUser();
      setSellQty(1);
    } catch (e) {
      toast.error(e.response?.data?.detail || "فشل البيع");
    }
  };

  const sel = data.items.find((x) => x.id === selected);
  const nextSecs = data.next_update_at ? Math.max(0, Math.floor((new Date(data.next_update_at) - now) / 1000)) : 0;
  const nextMin = Math.floor(nextSecs / 60).toString().padStart(2, "0");
  const nextSec = (nextSecs % 60).toString().padStart(2, "0");

  return (
    <div className="space-y-6" data-testid="market-page">
      <header className="flex items-end justify-between border-b border-zinc-800/50 pb-6">
        <div>
          <div className="text-[#00FF66] font-mono text-xs tracking-[0.3em] mb-2">// MARKET_TERMINAL</div>
          <h1 className="font-display text-4xl lg:text-5xl font-black tracking-tighter">السوق</h1>
          <p className="text-zinc-500 font-mono text-xs mt-2">Live prices · Updates every 30 min</p>
        </div>
        <div className="bg-zinc-950/70 border border-zinc-800/50 px-4 py-2 font-mono text-xs flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-[#00FF66]" />
          <span className="text-zinc-500">NEXT_TICK:</span>
          <span className="text-[#00FF66] tracking-wider" data-testid="market-next-tick">{nextMin}:{nextSec}</span>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Items list */}
        <div className="lg:col-span-2 bg-zinc-950/70 backdrop-blur border border-zinc-800/50">
          <div className="px-4 py-3 border-b border-zinc-800/50 text-zinc-500 font-mono text-[10px] tracking-[0.3em]">
            // PRICE_FEED
          </div>
          <div className="divide-y divide-zinc-900">
            {data.items.map((it) => {
              const up = it.change_pct >= 0;
              return (
                <button
                  key={it.id}
                  onClick={() => setSelected(it.id)}
                  data-testid={`market-item-${it.id}`}
                  className={`w-full text-right px-4 py-3 hover:bg-white/5 transition-colors flex items-center justify-between ${selected === it.id ? "bg-[#00FF66]/5 border-l-2 border-[#00FF66]" : ""}`}
                >
                  <div>
                    <div className="text-white font-display text-sm font-bold">{it.name_ar}</div>
                    <div className="text-zinc-500 font-mono text-[10px] tracking-wider">{it.id}</div>
                  </div>
                  <div className="text-left">
                    <div className="text-[#00FF66] font-mono text-sm font-bold">${it.current_price.toLocaleString()}</div>
                    <div className={`font-mono text-[10px] flex items-center gap-1 ${up ? "text-[#00FF66]" : "text-red-400"}`}>
                      {up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {up ? "+" : ""}{it.change_pct}%
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected detail + chart */}
        <div className="lg:col-span-3 space-y-5">
          {sel && (
            <>
              <div className="bg-zinc-950/70 backdrop-blur border border-zinc-800/50 p-6">
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <div className="text-[#00FF66] font-mono text-xs tracking-[0.3em] mb-2">{sel.id.toUpperCase()}</div>
                    <h2 className="font-display text-3xl font-black text-white">{sel.name_ar}</h2>
                  </div>
                  <div className="text-left">
                    <div className="text-[#00FF66] font-mono text-3xl font-bold" data-testid="market-current-price">${sel.current_price.toLocaleString()}</div>
                    <div className={`font-mono text-sm ${sel.change_pct >= 0 ? "text-[#00FF66]" : "text-red-400"}`}>
                      {sel.change_pct >= 0 ? "+" : ""}{sel.change_pct}%
                    </div>
                  </div>
                </div>

                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={sel.history}>
                      <YAxis hide domain={["dataMin - 20", "dataMax + 20"]} />
                      <Tooltip
                        contentStyle={{ background: "#000", border: "1px solid #00FF66", fontFamily: "JetBrains Mono", fontSize: 11 }}
                        labelStyle={{ color: "#fff" }}
                        formatter={(v) => [`$${v}`, "PRICE"]}
                      />
                      <Line type="monotone" dataKey="p" stroke="#00FF66" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Sell box */}
              <div className="bg-zinc-950/70 backdrop-blur border border-zinc-800/50 p-5">
                <div className="text-zinc-500 font-mono text-[10px] tracking-[0.3em] mb-3">// SELL_TO_MARKET</div>
                <div className="flex items-end gap-3">
                  <div className="flex-1">
                    <div className="text-xs text-zinc-500 font-mono mb-1">YOU HAVE: <span className="text-[#00FF66]">{inv[sel.id] || 0}</span></div>
                    <input
                      type="number"
                      min={1}
                      max={inv[sel.id] || 0}
                      value={sellQty}
                      onChange={(e) => setSellQty(parseInt(e.target.value) || 1)}
                      data-testid="market-sell-qty"
                      className="w-full bg-zinc-900 border border-zinc-800 focus:border-[#00FF66] outline-none px-3 py-2 font-mono text-sm text-white"
                    />
                  </div>
                  <div className="text-xs font-mono text-zinc-500">
                    <div>TOTAL:</div>
                    <div className="text-[#00FF66] text-lg" data-testid="market-sell-total">${(sel.current_price * sellQty).toLocaleString()}</div>
                  </div>
                  <button
                    onClick={sell}
                    disabled={!inv[sel.id] || sellQty > (inv[sel.id] || 0)}
                    data-testid="market-sell-btn"
                    className="bg-[#00FF66] hover:bg-[#39FF14] disabled:opacity-30 disabled:cursor-not-allowed text-black font-mono font-bold text-xs tracking-[0.2em] px-6 py-2.5 transition-colors flex items-center gap-1"
                  >
                    <DollarSign className="w-3.5 h-3.5" /> SELL
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
