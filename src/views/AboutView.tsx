import React from 'react';
import { Award, Compass, HeartHandshake, Lock, ShieldCheck, Smartphone, Sparkles, TrendingUp } from 'lucide-react';
import { ASSETS } from '../lib/demoData';
import { Card, PageHeading, SafeImage } from '../components/ui/Primitives';

const WHY_POINTS = [
  {
    icon: <TrendingUp className="w-4 h-4 text-[#1FA34A]" />,
    title: 'Built for Real Life & Irregular Income',
    body: 'Designed for everyday earners, freelancers, hustlers, students, and business owners whose income comes in waves — not just fixed monthly salaries.',
  },
  {
    icon: <Compass className="w-4 h-4 text-[#E5BC4F]" />,
    title: 'Simple 70/10/10/10 Discipline',
    body: 'Turns every shilling or dollar into a clear plan for living essentials, protected savings, long-term investments, and purposeful giving.',
  },
  {
    icon: <ShieldCheck className="w-4 h-4 text-[#1FA34A]" />,
    title: 'Security & Privacy First',
    body: 'Protected by a hashed 4-digit PIN, 2-minute auto-lock, persistent attempt lockouts, SHA-256 verified backups, and strict per-user cloud isolation.',
  },
  {
    icon: <Smartphone className="w-4 h-4 text-[#E5BC4F]" />,
    title: 'Works Offline & Guest-First',
    body: 'Start exploring immediately on your Android phone with zero friction, offline local storage, and seamless transition to private cloud sync.',
  },
  {
    icon: <Lock className="w-4 h-4 text-[#1FA34A]" />,
    title: 'Honest Numbers — Zero Double Counting',
    body: 'Internal fund transfers and savings deposits never inflate your expenses. Multi-currency entries always preserve their original currency.',
  },
  {
    icon: <HeartHandshake className="w-4 h-4 text-[#E5BC4F]" />,
    title: 'Wealth With Purpose',
    body: 'Go beyond tracking bills. Plan family support, parents’ care, education, travel, property milestones, and community charity in one calm home.',
  },
];

export function AboutView() {
  return (
    <div className="space-y-6">
      <PageHeading
        kicker="ABOUT KAROMO LABS"
        title="Karomo Labs"
        emphasis="Tracker"
        subtitle="INVEST. GROW. LEAD. — Built to bring dignity, clarity, and discipline to personal finance."
      />

      {/* Brand Hero Card */}
      <Card accent="gold" className="p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6">
        <SafeImage
          src={ASSETS.logo}
          alt="KAROMO LABS Logo"
          className="w-24 h-24 rounded-2xl object-cover border border-[#D4A017]/60 shrink-0 shadow-lg"
          fallbackIcon={<span className="font-display text-4xl font-bold">K</span>}
        />
        <div className="text-center sm:text-left space-y-2">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#D4A017]">
            EST. 2025 · VERSION 2.0.0
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
            KAROMO LABS
          </h2>
          <p className="text-sm font-semibold tracking-[0.18em] text-[#1FA34A]">
            INVEST. GROW. LEAD.
          </p>
          <p className="text-sm text-[#FFF3E6]/75 max-w-2xl leading-relaxed">
            A calm, disciplined financial companion built to help individuals, families, and growing businesses understand every coin, build real savings, track investments honestly, and lead with confidence.
          </p>
        </div>
      </Card>

      {/* Vision, Mission & Founder */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card accent="emerald" className="space-y-2">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#1FA34A] uppercase">Our Vision</p>
          <h3 className="font-display text-2xl font-semibold text-[#FFF3E6]">Financial Independence for All</h3>
          <p className="text-xs text-[#FFF3E6]/70 leading-relaxed">
            A generation that tracks clearly, saves consistently, invests wisely, and builds lasting wealth for their households and communities.
          </p>
        </Card>

        <Card accent="gold" className="space-y-2">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#E5BC4F] uppercase">Our Mission</p>
          <h3 className="font-display text-2xl font-semibold text-[#FFF3E6]">Clarity Without Complexity</h3>
          <p className="text-xs text-[#FFF3E6]/70 leading-relaxed">
            To provide an accessible, secure, human-friendly tracker that turns everyday financial habits into measurable progress and peace of mind.
          </p>
        </Card>

        <Card className="space-y-2">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#D4A017] uppercase flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5" /> Founder &amp; CEO
          </p>
          <h3 className="font-display text-2xl font-semibold text-white">William Karomo</h3>
          <p className="text-xs text-[#FFF3E6]/70 leading-relaxed">
            Founder &amp; CEO · KAROMO LABS. Driven by the belief that disciplined systems unlock financial freedom and generational impact.
          </p>
        </Card>
      </div>

      {/* Why Choose Karomo Labs? */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[#D4A017]" />
          <h2 className="font-display text-3xl font-semibold text-[#FFF3E6]">
            WHY CHOOSE KAROMO LABS?
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {WHY_POINTS.map((pt) => (
            <Card key={pt.title} className="space-y-2">
              <div className="w-9 h-9 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center">
                {pt.icon}
              </div>
              <h3 className="text-sm font-semibold text-[#FFF3E6]">{pt.title}</h3>
              <p className="text-xs text-[#FFF3E6]/68 leading-relaxed">{pt.body}</p>
            </Card>
          ))}
        </div>
      </div>

      {/* Our Promise */}
      <Card accent="emerald" className="p-6 sm:p-8 text-center space-y-3">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#E5BC4F]">
          OUR PROMISE
        </p>
        <p className="font-display text-2xl sm:text-3xl italic text-white max-w-2xl mx-auto leading-snug">
          “Your numbers stay honest. Your data stays private. Your goals stay in front of you — every single day.”
        </p>
        <p className="text-xs text-[#FFF3E6]/60 pt-1">
          KAROMO LABS · INVEST. GROW. LEAD. · Version 2.0.0
        </p>
      </Card>
    </div>
  );
}
