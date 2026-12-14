import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/programs', label: 'Programs' },
  { href: '/contact', label: 'Contact' },
];

export default function SiteHeader() {
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <header className="site-header">
      <Link to="/" className="logo-link">
        <img
          src="/logo.png"
          alt="Bharatiya Trustful Sansthan"
          className="logo"
        />
      </Link>

      <button
        type="button"
        className="nav-toggle"
        aria-expanded={menuOpen}
        aria-label="Toggle navigation menu"
        onClick={() => setMenuOpen((prev) => !prev)}
      >
        {menuOpen ? 'Close' : 'Menu'}
      </button>

      <nav className={`site-nav ${menuOpen ? 'open' : ''}`}>
        {NAV_LINKS.map((item) => (
          <Link
            key={item.href}
            to={item.href}
            aria-current={pathname === item.href ? 'page' : undefined}
          >
            {item.label}
          </Link>
        ))}

        <Link className="btn" to="/get-involved">
          Donate Now →
        </Link>
      </nav>
    </header>
  );
}
