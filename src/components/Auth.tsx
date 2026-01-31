import React, { useState } from 'react';
import axios from 'axios';
import { AuthenticatedUser, AuthResponse } from '../../types';
import { SparklesIcon, UserIcon, HeartIcon } from './Icons';

interface AuthProps {
  onAuthSuccess: (user: AuthenticatedUser) => void;
}

const Auth: React.FC<AuthProps> = ({ onAuthSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState<'DOCTOR' | 'PATIENT'>('DOCTOR');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [speciality, setSpeciality] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const url = isLogin
        ? 'http://localhost:3001/api/auth/login'
        : 'http://localhost:3001/api/auth/signup';

      const payload = isLogin
        ? { email, password, role }
        : { name, email, password, role, speciality: role === 'DOCTOR' ? speciality : undefined };

      const res = await axios.post<AuthResponse>(url, payload);

      const user = res.data.user;

      localStorage.setItem('scriberyte_session', JSON.stringify(user));
      axios.defaults.headers.common['Authorization'] = `Bearer ${user.token}`;

      onAuthSuccess(user);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error || err.message || 'Something went wrong');
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <div className="flex h-screen bg-white font-sans overflow-hidden">
      {/* Left Sidebar */}
      <div className="hidden lg:flex w-[40%] bg-slate-950 p-16 flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-indigo-900/40 via-slate-950 to-slate-950 z-0"></div>
        <div className="absolute top-[-10%] right-[-10%] w-[60%] h-[40%] bg-indigo-500/10 blur-[120px] rounded-full z-0"></div>

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-2xl shadow-indigo-500/20">
            <SparklesIcon className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-3xl font-black tracking-tighter text-white">From Findings to Final Notes AI</h1>
        </div>

        <div className="relative z-10">
          <h2 className="text-5xl font-black text-white leading-tight tracking-tighter mb-8">
            The intelligent <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">
              Clinical Data Bridge.
            </span>
          </h2>
          <p className="text-slate-400 text-lg font-medium max-w-sm leading-relaxed">
            Uniting live scribe intelligence with medical vault security for next-generation patient encounters.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-4 p-6 bg-white/5 border border-white/10 rounded-[2rem] backdrop-blur-md">
          <div className="flex -space-x-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="w-10 h-10 rounded-full bg-slate-800 border-2 border-slate-950 flex items-center justify-center">
                <UserIcon className="w-5 h-5 text-slate-500" />
              </div>
            ))}
          </div>
          <p className="text-xs font-bold text-slate-300 uppercase tracking-widest">Joined by 2,400+ Practitioners</p>
        </div>
      </div>

      {/* Right Sidebar: Auth Forms */}
      <div className="flex-1 flex flex-col items-center p-8 lg:p-24 bg-slate-50 relative overflow-y-auto">
        <div className="w-full max-w-md">
          <div className="text-center mb-12">
            <h3 className="text-3xl font-black text-slate-900 mb-3 tracking-tight">
              {isLogin ? 'Welcome Back' : 'Join the Vault'}
            </h3>
            <p className="text-slate-500 font-bold text-sm">
              Authorized access to <span className="text-indigo-600">f3n_ai</span> clinical records.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Role Switcher */}
            <div className="grid grid-cols-2 gap-4 p-1.5 bg-slate-200/50 rounded-3xl mb-8">
              <button
                type="button"
                onClick={() => setRole('DOCTOR')}
                className={`flex items-center justify-center gap-2 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${role === 'DOCTOR' ? 'bg-white text-indigo-600 shadow-lg' : 'text-slate-500 hover:text-slate-700'}`}
              >
                <UserIcon className="w-4 h-4" /> Practitioner
              </button>
              <button
                type="button"
                onClick={() => setRole('PATIENT')}
                className={`flex items-center justify-center gap-2 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${role === 'PATIENT' ? 'bg-white text-emerald-600 shadow-lg' : 'text-slate-500 hover:text-slate-700'}`}
              >
                <HeartIcon className="w-4 h-4" /> Patient
              </button>
            </div>

            {error && (
              <div className="p-4 bg-red-50 text-red-600 rounded-2xl text-[11px] font-black uppercase tracking-widest border border-red-100 animate-in fade-in slide-in-from-top-2">
                {error}
              </div>
            )}

            <div className="space-y-4">
              {!isLogin && (
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-6 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition-all font-bold text-slate-700"
                    placeholder="Enter legal name"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">
                  {role === 'DOCTOR' ? 'Clinical Email' : 'User ID or Email'}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-6 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition-all font-bold text-slate-700"
                  placeholder={role === 'DOCTOR' ? 'e.g. name@hospital.org' : 'Enter your User ID or Email'}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-6 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition-all font-bold text-slate-700"
                  placeholder="Enter secure password"
                />
              </div>

              {!isLogin && role === 'DOCTOR' && (
                <div className="space-y-1 animate-in slide-in-from-top-4 duration-300">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Medical Speciality</label>
                  <input
                    type="text"
                    value={speciality}
                    onChange={(e) => setSpeciality(e.target.value)}
                    className="w-full px-6 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition-all font-bold text-slate-700"
                    placeholder="e.g. Cardiology"
                  />
                </div>
              )}
            </div>

            <button
              disabled={isLoading}
              className={`w-full py-5 rounded-3xl font-black text-xs uppercase tracking-[0.2em] shadow-2xl transition-all active:scale-95 flex items-center justify-center gap-3 ${role === 'DOCTOR' ? 'bg-indigo-600 text-white shadow-indigo-200 hover:bg-indigo-700' : 'bg-emerald-600 text-white shadow-emerald-200 hover:bg-emerald-700'}`}
            >
              {isLoading ? <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" /> : (isLogin ? 'Enter Clinical Vault' : 'Initialize Identity')}
            </button>

            <div className="text-center mt-8">
              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="text-xs font-black text-slate-400 hover:text-indigo-600 uppercase tracking-widest transition-colors"
              >
                {isLogin ? "Need a new clinical identity? Register" : "Already have access? Log in"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Auth;
