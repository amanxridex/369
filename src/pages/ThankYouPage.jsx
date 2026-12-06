import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { SVGS } from '../data/svgs';
import { MagneticButton } from '../components/MagneticButton';

export function ThankYouPage({ onNavigate }) {
  const containerRef = useRef(null);
  const [lead] = useState(() => {
    try {
      const fromSession = sessionStorage.getItem('four46_last_lead');
      if (fromSession) return JSON.parse(fromSession);
      const all = JSON.parse(localStorage.getItem('four46_leads_submissions') || '[]');
      if (Array.isArray(all) && all.length > 0) return all[all.length - 1];
    } catch {
      // Ignore storage errors
    }
    return null;
  });

  useEffect(() => {
    document.title = 'Thank You — Four46 Studio';

    // Push conversion event for Google Tag Manager / Google Ads if present
    if (typeof window !== 'undefined') {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: 'lead_submitted', page_path: '/thankyou' });
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.leads-animate-in',
        { y: 28, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, stagger: 0.06, ease: 'power3.out', clearProps: 'transform' }
      );
    }, containerRef);

    return () => {
      document.title = 'Four46 Studio — Leading Global Branding, Web Design & Digital Agency';
      ctx.revert();
    };
  }, []);

  const firstName = lead?.name ? lead.name.split(' ')[0].toUpperCase() : 'FRIEND';
  const receiptId = lead?.receiptId || Math.floor(100000 + Math.random() * 900000);

  return (
    <div ref={containerRef} className="leads-page">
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
          PRIVATE INTAKE // CONFIRMED
        </div>
      </header>

      <div className="leads-container">
        <section className="leads-thanks-stage">
          <div className="leads-thanks-badge leads-animate-in">BRIEF LOCKED IN ✓</div>
          <h1 className="leads-thanks-h1 leads-animate-in">
            BOOM, {firstName}.
            <br />
            WE WILL REACH OUT TO YOU!
          </h1>

          {lead ? (
            <>
              <p className="leads-thanks-sub leads-animate-in">
                Your brief is sitting right in front of <strong>Aman &amp; Abhishek</strong>.
                Expect a ping on <strong>{lead.countryCode} {lead.phone}</strong> or{' '}
                <strong>{lead.email}</strong> within 24 hours.
              </p>

              <div className="leads-receipt-card leads-animate-in">
                <div className="leads-receipt-head">
                  <span>OFFICIAL STUDIO RECEIPT</span>
                  <span>#{receiptId}</span>
                </div>
                <div className="leads-receipt-row">
                  <span className="leads-receipt-k">CLIENT</span>
                  <span className="leads-receipt-v">{lead.name} — {lead.company}</span>
                </div>
                <div className="leads-receipt-row">
                  <span className="leads-receipt-k">CONTACT</span>
                  <span className="leads-receipt-v">{lead.countryCode} {lead.phone} · {lead.email}</span>
                </div>
                {Array.isArray(lead.services) && lead.services.length > 0 && (
                  <div className="leads-receipt-row">
                    <span className="leads-receipt-k">SERVICE BLOCKS</span>
                    <span className="leads-receipt-v">
                      {lead.services
                        .map((s) => (s === 'graphics-video' ? 'Graphics & Video' : 'Web/App Dev & Automation'))
                        .join(' + ')}
                    </span>
                  </div>
                )}
                {Array.isArray(lead.buildItems) && lead.buildItems.length > 0 && (
                  <div className="leads-receipt-row">
                    <span className="leads-receipt-k">BUILDING</span>
                    <span className="leads-receipt-v">{lead.buildItems.join(', ')}</span>
                  </div>
                )}
                {(lead.timeline || lead.budget) && (
                  <div className="leads-receipt-row">
                    <span className="leads-receipt-k">TIMELINE / BUDGET</span>
                    <span className="leads-receipt-v">
                      {[lead.timeline, lead.budget].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                )}
              </div>
            </>
          ) : (
            <p className="leads-thanks-sub leads-animate-in">
              Your brief is with <strong>Aman &amp; Abhishek</strong>. We’ll get back to you within 24 hours.
            </p>
          )}

          <div className="leads-thanks-actions leads-animate-in">
            <MagneticButton variant="dark" onClick={() => onNavigate('/work')}>
              Explore Our Work
            </MagneticButton>
            <button
              type="button"
              className="leads-back-btn"
              onClick={() => onNavigate('/leads')}
            >
              Submit Another Brief
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
