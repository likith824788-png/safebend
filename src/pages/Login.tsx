import React, { useState } from 'react';
import {
  Radio,
  Lock,
  Mail,
  User,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Activity,
  Cpu,
  Car,
  Shield,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { UserRole } from '../types/user';
import loginBg from '../assets/login-bg.jpg';

export const Login: React.FC = () => {
  const { login, register, loginGoogle, loginDemo, sendPasswordReset, isLoading } = useAuth();
  const navigate = useNavigate();

  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  // User enters role as text (e.g. Traffic Operator, Control Admin, Field Observer)
  const [roleInput, setRoleInput] = useState('Traffic Control Operator');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');

  // Map user's typed role text to UserRole permissions
  const parseRole = (input: string): UserRole => {
    const lower = (input || '').toLowerCase().trim();
    if (lower.includes('admin') || lower.includes('chief') || lower.includes('director')) return 'admin';
    if (lower.includes('view') || lower.includes('observer') || lower.includes('guest')) return 'operator';
    return 'operator';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const mappedRole = parseRole(roleInput);

    if (isRegistering) {
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match. Please verify.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Password should be at least 6 characters.');
        return;
      }
    }

    try {
      if (isRegistering) {
        await register(email, password, displayName, mappedRole);
      } else {
        await login(email, password);
      }
      navigate('/');
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication failed. Please verify credentials.');
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    try {
      await loginGoogle();
      navigate('/');
    } catch (err: any) {
      setErrorMsg(err.message || 'Google sign-in failed.');
    }
  };

  const handleDemoLogin = async (role: UserRole = 'admin') => {
    setErrorMsg(null);
    try {
      await loginDemo(role);
      navigate('/');
    } catch (err: any) {
      setErrorMsg('Demo login failed.');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) return;
    try {
      await sendPasswordReset(forgotEmail);
      setInfoMsg(`Password reset link dispatched to ${forgotEmail}. Check your inbox.`);
      setShowForgotModal(false);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to dispatch password reset email.');
    }
  };

  // Branding Section (Reused across Login & Register)
  const renderBranding = () => (
    <div className="flex flex-col justify-center space-y-6 lg:space-y-8 py-6 px-4 sm:px-8 text-white relative z-10">
      {/* Brand Header */}
      <div>
        <div className="inline-flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center shadow-lg shadow-cyan-500/25">
            <Radio className="w-5 h-5 text-cyan-400 animate-pulse" />
          </div>
          <span className="text-2xl sm:text-3xl font-black tracking-widest text-white font-mono-num">
            SAFEBEND
          </span>
        </div>
        <div className="w-12 h-1 bg-cyan-400 rounded-full mt-3" />
      </div>

      {/* Main Title - No IoT description text below it per user instruction */}
      <div>
        <h1 className="text-3xl sm:text-4xl xl:text-5xl font-black text-white leading-[1.18] tracking-tight drop-shadow-[0_4px_16px_rgba(0,0,0,0.8)]">
          Smart Hill-Road Accident<br />
          Prevention & Traffic<br />
          <span className="text-cyan-400 drop-shadow-[0_0_20px_rgba(34,211,238,0.5)]">
            Management System
          </span>
        </h1>
      </div>

      {/* 3 Feature Badges */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-4 max-w-lg">
        {/* Card 1: Real-time Monitoring */}
        <div className="flex flex-col items-center text-center p-3.5 sm:p-4 rounded-2xl bg-[#071022]/85 border border-cyan-500/30 backdrop-blur-md shadow-xl shadow-cyan-950/50 hover:border-cyan-400 transition-all">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-400 mb-2 shadow-inner shadow-cyan-400/20">
            <Activity className="w-5 h-5" />
          </div>
          <span className="text-[11px] sm:text-xs font-semibold text-slate-200 leading-snug">
            Real-time<br />Monitoring
          </span>
        </div>

        {/* Card 2: AI-based Risk Prediction */}
        <div className="flex flex-col items-center text-center p-3.5 sm:p-4 rounded-2xl bg-[#071022]/85 border border-cyan-500/30 backdrop-blur-md shadow-xl shadow-cyan-950/50 hover:border-cyan-400 transition-all">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-400 mb-2 shadow-inner shadow-cyan-400/20">
            <Cpu className="w-5 h-5" />
          </div>
          <span className="text-[11px] sm:text-xs font-semibold text-slate-200 leading-snug">
            AI-based<br />Risk Prediction
          </span>
        </div>

        {/* Card 3: Smart Traffic Control */}
        <div className="flex flex-col items-center text-center p-3.5 sm:p-4 rounded-2xl bg-[#071022]/85 border border-cyan-500/30 backdrop-blur-md shadow-xl shadow-cyan-950/50 hover:border-cyan-400 transition-all">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-400 mb-2 shadow-inner shadow-cyan-400/20">
            <Car className="w-5 h-5" />
          </div>
          <span className="text-[11px] sm:text-xs font-semibold text-slate-200 leading-snug">
            Smart<br />Traffic Control
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-[#040814] text-slate-100 relative overflow-hidden flex items-center justify-center p-4 sm:p-6 lg:p-10">
      {/* Background Image uploaded by user */}
      <div
        className="absolute inset-0 bg-cover bg-center pointer-events-none transition-all duration-700 scale-100"
        style={{
          backgroundImage: `url(${loginBg})`,
        }}
      />

      {/* Atmospheric Vignette & Contrast Overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#040814]/85 via-[#060c1d]/60 to-[#040814]/80 pointer-events-none" />
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-cyan-500/15 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-cyan-400/15 rounded-full blur-[130px] pointer-events-none" />

      {/* Main Container - Mirrored Split Grid */}
      <div className="w-full max-w-6xl relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
        {/* If Registering: Form on Left, Branding on Right.
            If Logging in: Branding on Left, Form on Right. */}
        {isRegistering ? (
          <>
            {/* Create Account Form (Left on Register) */}
            <div className="w-full max-w-md mx-auto p-6 sm:p-8 rounded-[28px] bg-[#070e1e]/90 border border-cyan-500/30 backdrop-blur-2xl shadow-2xl shadow-cyan-950/70 relative">
              {/* Cyan Corner Glowing Accents */}
              <div className="absolute top-0 right-0 w-16 h-16 border-t-2 border-r-2 border-cyan-400/60 rounded-tr-[28px] pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-16 h-16 border-b-2 border-l-2 border-cyan-400/60 rounded-bl-[28px] pointer-events-none" />

              {/* Header */}
              <div className="text-center space-y-1 mb-6">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                  Create <span className="text-cyan-400">Account</span>
                </h2>
                <p className="text-xs text-slate-400">
                  Join SAFEBEND and help make hill roads safer
                </p>
              </div>

              {/* Info / Error Notifications */}
              {infoMsg && (
                <div className="p-3 mb-4 rounded-xl bg-emerald-950/80 border border-emerald-500/60 text-xs text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{infoMsg}</span>
                </div>
              )}
              {errorMsg && (
                <div className="p-3 mb-4 rounded-xl bg-red-950/80 border border-red-500/60 text-xs text-red-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Google Sign Up Button */}
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={isLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0c162c]/90 hover:bg-[#111f3d] border border-slate-700/80 hover:border-slate-500 text-slate-200 font-medium text-xs transition flex items-center justify-center gap-2.5 shadow-sm"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Sign up with Google</span>
              </button>

              {/* Divider */}
              <div className="relative flex items-center justify-center my-4 gap-2">
                <div className="border-t border-slate-800/80 flex-1" />
                <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider whitespace-nowrap shrink-0 px-2 bg-[#070e1e]">
                  Or create with email
                </span>
                <div className="border-t border-slate-800/80 flex-1" />
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-3 text-xs">
                {/* Full Name */}
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      placeholder="Enter your full name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#091326] border border-slate-700/80 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 text-xs transition"
                    />
                  </div>
                </div>

                {/* Role Field - ENTER AS TEXT, NOT SELECT */}
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Role / Department Authority</label>
                  <div className="relative">
                    <Shield className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      placeholder="Enter your role (e.g. Traffic Operator, Admin, Observer)"
                      value={roleInput}
                      onChange={(e) => setRoleInput(e.target.value)}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#091326] border border-slate-700/80 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 text-xs transition"
                    />
                  </div>
                </div>

                {/* Email Address */}
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="email"
                      required
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#091326] border border-slate-700/80 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 text-xs transition"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Create a password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#091326] border border-slate-700/80 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 text-xs transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Confirm Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#091326] border border-slate-700/80 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 text-xs transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 px-4 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold text-xs transition-all shadow-lg shadow-cyan-400/25 flex items-center justify-center gap-2 mt-2"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{isLoading ? 'Creating Officer Profile...' : 'Create Account'}</span>
                </button>
              </form>

              {/* Bottom Switch Link */}
              <div className="text-center pt-3 text-xs text-slate-400">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setIsRegistering(false);
                  }}
                  className="text-cyan-400 font-bold hover:underline"
                >
                  Login
                </button>
              </div>

              {/* Demo Quick Bar */}
              <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center justify-center gap-2 text-[10px] text-slate-400">
                <span>Quick Demo:</span>
                <button
                  type="button"
                  onClick={() => handleDemoLogin('admin')}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-purple-300 font-mono"
                >
                  Admin
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoLogin('operator')}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 font-mono"
                >
                  Operator
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoLogin('viewer')}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono"
                >
                  Viewer
                </button>
              </div>
            </div>

            {/* Branding Block (Right on Register) */}
            {renderBranding()}
          </>
        ) : (
          <>
            {/* Branding Block (Left on Login) */}
            {renderBranding()}

            {/* Login Form (Right on Login) */}
            <div className="w-full max-w-md mx-auto p-6 sm:p-8 rounded-[28px] bg-[#070e1e]/90 border border-cyan-500/30 backdrop-blur-2xl shadow-2xl shadow-cyan-950/70 relative">
              {/* Cyan Corner Glowing Accents */}
              <div className="absolute top-0 right-0 w-16 h-16 border-t-2 border-r-2 border-cyan-400/60 rounded-tr-[28px] pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-16 h-16 border-b-2 border-l-2 border-cyan-400/60 rounded-bl-[28px] pointer-events-none" />

              {/* Header */}
              <div className="text-center space-y-1 mb-6">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                  Welcome <span className="text-cyan-400">Back</span>
                </h2>
                <p className="text-xs text-slate-400">
                  Login to access the SAFEBEND control system
                </p>
              </div>

              {/* Info / Error Notifications */}
              {infoMsg && (
                <div className="p-3 mb-4 rounded-xl bg-emerald-950/80 border border-emerald-500/60 text-xs text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{infoMsg}</span>
                </div>
              )}
              {errorMsg && (
                <div className="p-3 mb-4 rounded-xl bg-red-950/80 border border-red-500/60 text-xs text-red-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Google Sign In Button */}
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={isLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0c162c]/90 hover:bg-[#111f3d] border border-slate-700/80 hover:border-slate-500 text-slate-200 font-medium text-xs transition flex items-center justify-center gap-2.5 shadow-sm"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Sign in with Google</span>
              </button>

              {/* Divider */}
              <div className="relative flex items-center justify-center my-4 gap-2">
                <div className="border-t border-slate-800/80 flex-1" />
                <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider whitespace-nowrap shrink-0 px-2 bg-[#070e1e]">
                  Or sign in with email
                </span>
                <div className="border-t border-slate-800/80 flex-1" />
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
                {/* Role Field - ENTER AS TEXT IN SIGN IN PAGE TOO (Per user request) */}
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Role / Designation</label>
                  <div className="relative">
                    <Shield className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      placeholder="Enter your role (e.g. Traffic Operator, Control Admin)"
                      value={roleInput}
                      onChange={(e) => setRoleInput(e.target.value)}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#091326] border border-slate-700/80 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 text-xs transition"
                    />
                  </div>
                </div>

                {/* Email Address */}
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="email"
                      required
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#091326] border border-slate-700/80 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 text-xs transition"
                    />
                  </div>
                </div>

                {/* Password with Forgot password? link */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-300 font-medium">Password</label>
                    <button
                      type="button"
                      onClick={() => setShowForgotModal(true)}
                      className="text-[11px] text-cyan-400 hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#091326] border border-slate-700/80 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 text-xs transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 px-4 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold text-xs transition-all shadow-lg shadow-cyan-400/25 flex items-center justify-center gap-2 mt-2"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{isLoading ? 'Authenticating...' : 'Login to SAFEBEND'}</span>
                </button>
              </form>

              {/* Bottom Switch Link */}
              <div className="text-center pt-3 text-xs text-slate-400">
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setIsRegistering(true);
                  }}
                  className="text-cyan-400 font-bold hover:underline"
                >
                  Create Account
                </button>
              </div>

              {/* Demo Quick Bar */}
              <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center justify-center gap-2 text-[10px] text-slate-400">
                <span>Quick Demo:</span>
                <button
                  type="button"
                  onClick={() => handleDemoLogin('admin')}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-purple-300 font-mono"
                >
                  Admin
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoLogin('operator')}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 font-mono"
                >
                  Operator
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoLogin('viewer')}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono"
                >
                  Viewer
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#091224] border border-cyan-500/30 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-cyan-400">
              <KeyRound className="w-5 h-5" />
              <h3 className="font-bold text-white text-sm">Reset Account Password</h3>
            </div>
            <p className="text-xs text-slate-300">
              Enter your registered email address. A password reset link will be dispatched via Firebase Auth.
            </p>
            <form onSubmit={handleResetPassword} className="space-y-3">
              <input
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="operator@safebend.gov.in"
                className="w-full px-3 py-2.5 rounded-xl bg-[#050b17] border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-400"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="px-3.5 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold shadow-md shadow-cyan-400/20"
                >
                  Send Reset Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
