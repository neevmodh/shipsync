import { Analysis, Blocker, RuleResult, Shipment, FieldKey } from "./types";
import { analyse, DOC_LABEL, FIELD_LABEL } from "./engine";

const num = (v?: string) => (v ? parseFloat(v.replace(/[^0-9.]/g, "")) : NaN);
export function lev(a: string, b: string) {
  const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return m[a.length][b.length];
}
// Small illustrative HS chapter table (sample, not legal advice).
export const HS_TABLE: Record<string, string> = { "6109": "T-shirts, knitted", "0908": "Cardamom, spices", "8708": "Motor vehicle parts (brakes)", "1006": "Rice", "3004": "Medicaments" };
export const IEC_RE = /^[A-Z0-9]{10}$/;
export const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const valuesOf = (s: Shipment, f: FieldKey) => s.docs.filter((d) => d.fields[f] !== undefined).map((d) => ({ doc: d.type, value: d.fields[f] as string }));

export function runRules(s: Shipment, now = Date.now()): RuleResult[] {
  const a = analyse(s, now);
  const out: RuleResult[] = [];
  const mm = (f: FieldKey) => a.mismatches.find((m) => m.field === f);

  // Consistency
  const w = valuesOf(s, "grossWeight").map((v) => num(v.value));
  if (w.length >= 2) {
    const diff = ((Math.max(...w) - Math.min(...w)) / Math.max(...w)) * 100;
    out.push({ id: "weight", group: "Consistency", name: "Gross weight agrees across documents (tolerance 2%)", status: diff === 0 ? "pass" : diff <= 2 ? "warn" : "fail", detail: diff === 0 ? "All documents show the same weight." : `Spread of ${diff.toFixed(1)}% between documents.`, owner: "exporter", hint: "Re-weigh or correct the packing list; customs compares weight to the shipping bill." });
  }
  (["packages", "consignee", "incoterm", "hsCode", "invoiceValue"] as FieldKey[]).forEach((f) => {
    const vals = valuesOf(s, f);
    if (vals.length < 2) return;
    const m = mm(f);
    let status: RuleResult["status"] = m ? "fail" : "pass";
    let detail = m ? vals.map((v) => `${DOC_LABEL[v.doc]}: ${v.value}`).join("  vs  ") : `Matches across ${vals.length} documents.`;
    if (f === "consignee" && m) {
      const [x, y] = [m.values[0].value, m.values[1].value];
      const sim = 1 - lev(x.toLowerCase(), y.toLowerCase()) / Math.max(x.length, y.length);
      if (sim >= 0.85) { status = "warn"; detail += `  (${Math.round(sim * 100)}% similar: likely a typo)`; }
    }
    out.push({ id: f, group: "Consistency", name: `${FIELD_LABEL[f]} consistent`, status, detail, owner: f === "incoterm" ? "forwarder" : "exporter", hint: f === "incoterm" ? "Incoterm is set by the sales contract; the booking must follow the invoice." : undefined });
  });

  // Compliance
  const iecOk = IEC_RE.test(s.iec);
  out.push({ id: "iec", group: "Compliance", name: "Importer-Exporter Code format", status: iecOk ? "pass" : "fail", detail: iecOk ? `${s.iec} has a valid 10-character format.` : `${s.iec} is not a valid 10-character IEC.`, owner: "exporter" });
  const gstOk = GSTIN_RE.test(s.gstin);
  out.push({ id: "gstin", group: "Compliance", name: "GSTIN format (needed for the shipping bill)", status: gstOk ? "pass" : "fail", detail: gstOk ? `${s.gstin} matches the GSTIN pattern.` : `${s.gstin} does not match the 15-character GSTIN pattern.`, owner: "exporter", hint: "A wrong GSTIN is rejected at filing; fix before the broker files." });
  const hs = valuesOf(s, "hsCode")[0]?.value?.replace(/\D/g, "").slice(0, 4);
  if (hs) {
    const known = HS_TABLE[hs];
    const matches = hs === s.hsPrefix;
    out.push({ id: "hsfit", group: "Compliance", name: "HS code fits the declared product", status: known && matches ? "pass" : known ? "warn" : "warn", detail: known && matches ? `${hs} = ${known}, consistent with "${s.product}".` : known ? `${hs} = ${known}, which may not match "${s.product}".` : `${hs} not in the sample tariff table; verify with the broker.`, owner: "exporter" });
  }
  const portsOk = /^IN[A-Z]{3}\d$/.test(s.loadPort.code) && /^[A-Z]{2}[A-Z0-9]{3}$/.test(s.dischPort.code);
  out.push({ id: "ports", group: "Compliance", name: "Port codes valid (UN/LOCODE style)", status: portsOk ? "pass" : "fail", detail: `${s.loadPort.code} to ${s.dischPort.code}`, owner: "forwarder" });

  // Timing
  const filed = !!s.milestones.find((m) => m.key === "filed")?.at;
  const hrs = (s.cutoff - now) / 3600e3;
  out.push({ id: "window", group: "Timing", name: "Filing window before port cut-off", status: filed ? "pass" : hrs < 0 ? "fail" : hrs < 24 ? "warn" : "pass", detail: filed ? "Shipping bill already filed." : hrs < 0 ? "Cut-off has passed." : `${Math.floor(hrs)}h to cut-off${hrs < 24 ? "; filing and let-export need to start now." : "."}`, owner: "broker" });
  return out;
}

const SEV_ORDER = { fail: 0, warn: 1, pass: 2 } as const;
export const sortRules = (r: RuleResult[]) => [...r].sort((a, b) => SEV_ORDER[a.status] - SEV_ORDER[b.status]);

/** Base analysis plus compliance rule failures merged into blockers. Drop-in replacement for analyse(). */
export function evaluate(s: Shipment, now = Date.now()): Analysis {
  const a = analyse(s, now);
  const rules = runRules(s, now);
  const covered = new Set(a.mismatches.map((m) => m.field as string));
  const extra: Blocker[] = rules
    .filter((r) => r.status === "fail" && !covered.has(r.id) && ["iec", "gstin", "ports", "window"].includes(r.id))
    .map((r) => ({
      id: `rule-${r.id}`, kind: "compliance" as const, title: r.name, detail: r.detail, owner: r.owner, due: s.cutoff - 24 * 3600e3, refDocs: [],
      fix: r.id === "gstin" ? { label: "Apply corrected GSTIN", meta: "gstin" as const, value: GSTIN_FIX(s) } : r.id === "iec" ? { label: "Apply corrected IEC", meta: "iec" as const, value: "AAACS1234F" } : undefined,
    }));
  const blockers = [...a.blockers, ...extra];
  const clean = a.clean && extra.length === 0;
  const score = Math.max(0, a.score - extra.length * 8);
  const risk = blockers.length === 0 ? "low" : (s.cutoff - now) / 3600e3 < 24 || blockers.length >= 3 ? "high" : "medium";
  return { ...a, blockers, clean, score, risk, rules };
}
// Suggested correction comes from the exporter's registered record (demo: derive a valid pattern)
const GSTIN_FIX = (s: Shipment) => `${s.gstin.slice(0, 2).padEnd(2, "2")}AAACS1234F1Z5`;
