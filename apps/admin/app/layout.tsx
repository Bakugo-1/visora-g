import type { ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { Manrope } from "next/font/google";
import "./globals.css";
import "./sign-in/sign-in.css";
import "./admin-dashboard.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });

export const metadata = {
  title: "Visora Admin",
  description: "Visora platform administration",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <ClerkProvider>
      <html lang="en" className={manrope.variable}>
        <body>
          <a className="admin-skip-link" href="#admin-main-content">
            Skip to admin content
          </a>
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
