import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Verlet — Precision 3D Math & Physics Studio",
  description:
    "Deterministic 3D math and physics concept studio with typed Scene DSL, GSAP camera rig, and real-time Break It parameter controls.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="h-full overflow-hidden bg-[#09090B] text-zinc-100 font-sans selection:bg-sky-500/30 selection:text-sky-100">
        {children}
      </body>
    </html>
  );
}
