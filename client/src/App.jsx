import { Routes, Route } from "react-router-dom";
import HomePage from "./pages/HomePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import CreateEventPage from "./pages/CreateEventPage.jsx";
import EventDetailsPage from "./pages/EventDetailsPage.jsx";
import EditEventPage from "./pages/EditEventPage.jsx";
import InvitationPage from "./pages/InvitationPage.jsx";

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/invite/:token" element={<InvitationPage />} />
      <Route path="/register" element={<RegisterPage />} />

<Route element={<ProtectedRoute />}>
  <Route path="/dashboard" element={<DashboardPage />} />
  <Route path="/events/new" element={<CreateEventPage />} />
  <Route path="/events/:eventId" element={<EventDetailsPage />} />
  <Route path="/events/:eventId/edit" element={<EditEventPage />} />
</Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;