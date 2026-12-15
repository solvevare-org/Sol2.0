import type { Metadata } from "next";
import "./globals.css";
import { IBM_Plex_Sans } from "next/font/google";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { ChatBar } from "@/components/ChatBar";

const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-ibm-plex",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://solvevare.com"),
  title: {
    default: "Solvevare",
    template: "%s | Solvevare",
  },
  description: "Solvevare services for GoHighLevel, AI agents, marketing, software, go-to-market, and cloud.",
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${ibmPlexSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "Solvevare LLC",
              url: "https://solvevare.com/",
              telephone: "(661) 548-4013",
              email: "info@solvevare.com",
              address: {
                "@type": "PostalAddress",
                addressRegion: "WY",
                addressCountry: "US",
              },
            }),
          }}
        />
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <ChatBar />
      </body>
    </html>
  );
}
