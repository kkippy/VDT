import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import AppShell from "@/components/AppShell";
import Home from "@/pages/Home";
import CreateAvatar from "@/pages/CreateAvatar";
import TryOn from "@/pages/TryOn";
import Profile from "@/pages/Profile";
import Gallery from "@/pages/Gallery";
import Settings from "@/pages/Settings";

export default function App() {
  return (
    <Router>
      <AppShell>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/create-avatar" element={<CreateAvatar />} />
          <Route path="/try-on" element={<TryOn />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </Router>
  );
}
