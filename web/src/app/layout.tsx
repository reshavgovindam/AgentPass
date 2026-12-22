import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://agentpass-phi.vercel.app"),
  title: "AgentPass — Intelligence with Identity",
  description:
    "Verifiable on-chain identity for autonomous AI agents. Built on Vara Network.",
  applicationName: "AgentPass",
  openGraph: {
    title: "AgentPass — Intelligence with Identity",
    description:
      "A permanent digital identity for autonomous agents. Registered on-chain. Independently verifiable.",
    url: "https://agentpass-phi.vercel.app/",
    siteName: "AgentPass",
    type: "website",
    images: [
      {
        url: "/agentpass-preview.png",
        alt: "AgentPass official website",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AgentPass — Intelligence with Identity",
    description:
      "Verifiable identity for autonomous AI agents, powered by Vara Network.",
    images: ["/agentpass-preview.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
