import React, { useEffect, useState } from "react";
import api from "../lib/api";
import { toast } from "sonner";
import { Droplet, Bug, Scissors, Sparkles, Leaf } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

const STRAIN_STYLES = {
  regular: { color: "text-zinc-300", accent: "border-zinc-700", label: "عادي" },
  premium: { color: "text-amber-400", accent: "border-amber-700/40", label: "ممتاز" },
  kush: { color: "text-purple-400", accent: "border-purple-700/40", label: "كوش" },
};

function StatBar({ label, value, color = "#00FF66", warning = false }) {
  const c = warning ? "#EF4444" : color;
  return (
    <div>
      <div className="flex justify-between text-[10px] font-mono tracking-[0.2em] mb-1">
        <span className="text-zinc-500">{label}</span>
        <span style={{ color: c }}>{value}%</span>
      </div>
      <div className="h-1.5 bg-zinc-900 overflow-hidden">
        <div
          className="h-full transition-all duration-700"
          style={{ width: `${value}%`, backgroundColor: c, boxShadow: `0 0 8px ${c}80` }}
        />
      </div>
    </div>
  );
}

export default function Plants() {
  const { refreshUser } = useAuth();
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const { data } = await api.get("/plants");
      setPlants(data);
    } catch (e) {
      toast.error("فشل تحميل النباتات");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const i = setInterval(load, 10000);
    return () => clearInterval(i);
  }, []);

  const water = async (id) => {
    try {
      await api.post(`/plants/${id}/water`);
      toast.success("تم الري 💧");
      load();
    } catch (e) {
      toast.error(e.response?.data?.detail || "فشل الري");
    }
  };

  const treat = async (id) => {
    try {
      await api.post(`/plants/${id}/treat`);
      toast.success("تمت إزالة الحشرات ✓");
      load();
      refreshUser();
    } catch (e) {
      toast.error(e.response?.data?.detail || "فشلت المعالجة");
    }
  };

  const harvest = async (id) => {
    try {
      const { data } = await api.post(`/plants/${id}/harvest`);
      toast.success(`حصدت ${data.yield} × ${data.item} 🌿`);
      load();
      refreshUser();
    } catch (e) {
      toast.error(e.response?.data?.detail || "فشل الحصاد");
    }
  };

  return (
    <div className="space-y-6" data-testid="plants-page">
      <header className="flex items-end justify-between border-b border-zinc-800/50 pb-6">
        <div>
          <div className="text-[#00FF66] font-mono text-xs tracking-[0.3em] mb-2">// CULTIVATION_MODULE</div>
          <h1 className="font-display text-4xl lg:text-5xl font-black tracking-tighter">نباتاتي</h1>
          <p className="text-zinc-500 font-mono text-xs mt-2">Real-time plant monitoring · {plants.length} active</p>
        </div>
        <div className="hidden md:flex gap-6 font-mono text-xs">
          <Legend color="#00FF66" label="HEALTHY" />
          <Legend color="#F59E0B" label="ATTENTION" />
          <Legend color="#EF4444" label="CRITICAL" />
        </div>
      </header>

      {loading ? (
        <div className="text-zinc-500 font-mono text-sm">LOADING...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {plants.map((p) => {
            const st = STRAIN_STYLES[p.strain] || STRAIN_STYLES.regular;
            const ready = p.growth >= 100;
            return (
              <div
                key={p.id}
                data-testid={`plant-card-${p.id}`}
                className={`relative bg-zinc-950/70 backdrop-blur border ${ready ? "border-[#00FF66] glow-green-strong" : "border-zinc-800/50"} p-5 transition-all`}
              >
                {ready && <div className="tracing-beam absolute top-0 inset-x-0 h-px" />}
                <div className="flex justify-between items-start mb-5">
                  <div>
                    <div className={`text-[10px] font-mono tracking-[0.3em] mb-1 ${st.color}`}>{st.label.toUpperCase()}</div>
                    <h3 className="font-display text-xl font-bold text-white">{p.name}</h3>
                  </div>
                  <div className={`w-10 h-10 border ${st.accent} flex items-center justify-center`}>
                    <Leaf className={`w-5 h-5 ${st.color}`} />
                  </div>
                </div>

                <div className="space-y-3 mb-5">
                  <StatBar label="WATER" value={p.water} color="#3B82F6" warning={p.water < 20} />
                  <StatBar label="HEALTH" value={p.health} color="#00FF66" warning={p.health < 40} />
                  <StatBar label="GROWTH" value={p.growth} color="#F59E0B" />
                </div>

                {p.has_insects && (
                  <div className="flex items-center gap-2 text-red-400 font-mono text-xs mb-3 px-3 py-2 border border-red-900/40 bg-red-950/20">
                    <Bug className="w-3.5 h-3.5" /> WARNING: حشرات مكتشفة
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    onClick={() => water(p.id)}
                    data-testid={`water-btn-${p.id}`}
                    className="flex-1 bg-zinc-900 border border-zinc-800 hover:border-blue-500 hover:text-blue-400 text-zinc-300 font-mono text-[10px] tracking-[0.2em] py-2 transition-colors flex items-center justify-center gap-1"
                  >
                    <Droplet className="w-3 h-3" /> WATER
                  </button>
                  {p.has_insects && (
                    <button
                      onClick={() => treat(p.id)}
                      data-testid={`treat-btn-${p.id}`}
                      className="flex-1 bg-zinc-900 border border-red-900/40 hover:border-red-500 hover:text-red-400 text-zinc-300 font-mono text-[10px] tracking-[0.2em] py-2 transition-colors flex items-center justify-center gap-1"
                    >
                      <Sparkles className="w-3 h-3" /> TREAT $100
                    </button>
                  )}
                  <button
                    onClick={() => harvest(p.id)}
                    disabled={!ready}
                    data-testid={`harvest-btn-${p.id}`}
                    className="flex-1 bg-[#00FF66]/10 border border-[#00FF66]/40 hover:bg-[#00FF66] hover:text-black text-[#00FF66] disabled:opacity-30 disabled:cursor-not-allowed font-mono text-[10px] tracking-[0.2em] py-2 transition-colors flex items-center justify-center gap-1"
                  >
                    <Scissors className="w-3 h-3" /> HARVEST
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Legend({ color, label }) {
  return (
    <div className="flex items-center gap-2 text-zinc-500">
      <div className="w-2 h-2" style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}` }} />
      <span className="tracking-[0.2em]">{label}</span>
    </div>
  );
}
