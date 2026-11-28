"use client";
import { useParams } from "next/navigation";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useStore } from "@/lib/store";
import { evaluate } from "@/lib/rules";
import { costModel } from "@/lib/costs";
import { Card, inr, Kpi } from "@/components/ui";
import { Assumptions } from "@/lib/types";

const SL: { k: keyof Assumptions; label: string; min: number; max: number; step: number; unit: string }[] = [
  { k: "freeDays", label: "Free days at port", min: 0, max: 10, step: 1, unit: "days" },
  { k: "ratePerDay", label: "Detention rate per container per day", min: 500, max: 6000, step: 100, unit: "₹" },
  { k: "rolloverDays", label: "Roll-over to next sailing", min: 1, max: 21, step: 1, unit: "days" },
  { k: "carryPct", label: "Cargo carrying cost per year", min: 0, max: 30, step: 1, unit: "%" },
  { k: "penaltyPct", label: "Late-delivery penalty per week (of cargo value)", min: 0, max: 5, step: 1, unit: "%" },
];
export default function Costs() {
  const { id } = useParams<{ id: string }>();
  const { ships, assumptions, dispatch, now } = useStore();
  const s = ships.find((x) => x.id === id);
  if (!s) return null;
  const n = now || Date.now();
  const a = evaluate(s, n), c = costModel(s, a, assumptions, n);
  const fixed = costModel(s, { ...a, blockers: [] }, assumptions, n);
  const data = [{ n: "Detention", v: Math.round(c.detention), f: "#f59e0b" }, { n: "Carrying cost", v: Math.round(c.carry), f: "#6366f1" }, { n: "Late penalty", v: Math.round(c.penalty), f: "#a855f7" }, { n: "Total exposure", v: Math.round(c.exposure), f: "#dc2626" }, { n: "Expected", v: Math.round(c.expected), f: "#12b5a6" }];
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-4">
        <Kpi label="Miss-cut-off chance" value={`${Math.round(c.p * 100)}%`} sub="Heuristic, see factors" tone={c.p > 0.5 ? "text-red-600" : "text-amber-600"} />
        <Kpi label="Exposure if missed" value={inr(c.exposure)} sub={`${assumptions.rolloverDays} day roll-over`} />
        <Kpi label="Expected cost now" value={inr(c.expected)} tone="text-red-600" sub="Chance x exposure" />
        <Kpi label="Saved by fixing blockers" value={inr(Math.max(0, c.expected - fixed.expected))} tone="text-green-600" sub="vs resolving them today" />
      </div>
      <div className="grid gap-5 xl:grid-cols-3">
        <Card title="Cost breakdown" className="xl:col-span-2">
          <div className="h-[300px] p-4"><ResponsiveContainer width="100%" height="100%"><BarChart data={data} margin={{ left: 10, right: 10, top: 10 }}><CartesianGrid vertical={false} stroke="#e2e8f0" /><XAxis dataKey="n" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => inr(v)} axisLine={false} tickLine={false} width={70} /><Tooltip formatter={(v) => inr(Number(v))} /><Bar dataKey="v" radius={[8, 8, 0, 0]}>{data.map((d) => <Cell key={d.n} fill={d.f} />)}</Bar></BarChart></ResponsiveContainer></div>
          <div className="border-t border-line px-5 py-4 text-sm"><div className="mb-2 font-semibold text-navy">Why {Math.round(c.p * 100)}%?</div>
            <ul className="space-y-1">{c.factors.map((f) => <li key={f.label} className="flex justify-between"><span className="text-mute">{f.label}</span><span className={f.delta < 0 ? "font-medium text-green-600" : "font-medium text-ink"}>{f.delta > 0 ? "+" : ""}{Math.round(f.delta * 100)}%</span></li>)}</ul></div>
        </Card>
        <Card title="Assumptions (editable)">
          <div className="space-y-5 p-5">
            {SL.map((x) => (
              <div key={x.k}><div className="mb-1 flex justify-between text-xs"><span className="font-medium text-ink">{x.label}</span><span className="font-semibold text-navy">{x.k === "ratePerDay" ? `₹${assumptions[x.k].toLocaleString("en-IN")}` : `${assumptions[x.k]} ${x.unit}`}</span></div>
                <input type="range" min={x.min} max={x.max} step={x.step} value={assumptions[x.k]} onChange={(e) => dispatch({ t: "assume", patch: { [x.k]: Number(e.target.value) } })} className="w-full accent-teal" aria-label={x.label} /></div>
            ))}
            <p className="text-[11px] leading-relaxed text-mute">These are illustrative defaults, not carrier tariffs. Detention and demurrage terms vary by line and contract; replace with your actual terms.</p>
          </div>
        </Card>
      </div>
    </div>
  );
}
