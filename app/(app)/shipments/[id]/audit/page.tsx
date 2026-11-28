"use client";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Link2, ShieldCheck, ShieldX } from "lucide-react";
import { useStore } from "@/lib/store";
import { verifyChain } from "@/lib/hash";
import { ago, Avatar, Card, Pill } from "@/components/ui";
import { ROLE_LABEL } from "@/lib/engine";

export default function Audit() {
  const { id } = useParams<{ id: string }>();
  const { ships } = useStore();
  const s = ships.find((x) => x.id === id);
  const [tamper, setTamper] = useState(false);
  const log = useMemo(() => {
    if (!s) return [];
    const l = s.activity.map((e) => ({ ...e }));
    if (tamper && l.length > 1) l[l.length - 1] = { ...l[l.length - 1], text: l[l.length - 1].text + " (edited later)" };
    return l;
  }, [s, tamper]);
  if (!s) return null;
  const broken = verifyChain(log);
  const chrono = [...log].reverse();
  return (
    <div className="space-y-5">
      <div className={`flex flex-wrap items-center gap-4 rounded-2xl p-5 ring-1 ${broken < 0 ? "bg-green-50 ring-green-200" : "bg-red-50 ring-red-200"}`}>
        <span className={`flex size-12 items-center justify-center rounded-xl text-white ${broken < 0 ? "bg-green-600" : "bg-red-600"}`}>{broken < 0 ? <ShieldCheck size={26} /> : <ShieldX size={26} />}</span>
        <div className="flex-1"><div className="text-lg font-semibold text-navy">{broken < 0 ? `Ledger intact: ${log.length} entries verified` : `Tampering detected at entry #${broken + 1}`}</div>
          <p className="text-sm text-ink">Every entry stores the SHA-256 hash of the previous one. Changing any past entry breaks every hash after it, so no single party can quietly rewrite history.</p></div>
        <button onClick={() => setTamper((t) => !t)} className="rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-white">{tamper ? "Undo tamper test" : "Run tamper test"}</button>
      </div>
      <Card title="Hash-chained ledger" right={<Pill tone="slate">oldest first</Pill>}>
        <ul className="divide-y divide-line">
          {chrono.map((e, i) => (
            <li key={e.id} className={`flex items-start gap-3 px-5 py-3.5 ${broken >= 0 && i >= broken ? "bg-red-50/60" : ""}`}>
              <span className="mt-0.5 w-6 shrink-0 text-xs font-semibold text-mute">#{i + 1}</span><Avatar role={e.role} />
              <div className="min-w-0 flex-1"><div className="text-sm"><span className="font-semibold text-navy">{e.role === "system" ? "ShipSync" : ROLE_LABEL[e.role]}</span> {e.text}</div>
                <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-mute"><Link2 size={11} />{e.hash?.slice(0, 20)}... <span className="text-slate-300">prev</span> {e.prev === "genesis" ? "genesis" : e.prev?.slice(0, 10) + "..."}</div></div>
              <span className="shrink-0 text-[11px] text-mute">{ago(e.at)}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
