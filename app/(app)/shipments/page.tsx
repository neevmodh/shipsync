"use client";
import Link from "next/link";
import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { useStore } from "@/lib/store";
import { evaluate } from "@/lib/rules";
import { timeLeft } from "@/lib/engine";
import { Card, PageHeader, Pill, Ring, riskTone } from "@/components/ui";

export default function Shipments() {
  const { ships, now } = useStore();
  const [q, setQ] = useState("");
  const [f, setF] = useState<"all" | "risk" | "clear" | "sailed">("all");
  const n = now || Date.now();
  const rows = ships.map((s) => ({ s, a: evaluate(s, n), sailed: !!s.milestones.find((m) => m.key === "sailed")?.at }))
    .filter(({ s, a, sailed }) => (f === "all" || (f === "risk" && !sailed && a.risk !== "low") || (f === "clear" && !sailed && a.clean) || (f === "sailed" && sailed)) && (`${s.id} ${s.product} ${s.to} ${Object.values(s.parties).join(" ")}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <>
      <PageHeader title="Shipments" sub="Search by id, product, destination or party." right={<Link href="/shipments/new" className="flex items-center gap-2 rounded-xl bg-teal px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} />New shipment</Link>} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search shipments" className="w-72 rounded-xl border border-line bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-teal focus:ring-2 focus:ring-teal/20" /></div>
        <div className="flex rounded-xl bg-white p-1 ring-1 ring-line">
          {([["all", "All"], ["risk", "At risk"], ["clear", "Clear to ship"], ["sailed", "Sailed"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setF(k)} className={`rounded-lg px-3 py-1.5 text-sm font-medium ${f === k ? "bg-navy text-white" : "text-mute hover:text-navy"}`}>{l}</button>
          ))}
        </div>
      </div>
      <Card>
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-line bg-canvas/60 text-[11px] uppercase tracking-wider text-mute"><th className="px-5 py-3">Shipment</th><th>Exporter</th><th>Lane</th><th>Readiness</th><th>Status</th><th className="pr-5">Cut-off</th></tr></thead>
          <tbody>
            {rows.map(({ s, a, sailed }) => (
              <tr key={s.id} className="border-b border-line last:border-0 hover:bg-canvas/50">
                <td className="px-5 py-3.5"><Link href={`/shipments/${s.id}`} className="font-semibold text-navy hover:text-teal">{s.id}</Link><div className="text-xs text-mute">{s.product}</div></td>
                <td className="text-xs">{s.parties.exporter}</td>
                <td className="text-xs">{s.loadPort.name} to {s.dischPort.name}<div className="text-mute">{s.containers} x {s.containerType}</div></td>
                <td><div className="flex items-center gap-2"><Ring value={a.score} size={32} stroke={4} label={false} /><span className="text-xs font-semibold">{a.score}%</span></div></td>
                <td>{sailed ? <Pill tone="navy">Sailed</Pill> : a.clean ? <Pill tone="green">Clear to ship</Pill> : <Pill tone={riskTone(a.risk)}>{a.blockers.length} blocker{a.blockers.length > 1 ? "s" : ""}</Pill>}</td>
                <td className="pr-5 text-xs">{sailed ? "-" : timeLeft(s.cutoff - n)}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center text-sm text-mute">No shipments match.</td></tr>}
          </tbody>
        </table>
      </Card>
    </>
  );
}
