import React, { useEffect, useState } from "react";
import api from "../lib/api";
import { Bell, Droplet, Bug, Scissors, Cpu, Award, ShoppingBag, CheckCircle2 } from "lucide-react";

const ICONS = {
  water_needed: { icon: Droplet, color: "text-blue-400" },
  harvest_ready: { icon: Scissors, color: "text-[#00FF66]" },
  harvest_done: { icon: Scissors, color: "text-[#00FF66]" },
  factory_complete: { icon: Cpu, color: "text-amber-400" },
  level_up: { icon: Award, color: "text-[#00FF66]" },
  trade_sold: { icon: ShoppingBag, color: "text-[#00FF66]" },
  welcome: { icon: Bell, color: "text-[#00FF66]" },
};

function timeAgo(iso) {
  const diff = (new Date() - new Date(iso)) / 1000;
  if (diff < 60) return "الآن";
  if (diff < 3600) return `قبل ${Math.floor(diff / 60)} د`;
  if (diff < 86400) return `قبل ${Math.floor(diff / 3600)} س`;
  return `قبل ${Math.floor(diff / 86400)} ي`;
}

export default function Notifications() {
  const [notifs, setNotifs] = useState([]);

  const load = async () => {
    const { data } = await api.get("/notifications");
    setNotifs(data);
  };

  useEffect(() => {
    load();
    const i = setInterval(load, 8000);
    return () => clearInterval(i);
  }, []);

  const markRead = async () => {
    await api.post("/notifications/mark-read");
    load();
  };

  const unread = notifs.filter((n) => !n.read).length;

  return (
    <div className="space-y-6" data-testid="notifications-page">
      <header className="flex items-end justify-between border-b border-zinc-800/50 pb-6">
        <div>
          <div className="text-[#00FF66] font-mono text-xs tracking-[0.3em] mb-2">// ALERT_LOG</div>
          <h1 className="font-display text-4xl lg:text-5xl font-black tracking-tighter">التنبيهات</h1>
          <p className="text-zinc-500 font-mono text-xs mt-2">
            {unread > 0 ? <span className="text-[#00FF66]">{unread} غير مقروءة</span> : "كل التنبيهات مقروءة"}
          </p>
        </div>
        {unread > 0 && (
          <button
            onClick={markRead}
            data-testid="mark-all-read-btn"
            className="bg-zinc-900 border border-zinc-800 hover:border-[#00FF66] hover:text-[#00FF66] text-zinc-400 font-mono text-xs tracking-[0.2em] px-4 py-2 transition-colors flex items-center gap-2"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> MARK_ALL_READ
          </button>
        )}
      </header>

      {notifs.length === 0 ? (
        <div className="text-center py-16 text-zinc-600 font-mono text-sm">
          <Bell className="w-12 h-12 mx-auto mb-4 opacity-30" />
          // NO_ALERTS
        </div>
      ) : (
        <div className="space-y-2">
          {notifs.map((n) => {
            const config = ICONS[n.type] || ICONS.welcome;
            const Icon = config.icon;
            return (
              <div
                key={n.id}
                data-testid={`notification-${n.id}`}
                className={`bg-zinc-950/70 backdrop-blur border ${n.read ? "border-zinc-800/50 opacity-60" : "border-zinc-800 border-l-2 border-l-[#00FF66]"} px-4 py-3 flex items-center gap-4`}
              >
                <Icon className={`w-4 h-4 flex-shrink-0 ${config.color}`} />
                <div className="flex-1 min-w-0">
                  <div className="text-white font-mono text-sm">{n.message}</div>
                  <div className="text-zinc-600 font-mono text-[10px] tracking-wider mt-0.5">{n.type.toUpperCase()}</div>
                </div>
                <div className="text-zinc-500 font-mono text-xs tracking-wider flex-shrink-0">{timeAgo(n.created_at)}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
