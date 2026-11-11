import React, { useState } from 'react';
import {
  User,
  ShieldAlert,
  PhoneCall,
  Check,
  Copy,
  LogOut,
  Ambulance,
  Shield,
  Phone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSimulation } from '../context/SimulationContext';

export const Settings: React.FC = () => {
  const { user, logout } = useAuth();
  const { addToast } = useSimulation();

  const currentUser = {
    displayName: user?.displayName || 'Officer Likith (Admin)',
    email: user?.email || 'likith824788@gmail.com',
    role: user?.role || 'admin',
    badgeNumber: 'SB-TN-042',
    department: 'State Highways Department (Alagar Koil Range)',
    jurisdiction: 'SH-72 Madurai Ghat Pass (B1–B8)',
    status: 'ACTIVE',
  };

  const [copiedContact, setCopiedContact] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState<boolean>(false);

  // Copy Emergency Number to Clipboard
  const handleCopyNumber = (number: string, id: string) => {
    navigator.clipboard.writeText(number);
    setCopiedContact(id);
    addToast(
      'Number Copied',
      `Emergency number ${number} copied to clipboard.`,
      'info'
    );
    setTimeout(() => {
      setCopiedContact(null);
    }, 2000);
  };

  // Handle Logout
  const handleSignOut = () => {
    setIsSigningOut(true);
    setTimeout(() => {
      logout();
    }, 400);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-200 font-mono">
      {/* 1. PAGE HEADER */}
      <div className="pb-3 border-b border-slate-200">
        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 font-mono-num">
          Settings
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Manage user profile credentials, corridor detection thresholds, and emergency speed-dial directory
        </p>
      </div>

      {/* 2. USER DETAILS CARD */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-violet-50 border border-violet-100 text-violet-600">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                User Details & Credentials
              </h2>
              <span className="text-[11px] text-slate-500">
                Authorized Control Room Operator Profile
              </span>
            </div>
          </div>

          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            {currentUser.status}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-slate-500 text-[10px] uppercase font-bold block">
              Full Name:
            </span>
            <div className="text-sm font-bold text-slate-900">
              {currentUser.displayName}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-slate-500 text-[10px] uppercase font-bold block">
              Email Address:
            </span>
            <div className="text-sm font-bold text-violet-700">
              {currentUser.email}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-slate-500 text-[10px] uppercase font-bold block">
              Assigned Role & Access:
            </span>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-violet-50 text-violet-700 border border-violet-200">
                {currentUser.role.toUpperCase()}
              </span>
              <span className="text-slate-500 text-[11px]">Full System Administration</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="text-slate-500 text-[10px] uppercase font-bold block">
              Badge / Operator ID:
            </span>
            <div className="text-sm font-bold text-slate-800">
              {currentUser.badgeNumber}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1 md:col-span-2">
            <span className="text-slate-500 text-[10px] uppercase font-bold block">
              Department & Jurisdiction:
            </span>
            <div className="text-slate-700 text-xs">
              {currentUser.department} — <strong className="text-slate-900">{currentUser.jurisdiction}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* 3. EMERGENCY CONTACTS (MEDICAL, PATROL UNIT, POLICE STATION) */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-600">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Emergency Speed-Dial Contacts
              </h2>
              <span className="text-[11px] text-slate-500">
                Direct hotline channels for medical emergencies, patrol units, and police
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Contact 1: Emergency Medical Number */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 flex flex-col justify-between hover:shadow-md transition">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="p-2 rounded-lg bg-rose-100 text-rose-700 border border-rose-200">
                  <Ambulance className="w-5 h-5" />
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase bg-rose-50 text-rose-700 border border-rose-200">
                  Medical
                </span>
              </div>

              <div>
                <span className="text-xs font-bold text-slate-900 block">
                  Emergency Medical Number
                </span>
                <span className="text-[11px] text-slate-500 block mt-0.5 font-sans">
                  108 Ambulance & Trauma Unit (Govt Rajaji Hospital)
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-center font-mono-num shadow-xs">
                <span className="text-base font-black text-rose-600 block tracking-wider">
                  108 / 0452-2532535
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-slate-200">
              <a
                href="tel:108"
                className="flex-1 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition text-center shadow-xs"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Call 108</span>
              </a>
              <button
                type="button"
                onClick={() => handleCopyNumber('0452-2532535', 'medical')}
                className="p-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition cursor-pointer"
                title="Copy full number"
              >
                {copiedContact === 'medical' ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Contact 2: Patrol Unit Contact */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 flex flex-col justify-between hover:shadow-md transition">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="p-2 rounded-lg bg-blue-100 text-blue-700 border border-blue-200">
                  <Shield className="w-5 h-5" />
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase bg-blue-50 text-blue-700 border border-blue-200">
                  Patrol Unit
                </span>
              </div>

              <div>
                <span className="text-xs font-bold text-slate-900 block">
                  Patrol Unit Contact
                </span>
                <span className="text-[11px] text-slate-500 block mt-0.5 font-sans">
                  Alagar Koil Hill Highway Rescue & Tow Patrol
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-center font-mono-num shadow-xs">
                <span className="text-base font-black text-blue-700 block tracking-wider">
                  +91 94433 12345
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-slate-200">
              <a
                href="tel:+919443312345"
                className="flex-1 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition text-center shadow-xs"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Call Patrol</span>
              </a>
              <button
                type="button"
                onClick={() => handleCopyNumber('+91 94433 12345', 'patrol')}
                className="p-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition cursor-pointer"
                title="Copy number"
              >
                {copiedContact === 'patrol' ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Contact 3: Police Station Contact */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 flex flex-col justify-between hover:shadow-md transition">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="p-2 rounded-lg bg-amber-100 text-amber-700 border border-amber-200">
                  <Phone className="w-5 h-5" />
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase bg-amber-50 text-amber-700 border border-amber-200">
                  Police
                </span>
              </div>

              <div>
                <span className="text-xs font-bold text-slate-900 block">
                  Police Station Contact
                </span>
                <span className="text-[11px] text-slate-500 block mt-0.5 font-sans">
                  Appantirupathi / Alagar Koil Police Station
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-center font-mono-num shadow-xs">
                <span className="text-base font-black text-amber-700 block tracking-wider">
                  100 / 0452-2470222
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-slate-200">
              <a
                href="tel:04522470222"
                className="flex-1 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition text-center shadow-xs"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Call Police</span>
              </a>
              <button
                type="button"
                onClick={() => handleCopyNumber('0452-2470222', 'police')}
                className="p-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition cursor-pointer"
                title="Copy number"
              >
                {copiedContact === 'police' ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 5. SIGN OUT SECTION */}
      <div className="p-5 rounded-2xl bg-rose-50/70 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-rose-700 font-bold text-sm">
            <LogOut className="w-4 h-4" />
            <span>Sign Out Session</span>
          </div>
          <p className="text-xs text-slate-600 font-sans">
            Terminate the current active control room operator session and return to the secure login gateway.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSigningOut}
          className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-50"
        >
          <LogOut className="w-4 h-4" />
          <span>{isSigningOut ? 'Signing Out...' : 'Sign Out'}</span>
        </button>
      </div>
    </div>
  );
};
