import type { Metadata } from "next";
import Link from "next/link";
import { pick } from "@/lib/i18n/config";
import { getLocale } from "@/lib/i18n/server";
import { chromeMsgs } from "@/lib/i18n/messages/chrome";
import { moreMsgs } from "@/lib/i18n/messages/more";
import { modulesMsgs } from "@/lib/i18n/messages/modules";
import { CARE_MODULES, type ModuleId } from "@/lib/modules";
import { InterventionCard } from "@/components/InterventionCard";
import { IfModule } from "@/components/ModuleGate";
import { ShareApp } from "@/components/ShareApp";
import { TrackingCard } from "@/components/TrackingCard";
import { TourButton } from "./TourButton";
import { FeedbackMoreButton } from "./FeedbackMoreButton";

/**
 * The phone's "More" menu, as a page: the mobile tab bar links here, so every
 * section is reachable on a phone without knowing a hidden icon. Desktop has
 * the dropdown in the top bar instead, but the page works everywhere.
 */

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = pick(moreMsgs, locale);
  return {
    title: t.metaTitle,
    description: t.metaDescription,
    alternates: { canonical: "/more" },
    // A navigation utility, not content — keep it out of search results.
    robots: { index: false },
  };
}

export default async function MorePage() {
  const locale = await getLocale();
  const t = pick(moreMsgs, locale);
  const nav = pick(chromeMsgs, locale);
  const tm = pick(modulesMsgs, locale);

  const links: { href: string; label: string; desc: string }[] = [
    { href: "/foods", label: nav.navFoods, desc: t.descFoods },
    { href: "/recipes", label: nav.navRecipes, desc: t.descRecipes },
    { href: "/learn", label: nav.navLearn, desc: t.descLearn },
    { href: "/allergens", label: nav.navAllergens, desc: t.descAllergens },
    { href: "/insights", label: nav.navInsights, desc: t.descInsights },
    { href: "/gallery", label: nav.navGallery, desc: t.descGallery },
    { href: "/safety", label: nav.navSafety, desc: t.descSafety },
  ];
  // The optional trackers: each row leaves when its modules are turned off.
  const extras: { href: string; label: string; desc: string; modules: readonly ModuleId[] }[] = [
    { href: "/activities", label: nav.navActivities, desc: t.descActivities, modules: ["activities"] },
    { href: "/sleep", label: nav.navSleep, desc: t.descSleep, modules: ["sleep"] },
    { href: "/care", label: nav.navCare, desc: t.descCare, modules: CARE_MODULES },
  ];

  const row = (l: { href: string; label: string; desc: string }) => (
    <Link
      key={l.href}
      href={l.href}
      className="flex items-center justify-between gap-3 rounded-2xl border bg-card px-5 py-4 hover:border-primary/60"
    >
      <span>
        <span className="block text-[15px] font-bold">{l.label}</span>
        <span className="block text-sm text-muted-foreground">{l.desc}</span>
      </span>
      <span aria-hidden="true" className="text-muted-foreground">
        ›
      </span>
    </Link>
  );

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">{t.heading}</h1>
        <p className="text-muted-foreground">{t.intro}</p>
      </div>
      <div className="space-y-2">{links.map(row)}</div>
      <section className="space-y-2">
        <h2 className="font-data text-[12px] uppercase tracking-[0.12em] text-muted-foreground">
          {nav.navExtras}
        </h2>
        {extras.map((l) => (
          <IfModule key={l.href} any={l.modules}>
            {row(l)}
          </IfModule>
        ))}
        <TourButton />
        <ShareApp />
        <FeedbackMoreButton />
      </section>
      <section id="tracking" className="scroll-mt-20 space-y-2">
        <h2 className="font-data text-[12px] uppercase tracking-[0.12em] text-muted-foreground">
          {tm.title}
        </h2>
        <TrackingCard />
      </section>
      {/* Deliberately last and unannounced: one family is trialing this. */}
      <InterventionCard />
    </div>
  );
}
