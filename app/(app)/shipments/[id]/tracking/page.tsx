"use client";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Card, Pill } from "@/components/ui";
import { useStore } from "@/lib/store";
import { evaluate } from "@/lib/rules";
import { costModel } from "@/lib/costs";
import WorldMap from "@/components/WorldMap";

export default function Tracking() {
  const { id } = useParams<{ id: string }>();
  const { ships, assumptions, now } = useStore();
  const s = ships.find((x) => x.id === id);
  const [sim, setSim] = useState<number | null>(null);
  if (!s) return null;
  const n = now || Date.now();
  const a = evaluate(s, n), c = costModel(s, a, assumptions, n);
  const sailedAt = s.milestones.find((m) => m.key === "sailed")?.at;
  const real = sailedAt ? Math.min(1, (n - sailedAt) / (s.transitDays * 864e5)) : 0;
  const prog = sim ?? real;
  const etaOf = (days: number) => new Date((sailedAt ?? Math.max(n, s.cutoff)) + days * 864e5).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
  return (
    <div className="grid gap-5 xl:grid-cols-3">
      <Card title="Route" className="xl:col-span-2" right={sailedAt ? <Pill tone="teal">In transit</Pill> : <Pill tone="amber">Not sailed yet</Pill>}>
        <div className="p-4">
          <WorldMap height={360} routes={[{ id: s.id, color: "#12b5a6", points: [s.loadPort.coord, ...s.via, s.dischPort.coord], progress: sailedAt || sim !== null ? prog : undefined, highlight: true, label: s.dischPort.name }]} />
          <div className="mt-4 flex items-center gap-4 rounded-xl bg-canvas px-4 py-3">
            <span className="text-xs font-semibold text-navy">Demo time machine</span>
            <input type="range" min={0} max={100} value={Math.round(prog * 100)} onChange={(e) => setSim(Number(e.target.value) / 100)} className="flex-1 accent-teal" aria-label="Voyage progress" />
            <span className="w-12 text-right text-xs font-semibold">{Math.round(prog * 100)}%</span>
            {sim !== null && <button onClick={() => setSim(null)} className="text-xs font-semibold text-teal">Live</button>}
          </div>
        </div>
      </Card>
      <div className="space-y-5">
        <Card title="Arrival estimate">
          <div className="space-y-3 p-5">
            <div className="rounded-xl bg-green-50 p-3"><div className="text-[11px] font-semibold uppercase text-green-700">Best case</div><div className="text-lg font-semibold text-navy">{etaOf(c.etaBest)}</div><div className="text-xs text-mute">{s.transitDays} days transit{sailedAt ? "" : ", if the next sailing is made"}</div></div>
            {!sailedAt && <div className="rounded-xl bg-red-50 p-3"><div className="text-[11px] font-semibold uppercase text-red-700">If cut-off is missed ({Math.round(c.p * 100)}% likely)</div><div className="text-lg font-semibold text-navy">{etaOf(c.etaLate)}</div><div className="text-xs text-mute">Rolls to next weekly sailing (+{assumptions.rolloverDays} days)</div></div>}
            <p className="text-[11px] leading-relaxed text-mute">Explainable heuristic using cut-off slack and open blockers. Production would blend carrier and AIS feeds.</p>
          </div>
        </Card>
        <Card title="Milestone history">
          <ul className="divide-y divide-line">{s.milestones.map((m) => (<li key={m.key} className="flex items-center justify-between px-5 py-3 text-sm"><span className={m.at ? "font-medium text-navy" : "text-mute"}>{m.label}</span><span className="text-xs text-mute">{m.at ? new Date(m.at).toLocaleString([], { dateStyle: "short", timeStyle: "short" }) : "pending"}</span></li>))}</ul>
        </Card>
        <Card title="Exception thresholds">
          <ul className="divide-y divide-line text-sm">{[["Cut-off within", "24 hours"], ["Open blockers", "1 or more"], ["Free days at port", `${assumptions.freeDays} days`], ["ETA slip", "> 24 hours"]].map(([k, v]) => (<li key={k} className="flex justify-between px-5 py-3"><span className="text-mute">{k}</span><span className="font-medium text-navy">{v}</span></li>))}</ul>
        </Card>
      </div>
    </div>
  );
}
