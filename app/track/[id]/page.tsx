"use client";
import { useParams } from "next/navigation";
import { Check, Ship } from "lucide-react";
import { useStore } from "@/lib/store";
import WorldMap from "@/components/WorldMap";
import { ago, Card, Pill } from "@/components/ui";

export default function Track() {
  const { id } = useParams<{ id: string }>();
  const { ships, ready, now } = useStore();
  const s = ships.find((x) => x.id === id);
  if (!ready) return <div className="p-10 text-center text-mute">Loading...</div>;
  if (!s) return <div className="p-10 text-center text-mute">Tracking reference not found.</div>;
  const n = now || Date.now();
  const sailedAt = s.milestones.find((m) => m.key === "sailed")?.at;
  const delivered = !!s.milestones.find((m) => m.key === "delivered")?.at;
  const prog = sailedAt ? Math.min(1, (n - sailedAt) / (s.transitDays * 864e5)) : undefined;
  const eta = new Date((sailedAt ?? Math.max(n, s.cutoff)) + s.transitDays * 864e5).toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" });
  const status = delivered ? "Delivered" : sailedAt ? "In transit" : s.milestones.find((m) => m.key === "gateIn")?.at ? "At port" : "Preparing for shipment";
  return (
    <div className="min-h-screen bg-canvas">
      <header className="bg-navy px-6 py-4 text-white"><div className="mx-auto flex max-w-3xl items-center gap-3"><span className="flex size-9 items-center justify-center rounded-lg bg-teal"><Ship size={20} /></span><div><div className="font-semibold">ShipSync tracking</div><div className="text-[11px] text-slate-300">Public view for the consignee. No login. Logi-Sys compatible (LogiTRACK style).</div></div></div></header>
      <main className="mx-auto max-w-3xl space-y-5 p-6">
        <Card><div className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><div className="text-xs font-semibold text-mute">{s.id}</div><h1 className="text-2xl font-semibold text-navy">{s.product}</h1><p className="text-sm text-mute">{s.loadPort.name} to {s.dischPort.name}</p></div><Pill tone={delivered ? "green" : sailedAt ? "teal" : "amber"}>{status}</Pill></div>
          <div className="mt-4 rounded-xl bg-canvas p-4 text-sm"><span className="text-mute">Estimated arrival</span> <b className="text-navy">{eta}</b></div>
        </div></Card>
        <Card title="Route"><div className="p-4"><WorldMap height={300} routes={[{ id: s.id, color: "#12b5a6", points: [s.loadPort.coord, ...s.via, s.dischPort.coord], progress: prog, highlight: true, label: s.dischPort.name }]} /></div></Card>
        <Card title="Progress"><ul className="divide-y divide-line">{s.milestones.map((m) => (<li key={m.key} className="flex items-center gap-3 px-5 py-3.5"><span className={`flex size-6 items-center justify-center rounded-full ${m.at ? "bg-teal text-white" : "border-2 border-line"}`}>{m.at && <Check size={13} />}</span><span className={`flex-1 text-sm ${m.at ? "font-medium text-navy" : "text-mute"}`}>{m.label}</span><span className="text-xs text-mute">{m.at ? ago(m.at) : ""}</span></li>))}</ul></Card>
        <p className="text-center text-[11px] text-mute">Commercial values, tariff codes and party details are not shown on this page.</p>
      </main>
    </div>
  );
}
