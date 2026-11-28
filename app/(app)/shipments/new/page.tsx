"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy } from "lucide-react";
import { useStore } from "@/lib/store";
import { chain } from "@/lib/seed";
import { HS_TABLE } from "@/lib/rules";
import { Card, PageHeader } from "@/components/ui";
import { ROLE_LABEL } from "@/lib/engine";
import { Role, Shipment } from "@/lib/types";

const LOAD = [["INMAA1", "Chennai", 80.27, 13.08], ["INCOK1", "Kochi", 76.27, 9.93], ["INNSA1", "Nhava Sheva", 72.95, 18.95], ["INMUN1", "Mundra", 69.7, 22.74]] as const;
const SUEZ: [number, number][] = [[45, 12.8], [43.4, 12.6], [38, 20], [32.6, 29.9], [32.3, 31.3], [22, 35], [11, 37.6], [-5.6, 36], [-9.5, 37], [-9.5, 43], [-4.5, 48.5], [1.2, 51.2]];
const DEST: { code: string; name: string; c: [number, number]; via: [number, number][]; days: number }[] = [
  { code: "DEHAM", name: "Hamburg, DE", c: [9.99, 53.55], via: [...SUEZ, [5, 54]], days: 26 }, { code: "NLRTM", name: "Rotterdam, NL", c: [4.48, 51.92], via: SUEZ, days: 24 },
  { code: "AEJEA", name: "Jebel Ali, AE", c: [55.03, 25.0], via: [], days: 7 }, { code: "SAJED", name: "Jeddah, SA", c: [39.17, 21.49], via: [[45, 12.8], [43.4, 12.6]], days: 9 },
  { code: "SGSIN", name: "Singapore, SG", c: [103.82, 1.26], via: [], days: 10 }, { code: "USNYC", name: "New York, US", c: [-74.0, 40.7], via: [...SUEZ, [-20, 48], [-45, 45]], days: 34 },
];
const H = 3600e3;
const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (<label className="block"><span className="mb-1 block text-xs font-semibold text-mute">{label}</span>{children}</label>);
const inp = "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal focus:ring-2 focus:ring-teal/20";

