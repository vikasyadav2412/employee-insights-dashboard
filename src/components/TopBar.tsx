import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function TopBar() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="text-lg font-semibold text-brand-700">Employee Insights</div>
        <nav className="flex items-center gap-2 text-sm text-slate-600">
          <Link className="rounded px-2 py-1 hover:bg-slate-100" to="/list">
            List
          </Link>
          <Link className="rounded px-2 py-1 hover:bg-slate-100" to="/analytics">
            Analytics
          </Link>
        </nav>
      </div>
      <div className="flex items-center gap-3 text-sm text-slate-600">
        <span className="hidden sm:inline">Signed in as <strong>{user}</strong></span>
        <button
          type="button"
          onClick={handleLogout}
          className="rounded bg-brand-500 px-3 py-1 text-white hover:bg-brand-700"
        >
          Logout
        </button>
      </div>
    </header>
  );
}
