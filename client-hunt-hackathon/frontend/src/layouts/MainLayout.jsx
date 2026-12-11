import React from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import ToastBanner from "../components/ToastBanner";

export default function MainLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#FFF9F5] text-[#252124]">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <ToastBanner />
    </div>
  );
}
