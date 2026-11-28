"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Activity, AppState, Assumptions, Doc, DocType, FieldKey, Milestone, MilestoneKey, Role, Shipment } from "./types";
import { DOC_LABEL, FIELD_LABEL, gateReason, ROLE_LABEL } from "./engine";
import { evaluate } from "./rules";
import { seed } from "./seed";
import { entryHash, sha256 } from "./hash";

const KEY = "shipsync-v4";
const uid = () => Math.random().toString(36).slice(2, 10);
const EMPTY: AppState = { ships: [], sharing: {} as AppState["sharing"], assumptions: { freeDays: 3, ratePerDay: 1800, rolloverDays: 7, carryPct: 12, penaltyPct: 1 }, pushed: {}, invites: [], integ: { bridge: {}, brain: { count: 0 }, icegate: {}, carrier: {}, pay: {}, notified: {}, lsync: {} } };

export type Act =
  | { t: "reset" }
  | { t: "load"; s: AppState }
  | { t: "create"; ship: Shipment }
  | { t: "upload"; id: string; doc: DocType; role: Role; fields?: Doc["fields"]; name?: string; simulated?: boolean }
  | { t: "fix"; id: string; doc: DocType; field: FieldKey; value: string; role: Role }
  | { t: "fixMeta"; id: string; meta: "gstin" | "iec"; value: string; role: Role }
  | { t: "done"; id: string; task: string; role: Role }
  | { t: "advance"; id: string; key: MilestoneKey; role: Role }
  | { t: "nudge"; id: string; to: Role; text: string; role: Role }
  | { t: "msg"; id: string; role: Role; text: string; doc?: DocType }
  | { t: "share"; field: FieldKey; role: Role }
  | { t: "assume"; patch: Partial<Assumptions> }
  | { t: "push"; id: string }
  | { t: "invite"; id: string; role: Role }
  | { t: "integ"; kind: "bridge" | "icegate" | "carrier" | "notify" | "lsync"; id: string }
  | { t: "brain" }
  | { t: "pod"; id: string; role: Role }
  | { t: "pay"; id: string; amount: number; method: string };

const log = (s: Shipment, role: Activity["role"], text: string) => {
  const prev = s.activity[0]?.hash ?? "genesis";
  const e = { at: Date.now(), role, text };
  s.activity.unshift({ id: uid(), ...e, prev, hash: entryHash(prev, e) });
};

// Keep derived milestones (booked / docs ready) in step with the data.
function sync(s: Shipment) {
  const now = Date.now();
  const set = (k: MilestoneKey, on: boolean) => {
    const m = s.milestones.find((x) => x.key === k) as Milestone;
    if (on && !m.at) m.at = now;
    if (!on && m.at) m.at = undefined;
  };
  set("booked", s.docs.some((d) => d.type === "booking"));
  const a = evaluate(s);
  const before = !!s.milestones.find((m) => m.key === "docsReady")?.at;
  set("docsReady", a.clean);
  if (a.clean && !before) log(s, "system", "Pre-flight passed: clear to ship. Ready for customs filing.");
  return a;
}

