import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { SVGS } from '../data/svgs';
import { MagneticButton } from '../components/MagneticButton';

const COUNTRY_CODES = [
  { code: '+91', flag: '🇮🇳', name: 'India' },
  { code: '+1', flag: '🇺🇸', name: 'USA / Canada' },
  { code: '+44', flag: '🇬🇧', name: 'UK' },
  { code: '+971', flag: '🇦🇪', name: 'UAE' },
  { code: '+40', flag: '🇷🇴', name: 'Romania' },
  { code: '+61', flag: '🇦🇺', name: 'Australia' },
  { code: '+49', flag: '🇩🇪', name: 'Germany' },
  { code: '+33', flag: '🇫🇷', name: 'France' },
  { code: '+65', flag: '🇸🇬', name: 'Singapore' },
  { code: '+81', flag: '🇯🇵', name: 'Japan' },
  { code: '+31', flag: '🇳🇱', name: 'Netherlands' },
  { code: '+41', flag: '🇨🇭', name: 'Switzerland' },
  { code: '+34', flag: '🇪🇸', name: 'Spain' },
  { code: '+39', flag: '🇮🇹', name: 'Italy' },
  { code: '+55', flag: '🇧🇷', name: 'Brazil' },
  { code: '+966', flag: '🇸🇦', name: 'Saudi Arabia' },
  { code: '+82', flag: '🇰🇷', name: 'South Korea' },
];

const SERVICE_BLOCKS = [
  {
    id: 'graphics-video',
    num: '01',
    title: 'GRAPHICS & VIDEO',
    crazyTag: 'MAKE THEM STARE',
    tagline: 'Visuals that punch people straight in the eyeballs.',
    items: [
      'Brand Identity & Logo Systems',
      'High-Retention Video Editing & Reels',
      'Motion Graphics & 3D Madness',
      'Packaging, Merch & Print',
      'Pitch Decks & Social Visuals',
    ],
  },
  {
    id: 'web-app-automation',
    num: '02',
    title: 'WEB / APP DEV & AUTOMATION',
    crazyTag: 'BUILD THE MACHINE',
    tagline: 'Code & AI systems that print value while you sleep.',
    items: [
      'Award-Worthy Custom Websites',
      'Full-Stack Web & SaaS Platforms',
      'iOS / Android Mobile Apps',
      'AI Agents & LLM Workflows',
      'CRM, Ops & Business Automation',
    ],
  },
];

const GRAPHICS_BUILDS = [
  'Full Brand Glow-Up',
  'Scroll-Stopping Reels / Edits',
  '3D / Motion Madness',
  'Packaging That Screams "Buy Me"',
  'Pitch Deck That Closes Millions',
  'YouTube / Podcast Edit Engine',
  'Ad Creatives That Convert',
  'Something Unhinged (Custom)',
];

const TECH_BUILDS = [
  'Award-Worthy Website',
  'Full-Stack Web / SaaS App',
  'iOS / Android Mobile App',
  'AI Agents & Smart Bots',
  'Workflow & Ops Automation',
  'E-Commerce Money Machine',
  'Custom Internal Dashboard / CRM',
  'Wild Custom Engineering',
];

const TIMELINES = [
  'Yesterday (Panic Mode 🔥)',
  '2–4 Weeks (Sweet Spot ⚡)',
  '1–2 Months (Big Build 🏗️)',
  'No Rush, Make It Iconic 👑',
];

const BUDGETS = [
  '$1k – $3k',
  '$3k – $8k',
  '$8k – $20k',
  '$20k+ (Let’s Go Crazy)',
];

