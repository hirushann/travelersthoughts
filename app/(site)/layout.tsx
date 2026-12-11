import { Analytics, TravelpayoutsScript } from "@/components/deferred-scripts";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Snowfall } from "@/components/snowfall";
import { WebMcpTools } from "@/components/webmcp-tools";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-ink px-4 py-2 text-paper focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <WebMcpTools />
      {/* Public pages only, so admin visits aren't counted. Set the ID only on the live domain. */}
      {process.env.NEXT_PUBLIC_GA_ID && <Analytics id={process.env.NEXT_PUBLIC_GA_ID} />}
      <TravelpayoutsScript />
      <Snowfall />
    </>
  );
}
