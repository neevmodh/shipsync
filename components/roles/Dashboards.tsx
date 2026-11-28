"use client";
import Link from "next/link";
import { AlertTriangle, Anchor, CheckCircle2, FileCheck2, IndianRupee, Lock, PackageCheck, ShieldCheck, Ship, Timer, Truck } from "lucide-react";
import { useStore } from "@/lib/store";
import { gateReason } from "@/lib/engine";
import { Card, inr, Kpi, PageHeader, Pill, Ring, RoleChip } from "@/components/ui";
import { LanesCard, left, riskPill, useRows } from "./common";
import { Role } from "@/lib/types";

const Empty = ({ text }: { text: string }) => <li className="p-8 text-center text-sm text-mute">{text}</li>;

/* ---------------- EXPORTER ---------------- */
function Exporter() {
  const { rows } = useRows();
  const { sharing } = useStore();
  const live = rows.filter((r) => !r.sailed);
  const owed = live.flatMap((r) => r.a.blockers.filter((b) => b.owner === "exporter").map((b) => ({ r, b })));
  const exposed = live.reduce((x, r) => x + r.c.expected, 0);
  const hidden = Object.values(sharing).reduce((x, f) => x + Object.values(f).filter((v) => !v).length, 0);
  return (
    <>
      <PageHeader eyebrow="Your cargo, your data" title="Exporter's control tower" sub="What you owe the shipment, what a delay would cost you, and who can see your documents." right={<Pill tone="teal">Data owner</Pill>} />
      <div className="grid4">
        <Kpi label="Shipments in progress" value={String(live.length)} sub="Not yet sailed" />
        <Kpi label="Things you owe" value={String(owed.length)} tone={owed.length ? "text-bad" : "text-ok"} sub="Blockers waiting on you" icon={<AlertTriangle size={16} />} />
        <Kpi label="Delay cost you carry" value={inr(exposed)} tone="text-bad" sub="Probability-weighted" icon={<IndianRupee size={16} />} />
        <Kpi label="Fields you keep hidden" value={String(hidden)} sub="Across partner roles" icon={<Lock size={16} />} />
      </div>
      <div className="split mt-5">
        <Card title="What you owe" className="w2" right={<Link href="/desk/vault" className="b sm t-teal">Open document vault →</Link>}>
          <ul>
            {owed.length === 0 && <Empty text="Nothing is waiting on you. Nice." />}
            {owed.map(({ r, b }) => (
              <li key={r.s.id + b.id}><Link href={`/shipments/${r.s.id}/preflight`} className="li !items-center hover:bg-canvas">
                <span className={`pill ${b.kind === "mismatch" ? "bad" : "warn"}`}>{b.kind}</span>
                <div className="grow"><div className="b">{b.title}</div><div className="xs mute">{r.s.id} · {b.detail}</div></div>
                <div className="r xs mute">fix by<br />{new Date(b.due).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}</div>
              </Link></li>
            ))}
          </ul>
        </Card>
        <Card title="My shipments" className="w1">
          <ul>
            {rows.map(({ s, a, sailed }) => (
              <li key={s.id}><Link href={`/shipments/${s.id}`} className="li !items-center hover:bg-canvas">
                <Ring value={a.score} size={42} stroke={5} label={false} />
                <div className="grow"><div className="b">{s.id}</div><div className="xs mute">{s.product}</div></div>
                {sailed ? <Pill tone="navy">Sailed</Pill> : <span className="b sm">{a.score}%</span>}
              </Link></li>
            ))}
          </ul>
        </Card>
      </div>
      <div className="split mt-5">
        <Card title="Who can see your data" className="w1" right={<Link href="/partners" className="b sm t-teal">Change →</Link>}>
          <div className="pad col g12 sm">
            {(["forwarder", "broker", "transporter"] as Role[]).map((r) => {
              const seen = Object.values(sharing).filter((f) => f[r]).length, tot = Object.keys(sharing).length;
              return (<div key={r}><div className="row sp"><RoleChip role={r} /><span className="mute">{seen} of {tot} fields</span></div><div className="bar mt-2"><i style={{ width: `${(seen / tot) * 100}%`, background: seen === tot ? "var(--lagoon-d)" : "var(--brass)" }} /></div></div>);
            })}
          </div>
        </Card>
        <div className="w2"><LanesCard rows={rows} title="Your cargo on the water" height={300} /></div>
      </div>
    </>
  );
}