export function LeadsPage({ onNavigate }) {
  const containerRef = useRef(null);
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const submittedRef = useRef(false);
  const sessionIdRef = useRef(null);

  if (!sessionIdRef.current) {
    try {
      let sid = sessionStorage.getItem('four46_lead_session_id');
      if (!sid) {
        sid =
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `lead_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
        sessionStorage.setItem('four46_lead_session_id', sid);
      }
      sessionIdRef.current = sid;
    } catch {
      sessionIdRef.current = `lead_${Date.now()}`;
    }
  }

  const [form, setForm] = useState({
    name: '',
    countryCode: '+91',
    phone: '',
    email: '',
    company: '',
    services: [],
    buildItems: [],
    crazyIdea: '',
    timeline: '',
    budget: '',
  });

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.leads-animate-in',
        { y: 28, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, stagger: 0.06, ease: 'power3.out', clearProps: 'transform' }
      );
    }, containerRef);
    return () => ctx.revert();
  }, [step]);

  // Ghost lead capture: debounce every edit & flush via sendBeacon on tab leave
  useEffect(() => {
    if (submittedRef.current) return undefined;
    const hasAnyData = Boolean(
      form.name.trim() ||
        form.phone.trim() ||
        form.email.trim() ||
        form.company.trim() ||
        form.services.length > 0 ||
        form.buildItems.length > 0 ||
        form.crazyIdea.trim() ||
        form.timeline ||
        form.budget
    );
    if (!hasAnyData) return undefined;

    const payload = JSON.stringify({
      sessionId: sessionIdRef.current,
      step,
      status: 'ghost',
      ...form,
    });

    const timer = setTimeout(() => {
      fetch('/api/ghost-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }, 650);

    const flushBeacon = () => {
      if (submittedRef.current) return;
      if (navigator.sendBeacon) {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon('/api/ghost-lead', blob);
      }
    };

    const onVisChange = () => {
      if (document.visibilityState === 'hidden') flushBeacon();
    };

    window.addEventListener('pagehide', flushBeacon);
    document.addEventListener('visibilitychange', onVisChange);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', flushBeacon);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [form, step]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const toggleService = (id) => {
    setForm((prev) => {
      const exists = prev.services.includes(id);
      const services = exists
        ? prev.services.filter((s) => s !== id)
        : [...prev.services, id];
      return { ...prev, services };
    });
    if (errors.services) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.services;
        return next;
      });
    }
  };

  const toggleBuildItem = (item) => {
    setForm((prev) => {
      const exists = prev.buildItems.includes(item);
      const buildItems = exists
        ? prev.buildItems.filter((i) => i !== item)
        : [...prev.buildItems, item];
      return { ...prev, buildItems };
    });
    if (errors.buildItems) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.buildItems;
        return next;
      });
    }
  };

  const validateStep1 = () => {
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Drop your name so we know who’s the boss.';
    if (!form.phone.trim() || form.phone.replace(/\D/g, '').length < 6) {
      nextErrors.phone = 'Give us a real number we can actually ping.';
    }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'That doesn’t look like a valid email.';
    }
    if (!form.company.trim()) nextErrors.company = 'Company, brand, or secret stealth project name?';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateStep2 = () => {
    if (form.services.length === 0) {
      setErrors({ services: 'Pick at least one weapon of choice above!' });
      return false;
    }
    setErrors({});
    return true;
  };

  const validateStep3 = () => {
    const nextErrors = {};
    if (form.buildItems.length === 0 && !form.crazyIdea.trim()) {
      nextErrors.buildItems = 'Pick at least one thing you want to build (or spill the chaos below).';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      setStep(3);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep3() || submitting) return;

    setSubmitting(true);
    submittedRef.current = true;
    const receiptId = Math.floor(100000 + Math.random() * 900000);
    const submission = { ...form, receiptId, submittedAt: new Date().toISOString() };

    fetch('/api/ghost-lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: sessionIdRef.current,
        step: 3,
        status: 'submitted',
        ...form,
      }),
      keepalive: true,
    }).catch(() => {});

    try {
      sessionStorage.removeItem('four46_lead_session_id');
      sessionStorage.setItem('four46_last_lead', JSON.stringify(submission));
      const existing = JSON.parse(localStorage.getItem('four46_leads_submissions') || '[]');
      existing.push(submission);
      localStorage.setItem('four46_leads_submissions', JSON.stringify(existing));
    } catch {
      // Ignore storage quota errors
    }

    try {
      const servicesText = form.services
        .map((s) => (s === 'graphics-video' ? 'Graphics & Video' : 'Web / App Dev & Automation'))
        .join(' + ');

      await fetch('https://formsubmit.co/ajax/info@four46.space', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          _subject: `New Lead: ${form.name} (${form.company}) — Four46 Studio`,
          _replyto: form.email,
          _template: 'table',
          _captcha: 'false',
          Name: form.name,
          Company: form.company,
          Phone: `${form.countryCode} ${form.phone}`,
          Email: form.email,
          Services: servicesText || 'Not specified',
          Building: form.buildItems.join(', ') || 'None selected',
          Brief: form.crazyIdea.trim() || 'N/A',
          Timeline: form.timeline || 'N/A',
          Budget: form.budget || 'N/A',
        }),
      });
    } catch {
      // Proceed to thank you page
    } finally {
      setSubmitting(false);
    }

    onNavigate('/thankyou');
  };

  const resetForm = () => {
    setForm({
      name: '',
      countryCode: '+91',
      phone: '',
      email: '',
      company: '',
      services: [],
      buildItems: [],
      crazyIdea: '',
      timeline: '',
      budget: '',
    });
    setErrors({});
    setStep(1);
  };

  const hasGraphics = form.services.includes('graphics-video');
  const hasTech = form.services.includes('web-app-automation');

  const availableBuilds = [
    ...(hasGraphics ? GRAPHICS_BUILDS : []),
    ...(hasTech ? TECH_BUILDS : []),
  ];

  const getStep3Headline = () => {
    if (hasGraphics && hasTech) {
      return 'DOUBLE TROUBLE. GRAPHICS + CODE = UNFAIR ADVANTAGE.';
    }
    if (hasGraphics) {
      return 'ALRIGHT, SPILL THE VISUAL TEA. WHAT ARE WE COOKING?';
    }
    return 'TIME TO BUILD SOMETHING DANGEROUS. WHAT’S THE MISSION?';
  };

  const getStep3Sub = () => {
    if (hasGraphics && hasTech) {
      return 'You picked both worlds. Tap everything you want us to craft & engineer.';
    }
    if (hasGraphics) {
      return 'No boring templates allowed. Tell us what kind of visual chaos you need.';
    }
    return 'Websites, apps, AI agents, automations — pick your targets below.';
  };

  return (
    <div ref={containerRef} className="leads-page">
      {/* Minimal Secret Top Bar */}
      <header className="leads-topbar">
        <a
          href="/"
          className="brand-logo-link"
          aria-label="Four46 Studio Home"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          dangerouslySetInnerHTML={{ __html: SVGS.brandLogo }}
        />
        <div className="leads-secret-pill">
          <span className="leads-pulse-dot" />
          PRIVATE INTAKE // DIRECT LINE
        </div>
      </header>

      <div className="leads-container">
        {/* Progress Header (Steps 1-3) */}
        {step < 4 && (
          <div className="leads-progress-wrap leads-animate-in">
            <div className="leads-progress-steps">
              {[
                { n: 1, label: '01 / WHO ARE YOU' },
                { n: 2, label: '02 / PICK YOUR WEAPON' },
                { n: 3, label: '03 / THE WILD BRIEF' },
              ].map((s) => (
                <button
                  key={s.n}
                  type="button"
                  disabled={s.n > step}
                  onClick={() => {
                    if (s.n < step) setStep(s.n);
                  }}
                  className={`leads-step-tab ${step === s.n ? 'is-active' : ''} ${step > s.n ? 'is-done' : ''}`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <div className="leads-progress-track">
              <div
                className="leads-progress-fill"
                style={{ width: `${(step / 3) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* STEP 1: Name, Contact with Country Code, Email, Company Name */}
        {step === 1 && (
          <section className="leads-card-stage">
            <div className="leads-header-block leads-animate-in">
              <div className="leads-kicker">STEP 01 — INTRODUCE YOURSELF</div>
              <h1 className="leads-h1">WHO’S STARTING THE FIRE?</h1>
              <p className="leads-sub">
                You found the secret door. Drop your details below so we know who we’re building with.
              </p>
            </div>

            <div className="leads-form-grid leads-animate-in">
              <div className="leads-field">
                <label className="leads-label" htmlFor="lead-name">YOUR NAME *</label>
                <input
                  id="lead-name"
                  type="text"
                  className={`leads-input ${errors.name ? 'has-error' : ''}`}
                  placeholder="e.g. Elon, Bruce Wayne, or your actual name"
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                />
                {errors.name && <span className="leads-error">{errors.name}</span>}
              </div>

              <div className="leads-field">
                <label className="leads-label" htmlFor="lead-company">COMPANY / BRAND NAME *</label>
                <input
                  id="lead-company"
                  type="text"
                  className={`leads-input ${errors.company ? 'has-error' : ''}`}
                  placeholder="e.g. Acme Labs / Stealth Startup"
                  value={form.company}
                  onChange={(e) => updateField('company', e.target.value)}
                />
                {errors.company && <span className="leads-error">{errors.company}</span>}
              </div>

              <div className="leads-field">
                <label className="leads-label" htmlFor="lead-phone">CONTACT NUMBER (WITH COUNTRY CODE) *</label>
                <div className={`leads-phone-group ${errors.phone ? 'has-error' : ''}`}>
                  <select
                    aria-label="Country code"
                    className="leads-country-select"
                    value={form.countryCode}
                    onChange={(e) => updateField('countryCode', e.target.value)}
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={`${c.name}-${c.code}`} value={c.code}>
                        {c.flag} {c.code} ({c.name})
                      </option>
                    ))}
                  </select>
                  <input
                    id="lead-phone"
                    type="tel"
                    className="leads-phone-input"
                    placeholder="98765 43210"
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                  />
                </div>
                {errors.phone && <span className="leads-error">{errors.phone}</span>}
              </div>

              <div className="leads-field">
                <label className="leads-label" htmlFor="lead-email">EMAIL ADDRESS *</label>
                <input
                  id="lead-email"
                  type="email"
                  className={`leads-input ${errors.email ? 'has-error' : ''}`}
                  placeholder="you@company.com"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                />
                {errors.email && <span className="leads-error">{errors.email}</span>}
              </div>
            </div>

            <div className="leads-actions leads-animate-in">
              <div className="leads-hint">No spam. Just straight-up creative &amp; dev firepower.</div>
              <MagneticButton variant="orange" onClick={handleNext}>
                Next: Choose Your Service →
              </MagneticButton>
            </div>
          </section>
        )}

        {/* STEP 2: Two Big Service Blocks */}
        {step === 2 && (
          <section className="leads-card-stage">
            <div className="leads-header-block leads-animate-in">
              <div className="leads-kicker">STEP 02 — PICK YOUR WEAPON</div>
              <h1 className="leads-h1">WHAT DO YOU NEED US TO DO?</h1>
              <p className="leads-sub">
                Choose one block — or select both if you want the full studio takeover.
              </p>
            </div>

            <div className="leads-service-grid leads-animate-in">
              {SERVICE_BLOCKS.map((block) => {
                const selected = form.services.includes(block.id);
                return (
                  <button
                    key={block.id}
                    type="button"
                    onClick={() => toggleService(block.id)}
                    className={`leads-service-block ${selected ? 'is-selected' : ''}`}
                  >
                    <div className="leads-service-top">
                      <span className="leads-service-num">{block.num}</span>
                      <span className="leads-service-badge">
                        {selected ? 'SELECTED ✓' : block.crazyTag}
                      </span>
                    </div>

                    <h2 className="leads-service-title">{block.title}</h2>
                    <p className="leads-service-tagline">{block.tagline}</p>

                    <ul className="leads-service-list">
                      {block.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </button>
                );
              })}
            </div>

            {errors.services && (
              <div className="leads-error leads-error-center leads-animate-in">{errors.services}</div>
            )}

            <div className="leads-actions leads-animate-in">
              <button type="button" className="leads-back-btn" onClick={() => setStep(1)}>
                ← Back
              </button>
              <MagneticButton variant="orange" onClick={handleNext}>
                Next: Tell Us What To Build →
              </MagneticButton>
            </div>
          </section>
        )}

        {/* STEP 3: Crazy Questions Based on Choice */}
        {step === 3 && (
          <form onSubmit={handleSubmit} className="leads-card-stage">
            <div className="leads-header-block leads-animate-in">
              <div className="leads-kicker">STEP 03 — NO BORING FORMS ALLOWED</div>
              <h1 className="leads-h1">{getStep3Headline()}</h1>
              <p className="leads-sub">{getStep3Sub()}</p>
            </div>

            {/* What exactly do you want to build chips */}
            <div className="leads-section-box leads-animate-in">
              <div className="leads-label">PICK EVERYTHING YOU WANT TO BUILD *</div>
              <div className="leads-chips-grid">
                {availableBuilds.map((item) => {
                  const active = form.buildItems.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleBuildItem(item)}
                      className={`leads-chip ${active ? 'is-active' : ''}`}
                    >
                      <span>{item}</span>
                      <span className="leads-chip-icon">{active ? '✓' : '+'}</span>
                    </button>
                  );
                })}
              </div>
              {errors.buildItems && <span className="leads-error">{errors.buildItems}</span>}
            </div>

            {/* Crazy text prompt */}
            <div className="leads-section-box leads-animate-in">
              <label className="leads-label" htmlFor="lead-idea">
                {hasTech && !hasGraphics
                  ? 'DESCRIBE THE BEAST YOU WANT US TO ENGINEER (OR DROP LINKS / INSPO):'
                  : 'DROP THE WILDEST VISION IN YOUR HEAD (VIBES, LINKS, CHAOS WELCOME):'}
              </label>
              <textarea
                id="lead-idea"
                rows={4}
                className="leads-textarea"
                placeholder="Be brutally honest. What are we making, who is it for, and why should people care?"
                value={form.crazyIdea}
                onChange={(e) => updateField('crazyIdea', e.target.value)}
              />
            </div>

            {/* Timeline & Budget */}
            <div className="leads-two-col leads-animate-in">
              <div className="leads-section-box">
                <div className="leads-label">HOW UNHINGED IS THE DEADLINE?</div>
                <div className="leads-pill-group">
                  {TIMELINES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => updateField('timeline', t)}
                      className={`leads-mini-pill ${form.timeline === t ? 'is-active' : ''}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="leads-section-box">
                <div className="leads-label">WHAT’S THE WAR CHEST LOOKING LIKE?</div>
                <div className="leads-pill-group">
                  {BUDGETS.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => updateField('budget', b)}
                      className={`leads-mini-pill ${form.budget === b ? 'is-active' : ''}`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="leads-actions leads-animate-in">
              <button type="button" className="leads-back-btn" onClick={() => setStep(2)}>
                ← Back
              </button>
              <button type="submit" className="leads-submit-btn" disabled={submitting}>
                {submitting ? 'SENDING BRIEF...' : 'LAUNCH THIS BRIEF →'}
              </button>
            </div>
          </form>
        )}

        {/* STEP 4: THANKS PAGE */}
        {step === 4 && (
          <section className="leads-thanks-stage">
            <div className="leads-thanks-badge leads-animate-in">BRIEF LOCKED IN ✓</div>
            <h1 className="leads-thanks-h1 leads-animate-in">
              BOOM, {form.name.split(' ')[0].toUpperCase()}.
              <br />
              WE WILL REACH OUT TO YOU!
            </h1>
            <p className="leads-thanks-sub leads-animate-in">
              Your brief is sitting right in front of <strong>Aman &amp; Abhishek</strong>.
              Expect a ping on <strong>{form.countryCode} {form.phone}</strong> or{' '}
              <strong>{form.email}</strong> within 24 hours.
            </p>

            <div className="leads-receipt-card leads-animate-in">
              <div className="leads-receipt-head">
                <span>OFFICIAL STUDIO RECEIPT</span>
                <span>#{Math.floor(100000 + Math.random() * 900000)}</span>
              </div>
              <div className="leads-receipt-row">
                <span className="leads-receipt-k">CLIENT</span>
                <span className="leads-receipt-v">{form.name} — {form.company}</span>
              </div>
              <div className="leads-receipt-row">
                <span className="leads-receipt-k">CONTACT</span>
                <span className="leads-receipt-v">{form.countryCode} {form.phone} · {form.email}</span>
              </div>
              <div className="leads-receipt-row">
                <span className="leads-receipt-k">SERVICE BLOCKS</span>
                <span className="leads-receipt-v">
                  {form.services
                    .map((s) => (s === 'graphics-video' ? 'Graphics & Video' : 'Web/App Dev & Automation'))
                    .join(' + ')}
                </span>
              </div>
              {form.buildItems.length > 0 && (
                <div className="leads-receipt-row">
                  <span className="leads-receipt-k">BUILDING</span>
                  <span className="leads-receipt-v">{form.buildItems.join(', ')}</span>
                </div>
              )}
              {(form.timeline || form.budget) && (
                <div className="leads-receipt-row">
                  <span className="leads-receipt-k">TIMELINE / BUDGET</span>
                  <span className="leads-receipt-v">
                    {[form.timeline, form.budget].filter(Boolean).join(' · ')}
                  </span>
                </div>
              )}
            </div>

            <div className="leads-thanks-actions leads-animate-in">
              <MagneticButton variant="dark" onClick={() => onNavigate('/work')}>
                Explore Our Work
              </MagneticButton>
              <button type="button" className="leads-back-btn" onClick={resetForm}>
                Submit Another Brief
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
