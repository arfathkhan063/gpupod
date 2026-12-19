import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { GeistPixelSquare } from "geist/font/pixel";
import { GeistSerif } from "geist/font/serif";
import "./globals.css";

export const metadata: Metadata = {
  title: "GPUPod: rent the AI product, not the server",
  description:
    "A ready chat model, image studio or transcription service on a GPU that is yours alone, for as long as you need it, with unlimited use while it runs.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const fonts = [GeistSans, GeistMono, GeistPixelSquare, GeistSerif].map((f) => f.variable).join(" ");
  return (
    <html lang="en" className={fonts} suppressHydrationWarning>
      <head>
        {/* Hide the hero until the 3D GPU has rendered its first frame, so both arrive together.
            Without JS the class is never set and the page shows as is; 4 s is a safety net. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "document.documentElement.classList.add('js');setTimeout(function(){document.documentElement.classList.add('ready')},4000)",
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
