import type { Metadata, Viewport } from "next";
import { DM_Sans, Unbounded } from "next/font/google";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";

const display = Unbounded({ variable: "--font-unbounded", subsets: ["latin"], weight: ["700", "900"] });
const text = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"], weight: ["400", "500", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: { default: "PRSNT · More than a present", template: "%s · PRSNT" },
  description: "Create your wishlist, share it with the people you love and make bigger wishes possible together.",
  openGraph: { siteName: "PRSNT", type: "website" },
};

export const viewport: Viewport = {
  themeColor: "#FFF4E2",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col overflow-x-clip">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
