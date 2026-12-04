import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { GlobalLoader } from "@/components/GlobalLoader";
import { StoreProvider } from "@/store/StoreProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://theinvitation.co.in";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: "theInvitation — Your invitation, now a website.",
  description:
    "Create mobile-first digital invitations for weddings, birthdays, housewarmings, and more. Share one link on WhatsApp with maps, photos, video, RSVP, and UPI gifts.",
  openGraph: {
    title: "theInvitation — Your invitation, now a website.",
    description:
      "One link your guests actually open — events, maps, photos, video, RSVP and UPI gifts.",
    type: "website",
    url: appUrl,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <StoreProvider>
          <GlobalLoader />
          {children}
        </StoreProvider>
      </body>
    </html>
  );
}
