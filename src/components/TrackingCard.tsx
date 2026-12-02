"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useActiveBaby, useHydrated } from "@/lib/hooks";
import { fmt, msg } from "@/lib/i18n/config";
import { useLocale, useMsgs } from "@/lib/i18n/LocaleProvider";
import { MODULE_MSGS, modulesMsgs } from "@/lib/i18n/messages/modules";
import { enabledModules, lockedModules, MODULE_IDS } from "@/lib/modules";
import { useGuideStore } from "@/lib/storage/store";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";

/**
 * "What you track" (design/modules.md): one switch per module for the
 * active baby. The choice lives on the baby profile, so it reaches every
 * phone in the family. Each change saves at once.
 */
export function TrackingCard() {
  const hydrated = useHydrated();
  const t = useMsgs(modulesMsgs);
  const locale = useLocale();
  const baby = useActiveBaby();
  const babyCount = useGuideStore((s) => s.babies.length);
  const setModuleOn = useGuideStore((s) => s.setModuleOn);

  // Links land on /more#tracking. The switches render after hydration and
  // the Extras rows above can shrink then, so scroll again once they have.
  useEffect(() => {
    if (hydrated && window.location.hash === "#tracking") {
      document.getElementById("tracking")?.scrollIntoView({ block: "start" });
    }
  }, [hydrated]);

  if (!hydrated) return null;

  if (!baby) {
    return (
      <Card>
        <CardContent className="p-5 text-sm text-muted-foreground">
          {t.noBaby}{" "}
          <Link href="/onboarding" className="text-primary underline underline-offset-2">
            {t.noBabyLink}
          </Link>
        </CardContent>
      </Card>
    );
  }

  const on = enabledModules(baby);
  const locked = lockedModules(baby);

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="space-y-1">
          <p className="text-sm">{t.intro}</p>
          <p className="text-xs text-muted-foreground">
            {fmt(babyCount > 1 ? t.scopeManyBabies : t.scope, { name: baby.nickname })}
          </p>
        </div>
        <ul className="divide-y rounded-xl border">
          {MODULE_IDS.map((id) => {
            const m = MODULE_MSGS[id];
            const name = msg(m.name, locale);
            const isLocked = locked.includes(id);
            return (
              <li key={id} className="flex items-center gap-3 px-3 py-3">
                <span aria-hidden="true" className="text-lg leading-none">
                  {m.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{name}</span>
                  <span className="block text-xs text-muted-foreground">{msg(m.desc, locale)}</span>
                  {isLocked && <span className="mt-0.5 block text-xs text-primary">{t.lockedNote}</span>}
                </span>
                <Switch
                  checked={on.has(id)}
                  disabled={isLocked}
                  aria-label={fmt(t.switchAria, { module: name })}
                  onCheckedChange={(checked) => setModuleOn(id, checked)}
                />
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-muted-foreground">{t.solidsNote}</p>
      </CardContent>
    </Card>
  );
}
