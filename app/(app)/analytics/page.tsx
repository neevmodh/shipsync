"use client";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Clock, IndianRupee, ShieldCheck, Zap } from "lucide-react";
import { useStore } from "@/lib/store";
import { evaluate } from "@/lib/rules";
import { HISTORY } from "@/lib/seed";
import { ROLE_LABEL } from "@/lib/engine";
import { Card, inr, Kpi, PageHeader, Pill } from "@/components/ui";
import { Role } from "@/lib/types";

export default function Analytics() {
  const { ships, assumptions, now } = useStore();
  const n = now || Date.now();
  const live = ships.reduce((c, s) => c + evaluate(s, n).mismatches.length, 0);
  const caught = HISTORY.weekly.reduce((x, w) => x + w.caught, 0);
  const avgCost = assumptions.rolloverDays * 1 * assumptions.ratePerDay;
  return (
    <>
      <PageHeader title="Analytics" sub="A LogiBRAIN-style view for exporters and forwarders: what pre-flight caught and what it saved." right={<Pill tone="amber">Sample history + live counts</Pill>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Mismatches caught (6 wks)" value={String(caught + live)} sub={`${live} open right now`} icon={<ShieldCheck size={16} />} tone="text-green-600" />
        <Kpi label="Est. delay cost avoided" value={inr(caught * avgCost)} sub={`${caught} holds x ${inr(avgCost)} (your assumptions)`} icon={<IndianRupee size={16} />} />
        <Kpi label="Re-keying removed" value="~38 h" sub="Assumed 20 min x 114 documents" icon={<Clock size={16} />} />
        <Kpi label="Avg time to fix" value="3.6 h" sub="Sample, falls as owners are named" icon={<Zap size={16} />} />
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Card title="Problems caught before filing, by week"><div className="h-[280px] p-4"><ResponsiveContainer width="100%" height="100%"><LineChart data={HISTORY.weekly}><CartesianGrid vertical={false} stroke="#e2e8f0" /><XAxis dataKey="week" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={30} /><Tooltip /><Legend /><Line type="monotone" dataKey="filed" name="Shipments filed" stroke="#64748b" strokeWidth={2} dot={false} /><Line type="monotone" dataKey="caught" name="Problems caught" stroke="#12b5a6" strokeWidth={3} dot={{ r: 3 }} /></LineChart></ResponsiveContainer></div></Card>
        <Card title="What goes wrong most"><div className="h-[280px] p-4"><ResponsiveContainer width="100%" height="100%"><BarChart data={HISTORY.byField} layout="vertical" margin={{ left: 20 }}><CartesianGrid horizontal={false} stroke="#e2e8f0" /><XAxis type="number" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} /><YAxis type="category" dataKey="f" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={100} /><Tooltip /><Bar dataKey="n" name="Occurrences" fill="#0b1f3a" radius={[0, 8, 8, 0]} /></BarChart></ResponsiveContainer></div></Card>
      </div>
      <Card title="Partner league table" className="mt-5">
        <table className="w-full text-left text-sm"><thead><tr className="border-b border-line bg-canvas/60 text-[11px] uppercase tracking-wider text-mute"><th className="px-5 py-3">#</th><th>Partner</th><th>Role</th><th>Avg response</th><th className="pr-5">Error rate</th></tr></thead>
          <tbody>{[...HISTORY.partners].sort((a, b) => a.errRate - b.errRate).map((p, i) => (<tr key={p.name} className="border-b border-line last:border-0"><td className="px-5 py-3 text-xs font-semibold text-mute">{i + 1}</td><td className="font-medium text-navy">{p.name}</td><td className="text-xs">{ROLE_LABEL[p.role as Role]}</td><td className="text-xs">{p.respHrs}h</td><td className="pr-5 text-xs">{p.errRate}%</td></tr>))}</tbody></table>
      </Card>
      <p className="mt-4 text-xs text-mute">Illustrative figures for the demo. Savings use the editable assumptions on each shipment's Costs tab and are not measured results.</p>
    </>
  );
}
