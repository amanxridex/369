import React, { useCallback, useEffect, useMemo, useState } from 'react';

export function AdminPage() {
  const [authState, setAuthState] = useState('checking'); // 'checking' | 'locked' | 'unlocked'
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [unlocking, setUnlocking] = useState(false);

  const [tab, setTab] = useState('visitors'); // 'visitors' | 'leads'
  const [visitors, setVisitors] = useState([]);
  const [visitorStats, setVisitorStats] = useState({ total: 0, unique_ips: 0, last_24h: 0 });
  const [ghostLeads, setGhostLeads] = useState([]);
  const [leadStats, setLeadStats] = useState({ total: 0, ghosts: 0, submitted: 0 });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('All');
  const [leadFilter, setLeadFilter] = useState('All'); // 'All' | 'ghost' | 'submitted'
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(false);

  const loadData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const [visRes, leadsRes] = await Promise.all([
        fetch('/api/visitors', { cache: 'no-store' }),
        fetch('/api/ghost-lead', { cache: 'no-store' }),
      ]);

      if (visRes.status === 401 || leadsRes.status === 401) {
        setAuthState('locked');
        setLoading(false);
        setRefreshing(false);
        return;
      }

      const [visData, leadsData] = await Promise.all([visRes.json(), leadsRes.json()]);
      if (!visRes.ok || !visData.ok) {
        throw new Error(visData.error || 'Unable to load visitors');
      }

      setAuthState('unlocked');
      setVisitors(visData.visitors || []);
      setVisitorStats(visData.stats || { total: 0, unique_ips: 0, last_24h: 0 });
      if (leadsRes.ok && leadsData.ok) {
        setGhostLeads(leadsData.leads || []);
        setLeadStats(leadsData.stats || { total: 0, ghosts: 0, submitted: 0 });
      }
      setError('');
    } catch (err) {
      setError(err.message || 'Connection error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Four46 Admin';
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    setIsStandalone(standalone);

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    loadData(false);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, [loadData]);

  useEffect(() => {
    if (authState !== 'unlocked') return undefined;
    const timer = setInterval(() => loadData(false), 30000);
    return () => clearInterval(timer);
  }, [authState, loadData]);

  const handleUnlock = async (e) => {
    e.preventDefault();
    if (!password.trim() || unlocking) return;
    setUnlocking(true);
    setAuthError('');

    try {
      const res = await fetch('/api/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setAuthError(data.error || 'Incorrect password');
        setUnlocking(false);
        return;
      }
      setPassword('');
      setLoading(true);
      setAuthState('unlocked');
      await loadData(false);
    } catch {
      setAuthError('Unable to verify password');
    } finally {
      setUnlocking(false);
    }
  };

  const handleLock = async () => {
    await fetch('/api/admin-login', { method: 'DELETE' }).catch(() => {});
    setVisitors([]);
    setGhostLeads([]);
    setAuthState('locked');
  };

  const handleInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const countries = useMemo(() => {
    const set = new Set();
    visitors.forEach((v) => {
      if (v.country && v.country !== 'Unknown') set.add(v.country);
    });
    return ['All', ...Array.from(set).slice(0, 8)];
  }, [visitors]);

  const filteredVisitors = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visitors.filter((v) => {
      if (countryFilter !== 'All' && v.country !== countryFilter) return false;
      if (!q) return true;
      return [v.ip, v.country, v.city, v.region, v.isp, v.connection_type, v.path, v.device]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q));
    });
  }, [visitors, query, countryFilter]);

  const filteredLeads = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ghostLeads.filter((l) => {
      if (leadFilter !== 'All' && l.status !== leadFilter) return false;
      if (!q) return true;
      return [
        l.name,
        l.company,
        l.phone,
        l.email,
        l.services,
        l.build_items,
        l.crazy_idea,
        l.ip,
        l.country,
      ]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q));
    });
  }, [ghostLeads, query, leadFilter]);

  if (authState === 'checking') {
    return (
      <div className="admin-shell admin-lock-shell">
        <div className="admin-lock-card">
          <div className="admin-eyebrow">FOUR46</div>
          <h1 className="admin-lock-title">Admin</h1>
          <p className="admin-lock-sub">Checking access</p>
        </div>
      </div>
    );
  }

  if (authState === 'locked') {
    return (
      <div className="admin-shell admin-lock-shell">
        <form className="admin-lock-card" onSubmit={handleUnlock}>
          <div className="admin-eyebrow">FOUR46</div>
          <h1 className="admin-lock-title">Admin</h1>
          <p className="admin-lock-sub">Enter your password to view live traffic.</p>

          <input
            type="password"
            className="admin-lock-input"
            placeholder="Password"
            autoComplete="current-password"
            autoFocus
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (authError) setAuthError('');
            }}
          />

          {authError && <div className="admin-lock-error">{authError}</div>}

          <button type="submit" className="admin-lock-btn" disabled={unlocking}>
            {unlocking ? 'Unlocking' : 'Unlock'}
          </button>

          {!isStandalone && installPrompt && (
            <button type="button" className="admin-lock-install" onClick={handleInstall}>
              Install App
            </button>
          )}
        </form>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div className="admin-header-inner">
          <div>
            <div className="admin-eyebrow">FOUR46</div>
            <h1 className="admin-title">{tab === 'visitors' ? 'Visitors' : 'Leads'}</h1>
          </div>
          <div className="admin-header-actions">
            {!isStandalone && installPrompt && (
              <button type="button" className="admin-btn admin-btn-primary" onClick={handleInstall}>
                Install App
              </button>
            )}
            <button
              type="button"
              className="admin-btn"
              onClick={() => loadData(true)}
              disabled={refreshing}
            >
              {refreshing ? 'Updating' : 'Refresh'}
            </button>
            <button type="button" className="admin-btn" onClick={handleLock}>
              Lock
            </button>
          </div>
        </div>
      </header>

      <main className="admin-main">
        <div className="admin-segmented">
          <button
            type="button"
            className={`admin-seg-btn ${tab === 'visitors' ? 'is-active' : ''}`}
            onClick={() => {
              setTab('visitors');
              setQuery('');
            }}
          >
            Visitors
          </button>
          <button
            type="button"
            className={`admin-seg-btn ${tab === 'leads' ? 'is-active' : ''}`}
            onClick={() => {
              setTab('leads');
              setQuery('');
            }}
          >
            Ghost &amp; Leads ({leadStats.total})
          </button>
        </div>

        {tab === 'visitors' ? (
          <>
            <section className="admin-stats">
              <div className="admin-stat-card">
                <div className="admin-stat-label">Total Visits</div>
                <div className="admin-stat-value">{visitorStats.total}</div>
              </div>
              <div className="admin-stat-card">
                <div className="admin-stat-label">Unique IPs</div>
                <div className="admin-stat-value">{visitorStats.unique_ips}</div>
              </div>
              <div className="admin-stat-card">
                <div className="admin-stat-label">Last 24h</div>
                <div className="admin-stat-value">{visitorStats.last_24h}</div>
              </div>
            </section>

            <section className="admin-controls">
              <input
                type="search"
                className="admin-search"
                placeholder="Search IP, country, ISP, path"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {countries.length > 1 && (
                <div className="admin-filter-row">
                  {countries.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`admin-filter-pill ${countryFilter === c ? 'is-active' : ''}`}
                      onClick={() => setCountryFilter(c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </section>

            {error && <div className="admin-empty">{error}</div>}

            {loading ? (
              <div className="admin-empty">Loading visitor stream</div>
            ) : filteredVisitors.length === 0 ? (
              <div className="admin-empty">No visitors recorded yet</div>
            ) : (
              <section className="admin-list">
                {filteredVisitors.map((v) => {
                  const location = [v.city !== 'Unknown' ? v.city : null, v.region || null, v.country]
                    .filter(Boolean)
                    .join(', ');

                  return (
                    <article key={v.id} className="admin-item">
                      <div className="admin-item-top">
                        <span className="admin-ip">{v.ip}</span>
                        <span className="admin-time">{v.ist_time}</span>
                      </div>

                      <div className="admin-item-mid">
                        <span className="admin-location">{location || 'Unknown Location'}</span>
                        <span className="admin-path">{v.path || '/'}</span>
                      </div>

                      <div className="admin-item-meta">
                        <div className="admin-meta-block">
                          <span className="admin-meta-k">Network</span>
                          <span className="admin-meta-v">{v.isp || 'Unknown ISP'}</span>
                        </div>
                        <div className="admin-meta-block">
                          <span className="admin-meta-k">Connection</span>
                          <span className="admin-meta-v">{v.connection_type || 'Unknown'}</span>
                        </div>
                        <div className="admin-meta-block">
                          <span className="admin-meta-k">Device</span>
                          <span className="admin-meta-v">{v.device || 'Other'}</span>
                        </div>
                        <div className="admin-meta-block">
                          <span className="admin-meta-k">Source</span>
                          <span className="admin-meta-v">{v.referrer || 'Direct'}</span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>
            )}
          </>
        ) : (
          <>
            <section className="admin-stats">
              <div className="admin-stat-card">
                <div className="admin-stat-label">Total Captured</div>
                <div className="admin-stat-value">{leadStats.total}</div>
              </div>
              <div className="admin-stat-card">
                <div className="admin-stat-label">Ghost / Partial</div>
                <div className="admin-stat-value">{leadStats.ghosts}</div>
              </div>
              <div className="admin-stat-card">
                <div className="admin-stat-label">Submitted</div>
                <div className="admin-stat-value">{leadStats.submitted}</div>
              </div>
            </section>

            <section className="admin-controls">
              <input
                type="search"
                className="admin-search"
                placeholder="Search name, phone, email, company"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <div className="admin-filter-row">
                {[
                  { id: 'All', label: 'All' },
                  { id: 'ghost', label: 'Ghost' },
                  { id: 'submitted', label: 'Submitted' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`admin-filter-pill ${leadFilter === f.id ? 'is-active' : ''}`}
                    onClick={() => setLeadFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </section>

            {loading ? (
              <div className="admin-empty">Loading leads</div>
            ) : filteredLeads.length === 0 ? (
              <div className="admin-empty">No leads captured yet</div>
            ) : (
              <section className="admin-list">
                {filteredLeads.map((l) => {
                  const fullPhone = l.phone ? `${l.country_code || ''} ${l.phone}`.trim() : 'No phone';
                  const location = [l.city !== 'Unknown' ? l.city : null, l.country !== 'Unknown' ? l.country : null]
                    .filter(Boolean)
                    .join(', ');

                  return (
                    <article key={l.id} className="admin-item">
                      <div className="admin-item-top">
                        <span className="admin-ip">
                          {l.name || 'Unnamed Visitor'}
                          {l.company ? ` — ${l.company}` : ''}
                        </span>
                        <span className={`admin-status-tag ${l.status === 'submitted' ? 'is-submitted' : ''}`}>
                          {l.status === 'submitted' ? 'Submitted' : `Ghost · Step ${l.step || 1}`}
                        </span>
                      </div>

                      <div className="admin-item-mid">
                        <span className="admin-location">
                          {fullPhone}
                          {l.email ? ` · ${l.email}` : ''}
                        </span>
                        <span className="admin-time">{l.ist_time}</span>
                      </div>

                      {(l.services || l.build_items || l.crazy_idea || l.timeline || l.budget || l.ip) && (
                        <div className="admin-item-meta">
                          {l.services && (
                            <div className="admin-meta-block">
                              <span className="admin-meta-k">Services</span>
                              <span className="admin-meta-v">{l.services}</span>
                            </div>
                          )}
                          {l.build_items && (
                            <div className="admin-meta-block">
                              <span className="admin-meta-k">Building</span>
                              <span className="admin-meta-v">{l.build_items}</span>
                            </div>
                          )}
                          {(l.timeline || l.budget) && (
                            <div className="admin-meta-block">
                              <span className="admin-meta-k">Timeline / Budget</span>
                              <span className="admin-meta-v">
                                {[l.timeline, l.budget].filter(Boolean).join(' · ')}
                              </span>
                            </div>
                          )}
                          <div className="admin-meta-block">
                            <span className="admin-meta-k">IP / Location</span>
                            <span className="admin-meta-v">
                              {[l.ip, location].filter(Boolean).join(' · ')}
                            </span>
                          </div>
                          {l.crazy_idea && (
                            <div className="admin-meta-block admin-meta-full">
                              <span className="admin-meta-k">Brief</span>
                              <span className="admin-meta-v admin-meta-wrap">{l.crazy_idea}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
