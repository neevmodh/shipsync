"use client";
import Link from "next/link";
import { Check, CircleAlert, Minus, Upload, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { ago, Card, inr, Kpi, PageHeader, Pill } from "@/components/ui";
import { DOC_LABEL, DOC_ORDER, DOC_OWNER, gateReason, ROLE_LABEL } from "@/lib/engine";
import { Role } from "@/lib/types";
import { costModel } from "@/lib/costs";
import { ms, left, riskPill, useRows } from "./common";

const Empty = ({ text }: { text: string }) => <div className="p-8 text-center text-sm text-mute">{text}</div>;

/* ===== EXPORTER: Document vault ===== */
function Vault() {
  const { rows } = useRows();
  const { dispatch } = useStore();
  return (
    <>
      <PageHeader eyebrow="Exporter desk" title="Document vault" sub="Every document on every shipment, who uploaded it, and what is still missing from you." />
      <div className="grid2">
        {rows.map(({ s }) => (
          <Card key={s.id} title={`${s.id} · ${s.product}`} right={<Link href={`/shipments/${s.id}/documents`} className="b sm t-teal">Open →</Link>}>
            <ul>
              {DOC_ORDER.map((t) => {
                const d = s.docs.find((x) => x.type === t);
                const mine = DOC_OWNER[t] === "exporter";
                return (
                  <li key={t} className="li !items-center">
                    <span className={`pill ${d ? "ok" : "warn"}`}>{d ? "On file" : "Missing"}</span>
                    <div className="grow"><div className="b">{DOC_LABEL[t]}</div><div className="xs mute">{d ? `${d.name} · ${ago(d.uploadedAt)}` : `Owner: ${ROLE_LABEL[DOC_OWNER[t]]}`}</div></div>
                    {!d && mine && s.pending[t] && <button className="btn b-pri" onClick={() => dispatch({ t: "upload", id: s.id, doc: t, role: "exporter" })}><Upload size={14} />Upload</button>}
                  </li>
                );
              })}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}

/* ===== EXPORTER: Cash and exposure ===== */
function Cash() {
  const { rows, n } = useRows();
  const { assumptions, integ } = useStore();
  const live = rows.filter((r) => !r.sailed);
  const exp = live.reduce((x, r) => x + r.c.expected, 0);
  const worst = live.reduce((x, r) => x + r.c.exposure, 0);
  const saved = live.reduce((x, r) => x + Math.max(0, r.c.expected - costModel(r.s, { ...r.a, blockers: [] }, assumptions, n).expected), 0);
  return (
    <>
      <PageHeader eyebrow="Exporter desk" title="Cash and exposure" sub="What delays could cost across your shipments, and what fixing blockers today would save. Figures use your editable assumptions." />
      <div className="grid4">
        <Kpi label="Expected delay cost" value={inr(exp)} tone="text-bad" />
        <Kpi label="Worst case if all missed" value={inr(worst)} />
        <Kpi label="Saved by fixing today" value={inr(saved)} tone="text-ok" />
        <Kpi label="Freight invoices settled" value={`${Object.keys(integ.pay).length}/${rows.length}`} sub="Via Bharat Connect (simulated)" />
      </div>
      <Card title="Exposure by shipment" className="mt-5">
        <div className="scroll-x"><table className="tbl" style={{ minWidth: 720 }}>
          <thead><tr><th>Shipment</th><th>Miss chance</th><th className="r">Exposure</th><th className="r">Expected</th><th>Freight invoice</th><th /></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.s.id}>
                <td><b>{r.s.id}</b><div className="xs mute">{r.s.product}</div></td>
                <td>{r.sailed ? <Pill tone="navy">Sailed</Pill> : <div className="row g8"><div className="bar" style={{ width: 70 }}><i style={{ width: `${r.c.p * 100}%`, background: r.c.p > 0.5 ? "var(--bad)" : "var(--brass)" }} /></div>{Math.round(r.c.p * 100)}%</div>}</td>
                <td className="r">{inr(r.c.exposure)}</td><td className="r b">{inr(r.c.expected)}</td>
                <td>{integ.pay[r.s.id] ? <Pill tone="green">Settled</Pill> : <Pill tone="amber">Open</Pill>}</td>
                <td className="r"><Link href={`/shipments/${r.s.id}/costs`} className="b sm t-teal">Model →</Link></td>
              </tr>
            ))}
          </tbody></table></div>
      </Card>
    </>
  );
}

/* ===== FORWARDER: Cut-off board ===== */
function Cutoffs() {
  const { rows } = useRows();
  const live = [...rows.filter((r) => !r.sailed)].sort((a, b) => a.hrs - b.hrs);
  return (
    <>
      <PageHeader eyebrow="Forwarder desk" title="Cut-off board" sub="Every open sailing against its port cut-off. Red means the cut-off is inside 24 hours." />
      <Card>
        <ul>
          {live.map((r) => (
            <li key={r.s.id} className="li !items-center" style={{ padding: "18px 20px" }}>
              <div style={{ width: 120 }}><div className="b">{r.s.id}</div><div className="xs mute">{r.s.loadPort.name}</div></div>
              <div className="grow">
                <div className="row sp xs mute"><span>Now</span><span>Cut-off in {left(r.hrs)}</span></div>
                <div className="bar mt-1" style={{ height: 14 }}><i style={{ width: `${Math.max(4, Math.min(100, (1 - r.hrs / 72) * 100))}%`, background: r.hrs < 24 ? "var(--bad)" : r.hrs < 48 ? "var(--brass)" : "var(--lagoon-d)" }} /></div>
                <div className="row g8 mt-2 wrap-f xs">{r.a.blockers.slice(0, 3).map((b) => <span key={b.id} className="rc">{b.title}</span>)}</div>
              </div>
              <div className="r" style={{ minWidth: 150 }}><span className={`pill ${riskPill(r.a.risk)}`}>{r.a.risk} risk</span><div className="xs mute mt-1">Roll-over exposure {inr(r.c.exposure)}</div></div>
              <Link href={`/shipments/${r.s.id}/preflight`} className="btn b-gh">Pre-flight</Link>
            </li>
          ))}
          {live.length === 0 && <Empty text="No open sailings." />}
        </ul>
      </Card>
    </>
  );
}

/* ===== FORWARDER: Bookings ===== */
function Bookings() {
  const { rows } = useRows();
  const { dispatch, pushed } = useStore();
  return (
    <>
      <PageHeader eyebrow="Forwarder desk" title="Bookings" sub="Confirm space, mark vessels sailed, and hand the job to Logi-Sys." />
      <div className="grid2">
        {rows.map((r) => {
          const bk = r.s.docs.find((d) => d.type === "booking");
          const canSail = r.gate && !r.sailed;
          return (
            <Card key={r.s.id} title={`${r.s.id} · ${r.s.loadPort.name} → ${r.s.dischPort.name}`} right={<span className="mono xs mute">{r.s.containers} × {r.s.containerType}</span>}>
              <div className="pad col g12">
                <div className="row sp"><span className="mute">Booking confirmation</span>{bk ? <Pill tone="green">{bk.name}</Pill> : <Pill tone="amber">Not confirmed</Pill>}</div>
                <div className="row sp"><span className="mute">Carrier</span><b>Sample Line A</b></div>
                <div className="row sp"><span className="mute">Cut-off</span><b>{r.sailed ? "Sailed" : left(r.hrs)}</b></div>
                <div className="row sp"><span className="mute">Logi-Sys job</span><b>{pushed[r.s.id]?.ref ?? "not pushed"}</b></div>
                <div className="hr" style={{ margin: "4px 0" }} />
                <div className="row g8 wrap-f">
                  {!bk && r.s.pending.booking && <button className="btn b-pri" onClick={() => dispatch({ t: "upload", id: r.s.id, doc: "booking", role: "forwarder" })}>Confirm booking</button>}
                  {canSail && <button className="btn b-dk" onClick={() => dispatch({ t: "advance", id: r.s.id, key: "sailed", role: "forwarder" })}>Mark sailed</button>}
                  <button className="btn b-gh" onClick={() => dispatch({ t: "push", id: r.s.id })}>Push to Logi-Sys</button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}

/* ===== BROKER: Filing queue (steps) ===== */
function Filing() {
  const { rows } = useRows();
  const { dispatch, integ } = useStore();
  return (
    <>
      <PageHeader eyebrow="Customs broker desk" title="Filing queue" sub="Each shipment walks four steps. You can only file once pre-flight is clear." />
      <div className="col g20">
        {rows.map((r) => {
          const task = r.s.tasks.find((t) => t.requires === "clean");
          const bill = r.hasDoc("shippingBill");
          const ice = integ.icegate[r.s.id];
          const steps = [
            { l: "Shipping bill drafted", ok: bill }, { l: "Pre-flight clear", ok: r.a.clean }, { l: "Filed with customs", ok: r.filed }, { l: "Let Export Order", ok: r.gate || r.sailed },
          ];
          return (
            <Card key={r.s.id} title={`${r.s.id} · ${r.s.product}`} right={<span className={`pill ${r.filed ? "navy" : r.a.clean ? "ok" : "bad"}`}>{r.filed ? "Filed" : r.a.clean ? "Ready" : `${r.a.blockers.length} blockers`}</span>}>
              <div className="pad">
                <div className="row" style={{ alignItems: "flex-start" }}>
                  {steps.map((st, i) => (
                    <div key={st.l} className="grow c"><span className="flag" style={{ ["--rc" as string]: st.ok ? "var(--lagoon-d)" : "#8aa3a0" }}>{st.ok ? "✓" : i + 1}</span><div className={`xs mt-2 ${st.ok ? "b" : "mute"}`}>{st.l}</div></div>
                  ))}
                </div>
                <div className="row g8 wrap-f mt-4">
                  {!bill && r.s.pending.shippingBill && <button className="btn b-gh" onClick={() => dispatch({ t: "upload", id: r.s.id, doc: "shippingBill", role: "broker" })}>Upload shipping bill</button>}
                  {task && !r.filed && <button disabled={!r.a.clean} className="btn b-pri disabled:opacity-40" onClick={() => dispatch({ t: "done", id: r.s.id, task: task.id, role: "broker" })}>File shipping bill</button>}
                  <button className="btn b-gh" onClick={() => dispatch({ t: "integ", kind: "icegate", id: r.s.id })}>Check ICEGATE (simulated)</button>
                  <Link href={`/shipments/${r.s.id}/preflight`} className="btn b-gh">Pre-flight</Link>
                </div>
                {ice && <p className="xs mute mt-3">ICEGATE checked {ago(ice.at)}: status follows this shipment's milestones ({r.filed ? "filed" : "not filed"}).</p>}
                {!r.a.clean && !r.filed && <p className="xs t-warn mt-3">Blocked by: {r.a.blockers.map((b) => `${b.title} (${ROLE_LABEL[b.owner]})`).join("; ")}</p>}
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}

/* ===== BROKER: Compliance desk (rule matrix) ===== */
const RULE_COLS: [string, string][] = [["weight", "Weight"], ["packages", "Packages"], ["consignee", "Consignee"], ["incoterm", "Incoterm"], ["hsCode", "HS code"], ["invoiceValue", "Value"], ["iec", "IEC"], ["gstin", "GSTIN"], ["hsfit", "HS fit"], ["ports", "Ports"], ["window", "Window"]];
function Compliance() {
  const { rows } = useRows();
  const cell = (r: ReturnType<typeof useRows>["rows"][number], id: string) => {
    const x = r.a.rules?.find((q) => q.id === id);
    if (!x) return <Minus size={14} className="mx-auto text-[#9fb6b2]" />;
    return x.status === "pass" ? <Check size={16} className="mx-auto text-ok" /> : x.status === "warn" ? <CircleAlert size={16} className="mx-auto text-warn" /> : <X size={16} className="mx-auto text-bad" />;
  };
  return (
    <>
      <PageHeader eyebrow="Customs broker desk" title="Compliance desk" sub="Every pre-flight rule across every shipment on one grid. Rules use a small sample tariff table and format checks; they are not legal or customs advice." />
      <Card>
        <div className="scroll-x"><table className="tbl" style={{ minWidth: 900 }}>
          <thead><tr><th>Shipment</th>{RULE_COLS.map(([, l]) => <th key={l} className="c" style={{ padding: "11px 8px" }}>{l}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.s.id}><td><Link href={`/shipments/${r.s.id}/preflight`} className="b" style={{ color: "var(--deep)" }}>{r.s.id}</Link><div className="xs mute">{r.s.product}</div></td>{RULE_COLS.map(([id]) => <td key={id} className="c" style={{ padding: "13px 8px" }}>{cell(r, id)}</td>)}</tr>
            ))}
          </tbody></table></div>
        <div className="row g16 xs mute" style={{ padding: "12px 20px", borderTop: "1px solid var(--line)" }}><span className="row g4"><Check size={14} className="text-ok" />pass</span><span className="row g4"><CircleAlert size={14} className="text-warn" />warning</span><span className="row g4"><X size={14} className="text-bad" />fail</span><span className="row g4"><Minus size={14} />not yet checkable</span></div>
      </Card>
    </>
  );
}

/* ===== TRANSPORTER: Pickup schedule ===== */
function Pickups() {
  const { rows } = useRows();
  const { dispatch } = useStore();
  const live = [...rows.filter((r) => !r.sailed)].sort((a, b) => a.hrs - b.hrs);
  return (
    <>
      <PageHeader eyebrow="Transporter desk" title="Pickup schedule" sub="Sorted by port cut-off. Gate-in unlocks once customs has filed." />
      <div className="grid2">
        {live.map((r) => {
          const task = r.s.tasks.find((t) => t.owner === "transporter" && !t.done);
          const why = task ? gateReason(r.s, task.id, r.a) : null;
          return (
            <Card key={r.s.id} title={`${r.s.id} · ${r.s.loadPort.name}`} right={<span className={`b sm ${r.hrs < 24 ? "t-bad" : ""}`}>Cut-off {left(r.hrs)}</span>}>
              <div className="pad col g12">
                <div className="row sp"><span className="mute">Route</span><b>{r.s.loadPort.code} → {r.s.dischPort.code}</b></div>
                <div className="row sp"><span className="mute">Load</span><b>{r.s.containers} × {r.s.containerType}</b></div>
                <div className="row sp"><span className="mute">Customs</span>{r.filed ? <Pill tone="green">Filed</Pill> : <Pill tone="amber">Not filed yet</Pill>}</div>
                <div className="row sp"><span className="mute">Gate-in</span>{r.gate ? <Pill tone="green">Done</Pill> : <Pill tone="slate">Pending</Pill>}</div>
                {why && <p className="xs t-warn row g8"><CircleAlert size={13} />{why}</p>}
                {task && <button disabled={!!why} className="btn b-pri disabled:cursor-not-allowed disabled:opacity-40" onClick={() => dispatch({ t: "done", id: r.s.id, task: task.id, role: "transporter" })}>Mark gate-in at port</button>}
              </div>
            </Card>
          );
        })}
        {live.length === 0 && <Card><Empty text="No open pickups." /></Card>}
      </div>
    </>
  );
}

/* ===== TRANSPORTER: Proof of delivery ===== */
function Pod() {
  const { rows } = useRows();
  const { dispatch } = useStore();
  return (
    <>
      <PageHeader eyebrow="Transporter desk" title="Proof of delivery" sub="Gate-in and delivery evidence per shipment. Upload proof once the cargo has arrived." />
      <Card>
        <div className="scroll-x"><table className="tbl" style={{ minWidth: 720 }}>
          <thead><tr><th>Shipment</th><th>Gate-in</th><th>Sailed</th><th>Delivered</th><th className="r">Proof</th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const g = ms(r.s, "gateIn"), sl = ms(r.s, "sailed"), dl = ms(r.s, "delivered");
              const fmt = (t?: number) => (t ? new Date(t).toLocaleString([], { dateStyle: "short", timeStyle: "short" }) : "—");
              return (
                <tr key={r.s.id}>
                  <td><b>{r.s.id}</b><div className="xs mute">{r.s.loadPort.name} → {r.s.dischPort.name}</div></td>
                  <td>{fmt(g)}</td><td>{fmt(sl)}</td><td>{dl ? <Pill tone="green">{fmt(dl)}</Pill> : <span className="mute">pending</span>}</td>
                  <td className="r">{dl ? <span className="xs mute">on file</span> : <button disabled={!sl} className="btn b-pri disabled:opacity-40" onClick={() => dispatch({ t: "pod", id: r.s.id, role: "transporter" })}><Upload size={14} />Upload proof (simulated)</button>}</td>
                </tr>
              );
            })}
          </tbody></table></div>
        <p className="xs mute" style={{ padding: "12px 20px", borderTop: "1px solid var(--line)" }}>Proof can be uploaded only after the vessel has sailed. In this demo the file itself is simulated.</p>
      </Card>
    </>
  );
}

export const DESK: Record<Role, { slug: string; label: string; icon: string; Page: () => React.ReactElement }[]> = {
  exporter: [{ slug: "vault", label: "Document vault", icon: "folder", Page: Vault }, { slug: "cash", label: "Cash and exposure", icon: "rupee", Page: Cash }],
  forwarder: [{ slug: "cutoffs", label: "Cut-off board", icon: "timer", Page: Cutoffs }, { slug: "bookings", label: "Bookings", icon: "ship", Page: Bookings }],
  broker: [{ slug: "filing", label: "Filing queue", icon: "file", Page: Filing }, { slug: "compliance", label: "Compliance desk", icon: "scale", Page: Compliance }],
  transporter: [{ slug: "pickups", label: "Pickup schedule", icon: "truck", Page: Pickups }, { slug: "pod", label: "Proof of delivery", icon: "clip", Page: Pod }],
};
