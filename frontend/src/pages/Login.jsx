import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { toast } from "sonner";
import { Leaf, Terminal } from "lucide-react";

function formatApiError(detail) {
  if (detail == null) return "حدث خطأ غير متوقع";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((e) => e?.msg || JSON.stringify(e)).join(" ");
  return String(detail);
}

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("admin@cartel.com");
  const [password, setPassword] = useState("admin123");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success("CONNECTED ✦ Welcome back operator");
      nav("/app/plants");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex bg-[#050505] grid-bg relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-[#00FF66]/5 via-transparent to-transparent pointer-events-none" />
      <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-[#00FF66]/40 to-transparent" />

      {/* Left side - branding */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 p-12 relative z-10 border-r border-zinc-800/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 border border-[#00FF66] flex items-center justify-center">
            <Leaf className="w-5 h-5 text-[#00FF66]" />
          </div>
          <div>
            <div className="text-[#00FF66] text-xs tracking-[0.3em] font-mono">CARTEL_OS</div>
            <div className="text-zinc-500 text-[10px] tracking-[0.2em] font-mono">v2.6.1 // SECURE</div>
          </div>
        </div>

        <div>
          <div className="text-zinc-500 text-xs tracking-[0.3em] font-mono mb-4">// UNDERGROUND NETWORK</div>
          <h1 className="font-display text-6xl xl:text-7xl font-black tracking-tighter leading-[0.95] mb-6">
            <span className="text-white">GROW.</span><br />
            <span className="text-white">PROCESS.</span><br />
            <span className="text-[#00FF66] text-glow">DOMINATE.</span>
          </h1>
          <p className="text-zinc-400 font-mono text-sm max-w-md leading-relaxed">
            Cinematic operating system for cannabis empire management. Track plants, run factories, control the market.
          </p>
        </div>

        <div className="flex items-center gap-2 text-zinc-600 font-mono text-[10px] tracking-[0.2em]">
          <span className="w-2 h-2 bg-[#00FF66] rounded-full pulse-dot" />
          NETWORK_ENCRYPTED · FIVEM QBCORE
        </div>
      </div>

      {/* Right side - form */}
      <div className="flex-1 flex items-center justify-center p-8 relative z-10">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <div className="text-[#00FF66] font-mono text-xs tracking-[0.3em] mb-2 flex items-center gap-2">
              <Terminal className="w-3 h-3" /> // AUTHENTICATE
            </div>
            <h2 className="font-display text-3xl font-black tracking-tighter text-white">تسجيل الدخول</h2>
          </div>

          <form onSubmit={submit} className="space-y-5" data-testid="login-form">
            <div>
              <label className="text-xs uppercase tracking-[0.2em] font-mono text-zinc-500 block mb-2">EMAIL</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                data-testid="login-email-input"
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-[#00FF66] outline-none px-4 py-3 font-mono text-sm text-white transition-colors"
                placeholder="operator@cartel.com"
              />
            </div>

            <div>
              <label className="text-xs uppercase tracking-[0.2em] font-mono text-zinc-500 block mb-2">PASSWORD</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                data-testid="login-password-input"
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-[#00FF66] outline-none px-4 py-3 font-mono text-sm text-white transition-colors"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              data-testid="login-submit-btn"
              className="w-full bg-[#00FF66] hover:bg-[#39FF14] disabled:opacity-50 text-black font-mono font-bold text-sm tracking-[0.2em] py-3 transition-colors uppercase"
            >
              {loading ? "AUTHENTICATING..." : "ENTER_NETWORK →"}
            </button>

            <div className="text-center text-zinc-500 font-mono text-xs pt-4">
              ليس لديك حساب؟{" "}
              <Link to="/register" className="text-[#00FF66] hover:text-[#39FF14]" data-testid="login-go-register">إنشاء حساب جديد</Link>
            </div>
          </form>

          <div className="mt-10 p-4 border border-zinc-800/50 bg-zinc-950/50">
            <div className="text-[10px] text-zinc-600 font-mono tracking-[0.2em] mb-1">// DEMO_CREDENTIALS</div>
            <div className="text-xs text-zinc-400 font-mono">admin@cartel.com / admin123</div>
          </div>
        </div>
      </div>
    </div>
  );
}
