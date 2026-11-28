"use client";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import { evaluate } from "@/lib/rules";
import { gateReason, ROLE_LABEL } from "@/lib/engine";
import { Card, PageHeader, Pill } from "@/components/ui";

export default function Inbox() {
  const { ships, role, now } = useStore();
  const n = now || Date.now();
  const items = ships.flatMap((s) => {
    const a = evaluate(s, n);
    const bl = a.blockers.filter((b) => b.owner === role).map((b) => ({ key: s.id + b.id, ship: s.id, title: b.title, sub: b.detail, due: b.due, kind: "Blocker", href: `/shipments/${s.id}/preflight` }));
    const tk = s.tasks.filter((t) => !t.done && t.owner === role && !gateReason(s, t.id, a)).map((t) => ({ key: s.id + t.id, ship: s.id, title: t.title, sub: "Task", due: t.due, kind: "Task", href: `/shipments/${s.id}` }));
    return [...bl, ...tk];
  }).sort((x, y) => x.due - y.due);
  const msgs = ships.flatMap((s) => s.messages.map((m) => ({ ...m, ship: s.id }))).sort((x, y) => y.at - x.at).slice(0, 5);
  return (
    <>
      <PageHeader title="Inbox" sub={`What needs the ${ROLE_LABEL[role].toLowerCase()} across all shipments, most urgent first.`} right={<Pill tone="teal">{items.length} open</Pill>} />
      <div className="grid gap-5 xl:grid-cols-3">
        <Card title="Action items" className="xl:col-span-2">
          <ul className="divide-y divide-line">
            {items.length === 0 && <li className="p-10 text-center text-sm text-mute">Nothing needs you. Switch role to see another party's queue.</li>}
            {items.map((i) => (
              <li key={i.key}><Link href={i.href} className="flex items-center gap-4 px-5 py-4 hover:bg-canvas">
                <Pill tone={i.kind === "Blocker" ? "red" : "teal"}>{i.kind}</Pill>
                <div className="min-w-0 flex-1"><div className="text-sm font-semibold text-navy">{i.title}</div><div className="truncate text-xs text-mute">{i.ship} · {i.sub}</div></div>
                <div className="text-right text-xs text-mute">{new Date(i.due).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}</div>
              </Link></li>
            ))}
          </ul>
        </Card>
        <div className="space-y-5">
          <Card title="How partners get notified">
            <div className="space-y-3 bg-[#e9f5ee] p-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-green-800"><MessageCircle size={14} />WhatsApp preview (simulated)</div>
              <div className="max-w-[92%] rounded-2xl rounded-tl-sm bg-white px-4 py-3 text-sm shadow-sm"><b>ShipSync</b><br />{items[0] ? `${items[0].ship}: ${items[0].title}. Tap to fix in one step, no login needed:` : "Nothing pending. You will be pinged when a shipment needs you."}<br /><span className="text-blue-600 underline">{items[0] ? `shipsync.app/p/${items[0].ship}-${role}` : ""}</span></div>
            </div>
            <p className="px-5 py-3 text-[11px] text-mute">Partners without an ERP act from a secure link. Real delivery needs a WhatsApp/SMS provider (roadmap).</p>
          </Card>
          <Card title="Recent messages"><ul className="divide-y divide-line">{msgs.length === 0 && <li className="p-5 text-sm text-mute">No messages yet.</li>}{msgs.map((m) => (<li key={m.id}><Link href={`/shipments/${m.ship}/messages`} className="block px-5 py-3 hover:bg-canvas"><div className="text-[11px] font-semibold text-mute">{m.ship} · {ROLE_LABEL[m.role]}</div><div className="line-clamp-2 text-sm text-ink">{m.text}</div></Link></li>))}</ul></Card>
        </div>
      </div>
    </>
  );
}
