import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import NavBar from "./Components/shared/NavBar";
import { SocketProvider } from "@/app/Components/shared/SocketContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Scoute Team",
  description: "Created by the Scoute Team",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <SocketProvider>
          <NavBar />
          <main className="pt-16">
            {children}
          </main>
        </SocketProvider>
      </body>
    </html>
  );
}