"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useModules } from "@/lib/hooks";
import { fmt, joinList, msg } from "@/lib/i18n/config";
import { useLocale, useMsgs } from "@/lib/i18n/LocaleProvider";
import { MODULE_MSGS, modulesMsgs } from "@/lib/i18n/messages/modules";
import { anyOn, type ModuleId } from "@/lib/modules";
import { useGuideStore } from "@/lib/storage/store";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

/**
 * Renders its children while at least one of the modules is on, else the
 * fallback (design/modules.md). Server pages wrap their module parts in it.
 */
export function IfModule({
  any,
  children,
  fallback = null,
}: {
  any: readonly ModuleId[];
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const enabled = useModules();
  return anyOn(enabled, any) ? children : fallback;
}

/**
 * What a page shows in place of a module that is turned off: which modules
 * are off, that nothing was deleted, and a button per module that turns it
 * back on. A page link or a bookmark explains itself instead of a 404.
 */
export function ModuleOffNote({ modules }: { modules: readonly ModuleId[] }) {
  const t = useMsgs(modulesMsgs);
  const locale = useLocale();
  const setModuleOn = useGuideStore((s) => s.setModuleOn);
  const name = (id: ModuleId) => msg(MODULE_MSGS[id].name, locale);
  return (
    <Card className="border-dashed">
      <CardContent className="space-y-3 p-5">
        <div className="space-y-1">
          <h2 className="text-base font-semibold">
            {fmt(t.offTitle, { modules: joinList(modules.map(name), locale) })}
          </h2>
          <p className="text-sm text-muted-foreground">{t.offBody}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {modules.map((id) => (
            <Button key={id} size="sm" onClick={() => setModuleOn(id, true)}>
              {fmt(t.turnOn, { module: locale === "en" ? name(id).toLowerCase() : name(id) })}
            </Button>
          ))}
          <Link href="/more#tracking" className="px-1 text-sm text-primary underline underline-offset-2">
            {t.changeLink}
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
