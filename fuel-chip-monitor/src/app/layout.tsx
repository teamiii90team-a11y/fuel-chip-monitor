import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "FUEL CHIP MONITOR",
  description: "منصة رقابية لمتابعة شرائح الوقود واستبدالاتها",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}