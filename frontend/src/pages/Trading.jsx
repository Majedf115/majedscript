import React, { useEffect, useState } from "react";
import api from "../lib/api";
import { toast } from "sonner";
import { ShoppingBag, User, Plus, X } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

export default function Trading() {
  const { user, refreshUser } = useAuth();
  const [trades, setTrades] = useState([]);
  const [inv, setInv] = useState({});
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ item: "", qty: 1, price: 100 });

  const load = async () => {
    const [t, i] = await Promise.all([api.get("/trades"), api.get("/inventory")]);
    setTrades(t.data);
    setInv(i.data.items || {});
  };

  useEffect(() => {
    load();
    const i = setInterval(load, 8000);
    return () => clearInterval(i);
  }, []);

  const createTrade = async () => {
    if (!form.item) return toast.error("اختر مادة");
    try {
      await api.post("/trades", form);
      toast.success("تم إنشاء العرض ✓");
      setShowCreate(false);
      setForm({ item: "", qty: 1, price: 100 });
      load();
    } catch (e) {
      toast.error(e.response?.data?.detail || "فشل إنشاء العرض");
    }
  };

  const buy = async (id) => {
    try {
      await api.post(`/trades/${id}/buy`);
      toast.success("تمت الصفقة ✓");
      load();
      refreshUser();
    } catch (e) {
      toast.error(e.response?.data?.detail || "فشل الشراء");
    }
  };

  const cancel = async (id) => {
    try {
      await api.post(`/trades/${id}/cancel`);
      toast.success("تم إلغاء العرض");
      load();
    } catch (e) {
      toast.error(e.response?.data?.detail || "فشل");
    }
  };

  const invItems = Object.entries(inv).filter(([, v]) => v > 0);

  return (
    <div className="space-y-6" data-testid="trading-page">
      <header className="flex items-end justify-between border-b border-zinc-800/50 pb-6">
        <div>
          <div className="text-[#00FF66] font-mono text-xs tracking-[0.3em] mb-2">// P2P_EXCHANGE</div>
          <h1 className="font-display text-4xl lg:text-5xl font-black tracking-tighter">التجارة</h1>
          <p className="text-zinc-500 font-mono text-xs mt-2">Trade directly with other operators</p>
        </div>
        <button
          onClick={() => setShowCreate(!showCreate)}
          data-testid="new-trade-btn"
          className="bg-[#00FF66] hover:bg-[#39FF14] text-black font-mono font-bold text-xs tracking-[0.2em] px-5 py-2.5 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> NEW_OFFER
        </button>
      </header>

      {showCreate && (
        <div className="bg-zinc-950/70 backdrop-blur border border-[#00FF66]/40 p-5 glow-green">
          <div className="text-zinc-500 font-mono text-[10px] tracking-[0.3em] mb-4">// CREATE_LISTING</div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <select
              value={form.item}
              onChange={(e) => setForm({ ...form, item: e.target.value })}
              data-testid="trade-item-select"
              className="bg-zinc-900 border border-zinc-800 focus:border-[#00FF66] outline-none px-3 py-2 font-mono text-sm text-white"
            >
              <option value="">-- اختر مادة --</option>
              {invItems.map(([k, v]) => (
                <option key={k} value={k}>{k} ({v})</option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={form.item ? inv[form.item] : 1}
              value={form.qty}
              onChange={(e) => setForm({ ...form, qty: parseInt(e.target.value) || 1 })}
              data-testid="trade-qty-input"
              placeholder="QTY"
              className="bg-zinc-900 border border-zinc-800 focus:border-[#00FF66] outline-none px-3 py-2 font-mono text-sm text-white"
            />
            <input
              type="number"
              min={1}
              value={form.price}
              onChange={(e) => setForm({ ...form, price: parseInt(e.target.value) || 1 })}
              data-testid="trade-price-input"
              placeholder="PRICE $"
              className="bg-zinc-900 border border-zinc-800 focus:border-[#00FF66] outline-none px-3 py-2 font-mono text-sm text-white"
            />
            <button
              onClick={createTrade}
              data-testid="trade-create-btn"
              className="bg-[#00FF66] hover:bg-[#39FF14] text-black font-mono font-bold text-xs tracking-[0.2em] px-4 py-2"
            >
              LIST_OFFER
            </button>
          </div>
        </div>
      )}

      <div className="bg-zinc-950/70 backdrop-blur border border-zinc-800/50">
        <div className="px-4 py-3 border-b border-zinc-800/50 text-zinc-500 font-mono text-[10px] tracking-[0.3em] flex justify-between">
          <span>// ACTIVE_OFFERS ({trades.length})</span>
          <span>SELLER / ITEM / QTY / PRICE / ACTION</span>
        </div>
        {trades.length === 0 ? (
          <div className="text-center py-12 text-zinc-600 font-mono text-sm">
            <ShoppingBag className="w-10 h-10 mx-auto mb-3 opacity-30" />
            // NO_ACTIVE_OFFERS
          </div>
        ) : (
          <div className="divide-y divide-zinc-900">
            {trades.map((t) => {
              const mine = t.seller_id === user?.id;
              return (
                <div
                  key={t.id}
                  data-testid={`trade-row-${t.id}`}
                  className="px-4 py-3 grid grid-cols-5 gap-3 items-center hover:bg-white/5 transition-colors"
                >
                  <div className="flex items-center gap-2 text-sm font-mono text-zinc-300">
                    <User className="w-3.5 h-3.5 text-[#00FF66]" />
                    {t.seller_name}{mine && <span className="text-[#00FF66] text-[10px] ml-1">(YOU)</span>}
                  </div>
                  <div className="text-white font-mono text-sm">{t.item}</div>
                  <div className="text-zinc-400 font-mono text-sm">×{t.qty}</div>
                  <div className="text-[#00FF66] font-mono text-sm">${t.price.toLocaleString()}</div>
                  <div className="text-left">
                    {mine ? (
                      <button
                        onClick={() => cancel(t.id)}
                        data-testid={`trade-cancel-${t.id}`}
                        className="text-red-400 hover:text-red-300 font-mono text-xs tracking-wider px-3 py-1.5 border border-red-900/40 hover:border-red-500 flex items-center gap-1"
                      >
                        <X className="w-3 h-3" /> CANCEL
                      </button>
                    ) : (
                      <button
                        onClick={() => buy(t.id)}
                        data-testid={`trade-buy-${t.id}`}
                        className="bg-[#00FF66]/10 border border-[#00FF66]/40 hover:bg-[#00FF66] hover:text-black text-[#00FF66] font-mono text-xs tracking-[0.2em] px-3 py-1.5 transition-colors"
                      >
                        BUY
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
