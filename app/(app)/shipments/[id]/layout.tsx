"use client";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { AlertTriangle, Bell, Clock, ExternalLink } from "lucide-react";
import { useStore } from "@/lib/store";
import { evaluate } from "@/lib/rules";
import { gateReason, timeLeft } from "@/lib/engine";
import { Avatar, Card, Pill, Ring, riskTone } from "@/components/ui";

const TABS = [["", "Overview"], ["documents", "Documents"], ["preflight", "Pre-flight"], ["tracking", "Tracking"], ["costs", "Costs"], ["messages", "Messages"], ["audit", "Audit"]];
function Stat({ label, value, icon, tone }: { label: string; value: string; icon: React.ReactNode; tone: string }) {
  return (<div className="min-w-[96px] rounded-xl bg-canvas px-4 py-3 text-center"><div className="mb-1 flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-mute">{icon}{label}</div><div className={`text-lg font-semibold ${tone}`}>{value}</div></div>);
}
export default function ShipLayout({ children }: { children: React.ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const path = usePathname();
  const { ships, role, now } = useStore();
  const s = ships.find((x) => x.id === id);
  if (!s) return <div className="py-20 text-center text-mute">Shipment not found. <Link className="text-teal" href="/shipments">Back to shipments</Link></div>;
  const n = now || Date.now();
  const a = evaluate(s, n);
  const mine = a.blockers.filter((b) => b.owner === role).length + s.tasks.filter((t) => !t.done && t.owner === role && !gateReason(s, t.id, a)).length;
  return (
    <>
      <Card>
        <div className="flex flex-wrap items-center gap-6 p-6">
          <Ring value={a.score} size={104} stroke={10} />
          <div className="min-w-[260px] flex-1">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-navy px-2 py-0.5 text-xs font-semibold text-white">{s.id}</span>
              <span className="rounded-md border border-line px-2 py-0.5 text-xs text-mute">{s.mode} · {s.containers} x {s.containerType}</span>
              <Pill tone={riskTone(a.risk)}>{a.risk} risk</Pill>
              {a.clean && <Pill tone="green">Clear to ship</Pill>}
            </div>
            <h1 className="text-2xl font-semibold text-navy">{s.product}</h1>
            <p className="mt-0.5 text-sm text-mute">{s.from} to {s.to}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(Object.keys(s.parties) as (keyof typeof s.parties)[]).map((r) => (<span key={r} className="inline-flex items-center gap-2 rounded-lg bg-canvas px-2.5 py-1.5 text-xs"><Avatar role={r} size={20} /><span className="font-medium">{s.parties[r]}</span></span>))}
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-3">
              <Stat label="Cut-off" value={s.milestones.find((m) => m.key === "sailed")?.at ? "Sailed" : timeLeft(s.cutoff - n)} icon={<Clock size={14} />} tone={a.risk === "high" ? "text-red-600" : "text-navy"} />
              <Stat label="Blockers" value={String(a.blockers.length)} icon={<AlertTriangle size={14} />} tone={a.blockers.length ? "text-amber-600" : "text-green-600"} />
              <Stat label="Needs you" value={String(mine)} icon={<Bell size={14} />} tone="text-navy" />
            </div>
            <Link href={`/track/${s.id}`} target="_blank" className="flex items-center justify-center gap-1.5 text-xs font-semibold text-teal"><ExternalLink size={13} />Open public tracking link</Link>
          </div>
        </div>
        <nav className="flex gap-1 border-t border-line px-4">
          {TABS.map(([seg, label]) => {
            const href = `/shipments/${s.id}${seg ? "/" + seg : ""}`;
            const on = seg ? path.startsWith(href) : path === href;
            return <Link key={label} href={href} className={`border-b-2 px-4 py-3 text-sm font-medium transition ${on ? "border-teal text-navy" : "border-transparent text-mute hover:text-navy"}`}>{label}</Link>;
          })}
        </nav>
      </Card>
      <div className="mt-5">{children}</div>
    </>
  );
}
