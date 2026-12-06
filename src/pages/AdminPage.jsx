import React, { useCallback, useEffect, useMemo, useState } from 'react';

export function AdminPage() {
  const [authState, setAuthState] = useState('checking'); // 'checking' | 'locked' | 'unlocked'
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [unlocking, setUnlocking] = useState(false);

  const [visitors, setVisitors] = useState([]);
  const [stats, setStats] = useState({ total: 0, unique_ips: 0, last_24h: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('All');
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(false);

  const loadVisitors = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await fetch('/api/visitors', { cache: 'no-store' });
      if (res.status === 401) {
        setAuthState('locked');
        setLoading(false);
        setRefreshing(false);
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Unable to load visitors');
      }
      setAuthState('unlocked');
      setVisitors(data.visitors || []);
      setStats(data.stats || { total: 0, unique_ips: 0, last_24h: 0 });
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

    loadVisitors(false);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, [loadVisitors]);

  useEffect(() => {
    if (authState !== 'unlocked') return undefined;
    const timer = setInterval(() => loadVisitors(false), 30000);
    return () => clearInterval(timer);
  }, [authState, loadVisitors]);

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
      await loadVisitors(false);
    } catch {
      setAuthError('Unable to verify password');
    } finally {
      setUnlocking(false);
    }
  };

  const handleLock = async () => {
    await fetch('/api/admin-login', { method: 'DELETE' }).catch(() => {});
    setVisitors([]);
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visitors.filter((v) => {
      if (countryFilter !== 'All' && v.country !== countryFilter) return false;
      if (!q) return true;
      return [v.ip, v.country, v.city, v.region, v.isp, v.connection_type, v.path, v.device]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q));
    });
  }, [visitors, query, countryFilter]);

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
            <h1 className="admin-title">Visitors</h1>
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
              onClick={() => loadVisitors(true)}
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
        <section className="admin-stats">
          <div className="admin-stat-card">
            <div className="admin-stat-label">Total Visits</div>
            <div className="admin-stat-value">{stats.total}</div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-label">Unique IPs</div>
            <div className="admin-stat-value">{stats.unique_ips}</div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-label">Last 24h</div>
            <div className="admin-stat-value">{stats.last_24h}</div>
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
        ) : filtered.length === 0 ? (
          <div className="admin-empty">No visitors recorded yet</div>
        ) : (
          <section className="admin-list">
            {filtered.map((v) => {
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
      </main>
    </div>
  );
}
