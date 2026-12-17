import { useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";

function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-cream p-8">
      <h1 className="text-3xl font-bold text-primary">Dashboard</h1>
      <p className="mt-2 text-secondary">Welcome, {user?.name}</p>
      <button
        onClick={handleLogout}
        className="mt-6 rounded-lg bg-primary px-5 py-2 text-white hover:bg-secondary"
      >
        Log out
      </button>
    </div>
  );
}

export default DashboardPage;