"use client";
import { AlertTriangle, Bell, Check, CheckCircle2, Hourglass, Lock, Upload, Wand2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { DOC_LABEL, gateReason, ROLE_LABEL } from "@/lib/engine";
import { evaluate } from "@/lib/rules";
import { Analysis, Blocker, DocType, Shipment } from "@/lib/types";
import { ago, Avatar, Card, RoleChip } from "./ui";

export function Timeline({ s }: { s: Shipment }) {
  const { role, dispatch } = useStore();
  const firstOpen = s.milestones.findIndex((m) => !m.at);
  return (
    <div className="flex items-start">
      {s.milestones.map((m, i) => {
        const done = !!m.at, cur = i === firstOpen;
        const canAdvance = cur && (m.key === "sailed" || m.key === "delivered") && role === "forwarder" && !!s.milestones[i - 1]?.at;
        return (
          <div key={m.key} className="flex flex-1 flex-col items-center text-center">
            <div className="flex w-full items-center">
              <div className={`h-0.5 flex-1 ${i === 0 ? "opacity-0" : done || cur ? "bg-teal" : "bg-line"}`} />
              <div className={`flex size-8 items-center justify-center rounded-full border-2 text-xs font-semibold ${done ? "border-teal bg-teal text-white" : cur ? "pulse border-teal bg-white text-teal" : "border-line bg-white text-mute"}`}>{done ? <Check size={16} /> : i + 1}</div>
              <div className={`h-0.5 flex-1 ${i === s.milestones.length - 1 ? "opacity-0" : done ? "bg-teal" : "bg-line"}`} />
            </div>
            <div className={`mt-2 text-xs font-semibold ${done ? "text-navy" : cur ? "text-teal" : "text-mute"}`}>{m.label}</div>
            <div className="text-[11px] text-mute">{m.at ? ago(m.at) : cur ? "in progress" : ""}</div>
            {canAdvance && <button onClick={() => dispatch({ t: "advance", id: s.id, key: m.key, role })} className="mt-1.5 rounded-md bg-navy px-2 py-1 text-[11px] font-medium text-white hover:bg-navy2">Mark {m.label.toLowerCase()}</button>}
          </div>
        );
      })}
    </div>
  );
}

export function FixButtons({ s, b }: { s: Shipment; b: Blocker }) {
  const { role, dispatch } = useStore();
  const m = evaluate(s).mismatches.find((x) => x.field === b.field);
  if (!m) return null;
  const opts: { doc: DocType; value: string }[] = [];
  m.deviating.forEach((dd) => new Set(m.values.filter((v) => v.doc !== dd).map((v) => v.value)).forEach((val) => { if (!opts.some((o) => o.doc === dd && o.value === val)) opts.push({ doc: dd, value: val }); }));
  return (<>{opts.map((o) => (
    <button key={o.doc + o.value} onClick={() => dispatch({ t: "fix", id: s.id, doc: o.doc, field: b.field!, value: o.value, role })} className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy2"><Wand2 size={13} />Set {DOC_LABEL[o.doc].toLowerCase()} to {o.value}</button>
  ))}</>);
}

export function BlockerList({ s, blockers, compact }: { s: Shipment; blockers: Blocker[]; compact?: boolean }) {
  const { role, dispatch } = useStore();
  if (!blockers.length) return (
    <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-green-50 text-green-600"><CheckCircle2 size={26} /></span>
      <div className="font-semibold text-navy">Clear to ship</div>
      <p className="text-sm text-mute">Pre-flight passed. The customs broker can file.</p>
    </div>
  );
  const kindStyle: Record<string, string> = { mismatch: "bg-red-50 text-red-600", missing: "bg-amber-50 text-amber-700", overdue: "bg-slate-100 text-slate-600", compliance: "bg-purple-50 text-purple-700" };
  return (
    <ul className="divide-y divide-line">
      {blockers.map((b) => (
        <li key={b.id} className="space-y-2.5 px-5 py-4 fade-up">
          <div className="flex items-start justify-between gap-3">
            <div><div className="text-sm font-semibold text-navy">{b.title}</div>{!compact && <div className="mt-0.5 text-xs leading-relaxed text-mute">{b.detail}</div>}</div>
            <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase ${kindStyle[b.kind]}`}>{b.kind}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <RoleChip role={b.owner} small />
            <span className="flex items-center gap-1 text-[11px] text-mute"><Hourglass size={11} />fix by {new Date(b.due).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {b.kind === "missing" && role === b.owner && s.pending[b.refDocs[0]] && (
              <button onClick={() => dispatch({ t: "upload", id: s.id, doc: b.refDocs[0], role })} className="inline-flex items-center gap-1.5 rounded-lg bg-teal px-3 py-1.5 text-xs font-semibold text-white hover:brightness-95"><Upload size={13} />Upload {DOC_LABEL[b.refDocs[0]].toLowerCase()}</button>
            )}
            {b.kind === "mismatch" && role === b.owner && <FixButtons s={s} b={b} />}
            {b.fix && role === b.owner && <button onClick={() => dispatch({ t: "fixMeta", id: s.id, meta: b.fix!.meta, value: b.fix!.value, role })} className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy2"><Wand2 size={13} />{b.fix.label}</button>}
            {role !== b.owner && <button onClick={() => dispatch({ t: "nudge", id: s.id, to: b.owner, text: b.title, role })} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-ink hover:bg-canvas"><Bell size={13} />Remind {ROLE_LABEL[b.owner].toLowerCase()}</button>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function TaskList({ s, a }: { s: Shipment; a: Analysis }) {
  const { role, dispatch, now } = useStore();
  return (
    <ul className="divide-y divide-line">
      {s.tasks.map((t) => {
        const why = gateReason(s, t.id, a);
        const overdue = !t.done && t.due < (now || Date.now());
        const mine = t.owner === role;
        return (
          <li key={t.id} className={`flex items-center gap-3 px-5 py-3.5 ${mine && !t.done ? "bg-teal/5" : ""}`}>
            <span className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${t.done ? "border-teal bg-teal text-white" : "border-line text-transparent"}`}><Check size={13} /></span>
            <div className="min-w-0 flex-1">
              <div className={`text-sm font-medium ${t.done ? "text-mute line-through" : "text-navy"}`}>{t.title}</div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-mute"><RoleChip role={t.owner} small /><span className={overdue ? "font-semibold text-red-600" : ""}>{t.done ? "completed" : `due ${new Date(t.due).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}`}</span></div>
              {!t.done && why && <div className="mt-1 flex items-start gap-1 text-[11px] text-amber-700"><Lock size={11} className="mt-px shrink-0" />{why}</div>}
            </div>
            {!t.done && mine && <button disabled={!!why} onClick={() => dispatch({ t: "done", id: s.id, task: t.id, role })} className="shrink-0 rounded-lg bg-teal px-3 py-1.5 text-xs font-semibold text-white enabled:hover:brightness-95 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400">{t.requires === "clean" ? "File shipping bill" : "Mark done"}</button>}
          </li>
        );
      })}
    </ul>
  );
}

export function ActivityFeed({ s, limit = 30 }: { s: Shipment; limit?: number }) {
  return (
    <ul className="divide-y divide-line">
      {s.activity.slice(0, limit).map((e) => (
        <li key={e.id} className="flex items-start gap-3 px-5 py-3 fade-up">
          <Avatar role={e.role} />
          <div className="min-w-0 flex-1 text-sm"><span className="font-semibold text-navy">{e.role === "system" ? "ShipSync" : ROLE_LABEL[e.role]}</span> <span className="text-ink">{e.text}</span></div>
          <span className="shrink-0 text-[11px] text-mute">{ago(e.at)}</span>
        </li>
      ))}
    </ul>
  );
}

export function SectionCard({ title, right, children }: { title: React.ReactNode; right?: React.ReactNode; children: React.ReactNode }) {
  return <Card title={title} right={right}>{children}</Card>;
}
export const BlockerTitle = ({ n }: { n: number }) => (<span className="flex items-center gap-2"><AlertTriangle size={16} className="text-amber" />Blockers<span className="rounded-full bg-amber/15 px-2 text-xs text-amber-700">{n}</span></span>);
