import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import DeveloperPopup from "@/components/DeveloperPopup";
import LoginModal from "@/components/LoginModal";
import { AuthProvider } from "@/context/AuthContext";
import { MonthProvider } from "@/context/MonthContext";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata = {
  title: "Bachelor Flat - Meal Management System",
  description:
    "Complete meal count, expense tracking, and flat management system for bachelor flats with Super Admin & Manager controls.",
  keywords: "bachelor flat, meal management, expense tracker, meal count, manager",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="emerald">
      <head>
        <link
          rel="icon"
          href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🍛</text></svg>"
        />
      </head>
      <body
        className={`${jakarta.variable} font-sans min-h-screen flex flex-col antialiased selection:bg-emerald-500 selection:text-white`}
      >
        <AuthProvider>
          <MonthProvider>
            <Navbar />
            <main className="flex-1 pb-12">{children}</main>
            <Footer />
            <DeveloperPopup />
            <LoginModal />
          </MonthProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
