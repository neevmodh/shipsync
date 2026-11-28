"use client";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { Lock, Ship } from "lucide-react";
import { useStore } from "@/lib/store";
import { evaluate } from "@/lib/rules";
import { canSee, DOC_LABEL, DOC_ORDER, FIELD_LABEL, FIELD_ORDER, gateReason, ROLE_LABEL } from "@/lib/engine";
import { BlockerList, BlockerTitle, TaskList, Timeline } from "@/components/pieces";
import { Card } from "@/components/ui";
import { Role } from "@/lib/types";

const ROLES = ["exporter", "forwarder", "broker", "transporter"];
export default function Portal() {
  const { token } = useParams<{ token: string }>();
  const { ships, ready, setRole, role, sharing, now } = useStore();
  const m = /^(SH-\d+)-(\w+)$/.exec(decodeURIComponent(token));
  const id = m?.[1], r = m?.[2] as Role | undefined;
  useEffect(() => { if (r && ROLES.includes(r)) setRole(r); }, [r, setRole]);
  const s = ships.find((x) => x.id === id);
  if (!ready) return <div className="p-10 text-center text-mute">Loading...</div>;
  if (!s || !r || !ROLES.includes(r)) return <div className="p-10 text-center text-mute">This link is not valid.</div>;
  if (role !== r) return <div className="p-10 text-center text-mute">Opening your view...</div>;
  const a = evaluate(s, now || Date.now());
  const mineB = a.blockers.filter((b) => b.owner === r);
  return (
    <div className="min-h-screen bg-canvas">
      <header className="bg-navy px-6 py-4 text-white"><div className="mx-auto flex max-w-3xl items-center gap-3"><span className="flex size-9 items-center justify-center rounded-lg bg-teal"><Ship size={20} /></span><div><div className="font-semibold">ShipSync partner link</div><div className="text-[11px] text-slate-300">{ROLE_LABEL[r]} · {s.parties[r]} · no login or ERP needed</div></div></div></header>
      <main className="mx-auto max-w-3xl space-y-5 p-6">
        <Card><div className="p-6"><div className="text-xs font-semibold text-mute">{s.id}</div><h1 className="text-xl font-semibold text-navy">{s.product}</h1><p className="text-sm text-mute">{s.loadPort.name} to {s.dischPort.name} · readiness {a.score}%{a.clean ? " · clear to ship" : ""}</p></div><div className="border-t border-line bg-canvas/60 px-4 py-5"><Timeline s={s} /></div></Card>
        <Card title={<BlockerTitle n={mineB.length} />}><BlockerList s={s} blockers={mineB} /></Card>
        <Card title="Your tasks"><TaskList s={{ ...s, tasks: s.tasks.filter((t) => t.owner === r) }} a={a} /></Card>
        <Card title="What you can see">
          <table className="w-full text-sm"><tbody>{FIELD_ORDER.map((f) => { const d = DOC_ORDER.map((t) => s.docs.find((x) => x.type === t)).find((x) => x?.fields[f]); return (
            <tr key={f} className="border-b border-line last:border-0"><td className="px-5 py-2.5 text-xs font-medium text-mute">{FIELD_LABEL[f]}</td><td className="px-3 py-2.5 text-sm">{!canSee(r, f, sharing) ? <span className="inline-flex items-center gap-1 text-xs text-slate-400"><Lock size={11} />Not shared with your role</span> : d ? <span>{d.fields[f]} <span className="text-[11px] text-mute">({DOC_LABEL[d.type]})</span></span> : <span className="text-slate-300">pending</span>}</td></tr>); })}</tbody></table>
        </Card>
      </main>
    </div>
  );
}
