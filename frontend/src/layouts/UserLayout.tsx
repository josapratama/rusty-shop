import { Outlet } from "react-router-dom";
import AnnouncementBar from "../components/user/AnnouncementBar";
import Navbar from "../components/user/Navbar";
import Footer from "../components/user/Footer";
import WhatsAppButton from "../components/ui/WhatsAppButton";
import ScrollToTopButton from "../components/ui/ScrollToTopButton";
import AiAssistantWidget from "../components/ui/AiAssistantWidget";

export default function UserLayout() {
  return (
    <div className="min-h-screen flex flex-col">
      <AnnouncementBar />
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <AiAssistantWidget />
      <WhatsAppButton />
      <ScrollToTopButton />
    </div>
  );
}
