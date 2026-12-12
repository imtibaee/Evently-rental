import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Evently — Event Consultant Management & Rental System",
  description: "A shared platform for event rental customers, suppliers and administrators.",
  icons: {
    icon: "/icon.png"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
