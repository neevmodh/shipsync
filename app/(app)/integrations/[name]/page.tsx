"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Banknote, Check, Copy, ExternalLink, Mail, RefreshCw, Send } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useStore } from "@/lib/store";
import { evaluate } from "@/lib/rules";
import { costModel } from "@/lib/costs";
import { DOC_LABEL, DOC_ORDER } from "@/lib/engine";
import { ago, Card, inr, Kpi, PageHeader, Pill } from "@/components/ui";
import WorldMap from "@/components/WorldMap";
import { CONNECTORS } from "@/lib/connectors";
import { Shipment } from "@/lib/types";

const Json = ({ v }: { v: unknown }) => <pre className="max-h-[300px] overflow-auto rounded-xl bg-navy p-4 text-xs leading-relaxed text-teal">{JSON.stringify(v, null, 2)}</pre>;
const Row = ({ k, v }: { k: string; v: React.ReactNode }) => <div className="flex justify-between gap-4 border-b border-line py-2.5 text-sm last:border-0"><span className="text-mute">{k}</span><span className="text-right font-medium text-navy">{v}</span></div>;
const Btn = ({ children, onClick, disabled, tone = "teal" }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; tone?: "teal" | "navy" }) => (
  <button onClick={onClick} disabled={disabled} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition enabled:hover:brightness-95 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 ${tone === "teal" ? "bg-teal" : "bg-navy"}`}>{children}</button>);
const lastMilestone = (s: Shipment) => [...s.milestones].reverse().find((m) => m.at)?.label ?? "Draft";

function LogiSys({ s }: { s: Shipment }) {
  const { pushed, integ, dispatch, now } = useStore();
  const a = evaluate(s, now || Date.now());
  const p = pushed[s.id];
  const payload = { source: "shipsync", shipmentId: s.id, readiness: a.score, clearToShip: a.clean, customer: s.parties.exporter, pol: s.loadPort.code, pod: s.dischPort.code, containers: `${s.containers}x${s.containerType}`, documents: s.docs.map((d) => d.name), milestones: s.milestones.filter((m) => m.at).map((m) => m.key) };
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Card title="1. Payload sent to Logi-Sys" right={<Pill tone={a.clean ? "green" : "amber"}>{a.clean ? "Cleared" : "Draft job"}</Pill>}><div className="space-y-4 p-5"><Json v={payload} /><Btn onClick={() => dispatch({ t: "push", id: s.id })}><Send size={15} />{p ? "Push again" : "Push to Logi-Sys"}</Btn></div></Card>
      <Card title="2. Job in Logi-Sys (simulated view)">
        {!p ? <p className="p-8 text-center text-sm text-mute">No job yet. Push the shipment to create one.</p> : (
          <div className="p-5"><Row k="Job number" v={p.ref} /><Row k="Customer" v={s.parties.exporter} /><Row k="Route" v={`${s.loadPort.code} to ${s.dischPort.code}`} /><Row k="Cargo" v={`${s.containers} x ${s.containerType}`} /><Row k="Attachments" v={`${s.docs.length} documents`} /><Row k="Status" v={<Pill tone="teal">{lastMilestone(s)}</Pill>} /><Row k="Created" v={ago(p.at)} /><Row k="Last status sync" v={integ.lsync[s.id] ? ago(integ.lsync[s.id]) : "never"} />
            <div className="mt-4"><Btn tone="navy" onClick={() => dispatch({ t: "integ", kind: "lsync", id: s.id })}><RefreshCw size={15} />Sync status back from ShipSync</Btn></div></div>)}
      </Card>
    </div>
  );
}
function LogiTrack({ s }: { s: Shipment }) {
  const { integ, dispatch } = useStore();
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => setOrigin(location.origin), []);
  const link = `${origin}/track/${s.id}`;
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Card title="Consignee tracking link"><div className="space-y-4 p-5">
        <div className="flex items-center gap-2"><code className="min-w-0 flex-1 truncate rounded-xl bg-canvas px-3.5 py-3 text-sm">{link}</code><button onClick={() => { navigator.clipboard?.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="rounded-xl border border-line p-3">{copied ? <Check size={16} className="text-green-600" /> : <Copy size={16} />}</button></div>
        <div className="flex gap-3"><Link href={`/track/${s.id}`} target="_blank"><Btn tone="navy" onClick={() => {}}><ExternalLink size={15} />Open page</Btn></Link><Btn onClick={() => dispatch({ t: "integ", kind: "notify", id: s.id })}><Mail size={15} />Send to consignee</Btn></div>
        <p className="text-xs text-mute">The page shows route, ETA and milestones only. Commercial values, tariff codes and party details are never shown.</p>
        <div className="rounded-xl bg-canvas p-3 text-xs"><div className="mb-1 font-semibold text-navy">Embed in a portal</div><code className="break-all">{`<iframe src="${link}" width="100%" height="640"></iframe>`}</code></div></div></Card>
      <Card title="E-mail preview (simulated)" right={integ.notified[s.id] ? <Pill tone="green">Sent {ago(integ.notified[s.id])}</Pill> : <Pill>Not sent</Pill>}>
        <div className="p-5 text-sm"><div className="space-y-1 border-b border-line pb-3 text-xs text-mute"><div>To: consignee@{s.parties.exporter.split(" ")[0].toLowerCase()}-buyer.example</div><div>Subject: Your shipment {s.id} is on its way</div></div>
          <div className="space-y-3 pt-4 leading-relaxed"><p>Hello,</p><p>Your shipment <b>{s.id}</b> ({s.product}) is travelling from {s.loadPort.name} to {s.dischPort.name}. Current status: <b>{lastMilestone(s)}</b>.</p><p>Track it live, no login needed: <span className="text-blue-600 underline">{link}</span></p><p className="text-mute">Sent via ShipSync (LogiTRACK style).</p></div></div></Card>
    </div>
  );
}
function LogiBridge({ s }: { s: Shipment }) {
  const { integ, dispatch, now } = useStore();
  const a = evaluate(s, now || Date.now());
  const b = integ.bridge[s.id];
  const value = s.docs.find((d) => d.type === "invoice")?.fields.invoiceValue ?? "n/a";
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Card title="Document package" right={<Pill tone={a.clean ? "green" : "red"}>{a.clean ? "Clear to ship" : "Blocked by pre-flight"}</Pill>}><div className="p-5">
        {DOC_ORDER.map((t) => { const d = s.docs.find((x) => x.type === t); return <Row key={t} k={DOC_LABEL[t]} v={d ? <span className="flex items-center gap-1.5 text-green-600"><Check size={14} />{d.name}</span> : <span className="text-amber-600">missing</span>} />; })}
        <div className="mt-4 rounded-xl bg-canvas p-4 text-sm"><div className="mb-2 font-semibold text-navy">E-invoice (draft)</div><Row k="Invoice no." v={`EI-${s.id}`} /><Row k="Supplier GSTIN" v={s.gstin} /><Row k="Value" v={value} /><Row k="HS code" v={s.docs.find((d) => d.fields.hsCode)?.fields.hsCode ?? "n/a"} /></div>
        <div className="mt-4"><Btn onClick={() => dispatch({ t: "integ", kind: "bridge", id: s.id })} disabled={!a.clean}><Send size={15} />{b ? "Send again" : "Hand off package"}</Btn>{!a.clean && <p className="mt-2 text-xs text-amber-700">Resolve every pre-flight blocker first, so wrong documents are never forwarded.</p>}</div></div></Card>
      <Card title="Hand-off receipt">
        {!b ? <p className="p-8 text-center text-sm text-mute">Nothing sent yet.</p> : (
          <div className="p-5"><Row k="Reference" v={b.ref} /><Row k="E-invoice IRN (SHA-256)" v={<code className="text-xs">{b.irn.slice(0, 24)}...</code>} /><Row k="Sent" v={ago(b.at)} />
            <div className="mt-4 space-y-2">{b.targets.map((t) => <div key={t} className="flex items-center justify-between rounded-xl bg-green-50 px-4 py-2.5 text-sm"><span className="font-medium text-navy">{t}</span><span className="flex items-center gap-1 text-xs font-semibold text-green-700"><Check size={14} />Received</span></div>)}</div></div>)}
      </Card>
    </div>
  );
}
function LogiBrain() {
  const { ships, integ, dispatch, now, assumptions } = useStore();
  const n = now || Date.now();
  const rows = ships.map((s) => { const a = evaluate(s, n); return { s, a, c: costModel(s, a, assumptions, n) }; });
  const kinds = ["missing", "mismatch", "overdue", "compliance"].map((k) => ({ k, n: rows.reduce((x, r) => x + r.a.blockers.filter((b) => b.kind === k).length, 0) }));
  const kpis = { shipments: ships.length, avgReadiness: Math.round(rows.reduce((x, r) => x + r.a.score, 0) / rows.length), clearToShip: rows.filter((r) => r.a.clean).length, openBlockers: kinds.reduce((x, y) => x + y.n, 0), expectedDelayCostInr: Math.round(rows.reduce((x, r) => x + r.c.expected, 0)), blockersByKind: Object.fromEntries(kinds.map((k) => [k.k, k.n])) };
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-4"><Kpi label="Avg readiness" value={`${kpis.avgReadiness}%`} /><Kpi label="Clear to ship" value={`${kpis.clearToShip}/${kpis.shipments}`} tone="text-green-600" /><Kpi label="Open blockers" value={String(kpis.openBlockers)} tone="text-amber-600" /><Kpi label="Expected delay cost" value={inr(kpis.expectedDelayCostInr)} tone="text-red-600" /></div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Blockers by type (BI preview)"><div className="h-[260px] p-4"><ResponsiveContainer width="100%" height="100%"><BarChart data={kinds}><CartesianGrid vertical={false} stroke="#e2e8f0" /><XAxis dataKey="k" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={28} /><Tooltip /><Bar dataKey="n" fill="#12b5a6" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div></Card>
        <Card title="KPI feed payload" right={integ.brain.at ? <Pill tone="green">Last sync {ago(integ.brain.at)} · {integ.brain.count}x</Pill> : <Pill>Not synced</Pill>}><div className="space-y-4 p-5"><Json v={{ source: "shipsync", generatedAt: new Date(n).toISOString(), kpis }} /><Btn onClick={() => dispatch({ t: "brain" })}><RefreshCw size={15} />Sync KPIs to LogiBRAIN</Btn></div></Card>
      </div>
    </div>
  );
}
function Icegate({ s }: { s: Shipment }) {
  const { integ, dispatch } = useStore();
  const ic = integ.icegate[s.id];
  const at = (k: string) => s.milestones.find((m) => m.key === k)?.at;
  const filed = at("filed"), gate = at("gateIn"), sailed = at("sailed");
  const steps = [["Shipping bill filed", filed], ["Assessment complete", filed ? filed + 30 * 60e3 : undefined], ["Let Export Order (LEO) granted", gate ? gate - 3600e3 : undefined], ["Shipped on board", sailed]] as const;
  const sb = `SB-${s.id.slice(3)}-${new Date().getFullYear()}`;
  const resp = { shippingBillNo: sb, iec: s.iec, port: s.loadPort.code, status: steps.filter((x) => x[1]).slice(-1)[0]?.[0] ?? "Not filed", events: steps.filter((x) => x[1]).map((x) => ({ event: x[0], at: new Date(x[1] as number).toISOString() })) };
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Card title="Query ICEGATE / ULIP (simulated)"><div className="space-y-4 p-5"><Row k="Shipping bill no." v={sb} /><Row k="IEC" v={s.iec} /><Row k="Port of loading" v={`${s.loadPort.name} (${s.loadPort.code})`} />
        <Btn onClick={() => dispatch({ t: "integ", kind: "icegate", id: s.id })}><RefreshCw size={15} />Check status</Btn><p className="text-xs text-mute">Status is derived from this shipment's milestones. A real integration needs ULIP onboarding and an NDA.</p>
        {ic && <Json v={resp} />}</div></Card>
      <Card title="Status timeline" right={ic ? <Pill tone="green">Checked {ago(ic.at)} · {ic.checks}x</Pill> : <Pill>Not checked</Pill>}>
        {!ic ? <p className="p-8 text-center text-sm text-mute">Run a status check to see the timeline.</p> : <ul className="divide-y divide-line">{steps.map(([l, t]) => (<li key={l} className="flex items-center gap-3 px-5 py-4"><span className={`flex size-7 items-center justify-center rounded-full ${t ? "bg-teal text-white" : "border-2 border-line"}`}>{t && <Check size={14} />}</span><span className={`flex-1 text-sm ${t ? "font-medium text-navy" : "text-mute"}`}>{l}</span><span className="text-xs text-mute">{t ? new Date(t).toLocaleString([], { dateStyle: "short", timeStyle: "short" }) : "pending"}</span></li>))}</ul>}
      </Card>
    </div>
  );
}
function Carrier({ s }: { s: Shipment }) {
  const { integ, dispatch, now } = useStore();
  const [carrier, setCarrier] = useState("Sample Line A");
  const c = integ.carrier[s.id];
  const n = now || Date.now();
  const at = (k: string) => s.milestones.find((m) => m.key === k)?.at;
  const sailed = at("sailed");
  const prog = sailed ? Math.min(1, (n - sailed) / (s.transitDays * 864e5)) : 0;
  const ev: { t: number; text: string }[] = [];
  if (at("booked")) ev.push({ t: at("booked") as number, text: `Booking confirmed with ${carrier}` });
  if (at("gateIn")) ev.push({ t: at("gateIn") as number, text: `Container gated in at ${s.loadPort.name}` });
  if (sailed) { ev.push({ t: sailed, text: `Vessel departed ${s.loadPort.name}` }); if (c) ev.push({ t: c.at, text: `Position update: ${Math.round(prog * 100)}% of voyage complete` }); }
  if (at("delivered")) ev.push({ t: at("delivered") as number, text: `Arrived ${s.dischPort.name}` });
  ev.sort((x, y) => y.t - x.t);
  const eta = new Date((sailed ?? Math.max(n, s.cutoff)) + s.transitDays * 864e5).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
  return (
    <div className="grid gap-5 xl:grid-cols-5">
      <Card title="Vessel position" className="xl:col-span-3"><div className="space-y-4 p-4"><WorldMap height={330} routes={[{ id: s.id, color: "#12b5a6", points: [s.loadPort.coord, ...s.via, s.dischPort.coord], progress: sailed ? prog : undefined, highlight: true, label: s.dischPort.name }]} />
        <div className="flex flex-wrap items-center gap-3"><select value={carrier} onChange={(e) => setCarrier(e.target.value)} className="rounded-xl border border-line bg-white px-3 py-2.5 text-sm">{["Sample Line A", "Sample Line B", "Sample Line C"].map((x) => <option key={x}>{x}</option>)}</select><Btn onClick={() => dispatch({ t: "integ", kind: "carrier", id: s.id })}><RefreshCw size={15} />Refresh events</Btn>{c && <span className="text-xs text-mute">Updated {ago(c.at)} · {c.refreshes} refresh(es)</span>}</div></div></Card>
      <Card title="Carrier events" className="xl:col-span-2" right={<Pill tone="slate">ETA {eta}</Pill>}>
        {!c ? <p className="p-8 text-center text-sm text-mute">No feed yet. Click refresh to pull events from the simulated carrier API.</p> : <ul className="divide-y divide-line">{ev.length === 0 && <li className="p-6 text-sm text-mute">No events yet for this shipment.</li>}{ev.map((e, i) => (<li key={i} className="px-5 py-3.5"><div className="text-sm font-medium text-navy">{e.text}</div><div className="text-xs text-mute">{new Date(e.t).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</div></li>))}</ul>}
        <p className="border-t border-line px-5 py-3 text-[11px] text-mute">Carrier names are placeholders. Events are generated from the shipment's own milestones.</p>
      </Card>
    </div>
  );
}
function Bharat({ s }: { s: Shipment }) {
  const { integ, dispatch } = useStore();
  const [method, setMethod] = useState("UPI");
  const pay = integ.pay[s.id];
  const freight = s.containers * 62000, gst = Math.round(freight * 0.18), total = freight + gst;
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Card title="Freight invoice"><div className="p-5"><Row k="Invoice no." v={`FI-${s.id}`} /><Row k="Billed by" v={s.parties.forwarder} /><Row k="Billed to" v={s.parties.exporter} /><Row k={`Ocean freight (${s.containers} x ${s.containerType})`} v={inr(freight)} /><Row k="GST @ 18%" v={inr(gst)} /><Row k="Total" v={<b className="text-lg">{inr(total)}</b>} />
        <div className="mt-4 flex items-center gap-3"><select value={method} onChange={(e) => setMethod(e.target.value)} className="rounded-xl border border-line bg-white px-3 py-2.5 text-sm">{["UPI", "NEFT", "Net banking"].map((x) => <option key={x}>{x}</option>)}</select><Btn onClick={() => dispatch({ t: "pay", id: s.id, amount: total, method })} disabled={!!pay}><Banknote size={15} />{pay ? "Settled" : "Pay invoice (simulated)"}</Btn></div>
        <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">Simulation only: no real money moves, and no bank details are entered. The freight rate is an illustrative assumption.</p></div></Card>
      <Card title="Reconciliation" right={pay ? <Pill tone="green">Settled</Pill> : <Pill>Awaiting payment</Pill>}>
        {!pay ? <p className="p-8 text-center text-sm text-mute">Pay the invoice to see the reconciliation entry.</p> : (
          <div className="p-5"><Row k="Bharat Connect ref" v={pay.ref} /><Row k="Method" v={pay.method} /><Row k="Amount" v={inr(pay.amount)} /><Row k="Matched to" v={`FI-${s.id}`} /><Row k="Paid" v={ago(pay.at)} /><Row k="Ledger entry" v={<Pill tone="green">Reconciled</Pill>} /></div>)}
      </Card>
    </div>
  );
}
export default function IntegrationPage() {
  const { name } = useParams<{ name: string }>();
  const { ships } = useStore();
  const [sel, setSel] = useState(ships[0]?.id ?? "");
  const meta = CONNECTORS.find((c) => c.slug === name);
  const s = ships.find((x) => x.id === sel) ?? ships[0];
  if (!meta) return <div className="py-20 text-center text-mute">Unknown connector. <Link href="/integrations" className="text-teal">Back</Link></div>;
  const global = name === "logibrain";
  return (
    <>
      <Link href="/integrations" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-mute hover:text-navy"><ArrowLeft size={14} />All integrations</Link>
      <PageHeader title={meta.name} sub={meta.desc} right={<div className="flex items-center gap-3"><Pill tone="amber">Simulated</Pill>{!global && <select value={s.id} onChange={(e) => setSel(e.target.value)} className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-medium" aria-label="Shipment">{ships.map((x) => <option key={x.id} value={x.id}>{x.id} · {x.product}</option>)}</select>}</div>} />
      {name === "logi-sys" && <LogiSys s={s} />}{name === "logitrack" && <LogiTrack s={s} />}{name === "logibridge" && <LogiBridge s={s} />}{name === "logibrain" && <LogiBrain />}{name === "icegate" && <Icegate s={s} />}{name === "carrier" && <Carrier s={s} />}{name === "bharat-connect" && <Bharat s={s} />}
    </>
  );
}
