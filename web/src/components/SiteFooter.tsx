import { ArrowRight, Download, Sparkles } from "lucide-react";
import extensionIconUrl from "../../../assets/icon.png?url";
import { SITE_URLS, type SiteLocaleCopy } from "../data/siteCopy";
import { SectionShell } from "./SectionShell";

interface SiteFooterProps {
  cta: SiteLocaleCopy["cta"];
  footer: SiteLocaleCopy["footer"];
}

/** Bottom install CTA banner followed by a structured 3-column open-source footer. */
export function SiteFooter({ cta, footer }: SiteFooterProps) {
  return (
    <>
      <CtaBannerSection cta={cta} />
      <FooterDirectory footer={footer} />
    </>
  );
}

/** High-contrast final CTA encouraging browser extension installation. */
function CtaBannerSection({ cta }: { cta: SiteLocaleCopy["cta"] }) {
  return (
    <SectionShell tone="dark" maxWidth="4xl">
      <div className="text-center">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-extrabold text-blue-200">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{cta.badge}</span>
        </p>
        <h2 className="mt-5 text-3xl font-black tracking-tight sm:text-5xl">
          {cta.title}
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-base leading-7 text-slate-300">
          {cta.desc}
        </p>
        <CtaButtonGroup cta={cta} />
      </div>
    </SectionShell>
  );
}

/** Chrome and Firefox install CTA button pair. */
function CtaButtonGroup({ cta }: { cta: SiteLocaleCopy["cta"] }) {
  return (
    <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
      <a
        href={SITE_URLS.chrome}
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white px-5 text-sm font-black text-slate-950 transition hover:bg-blue-50"
      >
        <span>{cta.installChrome}</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </a>
      <a
        href={SITE_URLS.firefox}
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-5 text-sm font-black text-white transition hover:bg-white/20"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        <span>{cta.installFirefox}</span>
      </a>
    </div>
  );
}

/** Footer link directory with brand summary and 3 navigation columns. */
function FooterDirectory({ footer }: { footer: SiteLocaleCopy["footer"] }) {
  return (
    <footer className="border-t border-white/10 bg-[#0b0d12] py-12 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-8 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <FooterBrandBlock footer={footer} />

          <FooterLinkColumn
            title={footer.productTitle}
            links={[
              { href: "#product-tour", label: footer.links.tour },
              { href: "#install", label: footer.links.install },
              { href: "#faq", label: footer.links.faq },
              { href: "#privacy", label: footer.links.privacy },
            ]}
          />

          <FooterLinkColumn
            title={footer.resourcesTitle}
            links={[
              {
                href: SITE_URLS.chrome,
                label: footer.links.chromeStore,
                external: true,
              },
              {
                href: SITE_URLS.firefox,
                label: footer.links.firefoxStore,
                external: true,
              },
              {
                href: SITE_URLS.releases,
                label: footer.links.releases,
                external: true,
              },
              {
                href: SITE_URLS.roadmap,
                label: footer.links.roadmap,
                external: true,
              },
            ]}
          />

          <FooterLinkColumn
            title={footer.supportTitle}
            links={[
              {
                href: SITE_URLS.changelog,
                label: footer.links.changelog,
                external: true,
              },
              {
                href: SITE_URLS.privacyIssues,
                label: footer.links.issues,
                external: true,
              },
              { href: SITE_URLS.email, label: footer.links.email },
            ]}
          />
        </div>

        <p className="mt-10 border-t border-white/10 pt-6 text-xs text-slate-500">
          {footer.copyright}
        </p>
      </div>
    </footer>
  );
}

/** Brand identity block and supported browser pills in footer. */
function FooterBrandBlock({ footer }: { footer: SiteLocaleCopy["footer"] }) {
  return (
    <div>
      <p className="flex items-center gap-2.5 text-sm font-black text-white">
        <img src={extensionIconUrl} alt="" className="h-8 w-8 rounded-xl" />
        <span>Gmail Alias Toolkit</span>
      </p>
      <p className="mt-3 max-w-sm text-xs leading-6 text-slate-400">
        {footer.tagline}
      </p>
      <p className="mt-4 flex flex-wrap gap-1.5 text-[11px] font-bold text-slate-400">
        <span className="rounded-lg border border-white/10 px-2 py-0.5">
          Chrome
        </span>
        <span className="rounded-lg border border-white/10 px-2 py-0.5">
          Firefox
        </span>
        <span className="rounded-lg border border-white/10 px-2 py-0.5">
          Edge
        </span>
        <span className="rounded-lg border border-white/10 px-2 py-0.5">
          Opera
        </span>
      </p>
    </div>
  );
}

/** Single footer link column with consistent accessible focus states. */
function FooterLinkColumn({
  title,
  links,
}: {
  title: string;
  links: Array<{ href: string; label: string; external?: boolean }>;
}) {
  return (
    <div>
      <p className="text-xs font-black uppercase tracking-wider text-white">
        {title}
      </p>
      <ul className="mt-3 space-y-2 text-xs">
        {links.map((item) => (
          <li key={item.label}>
            <a
              href={item.href}
              {...(item.external
                ? { target: "_blank", rel: "noreferrer" }
                : {})}
              className="text-slate-400 transition hover:text-white"
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
