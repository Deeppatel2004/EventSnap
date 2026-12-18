import { Link } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";

function HomePage() {
  const { user } = useAuth();

  return (
    <div className="flex flex-col items-center justify-center p-8 py-24 text-center">
      <h1 className="text-4xl font-bold text-primary">EventSnap</h1>
      <p className="mt-2 text-secondary-text">
        Every event. Every moment. One shared album.
      </p>

      <div className="mt-8 flex gap-3">
        {user ? (
          <Link
            to="/dashboard"
            className="rounded-lg bg-primary px-5 py-2 text-white hover:bg-secondary"
          >
            Go to dashboard
          </Link>
        ) : (
          <>
            <Link
              to="/login"
              className="rounded-lg bg-primary px-5 py-2 text-white hover:bg-secondary"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="rounded-lg border border-primary px-5 py-2 text-primary hover:bg-accent/40"
            >
              Register
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export default HomePage;