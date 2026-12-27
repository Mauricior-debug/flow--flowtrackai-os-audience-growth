import type { Metadata } from "next";
import localFont from "next/font/local";
import { Header, Footer } from "@/components/navigation";
import { LibraryProvider } from "@/components/library";
import "./globals.css";

const display = localFont({
  src: "../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
  weight: "200 800", variable: "--display",
});
const italic = localFont({
  src: "../node_modules/@fontsource-variable/newsreader/files/newsreader-latin-standard-italic.woff2",
  weight: "200 800", style: "italic", variable: "--italic",
});
const text = localFont({
  src: "../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
  weight: "100 1000", variable: "--text",
});

export const metadata: Metadata = {
  title: { default: "LaunchPerks — Free AI tools & startup credits", template: "%s · LaunchPerks" },
  description: "Compare AI tools and startup cloud credits with pricing, usage limits, eligibility and official links. A founder directory by Flowtrackai OS.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${italic.variable} ${text.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <LibraryProvider>
          <Header />
          <main id="main">{children}</main>
          <Footer />
        </LibraryProvider>
      </body>
    </html>
  );
}