export default function NewShipment() {
  const { ships, dispatch } = useStore();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ product: "Cotton hosiery", hs: "6109", value: 2500000, containers: 1, ctype: "40HC", weight: 1800, packages: 60, consignee: "Nordwind Handels GmbH", incoterm: "FOB", load: 0, dest: 0, cutoffH: 72, typo: true,
    exporter: "Your Exporter Pvt Ltd", forwarder: "Meridian Freight", broker: "Rao & Sons CHA", transporter: "BlueLine Carriers" });
  const [links, setLinks] = useState<string[]>([]);
  const [created, setCreated] = useState("");
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const id = `SH-${1045 + ships.filter((s) => Number(s.id.slice(3)) >= 1045).length}`;
  const create = () => {
    const now = Date.now(), L = LOAD[f.load], D = DEST[f.dest];
    const w = (n: number) => `${n.toLocaleString("en-US")} kg`;
    const val = `USD ${Math.round(f.value / 83).toLocaleString("en-US")}`;
    const ship: Shipment = {
      id, product: f.product, hsPrefix: f.hs, from: `${L[1]}, IN`, to: D.name, mode: "Sea", cutoff: now + f.cutoffH * H,
      parties: { exporter: f.exporter, forwarder: f.forwarder, broker: f.broker, transporter: f.transporter },
      iec: "AABCN1234F", gstin: "27AABCN1234F1Z5", loadPort: { code: L[0], name: L[1], coord: [L[2], L[3]] }, dischPort: { code: D.code, name: D.name.split(",")[0], coord: D.c }, via: D.via,
      containers: f.containers, containerType: f.ctype, valueInr: f.value, transitDays: D.days, docs: [],
      pending: {
        invoice: { grossWeight: w(f.weight), packages: String(f.packages), hsCode: `${f.hs}.10`, consignee: f.consignee, incoterm: f.incoterm, invoiceValue: val },
        packing: { grossWeight: w(f.typo ? Math.round(f.weight * 0.97) : f.weight), packages: String(f.packages), hsCode: `${f.hs}.10`, consignee: f.consignee },
        booking: { grossWeight: w(f.weight), packages: String(f.packages), consignee: f.consignee, incoterm: f.incoterm },
        shippingBill: { grossWeight: w(f.weight), hsCode: `${f.hs}.10`, consignee: f.consignee, invoiceValue: val },
      },
      tasks: [
        { id: "t1", title: "Upload commercial invoice", owner: "exporter", due: now + 6 * H, done: false },
        { id: "t2", title: "Upload packing list", owner: "exporter", due: now + 6 * H, done: false },
        { id: "t3", title: "Confirm booking with carrier", owner: "forwarder", due: now + 12 * H, done: false },
        { id: "t4", title: "Prepare and file shipping bill", owner: "broker", due: now + (f.cutoffH - 12) * H, done: false, requires: "clean" },
        { id: "t5", title: "Arrange pickup and gate-in at port", owner: "transporter", due: now + (f.cutoffH - 6) * H, done: false, requires: "filed" },
      ],
      milestones: (["booked", "docsReady", "filed", "gateIn", "sailed", "delivered"] as const).map((key) => ({ key, label: { booked: "Booked", docsReady: "Docs ready", filed: "Customs filed", gateIn: "Gate-in", sailed: "Sailed", delivered: "Delivered" }[key] })),
      activity: chain([{ at: now, role: "exporter", text: `Created shipment ${id}` }]), messages: [],
    };
    dispatch({ t: "create", ship });
    (["exporter", "forwarder", "broker", "transporter"] as Role[]).forEach((r) => dispatch({ t: "invite", id, role: r }));
    setLinks(["exporter", "forwarder", "broker", "transporter"].map((r) => `${location.origin}/p/${id}-${r}`));
    setCreated(id);
    setStep(4);
  };
  const steps = ["Cargo", "Lane", "Parties", "Review"];
  return (
    <>
      <PageHeader title="New shipment" sub="Create one record, invite every party by link. Partners need no account or ERP." />
      <div className="mb-6 flex items-center gap-2">
        {steps.map((s, i) => (<div key={s} className="flex items-center gap-2"><span className={`flex size-7 items-center justify-center rounded-full text-xs font-semibold ${step >= i ? "bg-teal text-white" : "bg-line text-mute"}`}>{step > i ? <Check size={14} /> : i + 1}</span><span className={`text-sm font-medium ${step === i ? "text-navy" : "text-mute"}`}>{s}</span>{i < 3 && <span className="mx-2 h-px w-8 bg-line" />}</div>))}
      </div>
      {step < 4 && (
        <Card><div className="grid gap-4 p-6 md:grid-cols-2">
          {step === 0 && (<>
            <Field label="Product"><input className={inp} value={f.product} onChange={(e) => set("product", e.target.value)} /></Field>
            <Field label="HS chapter (sample table)"><select className={inp} value={f.hs} onChange={(e) => set("hs", e.target.value)}>{Object.entries(HS_TABLE).map(([k, v]) => <option key={k} value={k}>{k} {v}</option>)}</select></Field>
            <Field label="Cargo value (₹)"><input type="number" className={inp} value={f.value} onChange={(e) => set("value", Number(e.target.value))} /></Field>
            <Field label="Gross weight (kg)"><input type="number" className={inp} value={f.weight} onChange={(e) => set("weight", Number(e.target.value))} /></Field>
            <Field label="Packages"><input type="number" className={inp} value={f.packages} onChange={(e) => set("packages", Number(e.target.value))} /></Field>
            <Field label="Containers"><div className="flex gap-2"><input type="number" min={1} className={inp} value={f.containers} onChange={(e) => set("containers", Number(e.target.value))} /><select className={inp} value={f.ctype} onChange={(e) => set("ctype", e.target.value)}><option>20GP</option><option>40GP</option><option>40HC</option></select></div></Field>
          </>)}
          {step === 1 && (<>
            <Field label="Port of loading"><select className={inp} value={f.load} onChange={(e) => set("load", Number(e.target.value))}>{LOAD.map((l, i) => <option key={l[0]} value={i}>{l[1]} ({l[0]})</option>)}</select></Field>
            <Field label="Port of discharge"><select className={inp} value={f.dest} onChange={(e) => set("dest", Number(e.target.value))}>{DEST.map((d, i) => <option key={d.code} value={i}>{d.name} ({d.code})</option>)}</select></Field>
            <Field label="Consignee"><input className={inp} value={f.consignee} onChange={(e) => set("consignee", e.target.value)} /></Field>
            <Field label="Incoterm"><select className={inp} value={f.incoterm} onChange={(e) => set("incoterm", e.target.value)}><option>FOB</option><option>CIF</option><option>CFR</option><option>EXW</option></select></Field>
            <Field label="Hours to port cut-off"><input type="number" className={inp} value={f.cutoffH} onChange={(e) => set("cutoffH", Number(e.target.value))} /></Field>
          </>)}
          {step === 2 && (<>
            {(["exporter", "forwarder", "broker", "transporter"] as Role[]).map((r) => (<Field key={r} label={ROLE_LABEL[r]}><input className={inp} value={f[r]} onChange={(e) => set(r, e.target.value)} /></Field>))}
          </>)}
          {step === 3 && (<div className="md:col-span-2">
            <dl className="grid gap-x-8 gap-y-2 text-sm md:grid-cols-2">{[["Shipment", id], ["Product", `${f.product} (HS ${f.hs})`], ["Lane", `${LOAD[f.load][1]} to ${DEST[f.dest].name}`], ["Load", `${f.containers} x ${f.ctype}, ${f.weight} kg, ${f.packages} packages`], ["Cut-off", `in ${f.cutoffH} hours`], ["Parties", `${f.exporter}, ${f.forwarder}, ${f.broker}, ${f.transporter}`]].map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-line py-2"><dt className="text-mute">{k}</dt><dd className="text-right font-medium text-navy">{v}</dd></div>)}</dl>
            <label className="mt-5 flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm"><input type="checkbox" checked={f.typo} onChange={(e) => set("typo", e.target.checked)} className="mt-0.5 accent-teal" /><span><b className="text-navy">Demo helper:</b> make the sample packing list 3% lighter than the invoice, so pre-flight has something to catch.</span></label>
          </div>)}
        </div>
        <div className="flex justify-between border-t border-line px-6 py-4">
          <button disabled={step === 0} onClick={() => setStep(step - 1)} className="flex items-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm font-medium disabled:opacity-40"><ArrowLeft size={15} />Back</button>
          {step < 3 ? <button onClick={() => setStep(step + 1)} className="flex items-center gap-2 rounded-xl bg-navy px-5 py-2.5 text-sm font-semibold text-white">Next<ArrowRight size={15} /></button>
            : <button onClick={create} className="flex items-center gap-2 rounded-xl bg-teal px-5 py-2.5 text-sm font-semibold text-white"><Check size={15} />Create and invite</button>}
        </div></Card>
      )}
      {step === 4 && (
        <Card title={`${created} created. Share these partner links`}>
          <ul className="divide-y divide-line">{links.map((l, i) => { const r = ["exporter", "forwarder", "broker", "transporter"][i] as Role; return (
            <li key={l} className="flex items-center gap-3 px-5 py-3.5"><span className="w-36 text-sm font-semibold text-navy">{ROLE_LABEL[r]}</span><code className="min-w-0 flex-1 truncate rounded-lg bg-canvas px-3 py-2 text-xs">{l}</code>
              <button onClick={() => navigator.clipboard?.writeText(l)} className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-medium"><Copy size={13} />Copy</button></li>); })}</ul>
          <div className="flex justify-end gap-3 border-t border-line p-5"><button onClick={() => router.push(`/shipments/${created}`)} className="rounded-xl bg-navy px-5 py-2.5 text-sm font-semibold text-white">Open shipment</button></div>
        </Card>
      )}
    </>
  );
}
