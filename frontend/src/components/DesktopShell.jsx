import React, { useEffect, useState } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { Leaf, Factory, TrendingUp, Trophy, Bell, ShoppingBag, Map, LogOut, Wifi, Power } from "lucide-react";

const HERO_BG = "https://static.prod-images.emergentagent.com/jobs/9eba14df-0cd3-4a64-bb4a-9abcf49a9306/images/cddb6be73e54d90f0561c95462e384cdcdb76aed8a98fa225cc7df0b7977169b.png";

const NAV = [
  { to: "/app/plants", icon: Leaf, label: "نباتاتي", en: "PLANTS", testid: "nav-plants" },
  { to: "/app/factories", icon: Factory, label: "المصانع", en: "FACTORIES", testid: "nav-factories" },
  { to: "/app/market", icon: TrendingUp, label: "السوق", en: "MARKET", testid: "nav-market" },
  { to: "/app/trading", icon: ShoppingBag, label: "التجارة", en: "TRADE", testid: "nav-trading" },
  { to: "/app/map", icon: Map, label: "الخريطة", en: "MAP", testid: "nav-map" },
  { to: "/app/stats", icon: Trophy, label: "الإحصائيات", en: "STATS", testid: "nav-stats" },
  { to: "/app/notifications", icon: Bell, label: "التنبيهات", en: "ALERTS", testid: "nav-notifications" },
];

export default function DesktopShell() {
  const { user, logout, refreshUser } = useAuth();
  const nav = useNavigate();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const i = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(i);
  }, []);

  useEffect(() => {
    const i = setInterval(refreshUser, 15000);
    return () => clearInterval(i);
  }, [refreshUser]);

  const handleLogout = async () => {
    await logout();
    nav("/login");
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#050505] relative flex flex-col">
      {/* Wallpaper */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-30"
        style={{ backgroundImage: `url(${HERO_BG})` }}
      />
      <div className="absolute inset-0 bg-[#050505]/80" />
      <div className="absolute inset-0 grid-bg opacity-40" />

      {/* Top bar */}
      <div className="relative z-10 h-12 border-b border-zinc-800/50 bg-black/60 backdrop-blur-xl flex items-center justify-between px-6 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 border border-[#00FF66] flex items-center justify-center">
            <Leaf className="w-3.5 h-3.5 text-[#00FF66]" />
          </div>
          <div className="text-[#00FF66] font-mono text-xs tracking-[0.3em]">CARTEL_OS</div>
          <div className="text-zinc-700 font-mono text-xs">·</div>
          <div className="text-zinc-500 font-mono text-[10px] tracking-[0.2em]">v2.6.1</div>
        </div>

        <div className="flex items-center gap-6">
          <div className="hidden md:flex items-center gap-2 text-zinc-400 font-mono text-xs">
            <span className="w-1.5 h-1.5 bg-[#00FF66] rounded-full pulse-dot" />
            ONLINE
          </div>
          <div className="text-zinc-500 font-mono text-xs tracking-wider" data-testid="topbar-citizenid">
            {user?.citizenid}
          </div>
          <div className="text-[#00FF66] font-mono text-xs tracking-wider" data-testid="topbar-money">
            ${(user?.money || 0).toLocaleString()}
          </div>
          <div className="text-white font-mono text-xs tracking-wider" data-testid="topbar-time">
            {time.toLocaleTimeString("en-GB", { hour12: false })}
          </div>
          <button
            onClick={handleLogout}
            data-testid="logout-btn"
            className="text-zinc-500 hover:text-red-400 transition-colors"
            title="Logout"
          >
            <Power className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main layout */}
      <div className="relative z-10 flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="w-20 lg:w-56 border-r border-zinc-800/50 bg-black/40 backdrop-blur-xl flex flex-col py-6 flex-shrink-0">
          <div className="px-4 hidden lg:block mb-6">
            <div className="text-zinc-600 font-mono text-[10px] tracking-[0.3em] mb-1">// OPERATOR</div>
            <div className="text-white font-display font-bold text-sm truncate" data-testid="sidebar-username">{user?.name}</div>
            <div className="text-[#00FF66] font-mono text-xs mt-1">LVL {user?.level} · {user?.xp} XP</div>
          </div>

          <nav className="flex-1 flex flex-col gap-1 px-2">
            {NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  data-testid={item.testid}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-3 lg:py-2.5 transition-all border-l-2 ${
                      isActive
                        ? "bg-[#00FF66]/10 border-[#00FF66] text-[#00FF66]"
                        : "border-transparent text-zinc-400 hover:text-white hover:bg-white/5"
                    }`
                  }
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <div className="hidden lg:block min-w-0">
                    <div className="font-mono text-xs tracking-wider truncate">{item.label}</div>
                    <div className="font-mono text-[9px] tracking-[0.2em] opacity-50 truncate">{item.en}</div>
                  </div>
                </NavLink>
              );
            })}
          </nav>

          <div className="px-4 hidden lg:block">
            <div className="border-t border-zinc-800/50 pt-4">
              <div className="text-zinc-600 font-mono text-[9px] tracking-[0.2em] flex items-center gap-2">
                <Wifi className="w-3 h-3 text-[#00FF66]" />
                ENCRYPTED
              </div>
            </div>
          </div>
        </aside>

        {/* Content */}
        <main className="flex-1 overflow-y-auto relative scanlines">
          <div className="p-6 lg:p-8 min-h-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
