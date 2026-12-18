import { Link, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth.js";

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="bg-white shadow-sm">
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3"
      >
        <Link to={user ? "/dashboard" : "/"} className="text-xl font-bold text-primary">
          EventSnap
        </Link>
        <div className="flex items-center gap-3 text-sm">
          {user ? (
            <>
              <Link to="/dashboard" className="text-primary hover:text-secondary">Dashboard</Link>
              <Link to="/events/new" className="rounded-lg bg-primary px-3 py-1.5 text-white hover:bg-secondary">
                Create event
              </Link>
              <button onClick={handleLogout} className="text-primary underline hover:text-secondary">
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-primary hover:text-secondary">Log in</Link>
              <Link to="/register" className="rounded-lg bg-primary px-3 py-1.5 text-white hover:bg-secondary">
                Register
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;