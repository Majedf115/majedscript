import React, { useEffect, useState } from "react";
import api from "../lib/api";
import { MapPin, Factory as FactoryIcon, Navigation, Copy } from "lucide-react";
import { toast } from "sonner";

export default function MapPage() {
  const [factories, setFactories] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api.get("/config").then((r) => {
      setFactories(r.data.factories || []);
      if (r.data.factories?.[0]) setSelected(r.data.factories[0].id);
    });
  }, []);

  const copyCoords = (coords) => {
    const txt = `${coords.x.toFixed(2)}, ${coords.y.toFixed(2)}, ${coords.z.toFixed(2)}`;
    navigator.clipboard.writeText(txt);
    toast.success("تم نسخ الإحداثيات");
  };

  const sel = factories.find((f) => f.id === selected);

  return (
    <div className="space-y-6" data-testid="map-page">
      <header className="border-b border-zinc-800/50 pb-6">
        <div className="text-[#00FF66] font-mono text-xs tracking-[0.3em] mb-2">// TACTICAL_OVERVIEW</div>
        <h1 className="font-display text-4xl lg:text-5xl font-black tracking-tighter">خريطة المصانع</h1>
        <p className="text-zinc-500 font-mono text-xs mt-2">Los Santos + Blaine County · {factories.length} processing nodes</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Map */}
        <div className="lg:col-span-2 bg-zinc-950/70 backdrop-blur border border-zinc-800/50 p-1 relative">
          <div className="relative aspect-[5/4] w-full overflow-hidden bg-black">
            {/* Stylized map background */}
            <svg viewBox="0 0 500 400" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
              {/* Sea / background */}
              <rect width="500" height="400" fill="#020807" />
              {/* Grid */}
              <defs>
                <pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse">
                  <path d="M 25 0 L 0 0 0 25" fill="none" stroke="#00FF66" strokeOpacity="0.08" strokeWidth="0.5" />
                </pattern>
                <filter id="glow">
                  <feGaussianBlur stdDeviation="2.5" result="coloredBlur" />
                  <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <rect width="500" height="400" fill="url(#grid)" />

              {/* Landmass - stylized Los Santos shape */}
              <path
                d="M 60 240 Q 50 180, 90 150 L 130 100 Q 160 80, 200 90 L 250 70 Q 310 60, 360 90 L 410 110 Q 450 140, 440 200 L 430 280 Q 410 340, 350 350 L 280 360 Q 200 370, 140 340 L 90 310 Q 55 290, 60 240 Z"
                fill="#0a0f0a"
                stroke="#00FF66"
                strokeOpacity="0.2"
                strokeWidth="1"
              />
              {/* Roads */}
              <path d="M 80 250 L 200 200 L 320 250 L 420 220" stroke="#00FF66" strokeOpacity="0.15" strokeWidth="1" fill="none" />
              <path d="M 250 80 L 250 350" stroke="#00FF66" strokeOpacity="0.1" strokeWidth="1" fill="none" />
              <path d="M 100 180 L 400 200" stroke="#00FF66" strokeOpacity="0.1" strokeWidth="1" fill="none" />

              {/* Labels */}
              <text x="250" y="200" fill="#00FF66" fillOpacity="0.3" fontSize="10" fontFamily="JetBrains Mono" textAnchor="middle" letterSpacing="3">LOS SANTOS</text>
              <text x="380" y="120" fill="#00FF66" fillOpacity="0.3" fontSize="8" fontFamily="JetBrains Mono" textAnchor="middle" letterSpacing="2">BLAINE COUNTY</text>

              {/* Factory markers */}
              {factories.map((f) => {
                const x = (f.map_coords?.x || 50) * 5;
                const y = (f.map_coords?.y || 50) * 4;
                const isSel = selected === f.id;
                return (
                  <g
                    key={f.id}
                    onClick={() => setSelected(f.id)}
                    style={{ cursor: "pointer" }}
                    filter="url(#glow)"
                    data-testid={`map-marker-${f.id}`}
                  >
                    <circle cx={x} cy={y} r={isSel ? 18 : 14} fill="#00FF66" fillOpacity={isSel ? 0.15 : 0.08} />
                    <circle cx={x} cy={y} r={isSel ? 10 : 7} fill="#00FF66" fillOpacity={isSel ? 0.4 : 0.2} />
                    <circle cx={x} cy={y} r={isSel ? 5 : 4} fill="#00FF66" />
                    {isSel && (
                      <circle cx={x} cy={y} r={22} fill="none" stroke="#00FF66" strokeWidth="1" className="pulse-dot" />
                    )}
                    <text
                      x={x}
                      y={y - 22}
                      fill={isSel ? "#00FF66" : "#fff"}
                      fontSize="9"
                      fontFamily="Unbounded"
                      fontWeight="bold"
                      textAnchor="middle"
                    >
                      {f.name_en}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="absolute bottom-2 right-2 text-[10px] font-mono text-zinc-600 tracking-[0.2em]">
              // SAT_LINK · GTA_V
            </div>
          </div>
        </div>

        {/* Side panel */}
        <div className="space-y-4">
          <div className="text-zinc-500 font-mono text-[10px] tracking-[0.3em]">// FACILITY_LIST</div>
          {factories.map((f) => (
            <button
              key={f.id}
              onClick={() => setSelected(f.id)}
              data-testid={`map-side-${f.id}`}
              className={`w-full text-right bg-zinc-950/70 backdrop-blur border p-4 transition-all ${
                selected === f.id ? "border-[#00FF66] glow-green" : "border-zinc-800/50 hover:border-zinc-700"
              }`}
            >
              <div className="flex items-start gap-3">
                <MapPin className={`w-5 h-5 flex-shrink-0 ${selected === f.id ? "text-[#00FF66]" : "text-zinc-500"}`} />
                <div className="flex-1 min-w-0">
                  <div className="font-display text-lg font-bold text-white">{f.name}</div>
                  <div className="text-zinc-500 font-mono text-[10px] mt-1">{f.name_en}</div>
                  <div className="text-[#00FF66] font-mono text-xs mt-2 tracking-wider">
                    X: {f.coords.x.toFixed(2)}
                  </div>
                  <div className="text-[#00FF66] font-mono text-xs tracking-wider">
                    Y: {f.coords.y.toFixed(2)}
                  </div>
                  <div className="text-[#00FF66] font-mono text-xs tracking-wider">
                    Z: {f.coords.z.toFixed(2)}
                  </div>
                </div>
              </div>
            </button>
          ))}

          {sel && (
            <button
              onClick={() => copyCoords(sel.coords)}
              data-testid="copy-coords-btn"
              className="w-full bg-zinc-900 border border-zinc-800 hover:border-[#00FF66] hover:text-[#00FF66] text-zinc-400 font-mono text-xs tracking-[0.2em] py-3 transition-colors flex items-center justify-center gap-2"
            >
              <Copy className="w-3.5 h-3.5" /> COPY_COORDINATES
            </button>
          )}

          <div className="bg-zinc-950/70 border border-zinc-800/50 p-4">
            <div className="text-zinc-500 font-mono text-[10px] tracking-[0.3em] mb-2">// CONFIG_INFO</div>
            <p className="text-zinc-400 font-mono text-xs leading-relaxed">
              يمكنك تعديل إحداثيات المصانع من ملف <code className="text-[#00FF66]">config_processing.lua</code> في مجلد المورد على السيرفر.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
