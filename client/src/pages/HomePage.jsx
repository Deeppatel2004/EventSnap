import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api.js";

function HomePage() {
  const [apiStatus, setApiStatus] = useState("Checking...");

  useEffect(() => {
    api
      .get("/health")
      .then((response) => setApiStatus(response.data.message))
      .catch(() => setApiStatus("Cannot reach the API"));
  }, []);

  return (
    <div className="min-h-screen bg-cream p-8">
      <h1 className="text-3xl font-bold text-primary">EventSnap</h1>
      <p className="mt-2 text-secondary">
        Every event. Every moment. One shared album.
      </p>
      <p className="mt-4 text-sm">
        API status: <span className="font-semibold">{apiStatus}</span>
      </p>
      <Link
        to="/does-not-exist"
        className="mt-6 inline-block rounded-lg bg-primary px-5 py-2 text-white hover:bg-secondary"
      >
        Test the 404 page
      </Link>
    </div>
  );
}

export default HomePage;