/* ---------------- FORWARDER ---------------- */
function Forwarder() {
  const { rows } = useRows();
  const live = rows.filter((r) => !r.sailed);
  const tomog = live.filter((r) => r.hrs < 48 && r.hrs > -6);
  const toConfirm = live.filter((r) => !r.hasDoc("booking"));
  const roll = tomog.filter((r) => !r.filed).reduce((x, r) => x + r.c.exposure, 0);
  return (
    <>
      <PageHeader eyebrow="Booked space, held time" title="Forwarder's control tower" sub="Cut-off pressure first: which sailings are at risk, and which bookings still need you." right={<Pill tone="amber">Cut-offs are the clock</Pill>} />
      <div className="grid4">
        <Kpi label="Bookings to confirm" value={String(toConfirm.length)} tone={toConfirm.length ? "text-warn" : "text-ok"} sub="No booking document yet" icon={<Ship size={16} />} />
        <Kpi label="Cut-offs in 48 hours" value={String(tomog.length)} sub="Not yet sailed" icon={<Timer size={16} />} />
        <Kpi label="At risk" value={String(live.filter((r) => r.a.risk !== "low").length)} tone="text-bad" sub="Open blockers before cut-off" icon={<AlertTriangle size={16} />} />
        <Kpi label="Roll-over exposure" value={inr(roll)} tone="text-bad" sub="If unfiled sailings are missed" icon={<IndianRupee size={16} />} />
      </div>
      <div className="split mt-5">
        <Card title="Cut-off board" className="w2" right={<Link href="/desk/cutoffs" className="b sm t-teal">Full board →</Link>}>
          <ul>
            {[...live].sort((a, b) => a.hrs - b.hrs).map((r) => (
              <li key={r.s.id}><Link href={`/shipments/${r.s.id}`} className="li !items-center hover:bg-canvas">
                <div className="grow"><div className="row sp"><b>{r.s.id} <span className="mute font-normal">· {r.s.loadPort.name} → {r.s.dischPort.name}</span></b><span className={`b sm ${r.hrs < 24 ? "t-bad" : ""}`}>{left(r.hrs)}</span></div>
                  <div className="bar mt-2" style={{ height: 8 }}><i style={{ width: `${Math.max(4, Math.min(100, (1 - r.hrs / 72) * 100))}%`, background: r.hrs < 24 ? "var(--bad)" : r.hrs < 48 ? "var(--brass)" : "var(--lagoon-d)" }} /></div></div>
                <span className={`pill ${riskPill(r.a.risk)}`}>{r.a.blockers.length} blocker{r.a.blockers.length === 1 ? "" : "s"}</span>
              </Link></li>
            ))}
          </ul>
        </Card>
        <Card title="Bookings to chase" className="w1" right={<Link href="/desk/bookings" className="b sm t-teal">Bookings →</Link>}>
          <ul>
            {toConfirm.length === 0 && <Empty text="Every booking is confirmed." />}
            {toConfirm.map((r) => (<li key={r.s.id} className="li !items-center"><span className="pill warn">Missing</span><div className="grow"><div className="b">{r.s.id}</div><div className="xs mute">{r.s.product}</div></div><span className="xs mute">{left(r.hrs)}</span></li>))}
          </ul>
        </Card>
      </div>
      <div className="mt-5"><LanesCard rows={rows} height={330} /></div>
    </>
  );
}

/* ---------------- CUSTOMS BROKER ---------------- */
function Broker() {
  const { rows } = useRows();
  const { dispatch } = useStore();
  const live = rows.filter((r) => !r.sailed);
  const ready = live.filter((r) => r.a.clean && !r.filed);
  const blocked = live.filter((r) => !r.a.clean && !r.filed);
  const comp = rows.reduce((x, r) => x + r.a.blockers.filter((b) => b.kind === "compliance").length, 0);
  const holders = new Map<Role, number>();
  blocked.forEach((r) => r.a.blockers.forEach((b) => holders.set(b.owner, (holders.get(b.owner) ?? 0) + 1)));
  return (
    <>
      <PageHeader eyebrow="Entry and clearance" title="Customs broker's control tower" sub="The filing queue: what you can file now, what is blocked, and who is holding it up." right={<Pill tone="red">Filing is locked until pre-flight clears</Pill>} />
      <div className="grid4">
        <Kpi label="Ready to file" value={String(ready.length)} tone="text-ok" sub="Pre-flight passed" icon={<CheckCircle2 size={16} />} />
        <Kpi label="Blocked by pre-flight" value={String(blocked.length)} tone={blocked.length ? "text-bad" : "text-ok"} sub="Cannot file yet" icon={<AlertTriangle size={16} />} />
        <Kpi label="Filed" value={String(rows.filter((r) => r.filed).length)} sub="Shipping bills submitted" icon={<FileCheck2 size={16} />} />
        <Kpi label="Compliance failures" value={String(comp)} tone={comp ? "text-bad" : "text-ok"} sub="IEC, GSTIN, ports, window" icon={<ShieldCheck size={16} />} />
      </div>
      <div className="split mt-5">
        <Card title="Filing queue" className="w2" right={<Link href="/desk/filing" className="b sm t-teal">Step-by-step →</Link>}>
          <div className="scroll-x"><table className="tbl" style={{ minWidth: 560 }}>
            <thead><tr><th>Shipment</th><th>Readiness</th><th>Status</th><th className="r">Action</th></tr></thead>
            <tbody>
              {live.map((r) => {
                const task = r.s.tasks.find((t) => t.requires === "clean");
                const needBill = !r.hasDoc("shippingBill") && r.s.pending.shippingBill;
                return (
                  <tr key={r.s.id}>
                    <td><Link href={`/shipments/${r.s.id}/preflight`} className="b" style={{ color: "var(--deep)" }}>{r.s.id}</Link><div className="xs mute">{r.s.product}</div></td>
                    <td><div className="row g8"><div className="bar" style={{ width: 70 }}><i style={{ width: `${r.a.score}%`, background: r.a.score >= 90 ? "var(--ok)" : r.a.score >= 70 ? "var(--brass)" : "var(--bad)" }} /></div><b>{r.a.score}%</b></div></td>
                    <td>{r.filed ? <Pill tone="navy">Filed</Pill> : r.a.clean ? <Pill tone="green">Ready</Pill> : <Pill tone="red">{r.a.blockers.length} blockers</Pill>}</td>
                    <td className="r">
                      {r.filed ? <span className="mute xs">done</span>
                        : needBill ? <button className="btn b-gh" onClick={() => dispatch({ t: "upload", id: r.s.id, doc: "shippingBill", role: "broker" })}>Upload bill</button>
                        : r.a.clean && task ? <button className="btn b-pri" onClick={() => dispatch({ t: "done", id: r.s.id, task: task.id, role: "broker" })}>File shipping bill</button>
                        : <Link href={`/shipments/${r.s.id}/preflight`} className="btn b-gh">Chase owners</Link>}
                    </td>
                  </tr>
                );
              })}
            </tbody></table></div>
        </Card>
        <Card title="Who is holding you up" className="w1">
          <ul>
            {holders.size === 0 && <Empty text="Nobody. The queue is clear." />}
            {[...holders].map(([role, n]) => (<li key={role} className="li !items-center"><RoleChip role={role} /><div className="grow" /><b>{n} blocker{n === 1 ? "" : "s"}</b></li>))}
          </ul>
          <p className="xs mute" style={{ padding: "12px 20px", borderTop: "1px solid var(--line)" }}>Reminders go to the owner of each blocker from the pre-flight page.</p>
        </Card>
      </div>
    </>
  );
}

