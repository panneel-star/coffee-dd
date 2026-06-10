import React, { useState, useTransition } from 'react';
import { Mail, Lock, ShieldAlert, KeyRound, Coffee, Terminal, ArrowRight } from 'lucide-react';
import { localLogin, AuthUser } from '../firebase';

interface LoginViewProps {
  onLoginSuccess: (user: AuthUser) => void;
  requiredRole: 'admin' | 'staff';
}

export default function LoginView({ onLoginSuccess, requiredRole }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isPending, startTransition] = useTransition();

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setErrorMsg('กรุณากรอกข้อมูลอีเมลและรหัสผ่านให้ครบถ้วน');
      return;
    }

    setErrorMsg('');

    startTransition(async () => {
      try {
        const loggedUser = await localLogin(email, password);
        
        // Assert role compliance
        if (requiredRole === 'admin' && loggedUser.role !== 'admin') {
          setErrorMsg('สิทธิ์ผู้ใช้นี้เข้าได้เฉพาะ พนักงานระเบียน เท่านั้น ไม่มีสิทธิ์ Admin HQ');
          return;
        }

        onLoginSuccess(loggedUser);
      } catch (err: any) {
        console.error(err);
        setErrorMsg(err.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อระบบฐานข้อมูล');
      }
    });
  };

  // Automated fast credentials filler Helper for sandboxing
  const fillCredentialsLocal = (role: 'admin' | 'staff') => {
    setErrorMsg('');
    if (role === 'admin') {
      setEmail('admin@coffeeshop.com');
      setPassword('admin123');
    } else if (role === 'staff') {
      setEmail('staff@coffeeshop.com');
      setPassword('staff123');
    }
  };

  return (
    <div className="max-w-md mx-auto my-12 px-4" id="login-container-card">
      <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-coffee-accent/40 text-center">
        
        <div className="w-16 h-16 bg-coffee-warm rounded-2xl flex items-center justify-center mx-auto mb-4 border border-coffee-accent/30">
          <KeyRound className="w-8 h-8 text-coffee-medium" />
        </div>

        <h3 className="text-2xl font-black font-heading text-coffee-dark mb-1">
          {requiredRole === 'admin' ? '🔒 Admin' : '🔑 Staff'}
        </h3>
        <p className="text-xs text-gray-500 mb-6">
          กรุณายืนยันตัวตนด้วยอีเมลเพื่อเข้าถึงหน้าควบคุมระบบคิวหลังร้าน
        </p>

        {errorMsg && (
          <div id="login-error-alert" className="p-3 mb-4 bg-rose-50 border border-rose-200 text-xs text-rose-700 rounded-xl text-left flex items-start gap-2.5 animate-pulse">
            <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleLoginSubmit} className="space-y-4 text-left">
          
          {/* Email input */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-coffee-dark">อีเมลเข้าระบบ (Email Address)</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-450">
                <Mail className="w-4 h-4" />
              </span>
              <input
                id="input-login-email"
                type="email"
                required
                placeholder="email@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full text-sm pl-9 pr-4 py-3 bg-coffee-warm/15 text-coffee-dark border border-coffee-accent/40 rounded-xl focus:outline-none focus:ring-1 focus:ring-coffee-light focus:bg-white duration-200"
              />
            </div>
          </div>

          {/* Password input */}
          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-coffee-dark">รหัสผ่านบัญชี (Password)</label>
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-450">
                <Lock className="w-4 h-4" />
              </span>
              <input
                id="input-login-password"
                type="password"
                required
                placeholder="********"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full text-sm pl-9 pr-4 py-3 bg-coffee-warm/15 text-coffee-dark border border-coffee-accent/40 rounded-xl focus:outline-none focus:ring-1 focus:ring-coffee-light focus:bg-white duration-200"
              />
            </div>
          </div>

          <button
            id="btn-login-submit"
            type="submit"
            disabled={isPending}
            className="w-full py-3 bg-coffee-dark hover:bg-coffee-medium text-white rounded-xl font-bold font-heading text-xs uppercase tracking-wider transition-all shadow-xs flex items-center justify-center gap-2 select-none"
          >
            {isPending ? 'กำลังระบุสิทธิ์ความปลอดภัย...' : (
              <>
                ดำเนินการต่อ (Login) <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Dynamic Pre-fill Sandbox helper panel */}
        <div className="mt-8 border-t border-coffee-warm/60 pt-5">
          <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold text-coffee-medium uppercase tracking-wide mb-3">
            <Terminal className="w-3.5 h-3.5" />
            บัญชีด่วนทดสอบ (Local Demo Accounts)
          </div>

          <div className="grid grid-cols-2 gap-2 text-[10px] font-semibold select-none">
            {requiredRole === 'admin' ? (
              <button
                type="button"
                id="btn-login-preset-admin"
                onClick={() => fillCredentialsLocal('admin')}
                className="col-span-2 bg-coffee-warm/50 border border-coffee-accent/30 hover:bg-coffee-warm py-2.5 px-3 rounded-lg text-coffee-dark text-center duration-200 cursor-pointer"
              >
                👑 Admin Local Account
                <p className="text-[8px] text-gray-400 mt-0.5">admin@coffeeshop.com | Pass: admin123</p>
              </button>
            ) : (
              <button
                type="button"
                id="btn-login-preset-staff"
                onClick={() => fillCredentialsLocal('staff')}
                className="col-span-2 bg-coffee-warm/50 border border-coffee-accent/30 hover:bg-coffee-warm py-2.5 px-3 rounded-lg text-coffee-dark text-center duration-200 cursor-pointer"
              >
                ☕ Barista Staff Account
                <p className="text-[8px] text-gray-400 mt-0.5">staff@coffeeshop.com | Pass: staff123</p>
              </button>
            )}
          </div>
          <p className="text-[9px] text-gray-400 mt-3 italic">
            * สิทธิ์บัญชีทดสอบด้านบนช่วยให้คุณกดตรวจงานได้ทันที แม้ยังไม่ได้เปิดเวิร์กสตรีม Firebase !
          </p>
        </div>

      </div>
    </div>
  );
}
