import React, { useEffect, useState } from "react";
import api from "../lib/api";
import { Trophy, Scissors, Cpu, ShoppingBag, Receipt, DollarSign, Award } from "lucide-react";

function Stat({ icon: Icon, label, value, color = "#00FF66", testid }) {
  return (
    <div className="bg-zinc-950/70 backdrop-blur border border-zinc-800/50 p-5" data-testid={testid}>
      <div className="flex items-center justify-between mb-3">
        <Icon className="w-5 h-5" style={{ color }} />
        <div className="text-[10px] font-mono tracking-[0.3em] text-zinc-600">{label.toUpperCase()}</div>
      </div>
      <div className="font-display text-3xl font-black text-white tracking-tighter">{typeof value === "number" ? value.toLocaleString() : value}</div>
    </div>
  );
}

export default function Stats() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get("/stats").then((r) => setStats(r.data));
    const i = setInterval(() => api.get("/stats").then((r) => setStats(r.data)), 10000);
    return () => clearInterval(i);
  }, []);

  if (!stats) return <div className="text-zinc-500 font-mono">LOADING...</div>;

  return (
    <div className="space-y-6" data-testid="stats-page">
      <header className="border-b border-zinc-800/50 pb-6">
        <div className="text-[#00FF66] font-mono text-xs tracking-[0.3em] mb-2">// PERFORMANCE_METRICS</div>
        <h1 className="font-display text-4xl lg:text-5xl font-black tracking-tighter">الإحصائيات</h1>
      </header>

      {/* Level + XP */}
      <div className="bg-zinc-950/70 backdrop-blur border border-[#00FF66]/30 glow-green p-6 relative overflow-hidden">
        <div className="tracing-beam absolute top-0 inset-x-0 h-px" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div>
            <div className="text-zinc-500 font-mono text-xs tracking-[0.3em] mb-1">// OPERATOR_LEVEL</div>
            <div className="flex items-baseline gap-3">
              <Award className="w-10 h-10 text-[#00FF66]" />
              <div className="font-display text-6xl font-black text-[#00FF66] text-glow" data-testid="stats-level">{stats.level}</div>
            </div>
          </div>
          <div className="md:col-span-2">
            <div className="flex justify-between text-xs font-mono mb-2">
              <span className="text-zinc-500 tracking-[0.2em]">XP PROGRESS</span>
              <span className="text-[#00FF66]" data-testid="stats-xp">{stats.xp} / {stats.next_level_xp} XP</span>
            </div>
            <div className="h-3 bg-zinc-900 border border-zinc-800 overflow-hidden">
              <div
                className="h-full bg-[#00FF66] transition-all duration-700"
                style={{ width: `${stats.progress_pct}%`, boxShadow: "0 0 12px #00FF66" }}
              />
            </div>
            <div className="text-zinc-600 font-mono text-[10px] tracking-wider mt-2">{stats.progress_pct}% TO NEXT LEVEL</div>
          </div>
        </div>
      </div>

      {/* Lifetime stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Stat icon={DollarSign} label="Cash" value={`$${stats.money}`} testid="stats-money" />
        <Stat icon={Scissors} label="Harvested" value={stats.total_harvested} testid="stats-harvested" />
        <Stat icon={Cpu} label="Crafted" value={stats.total_crafted} testid="stats-crafted" />
        <Stat icon={ShoppingBag} label="Sold" value={stats.total_sold} testid="stats-sold" />
        <Stat icon={Receipt} label="Taxes" value={`$${stats.taxes_paid}`} testid="stats-taxes" color="#F59E0B" />
        <Stat icon={Trophy} label="Earned" value={`$${stats.money_earned}`} testid="stats-earned" />
      </div>

      <div className="bg-zinc-950/70 backdrop-blur border border-zinc-800/50 p-6">
        <div className="text-zinc-500 font-mono text-[10px] tracking-[0.3em] mb-4">// ACHIEVEMENTS</div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono">
          {[
            { label: "FIRST_HARVEST", done: stats.total_harvested >= 1 },
            { label: "100_PLANTS", done: stats.total_harvested >= 100 },
            { label: "FACTORY_OPS", done: stats.total_crafted >= 10 },
            { label: "MARKET_TRADER", done: stats.total_sold >= 50 },
            { label: "TAX_PAYER", done: stats.taxes_paid >= 1000 },
            { label: "MILLIONAIRE", done: stats.money_earned >= 1000000 },
            { label: "LVL_5", done: stats.level >= 5 },
            { label: "LVL_10", done: stats.level >= 10 },
          ].map((a) => (
            <div
              key={a.label}
              className={`border px-3 py-2 ${a.done ? "border-[#00FF66] text-[#00FF66] bg-[#00FF66]/5" : "border-zinc-800 text-zinc-600"}`}
            >
              {a.done ? "✓ " : "○ "}{a.label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
