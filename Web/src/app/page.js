"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import {
  ShieldCheck, Cpu, Video, Users, BarChart3,
  ArrowRight, ChevronDown, Zap, Lock, Globe,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";

/* ── tiny hook: intersection observer ── */
function useInView(threshold = 0.15) {
  const [ref, setRef] = useState(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!ref) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setInView(true); },
      { threshold }
    );
    observer.observe(ref);
    return () => observer.disconnect();
  }, [ref, threshold]);
  return [setRef, inView];
}

const FEATURES = [
  { icon: ShieldCheck, title: "Employee Complaint & Safety Reporting", desc: "Workers can submit safety hazards, equipment issues, and workplace complaints directly to supervisors.", color: "emerald" },
  { icon: Cpu,         title: "AI Detection Sections (Ready)",       desc: "Dedicated sections for future Fire, Smoke, Helmet, PPE, and Worker detection camera models.",         color: "violet" },
  { icon: Video,       title: "CCTV Surveillance Wall",              desc: "Manage factory camera streams, zones, and archived incident recordings in one place.",                 color: "blue" },
  { icon: Users,       title: "Workforce & Leave Management",        desc: "Employee directory, attendance check-in/out, shift schedules, and leave approval workflows.",          color: "amber" },
  { icon: BarChart3,   title: "Production & Reports",                desc: "Track production batches, machine downtime logs, and exportable operational reports.",                color: "sky" },
  { icon: Lock,        title: "Role-Based Access Control",           desc: "Three focused roles: Admin / Supervisor, HR Supervisor, and Employee — each with scoped views.",       color: "rose" },
];

const colorMap = {
  blue:    "bg-blue-50 text-blue-700 border-blue-100",
  violet:  "bg-violet-50 text-violet-700 border-violet-100",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-100",
  amber:   "bg-amber-50 text-amber-700 border-amber-100",
  sky:     "bg-sky-50 text-sky-700 border-sky-100",
  rose:    "bg-rose-50 text-rose-700 border-rose-100",
};

