import React, { useEffect, useState } from "react";
import api from "../lib/api";
import { toast } from "sonner";
import { Factory as FactoryIcon, Clock, Cpu, Zap, ChevronRight } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

const FACTORY_ICON = "https://static.prod-images.emergentagent.com/jobs/9eba14df-0cd3-4a64-bb4a-9abcf49a9306/images/94fd34fbb5daf3513a0eb9b6c39144f2ed86d2264bcfb360e7106cfdf73c5acc.png";
const HASH_OIL_ICON = "https://static.prod-images.emergentagent.com/jobs/9eba14df-0cd3-4a64-bb4a-9abcf49a9306/images/598538e24e70339b3924540aa63e5b8dba3cbfd639ed98a17d273a6d93262506.png";

function formatRemaining(finishIso) {
  const remaining = Math.max(0, Math.floor((new Date(finishIso) - new Date()) / 1000));
  const m = Math.floor(remaining / 60).toString().padStart(2, "0");
  const s = (remaining % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

export default function Factories() {
  const { refreshUser } = useAuth();
  const [data, setData] = useState({ factories: [], recipes: [], tax_percent: 10 });
  const [inv, setInv] = useState({});
  const [selectedFactory, setSelectedFactory] = useState(null);
  const [, force] = useState(0);

  const load = async () => {
    try {
      const [f, i] = await Promise.all([api.get("/factories"), api.get("/inventory")]);
      setData(f.data);
      setInv(i.data.items || {});
      if (!selectedFactory && f.data.factories[0]) setSelectedFactory(f.data.factories[0].id);
    } catch (e) {
      toast.error("فشل تحميل المصانع");
    }
  };

  useEffect(() => {
    load();
    const reload = setInterval(load, 5000);
    const tick = setInterval(() => force((x) => x + 1), 1000);
    return () => { clearInterval(reload); clearInterval(tick); };
  }, []);

  const craft = async (recipeId) => {
    if (!selectedFactory) return toast.error("اختر مصنعاً");
    try {
      const { data: r } = await api.post("/factories/craft", { recipe_id: recipeId, factory_id: selectedFactory });
      toast.success(`بدأ التصنيع · ضريبة $${r.tax_paid}`);
      load();
      refreshUser();
    } catch (e) {
      toast.error(e.response?.data?.detail || "فشل التصنيع");
    }
  };

  const activeFactory = data.factories.find((f) => f.id === selectedFactory);

  return (
    <div className="space-y-6" data-testid="factories-page">
      <header className="flex items-end justify-between border-b border-zinc-800/50 pb-6">
        <div>
          <div className="text-[#00FF66] font-mono text-xs tracking-[0.3em] mb-2">// PROCESSING_LABS</div>
          <h1 className="font-display text-4xl lg:text-5xl font-black tracking-tighter">المصانع</h1>
          <p className="text-zinc-500 font-mono text-xs mt-2">Tax rate: <span className="text-[#00FF66]">{data.tax_percent}%</span> · 6 recipes available</p>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Factories list + queue */}
        <div className="lg:col-span-1 space-y-4">
          <div className="text-zinc-500 font-mono text-[10px] tracking-[0.3em]">// FACTORY_NODES</div>
          {data.factories.map((f) => (
            <button
              key={f.id}
              onClick={() => setSelectedFactory(f.id)}
              data-testid={`factory-${f.id}`}
              className={`w-full text-right bg-zinc-950/70 backdrop-blur border p-4 transition-all ${
                selectedFactory === f.id ? "border-[#00FF66] glow-green" : "border-zinc-800/50 hover:border-zinc-700"
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="font-display text-lg font-bold text-white">{f.name}</div>
                  <div className="text-zinc-500 font-mono text-[10px] tracking-wider mt-1">
                    [{f.coords.x.toFixed(1)}, {f.coords.y.toFixed(1)}]
                  </div>
                </div>
                <img src={FACTORY_ICON} alt="" className="w-12 h-12 opacity-80" />
              </div>

              {f.queue?.length > 0 && (
                <div className="border-t border-zinc-800 pt-3 space-y-2">
                  <div className="text-[#00FF66] font-mono text-[10px] tracking-[0.2em]">QUEUE ({f.queue.length})</div>
                  {f.queue.map((j) => (
                    <div key={j.id} className="flex items-center justify-between text-xs font-mono" data-testid={`job-${j.id}`}>
                      <span className="text-zinc-300 truncate">{j.recipe_name}</span>
                      <span className="text-[#00FF66] tracking-wider flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatRemaining(j.finish_at)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </button>
          ))}

          {/* Inventory */}
          <div className="bg-zinc-950/70 backdrop-blur border border-zinc-800/50 p-4">
            <div className="text-zinc-500 font-mono text-[10px] tracking-[0.3em] mb-3">// INVENTORY</div>
            {Object.keys(inv).length === 0 ? (
              <div className="text-zinc-600 font-mono text-xs">EMPTY</div>
            ) : (
              <div className="space-y-1.5">
                {Object.entries(inv).map(([k, v]) => (
                  <div key={k} className="flex justify-between text-xs font-mono">
                    <span className="text-zinc-400">{k}</span>
                    <span className="text-[#00FF66]">×{v}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Recipes */}
        <div className="lg:col-span-2">
          <div className="text-zinc-500 font-mono text-[10px] tracking-[0.3em] mb-4">
            // RECIPES → {activeFactory?.name || "اختر مصنع"}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.recipes.map((r) => {
              const canCraft = Object.entries(r.required_items).every(([k, q]) => (inv[k] || 0) >= q);
              return (
                <div
                  key={r.id}
                  data-testid={`recipe-${r.id}`}
                  className={`bg-zinc-950/70 backdrop-blur border ${canCraft ? "border-zinc-800/50 hover:border-[#00FF66]" : "border-zinc-900"} p-5 transition-all`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="text-[#00FF66] font-mono text-[10px] tracking-[0.3em] mb-1">{r.name_en.toUpperCase()}</div>
                      <h3 className="font-display text-lg font-bold text-white">{r.name_ar}</h3>
                    </div>
                    <div className="w-12 h-12 border border-zinc-800 flex items-center justify-center">
                      {r.id === "hash_oil" ? (
                        <img src={HASH_OIL_ICON} alt="" className="w-10 h-10" />
                      ) : (
                        <Cpu className="w-5 h-5 text-[#00FF66]" />
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5 mb-4 pb-4 border-b border-zinc-800">
                    {Object.entries(r.required_items).map(([k, q]) => {
                      const has = (inv[k] || 0) >= q;
                      return (
                        <div key={k} className="flex justify-between text-xs font-mono">
                          <span className="text-zinc-400">{k}</span>
                          <span className={has ? "text-[#00FF66]" : "text-red-400"}>{inv[k] || 0}/{q}</span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between text-[10px] font-mono tracking-wider mb-4">
                    <span className="text-zinc-500">⏱ {r.processing_seconds}s</span>
                    <span className="text-amber-400">+{r.xp_reward} XP</span>
                  </div>

                  <button
                    onClick={() => craft(r.id)}
                    disabled={!canCraft || !selectedFactory}
                    data-testid={`craft-${r.id}-btn`}
                    className="w-full bg-[#00FF66]/10 border border-[#00FF66]/40 hover:bg-[#00FF66] hover:text-black text-[#00FF66] disabled:opacity-30 disabled:cursor-not-allowed font-mono text-xs tracking-[0.2em] py-2.5 transition-colors flex items-center justify-center gap-2"
                  >
                    <Zap className="w-3.5 h-3.5" /> CRAFT
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
