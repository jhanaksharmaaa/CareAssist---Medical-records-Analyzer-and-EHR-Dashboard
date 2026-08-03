import { useState, useRef, useEffect } from 'react';
import { Bell, Camera, Menu, Search, ChevronRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Sidebar from './Sidebar.jsx';
import Button from './ui/Button.jsx';
import Avatar from './ui/Avatar.jsx';

export default function PageLayout({
  title,
  subtitle,
  stats = {},
  active,
  onNavigate,
  search,
  onAnalyze,
  showAnalyze = false,
  children,
}) {
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    const onClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) search?.setOpen?.(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [search]);

  const isPatient = user?.role === 'patient';

  return (
    <div className="app-shell">
      <Sidebar
        active={active}
        onNavigate={onNavigate}
        stats={stats}
        open={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
      />

      <main className="main">
        <div className="main-inner">
          <header className="topbar">
            <Button variant="ghost" size="icon" className="hamburger" onClick={() => setSidebarOpen(true)} aria-label="Open navigation">
              <Menu />
            </Button>
            <div>
              <h1>{title || 'Dashboard'}</h1>
              {subtitle && <div className="greet-sub">{subtitle}</div>}
            </div>

            {!isPatient && search && (
              <div className="topbar-search" ref={searchRef}>
                <Search size={16} aria-hidden="true" />
                <input
                  type="text"
                  placeholder={search.placeholder || 'Search patients…'}
                  aria-label="Search patients"
                  value={search.value}
                  onChange={(e) => { search.onChange?.(e.target.value); search.setOpen?.(true); }}
                  onFocus={() => search.setOpen?.(true)}
                />
                {search.open && search.results?.length > 0 && (
                  <div className="card" style={{ position: 'absolute', top: 52, right: 0, left: 0, zIndex: 50, padding: 8, borderRadius: 14, boxShadow: 'var(--shadow-xl)' }}>
                    {search.results.map((p) => (
                      <button
                        key={p._id}
                        className="nav-item"
                        style={{ width: '100%', background: 'none', border: 'none', textAlign: 'left' }}
                        onClick={() => { search.onSelect?.(p); search.setOpen?.(false); }}
                      >
                        <Avatar name={`${p.firstName} ${p.lastName}`} size={28} />
                        <span style={{ fontSize: 13.5 }}>{p.firstName} {p.lastName}</span>
                        <ChevronRight size={14} style={{ marginLeft: 'auto', color: 'var(--text-3)' }} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="topbar-actions">
              {!isPatient && (
                <Button
                  variant="secondary"
                  size="icon"
                  aria-label="View active alerts"
                  onClick={() => onNavigate?.({ id: 'alerts' })}
                  style={{ position: 'relative' }}
                >
                  <Bell size={18} />
                  {stats.activeAlerts > 0 && (
                    <span style={{ position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, background: 'var(--danger)', color: '#fff', fontSize: 10, fontWeight: 700, display: 'grid', placeItems: 'center', padding: '0 4px' }}>
                      {stats.activeAlerts}
                    </span>
                  )}
                </Button>
              )}
              <button
                className="btn btn-ghost"
                style={{ padding: 4, borderRadius: 999 }}
                onClick={() => onNavigate?.({ id: 'profile' })}
                aria-label="Your profile"
              >
                <Avatar name={user?.fullName || 'User'} size={38} />
              </button>
              {showAnalyze && (
                <Button variant="primary" onClick={onAnalyze} icon={Camera} className="hide-sm">
                  Analyze reading
                </Button>
              )}
            </div>
          </header>

          {children}

          <footer className="footnote">
            <ShieldCheck />
            CareAssist provides information and is not a substitute for professional medical advice, diagnosis, or treatment. Always consult a qualified healthcare provider.
          </footer>
        </div>
      </main>
    </div>
  );
}
