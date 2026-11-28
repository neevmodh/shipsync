import { Analysis, Blocker, Doc, DocType, FieldKey, Role, Shipment, Sharing } from "./types";

export const ROLE_LABEL: Record<Role, string> = { exporter: "Exporter", forwarder: "Freight forwarder", broker: "Customs broker", transporter: "Transporter" };
export const DOC_LABEL: Record<DocType, string> = { invoice: "Commercial invoice", packing: "Packing list", booking: "Booking confirmation", shippingBill: "Shipping bill" };
export const DOC_OWNER: Record<DocType, Role> = { invoice: "exporter", packing: "exporter", booking: "forwarder", shippingBill: "broker" };
export const DOC_ORDER: DocType[] = ["invoice", "packing", "booking", "shippingBill"];
export const FIELD_LABEL: Record<FieldKey, string> = { grossWeight: "Gross weight", packages: "Packages", hsCode: "HS code", consignee: "Consignee", incoterm: "Incoterm", invoiceValue: "Invoice value" };
export const FIELD_ORDER: FieldKey[] = ["grossWeight", "packages", "hsCode", "consignee", "incoterm", "invoiceValue"];
// Per-field sharing: default policy. The Partners page lets the exporter change it; the matrix is stored in app state.
export const DEFAULT_SHARING: Sharing = Object.fromEntries(FIELD_ORDER.map((f) => [f, { exporter: true, forwarder: true, broker: true, transporter: !(f === "invoiceValue" || f === "hsCode") }])) as Sharing;
export const canSee = (role: Role, f: FieldKey, sharing: Sharing = DEFAULT_SHARING) => !!sharing[f]?.[role];

const norm = (v: string) => v.toLowerCase().replace(/kg|pcs|usd|inr|eur|[\s,]/g, "");

export function analyse(s: Shipment, now = Date.now()): Analysis {
  const missing = DOC_ORDER.filter((t) => !s.docs.some((d) => d.type === t));
  const mismatches: Analysis["mismatches"] = [];
  let checked = 0;
  let consistent = 0;
  for (const f of FIELD_ORDER) {
    const entries = s.docs.filter((d) => d.fields[f] !== undefined).map((d) => ({ doc: d.type, value: d.fields[f] as string }));
    if (entries.length < 2) continue;
    checked++;
    const groups = new Map<string, typeof entries>();
    entries.forEach((e) => groups.set(norm(e.value), [...(groups.get(norm(e.value)) ?? []), e]));
    if (groups.size === 1) { consistent++; continue; }
    const sorted = [...groups.values()].sort((a, b) => b.length - a.length);
    const tie = sorted[0].length === sorted[1].length;
    const deviating = (tie ? sorted.flat().filter((e) => e.doc !== "invoice") : sorted.slice(1).flat()).map((e) => e.doc);
    mismatches.push({ field: f, values: entries, deviating: [...new Set(deviating)] });
  }
  const blockers: Blocker[] = [];
  const fixBy = s.cutoff - 24 * 3600e3;
  missing.forEach((t) =>
    blockers.push({ id: `missing-${t}`, kind: "missing", title: `${DOC_LABEL[t]} not uploaded`, detail: `Needed before filing. ${ROLE_LABEL[DOC_OWNER[t]]} to upload.`, owner: DOC_OWNER[t], due: fixBy, refDocs: [t] }),
  );
  mismatches.forEach((m) => {
    const owner = (s.docs.find((d) => d.type === m.deviating[0])?.uploadedBy ?? "exporter") as Role;
    blockers.push({
      id: `mismatch-${m.field}`, kind: "mismatch", title: `${FIELD_LABEL[m.field]} mismatch`,
      detail: m.values.map((v) => `${DOC_LABEL[v.doc]}: ${v.value}`).join("  vs  "),
      owner, due: fixBy, refDocs: m.values.map((v) => v.doc), field: m.field,
    });
  });
  s.tasks.filter((t) => !t.done && t.due < now).forEach((t) =>
    blockers.push({ id: `overdue-${t.id}`, kind: "overdue", title: `Overdue: ${t.title}`, detail: `Was due ${new Date(t.due).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}`, owner: t.owner, due: t.due, refDocs: [] }),
  );
  const docs = (DOC_ORDER.length - missing.length) / DOC_ORDER.length;
  const consistency = checked === 0 ? 0 : consistent / checked;
  const tasks = s.tasks.filter((t) => t.done).length / s.tasks.length;
  const score = Math.round(docs * 40 + consistency * 35 + tasks * 25);
  const clean = missing.length === 0 && mismatches.length === 0;
  const hoursLeft = (s.cutoff - now) / 3600e3;
  const risk = blockers.length === 0 ? "low" : hoursLeft < 24 || blockers.length >= 3 ? "high" : "medium";
  return { score, parts: { docs, consistency, tasks }, mismatches, missing, blockers, clean, risk };
}

export function gateReason(s: Shipment, taskId: string, a: Analysis): string | null {
  const t = s.tasks.find((x) => x.id === taskId);
  if (!t?.requires) return null;
  if (t.requires === "clean" && !a.clean) return "Resolve all blockers first: documents must be complete and consistent.";
  if (t.requires === "filed" && !s.milestones.find((m) => m.key === "filed")?.at) return "Customs filing must be completed first.";
  return null;
}

export function timeLeft(ms: number) {
  const abs = Math.abs(ms);
  const d = Math.floor(abs / 864e5), h = Math.floor((abs % 864e5) / 36e5), m = Math.floor((abs % 36e5) / 6e4);
  const txt = d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m`;
  return ms < 0 ? `${txt} overdue` : `${txt} left`;
}

export const docByType = (s: Shipment, t: DocType): Doc | undefined => s.docs.find((d) => d.type === t);
