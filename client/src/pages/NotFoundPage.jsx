import { Link } from "react-router-dom";

function NotFoundPage() {
  return (
    <div className="min-h-screen bg-cream p-8">
      <h1 className="text-3xl font-bold text-primary">Page not found</h1>
      <p className="mt-2 text-secondary-text">
        The page you are looking for does not exist.
      </p>
      <Link to="/" className="mt-6 inline-block text-primary underline">
        Back to home
      </Link>
    </div>
  );
}

export default NotFoundPage;