function reducer(state: AppState, a: Act): AppState {
  if (a.t === "reset") return seed();
  if (a.t === "load") return a.s;
  const all: AppState = JSON.parse(JSON.stringify(state));
  if (a.t === "share") { all.sharing[a.field][a.role] = !all.sharing[a.field][a.role]; return all; }
  if (a.t === "assume") { all.assumptions = { ...all.assumptions, ...a.patch }; return all; }
  if (a.t === "create") { all.ships.unshift(a.ship); return all; }
  if (a.t === "brain") { all.integ.brain = { at: Date.now(), count: all.integ.brain.count + 1 }; return all; }
  const s = all.ships.find((x) => x.id === a.id);
  if (!s) return state;
  if (a.t === "upload") {
    const f = a.fields ?? s.pending[a.doc];
    if (!f || s.docs.some((d) => d.type === a.doc)) return state;
    const before = evaluate(s).mismatches.map((m) => m.field);
    s.docs.push({ id: uid(), type: a.doc, name: a.name ?? `${a.doc.toUpperCase()}-${s.id.slice(3)}.pdf`, uploadedBy: a.role, uploadedAt: Date.now(), fields: f, simulated: a.simulated ?? !a.fields });
    log(s, a.role, `Uploaded ${DOC_LABEL[a.doc]}; ${Object.keys(f).length} fields extracted`);
    const task = s.tasks.find((t) => !t.done && t.title.toLowerCase().includes(DOC_LABEL[a.doc].split(" ").pop()!.toLowerCase()));
    if (task && task.owner === a.role && !task.requires) task.done = true;
    const res = sync(s);
    const added = res.mismatches.map((m) => m.field).filter((f2) => !before.includes(f2));
    if (added.length) log(s, "system", `Pre-flight found ${added.length} new mismatch${added.length > 1 ? "es" : ""}: ${added.map((x) => FIELD_LABEL[x]).join(", ")}`);
  }
  if (a.t === "fix") {
    const d = s.docs.find((x) => x.type === a.doc);
    if (!d) return state;
    const old = d.fields[a.field];
    d.fields[a.field] = a.value;
    log(s, a.role, `Corrected ${FIELD_LABEL[a.field]} on ${DOC_LABEL[a.doc]}: ${old} to ${a.value}`);
    const res = sync(s);
    if (!res.mismatches.some((m) => m.field === a.field)) log(s, "system", `${FIELD_LABEL[a.field]} mismatch resolved`);
  }
  if (a.t === "fixMeta") {
    const old = s[a.meta];
    s[a.meta] = a.value;
    log(s, a.role, `Corrected ${a.meta.toUpperCase()}: ${old} to ${a.value}`);
    sync(s);
  }
  if (a.t === "done") {
    const t = s.tasks.find((x) => x.id === a.task);
    if (!t || t.done || gateReason(s, t.id, evaluate(s))) return state;
    t.done = true;
    log(s, a.role, `Completed: ${t.title}`);
    const key = t.requires === "clean" ? "filed" : t.requires === "filed" ? "gateIn" : null;
    if (key) { (s.milestones.find((m) => m.key === key) as Milestone).at = Date.now(); log(s, "system", `Milestone reached: ${s.milestones.find((m) => m.key === key)!.label}`); }
    const next = s.tasks.find((x) => !x.done && x.requires && !gateReason(s, x.id, evaluate(s)));
    if (next) log(s, "system", `${ROLE_LABEL[next.owner]} notified: "${next.title}" is now unblocked`);
    sync(s);
  }
  if (a.t === "advance") {
    const m = s.milestones.find((x) => x.key === a.key);
    if (!m || m.at) return state;
    m.at = Date.now();
    log(s, a.role, `Milestone reached: ${m.label}`);
  }
  if (a.t === "nudge") { log(s, a.role, `Reminder sent to ${ROLE_LABEL[a.to]}: ${a.text}`); s.messages.push({ id: uid(), at: Date.now(), role: a.role, text: `@${ROLE_LABEL[a.to]} reminder: ${a.text}` }); }
  if (a.t === "msg") { s.messages.push({ id: uid(), at: Date.now(), role: a.role, text: a.text, doc: a.doc }); log(s, a.role, `Posted a message${a.doc ? ` on ${DOC_LABEL[a.doc]}` : ""}`); }
  if (a.t === "pod") {
    const m = s.milestones.find((x) => x.key === "delivered");
    if (!m || m.at || !s.milestones.find((x) => x.key === "sailed")?.at) return state;
    m.at = Date.now();
    log(s, a.role, "Proof of delivery uploaded. Milestone reached: Delivered");
  }
  if (a.t === "push") { const ref = `LS-JOB-${Math.floor(10000 + Math.random() * 89999)}`; all.pushed[s.id] = { at: Date.now(), ref }; log(s, "system", `Shipment pushed to Logi-Sys as ${ref}`); }
  if (a.t === "invite") { all.invites.unshift({ id: uid(), ship: s.id, role: a.role, at: Date.now() }); log(s, "system", `Invite link created for ${ROLE_LABEL[a.role]}`); }
  if (a.t === "integ") {
    const now = Date.now();
    if (a.kind === "bridge") { all.integ.bridge[s.id] = { at: now, ref: `BR-${Math.floor(10000 + Math.random() * 89999)}`, irn: sha256(s.id + now), targets: ["Port community system", "Bank (LC / BRC)", "Customs"] }; log(s, "system", "LogiBRIDGE: cleared document package and e-invoice handed off to port, bank and customs"); }
    if (a.kind === "icegate") { const c = all.integ.icegate[s.id]?.checks ?? 0; all.integ.icegate[s.id] = { at: now, checks: c + 1 }; log(s, "system", "ICEGATE (simulated): shipping bill status checked"); }
    if (a.kind === "carrier") { const c = all.integ.carrier[s.id]?.refreshes ?? 0; all.integ.carrier[s.id] = { at: now, refreshes: c + 1 }; log(s, "system", "Carrier feed (simulated): vessel events refreshed"); }
    if (a.kind === "notify") { all.integ.notified[s.id] = now; log(s, "system", `LogiTRACK link sent to consignee`); }
    if (a.kind === "lsync") { all.integ.lsync[s.id] = now; log(s, "system", "Logi-Sys job status synced back"); }
  }
  if (a.t === "pay") { all.integ.pay[s.id] = { at: Date.now(), ref: `BC-${Math.floor(100000 + Math.random() * 899999)}`, amount: a.amount, method: a.method }; log(s, "system", `Bharat Connect (simulated): freight invoice of ${a.amount.toLocaleString("en-IN")} INR settled via ${a.method}`); }
  return all;
}

interface Ctx extends AppState {
  role: Role;
  setRole: (r: Role) => void;
  dispatch: (a: Act) => void;
  ready: boolean;
  now: number;
}
const C = createContext<Ctx | null>(null);
export const useStore = () => useContext(C) as Ctx;

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, rawDispatch] = useReducer(reducer, EMPTY);
  const [role, setRoleState] = useState<Role>("exporter");
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(0);
  const skip = useRef(false);

  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    rawDispatch(saved ? { t: "load", s: JSON.parse(saved) } : { t: "reset" });
    const r = sessionStorage.getItem("shipsync-role") as Role | null;
    if (r) setRoleState(r);
    setReady(true);
    setNow(Date.now());
    const tick = setInterval(() => setNow(Date.now()), 20000);
    const onStorage = (e: StorageEvent) => { if (e.key === KEY && e.newValue) { skip.current = true; rawDispatch({ t: "load", s: JSON.parse(e.newValue) }); } };
    window.addEventListener("storage", onStorage);
    return () => { clearInterval(tick); window.removeEventListener("storage", onStorage); };
  }, []);

  useEffect(() => {
    if (!ready || !state.ships.length) return;
    if (skip.current) { skip.current = false; return; }
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state, ready]);

  const setRole = useCallback((r: Role) => { setRoleState(r); sessionStorage.setItem("shipsync-role", r); }, []);
  const dispatch = useCallback((a: Act) => { rawDispatch(a); setNow(Date.now()); }, []);
  const v = useMemo(() => ({ ...state, role, setRole, dispatch, ready, now }), [state, role, setRole, dispatch, ready, now]);
  return <C.Provider value={v}>{children}</C.Provider>;
}