/* ---------------- TRANSPORTER ---------------- */
function Transporter() {
  const { rows } = useRows();
  const { dispatch } = useStore();
  const live = rows.filter((r) => !r.sailed);
  const nextCut = [...live].sort((a, b) => a.hrs - b.hrs)[0];
  const unlocked = live.filter((r) => r.filed && !r.gate);
  return (
    <>
      <PageHeader eyebrow="First mile, last gate" title="Transporter's control tower" sub="Pickups and gate-in only. Commercial values and tariff codes are never shown to this role." right={<Pill tone="slate"><Lock size={12} /> Limited view</Pill>} />
      <div className="grid4">
        <Kpi label="Pickups to arrange" value={String(live.filter((r) => !r.gate).length)} sub="Gate-in not done" icon={<Truck size={16} />} />
        <Kpi label="Gate-in unlocked" value={String(unlocked.length)} tone={unlocked.length ? "text-ok" : "text-deep"} sub="Customs filed, go now" icon={<Anchor size={16} />} />
        <Kpi label="Next cut-off" value={nextCut ? left(nextCut.hrs) : "none"} tone={nextCut && nextCut.hrs < 24 ? "text-bad" : "text-deep"} sub={nextCut ? nextCut.s.id : ""} icon={<Timer size={16} />} />
        <Kpi label="Delivered" value={String(rows.filter((r) => r.delivered).length)} sub="Proof of delivery in" icon={<PackageCheck size={16} />} />
      </div>
      <div className="split mt-5">
        <Card title="Pickup and gate-in" className="w2" right={<Link href="/desk/pickups" className="b sm t-teal">Schedule →</Link>}>
          <ul>
            {live.map((r) => {
              const task = r.s.tasks.find((t) => t.owner === "transporter" && !t.done);
              const why = task ? gateReason(r.s, task.id, r.a) : null;
              return (
                <li key={r.s.id} className="li !items-center">
                  <span className="flag r-tr">T</span>
                  <div className="grow"><div className="b">{r.s.id} · {r.s.loadPort.name}</div><div className="xs mute">{r.s.containers} × {r.s.containerType} · cut-off {left(r.hrs)}</div>{why && <div className="xs t-warn mt-1">{why}</div>}</div>
                  {r.gate ? <Pill tone="green">Gated in</Pill> : task ? <button disabled={!!why} className="btn b-pri disabled:cursor-not-allowed disabled:opacity-40" onClick={() => dispatch({ t: "done", id: r.s.id, task: task.id, role: "transporter" })}>Mark gate-in</button> : null}
                </li>
              );
            })}
          </ul>
        </Card>
        <div className="w1"><LanesCard rows={live} title="Ports and lanes" height={280} /></div>
      </div>
      <p className="xs mute mt-4">Role view: the transporter sees route, containers and cut-off times. Invoice value and HS code are hidden by the data owner's sharing rules.</p>
    </>
  );
}

export default function RoleDashboard() {
  const { role } = useStore();
  return role === "exporter" ? <Exporter /> : role === "forwarder" ? <Forwarder /> : role === "broker" ? <Broker /> : <Transporter />;
}
