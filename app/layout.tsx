import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import { ThemeProvider } from "@/components/site/theme";
import { SearchModal } from "@/components/site/search-modal";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} – Free Online Tools That Run in Your Browser`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Merge PDFs, resize images, format JSON and calculate loan payments with free online tools. Browse ToolNest by task or category.",
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, type: "website" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2105880561029485"
          crossOrigin="anonymous"
        />
      </head>
      <body className="flex min-h-full flex-col bg-white font-sans text-zinc-900 selection:bg-blue-500 selection:text-white dark:bg-zinc-950 dark:text-zinc-50">
        <ThemeProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <SearchModal />
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
