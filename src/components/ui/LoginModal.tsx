import React, { useState, useEffect } from "react";
import { User, Role } from "../../types";
import { Lock, Mail, User as UserIcon, Shield, Sparkles, CheckCircle2, AlertCircle, Eye, EyeOff } from "lucide-react";

interface LoginModalProps {
  onSuccess: (user: User) => void;
  onClose: () => void;
}

export default function LoginModal({ onSuccess, onClose }: LoginModalProps) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>(Role.SALES_REP);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Live Password Strength Tracking
  const [strengthCriteria, setStrengthCriteria] = useState({
    minLength: false,
    hasLetterAndDigit: false,
  });

  useEffect(() => {
    setStrengthCriteria({
      minLength: password.length >= 8,
      hasLetterAndDigit: /[a-zA-Z]/.test(password) && /\d/.test(password),
    });
  }, [password]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Authentication failed. Try again.");
      }

      onSuccess(data.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!strengthCriteria.minLength || !strengthCriteria.hasLetterAndDigit) {
      setError("Password doesn't meet the security strength requirements.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name, role })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Registration failed. Try again.");
      }

      onSuccess(data.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden flex flex-col animate-in zoom-in-95 duration-150">
        
        {/* Banner/Header */}
        <div className="bg-slate-900 p-6 text-white text-center relative">
          <div className="absolute top-4 right-4">
            <button 
              onClick={onClose}
              className="text-slate-400 hover:text-white text-xs bg-slate-800 px-2 py-1 rounded cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="bg-indigo-600 p-3 rounded-xl inline-flex text-white font-black tracking-widest text-xl shadow-md mb-2">
            H
          </div>
          <h3 className="text-xl font-bold font-sans tracking-tight bg-gradient-to-r from-white via-slate-100 to-indigo-200 bg-clip-text text-transparent">
            {isRegister ? "Create Secured Identity" : "Secure Database Access"}
          </h3>
          <p className="text-xs text-slate-400">
            {isRegister ? "Register user records inside Neon Postgres" : "Enter access keys to initiate secure user sessions"}
          </p>
        </div>

        {/* Form Body */}
        <form onSubmit={isRegister ? handleRegister : handleLogin} className="p-6 space-y-4">
          
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-100 rounded-lg text-xs text-rose-700 flex items-start space-x-2 animate-pulse">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {isRegister && (
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Full Name</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <UserIcon className="w-4 h-4" />
                </span>
                <input 
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Priyadarshini"
                  className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-indigo-500 transition-all"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Corporate Email Address</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <Mail className="w-4 h-4" />
              </span>
              <input 
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="priyadarshini090805@gmail.com"
                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-indigo-500 transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Passphrase</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <Lock className="w-4 h-4" />
              </span>
              <input 
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-10 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-indigo-500 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 outline-none"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Registration Live Password Strengths indicator */}
          {isRegister && (
            <div className="p-3 bg-slate-50 border border-slate-100 rounded-lg space-y-1.5">
              <span className="text-[10px] font-bold text-slate-500 uppercase block">Password Security Metrics</span>
              <div className="flex items-center text-[11px] space-x-1.5">
                <CheckCircle2 className={`w-3.5 h-3.5 ${strengthCriteria.minLength ? "text-emerald-500" : "text-slate-350"}`} />
                <span className={strengthCriteria.minLength ? "text-emerald-700 font-medium" : "text-slate-400"}>At least 8 characters ({password.length}/8)</span>
              </div>
              <div className="flex items-center text-[11px] space-x-1.5">
                <CheckCircle2 className={`w-3.5 h-3.5 ${strengthCriteria.hasLetterAndDigit ? "text-emerald-500" : "text-slate-350"}`} />
                <span className={strengthCriteria.hasLetterAndDigit ? "text-emerald-700 font-medium" : "text-slate-400"}>Contains letters and digits</span>
              </div>
            </div>
          )}

          {isRegister && (
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">System Role Definition</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Shield className="w-4 h-4" />
                </span>
                <select 
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-indigo-500 transition-all bg-white"
                >
                  <option value={Role.SALES_REP}>Sales Representative</option>
                  <option value={Role.OUTREACH_MANAGER}>Outreach Manager</option>
                  <option value={Role.ADMIN}>Full Administrator</option>
                </select>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-slate-900 text-white font-bold text-xs py-2.5 rounded-lg hover:bg-slate-800 transition-all flex items-center justify-center space-x-1.5 disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <span className="border-2 border-white/30 border-t-white w-4 h-4 rounded-full animate-spin"></span>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-indigo-400" />
                <span>{isRegister ? "Register Credentials" : "Authorize Active Credentials"}</span>
              </>
            )}
          </button>

          {/* Social login divider */}
          <div className="relative my-3 flex py-1 items-center">
            <div className="flex-grow border-t border-slate-150"></div>
            <span className="flex-shrink mx-3 text-[10px] text-slate-400 font-bold uppercase tracking-wider">Enterprise Identity Keys</span>
            <div className="flex-grow border-t border-slate-150"></div>
          </div>

          <div className="grid grid-cols-2 gap-3 pb-1">
            <button
              type="button"
              onClick={() => {
                window.location.href = "/api/auth/oauth/google";
              }}
              className="py-2 px-3 border border-slate-200 hover:bg-slate-50 transition-all rounded-lg flex items-center justify-center space-x-2 text-xs font-bold text-slate-600 cursor-pointer"
            >
              <span>Google Account</span>
            </button>
            <button
              type="button"
              onClick={() => {
                window.location.href = "/api/auth/oauth/linkedin";
              }}
              className="py-2 px-3 border border-slate-200 hover:bg-slate-50 transition-all rounded-lg flex items-center justify-center space-x-2 text-xs font-bold text-slate-600 cursor-pointer"
            >
              <span>LinkedIn Cloud</span>
            </button>
          </div>

          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setError(null);
              }}
              className="text-xs text-indigo-550 hover:text-indigo-650 hover:underline cursor-pointer font-medium"
            >
              {isRegister ? "Already registered? Sign in back" : "Need production account? Create secure profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
