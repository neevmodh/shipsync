"use client";
import { useParams } from "next/navigation";
import { CheckCircle2, Printer, ShieldAlert, ShieldCheck, TriangleAlert, XCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import { evaluate, sortRules } from "@/lib/rules";
import { costModel } from "@/lib/costs";
import { BlockerList, BlockerTitle, SectionCard } from "@/components/pieces";
import { Card, inr, RoleChip } from "@/components/ui";

const ICON = { pass: <CheckCircle2 size={18} className="text-green-600" />, warn: <TriangleAlert size={18} className="text-amber-500" />, fail: <XCircle size={18} className="text-red-600" /> };
export default function Preflight() {
  const { id } = useParams<{ id: string }>();
  const { ships, assumptions, now } = useStore();
  const s = ships.find((x) => x.id === id);
  if (!s) return null;
  const n = now || Date.now();
  const a = evaluate(s, n);
  const rules = a.rules ?? [];
  const fails = rules.filter((r) => r.status === "fail").length, warns = rules.filter((r) => r.status === "warn").length;
  const c = costModel(s, a, assumptions, n);
  const groups = ["Consistency", "Compliance", "Timing"] as const;
  return (
    <div className="space-y-5" id="preflight-report">
      <div className={`flex flex-wrap items-center gap-5 rounded-2xl p-6 ${a.clean ? "bg-green-50 ring-1 ring-green-200" : "bg-red-50 ring-1 ring-red-200"}`}>
        <span className={`flex size-14 items-center justify-center rounded-2xl text-white ${a.clean ? "bg-green-600" : "bg-red-600"}`}>{a.clean ? <ShieldCheck size={30} /> : <ShieldAlert size={30} />}</span>
        <div className="min-w-[260px] flex-1">
          <div className="text-xl font-semibold text-navy">{a.clean ? "Clear to ship" : "Not clear to ship"}</div>
          <p className="mt-0.5 text-sm text-ink">{a.clean ? "All pre-flight rules passed. The customs broker can file the shipping bill." : `${a.blockers.length} blocker${a.blockers.length > 1 ? "s" : ""} must be resolved before filing. ${fails} failed rule${fails === 1 ? "" : "s"}, ${warns} warning${warns === 1 ? "" : "s"}.`}</p>
        </div>
        <div className="text-right"><div className="text-[11px] font-semibold uppercase tracking-wider text-mute">{a.clean ? "Delay cost from open issues" : "Expected delay cost if unresolved"}</div><div className={`text-2xl font-semibold ${a.clean ? "text-green-600" : "text-red-600"}`}>{a.clean ? inr(0) : inr(c.expected)}</div><div className="text-[11px] text-mute">{a.clean ? "No open blockers" : `${Math.round(c.p * 100)}% chance of missing cut-off x ${inr(c.exposure)} exposure`}</div></div>
        <button onClick={() => window.print()} className="flex items-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-white print:hidden"><Printer size={15} />Print report</button>
      </div>
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          {groups.map((g) => (
            <Card key={g} title={`${g} rules`} right={<span className="text-xs text-mute">{rules.filter((r) => r.group === g && r.status === "pass").length}/{rules.filter((r) => r.group === g).length} passed</span>}>
              <ul className="divide-y divide-line">
                {sortRules(rules.filter((r) => r.group === g)).map((r) => (
                  <li key={r.id} className="flex items-start gap-3 px-5 py-3.5">
                    <span className="mt-0.5">{ICON[r.status]}</span>
                    <div className="min-w-0 flex-1"><div className="text-sm font-semibold text-navy">{r.name}</div><div className="mt-0.5 text-xs leading-relaxed text-mute">{r.detail}</div>{r.status !== "pass" && r.hint && <div className="mt-1 text-xs text-amber-700">Tip: {r.hint}</div>}</div>
                    {r.status !== "pass" && <RoleChip role={r.owner} small />}
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
        <div className="print:hidden"><SectionCard title={<BlockerTitle n={a.blockers.length} />}><BlockerList s={s} blockers={a.blockers} compact /></SectionCard>
          <p className="mt-3 text-[11px] leading-relaxed text-mute">Rules use a small sample tariff table and format checks. They flag likely problems; they are not legal or customs advice.</p></div>
      </div>
    </div>
  );
}
