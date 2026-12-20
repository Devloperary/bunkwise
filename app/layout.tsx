import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist } from "next/font/google";
import { NavbarUnderline } from "@/components/navbar-underline";
import "./globals.css";
import { ReminderWatcher } from "@/components/reminder-watcher";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  title: "BunkWise — smart attendance calculator",
  description: "Upload your academic calendar and timetable. Know exactly how many classes you can skip.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${display.variable}`}>
      <body className="min-h-dvh bg-neutral-950 text-neutral-100 antialiased">
        <NavbarUnderline />
        <ReminderWatcher />
        {children}
      </body>
    </html>
  );
}