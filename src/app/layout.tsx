import type { Metadata } from "next";
import "./globals.css";
import { IBM_Plex_Sans } from "next/font/google";
import Script from "next/script";
import { HOME_INTRO_SEEN_KEY } from "@/lib/home-intro";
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
    <html lang="en" className={`${ibmPlexSans.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <Script id="home-intro-visit-check" strategy="beforeInteractive">
          {`try {
            if (window.localStorage.getItem(${JSON.stringify(HOME_INTRO_SEEN_KEY)}) === "true") {
              document.documentElement.dataset.homeIntroSeen = "true";
            }
          } catch (error) {
            console.warn("Could not check the saved homepage intro state.", error);
          }`}
        </Script>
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
