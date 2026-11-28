"use client";
import { useState } from "react";
import { Check, Copy, Lock, Minus } from "lucide-react";
import { useStore } from "@/lib/store";
import { FIELD_LABEL, FIELD_ORDER, ROLE_LABEL } from "@/lib/engine";
import { HISTORY } from "@/lib/seed";
import { Avatar, Card, PageHeader, Pill, ROLE_COLOR } from "@/components/ui";
import { Role } from "@/lib/types";

const ROLES: Role[] = ["exporter", "forwarder", "broker", "transporter"];
export default function Partners() {
  const { sharing, role, dispatch, invites } = useStore();
  const [copied, setCopied] = useState("");
  const canEdit = role === "exporter";
  return (
    <>
      <PageHeader title="Partners and trust" sub="TradeLens failed because parties did not trust a platform someone else controlled. ShipSync gives each field an explicit owner-set policy." right={<Pill tone="teal">Neutral by design</Pill>} />
      <Card title="Field sharing matrix" right={<span className="text-xs text-mute">{canEdit ? "You are the data owner: toggle to change who sees what" : "Only the exporter (data owner) can edit. Switch role to try."}</span>}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line bg-canvas/60"><th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-mute">Field</th>{ROLES.map((r) => <th key={r} className="px-4 py-3"><span className="inline-flex items-center gap-2 text-xs font-semibold text-navy"><Avatar role={r} size={20} />{ROLE_LABEL[r]}</span></th>)}</tr></thead>
            <tbody>{FIELD_ORDER.map((f) => (
              <tr key={f} className="border-b border-line last:border-0"><td className="px-5 py-3 text-sm font-medium text-ink">{FIELD_LABEL[f]}</td>
                {ROLES.map((r) => { const on = sharing[f][r]; return (
                  <td key={r} className="px-4 py-2.5 text-center"><button disabled={!canEdit || r === "exporter"} onClick={() => dispatch({ t: "share", field: f, role: r })} aria-label={`${FIELD_LABEL[f]} for ${ROLE_LABEL[r]}`}
                    className={`inline-flex size-9 items-center justify-center rounded-xl transition ${on ? "bg-teal/15 text-teal" : "bg-slate-100 text-slate-400"} ${canEdit && r !== "exporter" ? "hover:ring-2 hover:ring-teal/40" : "cursor-not-allowed opacity-80"}`}>{on ? <Check size={16} /> : <Lock size={14} />}</button></td>); })}
              </tr>))}</tbody>
          </table>
        </div>
        <p className="border-t border-line px-5 py-3 text-xs text-mute">Changes apply instantly to the Documents tab, partner portal links and the assistant. Every change to a shipment is also written to the hash-chained audit ledger.</p>
      </Card>
      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Card title="Partner network and scorecards" className="xl:col-span-2">
          <table className="w-full text-left text-sm"><thead><tr className="border-b border-line bg-canvas/60 text-[11px] uppercase tracking-wider text-mute"><th className="px-5 py-3">Partner</th><th>Role</th><th>Avg response</th><th className="pr-5">Document error rate</th></tr></thead>
            <tbody>{HISTORY.partners.map((p) => (
              <tr key={p.name} className="border-b border-line last:border-0"><td className="px-5 py-3 font-medium text-navy">{p.name}</td>
                <td><span className="inline-flex items-center gap-1.5 text-xs"><span className="size-2 rounded-full" style={{ background: ROLE_COLOR[p.role as Role] }} />{ROLE_LABEL[p.role as Role]}</span></td>
                <td className="text-xs">{p.respHrs}h</td>
                <td className="pr-5"><div className="flex items-center gap-2"><div className="h-1.5 w-24 rounded-full bg-line"><div className="h-1.5 rounded-full" style={{ width: `${Math.min(100, p.errRate * 4)}%`, background: p.errRate > 12 ? "#dc2626" : p.errRate > 6 ? "#f59e0b" : "#16a34a" }} /></div><span className="text-xs">{p.errRate}%</span></div></td></tr>))}</tbody></table>
          <p className="border-t border-line px-5 py-3 text-[11px] text-mute">Sample data for illustration.</p>
        </Card>
        <Card title="Invite links (no login needed)">
          <ul className="divide-y divide-line">
            {invites.length === 0 && <li className="p-5 text-sm text-mute">Create a shipment to generate partner links.</li>}
            {invites.slice(0, 8).map((i) => { const link = `/p/${i.ship}-${i.role}`; return (
              <li key={i.id} className="flex items-center gap-2 px-5 py-3"><div className="min-w-0 flex-1"><div className="text-xs font-semibold text-navy">{i.ship} · {ROLE_LABEL[i.role]}</div><a className="block truncate text-[11px] text-teal" href={link}>{link}</a></div>
                <button onClick={() => { navigator.clipboard?.writeText(location.origin + link); setCopied(i.id); }} className="rounded-lg border border-line p-1.5">{copied === i.id ? <Check size={13} /> : <Copy size={13} />}</button></li>); })}
          </ul>
          <p className="border-t border-line px-5 py-3 text-[11px] text-mute"><Minus size={11} className="mr-1 inline" />Demo links grant the demo role, not real authentication. Production uses signed, expiring tokens.</p>
        </Card>
      </div>
    </>
  );
}
