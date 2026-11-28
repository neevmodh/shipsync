"use client";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";
import { FileText, Lock, UploadCloud } from "lucide-react";
import { useStore } from "@/lib/store";
import { evaluate } from "@/lib/rules";
import { ago, Card, Pill } from "@/components/ui";
import { canSee, DOC_LABEL, DOC_ORDER, DOC_OWNER, FIELD_LABEL, FIELD_ORDER, ROLE_LABEL } from "@/lib/engine";
import { DocType } from "@/lib/types";

export default function Documents() {
  const { id } = useParams<{ id: string }>();
  const { ships, role, dispatch, sharing, now } = useStore();
  const s = ships.find((x) => x.id === id);
  const [drag, setDrag] = useState(false);
  const [pick, setPick] = useState<DocType | "">("");
  const input = useRef<HTMLInputElement>(null);
  if (!s) return null;
  const a = evaluate(s, now || Date.now());
  const uploadable = DOC_ORDER.filter((t) => !s.docs.some((d) => d.type === t) && DOC_OWNER[t] === role && s.pending[t]);
  const target = (pick && uploadable.includes(pick) ? pick : uploadable[0]) as DocType | undefined;
  const take = (file?: File) => { if (file && target) dispatch({ t: "upload", id: s.id, doc: target, role, name: file.name, fields: s.pending[target], simulated: true }); };
  const bad = (d: DocType, f: string) => a.mismatches.find((m) => m.field === f)?.values.some((v) => v.doc === d) ?? false;
  return (
    <div className="space-y-5">
      <Card title={<span className="flex items-center gap-2"><UploadCloud size={16} className="text-teal" />Upload and extract</span>} right={<Pill tone="amber">Extraction simulated in this demo</Pill>}>
        {uploadable.length === 0 ? <p className="px-6 py-8 text-sm text-mute">Nothing for the {ROLE_LABEL[role].toLowerCase()} to upload on this shipment right now.</p> : (
          <div className="p-5">
            <div className="mb-3 flex items-center gap-3 text-sm">Document type
              <select value={target} onChange={(e) => setPick(e.target.value as DocType)} className="rounded-lg border border-line bg-white px-3 py-2 text-sm">{uploadable.map((t) => <option key={t} value={t}>{DOC_LABEL[t]}</option>)}</select></div>
            <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files[0]); }}
              onClick={() => input.current?.click()} className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${drag ? "border-teal bg-teal/5" : "border-line hover:border-teal/60"}`}>
              <UploadCloud size={28} className="text-teal" />
              <div className="text-sm font-semibold text-navy">Drop a file here or click to choose</div>
              <div className="text-xs text-mute">Fields are extracted and cross-checked against the other documents immediately.</div>
              <input ref={input} type="file" className="hidden" onChange={(e) => take(e.target.files?.[0])} />
            </div>
            <button onClick={() => target && dispatch({ t: "upload", id: s.id, doc: target, role })} className="mt-3 text-xs font-semibold text-teal">Or use the sample {target ? DOC_LABEL[target].toLowerCase() : ""}</button>
          </div>
        )}
      </Card>
      <Card title={<span className="flex items-center gap-2"><FileText size={16} className="text-teal" />Cross-check matrix</span>} right={<Pill tone={a.mismatches.length ? "red" : "green"}>{a.mismatches.length ? `${a.mismatches.length} mismatch${a.mismatches.length > 1 ? "es" : ""}` : "All fields consistent"}</Pill>}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-line bg-canvas/60">
              <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-mute">Field</th>
              {DOC_ORDER.map((t) => { const d = s.docs.find((x) => x.type === t); return (
                <th key={t} className="px-3 py-3 align-top"><div className="text-xs font-semibold text-navy">{DOC_LABEL[t]}</div>
                  {d ? <div className="mt-0.5 text-[11px] font-normal text-mute">{d.name} · {ago(d.uploadedAt)}{d.simulated ? " · simulated" : ""}</div> : <div className="mt-0.5 text-[11px] font-normal text-amber-700">Awaiting {ROLE_LABEL[DOC_OWNER[t]].toLowerCase()}</div>}</th>); })}
            </tr></thead>
            <tbody>
              {FIELD_ORDER.map((f) => { const hidden = !canSee(role, f, sharing); return (
                <tr key={f} className="border-b border-line last:border-0">
                  <td className="px-5 py-3 text-xs font-medium text-mute">{FIELD_LABEL[f]}</td>
                  {DOC_ORDER.map((t) => { const d = s.docs.find((x) => x.type === t); const v = d?.fields[f]; const isBad = !hidden && v !== undefined && bad(t, f); return (
                    <td key={t} className="px-3 py-2.5">{hidden ? <span className="inline-flex items-center gap-1 text-xs text-slate-400"><Lock size={11} />Hidden</span> : v === undefined ? <span className="text-slate-300">{d ? "n/a" : "·"}</span> : <span className={`inline-block rounded-md px-2 py-1 text-xs font-medium ${isBad ? "bg-red-50 text-red-700 ring-1 ring-red-200" : "text-ink"}`}>{v}</span>}</td>); })}
                </tr>); })}
            </tbody>
          </table>
        </div>
        <div className="flex items-center gap-2 border-t border-line px-5 py-3 text-[11px] text-mute"><Lock size={12} />Fields shown depend on the sharing matrix set under Partners and trust. Current view: {ROLE_LABEL[role]}.</div>
      </Card>
    </div>
  );
}
