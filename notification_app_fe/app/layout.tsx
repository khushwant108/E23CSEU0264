import type { Metadata } from "next";
import { Inter } from "next/font/google";
import ThemeRegistry from "../components/ThemeRegistry";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["300", "400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Campus Notify — Student Notification Dashboard",
  description:
    "Stay on top of placements, results, and campus events. Your personalised notification hub.",
  keywords: ["campus notifications", "placement alerts", "student portal"],
  authors: [{ name: "Campus Notify" }],
  openGraph: {
    title: "Campus Notify",
    description: "Stay on top of placements, results, and campus events.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={inter.variable}>
        <ThemeRegistry>{children}</ThemeRegistry>
      </body>
    </html>
  );
}