function FeatureCard({ feature, delay = 0 }) {
  const [ref, inView] = useInView();
  const Icon = feature.icon;
  return (
    <div
      ref={ref}
      style={{ animationDelay: `${delay}ms` }}
      className={`group hover-lift rounded-2xl border border-slate-200 bg-white p-6 space-y-4
        ${inView ? "animate-fade-up" : "opacity-0"}`}
    >
      <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${colorMap[feature.color]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <h3 className="font-display font-semibold text-slate-900 text-base">{feature.title}</h3>
        <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">{feature.desc}</p>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const { user, roleLabel, roleDashboard } = useApp();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="min-h-screen bg-white overflow-x-hidden">

      {/* ── Navbar ── */}
      <nav className={`fixed top-0 inset-x-0 z-50 transition-all duration-300
        ${scrolled ? "glass border-b border-slate-200 shadow-sm py-3" : "py-5 bg-transparent"}`}>
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5" aria-label="IndustrIQ home">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-700 shadow-lg shadow-blue-700/30">
              <span className="font-display font-bold text-white text-sm tracking-tight">IQ</span>
            </div>
            <span className="font-display font-semibold text-slate-900 text-lg tracking-tight">IndustrIQ</span>
          </Link>
          <div className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-slate-900 transition-colors">Features</a>
            <a href="#how" className="hover:text-slate-900 transition-colors">How It Works</a>
            <a href="#roles" className="hover:text-slate-900 transition-colors">Roles</a>
          </div>
          <div className="flex items-center gap-2.5">
            {user ? (
              <Link href={roleDashboard} className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-blue-700/25 hover:bg-blue-800 transition-all">
                {roleLabel} Dashboard <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link href="/auth?mode=login" className="hidden sm:inline-flex px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 transition-colors">Sign In</Link>
                <Link href="/auth?mode=signup" className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-blue-700/25 hover:bg-blue-800 transition-all hover:shadow-blue-700/40">
                  Get Started <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="relative min-h-screen flex items-center overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900" />
        <div className="absolute inset-0">
          <img
            src="/images/factory-hero.jpg"
            alt="Smart factory floor"
            className="h-full w-full object-cover opacity-20 mix-blend-luminosity"
          />
        </div>
        {/* Grid overlay */}
        <div className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `linear-gradient(rgba(99,102,241,0.3) 1px, transparent 1px),
              linear-gradient(90deg, rgba(99,102,241,0.3) 1px, transparent 1px)`,
            backgroundSize: "60px 60px"
          }}
        />
        {/* Glow blobs */}
        <div className="absolute top-1/4 left-1/4 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 h-80 w-80 rounded-full bg-violet-600/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-28 grid lg:grid-cols-2 gap-16 items-center">
          {/* Left copy */}
          <div className="space-y-8">
            <div className="animate-fade-up">
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-1.5 text-xs font-semibold text-blue-300 tracking-wide">
                <Zap className="h-3.5 w-3.5 text-blue-400" />
                AI-POWERED INDUSTRIAL SURVEILLANCE
              </span>
            </div>

            <h1 className="font-display font-bold text-white leading-[1.1] animate-fade-up delay-100">
              <span className="text-5xl sm:text-6xl lg:text-[64px] block">Smart Factory</span>
              <span className="text-5xl sm:text-6xl lg:text-[64px] block text-shimmer">AI Command</span>
              <span className="text-5xl sm:text-6xl lg:text-[64px] block">Platform</span>
            </h1>

            <p className="text-lg text-slate-300 leading-relaxed max-w-lg animate-fade-up delay-200">
              Real-time CCTV surveillance, computer vision safety detection, workforce management, and production analytics — unified for industrial operations.
            </p>

            <div className="flex flex-wrap items-center gap-3 animate-fade-up delay-300">
              <Link href={user ? roleDashboard : "/auth?mode=signup"}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-blue-600/30 hover:bg-blue-500 hover:shadow-blue-500/40 transition-all">
                {user ? "Open My Dashboard" : "Start Free — Create Account"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href={user ? roleDashboard : "/auth?mode=login"}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-6 py-3.5 text-sm font-semibold text-white hover:border-white/40 hover:bg-white/5 transition-all">
                {user ? "Go to Dashboard" : "Sign In"}
              </Link>
            </div>

          </div>

          {/* Right: platform modules */}
          <div className="hidden lg:block relative">
            <div className="animate-float space-y-4 rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur-sm">
              <div className="mb-6">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-300">IndustrIQ workspace</p>
                <h2 className="mt-2 font-display text-2xl font-semibold text-white">Factory operations, connected</h2>
              </div>
              {[
                { icon: Video, title: "Surveillance", description: "Manage cameras, zones, and recordings." },
                { icon: ShieldCheck, title: "Safety & incidents", description: "Review AI events and track incident resolution." },
                { icon: Users, title: "Workforce", description: "Manage employee records, attendance, and leave." },
                { icon: BarChart3, title: "Production & reports", description: "Record operations and review reports." },
              ].map(({ icon: Icon, title, description }) => (
                <div key={title} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300"><Icon className="h-5 w-5" /></span>
                  <div><h3 className="text-sm font-semibold text-white">{title}</h3><p className="mt-1 text-xs text-slate-400">{description}</p></div>
                  <ArrowRight className="ml-auto h-4 w-4 text-slate-500" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Scroll cue */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-slate-400 animate-bounce">
          <span className="text-[11px] font-medium tracking-widest uppercase">Scroll</span>
          <ChevronDown className="h-4 w-4" />
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="text-center mb-14 space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-1.5 text-xs font-semibold text-blue-700">
              <Cpu className="h-3.5 w-3.5" />
              PLATFORM CAPABILITIES
            </span>
            <h2 className="font-display text-4xl sm:text-5xl font-bold text-slate-900">
              Everything your factory needs,
              <span className="text-shimmer"> intelligently connected</span>
            </h2>
            <p className="text-lg text-slate-500 max-w-2xl mx-auto">
              Manage surveillance, safety, workforce operations, production, and reporting from one workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f, i) => (
              <FeatureCard key={f.title} feature={f} delay={i * 80} />
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section id="how" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="text-center mb-14">
            <h2 className="font-display text-4xl font-bold text-slate-900 mb-3">How It Works</h2>
            <p className="text-slate-500">From floor issue or camera event to supervisor resolution.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
            {[
              { n: "01", title: "Sign Up & Role Access",  desc: "Employees sign up and access their personal dashboard for attendance, leaves, and complaints." },
              { n: "02", title: "Report or Detect",       desc: "Workers submit complaints directly, while camera/AI sections are structured for model alerts." },
              { n: "03", title: "Admin Review",           desc: "Complaints and incidents route straight to Admins and Supervisors for triage and assignment." },
              { n: "04", title: "Track & Resolve",        desc: "Teams log investigation notes, resolve issues, and keep employees updated in real time." },
            ].map((step, i) => (
              <div key={step.n} className="relative hover-lift rounded-2xl border border-slate-200 bg-white p-6 space-y-3 text-center">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-blue-700 font-display font-bold text-white text-lg shadow-lg shadow-blue-700/20 mx-auto">
                  {step.n}
                </div>
                <h3 className="font-display font-semibold text-slate-900">{step.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{step.desc}</p>
                {i < 3 && (
                  <div className="hidden md:block absolute -right-3 top-1/2 -translate-y-1/2 z-10 text-slate-300 text-xl font-bold">→</div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Roles ── */}
      <section id="roles" className="py-24 bg-slate-950 text-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="text-center mb-14">
            <h2 className="font-display text-4xl font-bold text-white mb-3">Three Roles, One Platform</h2>
            <p className="text-slate-400">Every user sees only what they need — no clutter, no confusion.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                role: "Employee / Worker",
                badge: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
                icon: "👷",
                perms: ["Register safety & workplace complaints", "Check-in / check-out & view attendance", "Apply for leave & track approval status", "Track admin updates on submitted issues"],
              },
              {
                role: "HR Supervisor",
                badge: "bg-amber-500/20 text-amber-400 border-amber-500/30",
                icon: "🗂",
                perms: ["Full employee management", "Attendance & leave approvals", "Department & shift control", "HR analytics & exports"],
              },
              {
                role: "Admin / Supervisor",
                badge: "bg-blue-500/20 text-blue-400 border-blue-500/30",
                icon: "⚡",
                perms: ["All HR capabilities", "Live CCTV & AI monitoring", "Incidents, visitors & production", "RBAC settings & audit log"],
              },
            ].map(r => (
              <div key={r.role}
                className="hover-lift rounded-2xl border border-white/10 bg-white/5 p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{r.icon}</span>
                  <div>
                    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${r.badge}`}>
                      {r.role}
                    </span>
                  </div>
                </div>
                <ul className="space-y-2.5">
                  {r.perms.map(p => (
                    <li key={p} className="flex items-start gap-2 text-sm text-slate-300">
                      <span className="mt-0.5 text-emerald-400 shrink-0">✓</span>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-24 bg-gradient-to-br from-blue-700 to-blue-900 text-white text-center">
        <div className="max-w-2xl mx-auto px-5 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-1.5 text-xs font-semibold tracking-wide">
            <Globe className="h-3.5 w-3.5" />
            READY TO DEPLOY
          </div>
          <h2 className="font-display text-4xl sm:text-5xl font-bold leading-tight">
            Start monitoring your factory today
          </h2>
          <p className="text-blue-100 text-lg">
            Sign up as an employee and your admin can configure access in minutes.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href={user ? roleDashboard : "/auth?mode=signup"}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-bold text-blue-800 shadow-xl hover:shadow-2xl hover:scale-105 transition-all">
              {user ? "Open My Dashboard" : "Create Free Account"}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href={user ? roleDashboard : "/auth?mode=login"}
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-7 py-3.5 text-sm font-semibold text-white hover:bg-white/10 transition-all">
              {user ? "Go to Dashboard" : "Sign In"}
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-slate-950 text-slate-500 py-10 text-center text-sm">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="h-6 w-6 rounded-lg bg-blue-700 flex items-center justify-center">
            <span className="text-[10px] font-bold text-white">IQ</span>
          </div>
          <span className="font-display font-semibold text-white text-sm">IndustrIQ</span>
        </div>
        <p>Smart Factory Monitoring & AI Surveillance Platform · {new Date().getFullYear()}</p>
      </footer>
    </div>
  );
}
