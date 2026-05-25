import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { toast } from "sonner";
import { UserPlus, Terminal } from "lucide-react";

function formatApiError(detail) {
  if (detail == null) return "حدث خطأ غير متوقع";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((e) => e?.msg || JSON.stringify(e)).join(" ");
  return String(detail);
}

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register(email, password, name);
      toast.success("ACCOUNT_CREATED ✦ Welcome to the network");
      nav("/app/plants");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex items-center justify-center bg-[#050505] grid-bg relative overflow-hidden p-8">
      <div className="absolute inset-0 bg-gradient-to-br from-[#00FF66]/5 via-transparent to-transparent pointer-events-none" />
      <div className="w-full max-w-md relative z-10">
        <div className="mb-8">
          <div className="text-[#00FF66] font-mono text-xs tracking-[0.3em] mb-2 flex items-center gap-2">
            <Terminal className="w-3 h-3" /> // CREATE_OPERATOR
          </div>
          <h2 className="font-display text-4xl font-black tracking-tighter text-white">حساب جديد</h2>
          <p className="text-zinc-500 font-mono text-xs mt-2">Register as an underground operator</p>
        </div>

        <form onSubmit={submit} className="space-y-5" data-testid="register-form">
          <div>
            <label className="text-xs uppercase tracking-[0.2em] font-mono text-zinc-500 block mb-2">CODENAME</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              data-testid="register-name-input"
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-[#00FF66] outline-none px-4 py-3 font-mono text-sm text-white"
              placeholder="Shadow"
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-[0.2em] font-mono text-zinc-500 block mb-2">EMAIL</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              data-testid="register-email-input"
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-[#00FF66] outline-none px-4 py-3 font-mono text-sm text-white"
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
              minLength={4}
              data-testid="register-password-input"
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-[#00FF66] outline-none px-4 py-3 font-mono text-sm text-white"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            data-testid="register-submit-btn"
            className="w-full bg-[#00FF66] hover:bg-[#39FF14] disabled:opacity-50 text-black font-mono font-bold text-sm tracking-[0.2em] py-3 uppercase"
          >
            {loading ? "CREATING..." : "JOIN_NETWORK →"}
          </button>

          <div className="text-center text-zinc-500 font-mono text-xs pt-4">
            عندك حساب؟{" "}
            <Link to="/login" className="text-[#00FF66] hover:text-[#39FF14]" data-testid="register-go-login">سجل دخول</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
