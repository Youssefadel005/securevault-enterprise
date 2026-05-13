import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/', label: 'Dashboard' },
  { to: '/documents', label: 'Documents' },
  { to: '/verify', label: 'Verify' },
  { to: '/manager', label: 'Manager', roles: ['manager', 'admin'] },
  { to: '/admin', label: 'Admin', roles: ['admin'] },
];

export default function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (location.pathname === '/login' || location.pathname === '/register') return null;

  return (
    <header className="nav">
      <Link to="/" className="brand">
        <div className="brand-mark">SV</div>
        <div className="brand-text">
          <span>SecureVault Enterprise</span>
          <span>Secure document operations</span>
        </div>
      </Link>

      <nav className="nav-links">
        {navItems
          .filter((item) => !item.roles || item.roles.includes(user?.role))
          .map((item) => (
            <Link key={item.to} to={item.to}>
              {item.label}
            </Link>
          ))}
      </nav>

      <div className="nav-right">
        <span className="user-chip">
          <span className="user-dot" />
          {user?.fullName || user?.email || 'Guest'}
        </span>
        {user ? (
          <button onClick={handleLogout} className="ghost">Logout</button>
        ) : (
          <Link to="/login" className="button">Login</Link>
        )}
      </div>
    </header>
  );
}
