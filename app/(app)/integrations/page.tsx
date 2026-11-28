"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CONNECTORS } from "@/lib/connectors";
import { useStore } from "@/lib/store";
import { Card, PageHeader, Pill } from "@/components/ui";

export default function Integrations() {
  const { integ, pushed } = useStore();
  const used: Record<string, string> = {
    "logi-sys": `${Object.keys(pushed).length} job(s) pushed`, logitrack: `${Object.keys(integ.notified).length} consignee(s) notified`, logibridge: `${Object.keys(integ.bridge).length} package(s) sent`,
    logibrain: integ.brain.count ? `${integ.brain.count} sync(s)` : "Not synced yet", icegate: `${Object.values(integ.icegate).reduce((x, c) => x + c.checks, 0)} status check(s)`, carrier: `${Object.values(integ.carrier).reduce((x, c) => x + c.refreshes, 0)} feed refresh(es)`, "bharat-connect": `${Object.keys(integ.pay).length} payment(s)`,
  };
  return (
    <>
      <PageHeader title="Integrations" sub="ShipSync is the collaboration layer on top of Logi-Sys, not a replacement. Every connector below works end to end as a simulation." right={<Pill tone="amber">Working simulations, no live partner access</Pill>} />
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {CONNECTORS.map((c) => { const Icon = c.icon; return (
          <Link key={c.slug} href={`/integrations/${c.slug}`} className="group">
            <Card className="h-full transition group-hover:-translate-y-0.5 group-hover:border-teal/50 group-hover:shadow-lg"><div className="p-6">
              <div className="flex items-center justify-between"><span className="flex size-12 items-center justify-center rounded-xl bg-navy text-teal"><Icon size={24} /></span><Pill tone="green">Simulated · working</Pill></div>
              <h3 className="mt-4 text-lg font-semibold text-navy">{c.name}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-mute">{c.desc}</p>
              <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs"><span className="font-medium text-ink">{used[c.slug]}</span><span className="flex items-center gap-1 font-semibold text-teal">Open<ArrowRight size={13} className="transition group-hover:translate-x-1" /></span></div>
            </div></Card>
          </Link>); })}
      </div>
    </>
  );
}
