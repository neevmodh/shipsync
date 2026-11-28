export type Role = "exporter" | "forwarder" | "broker" | "transporter";
export type DocType = "invoice" | "packing" | "booking" | "shippingBill";
export type FieldKey = "grossWeight" | "packages" | "hsCode" | "consignee" | "incoterm" | "invoiceValue";
export type MilestoneKey = "booked" | "docsReady" | "filed" | "gateIn" | "sailed" | "delivered";

export interface Doc {
  id: string;
  type: DocType;
  name: string;
  uploadedBy: Role;
  uploadedAt: number;
  fields: Partial<Record<FieldKey, string>>;
  simulated?: boolean;
}
export interface Task { id: string; title: string; owner: Role; due: number; done: boolean; requires?: "clean" | "filed" }
export interface Milestone { key: MilestoneKey; label: string; at?: number }
export interface Activity { id: string; at: number; role: Role | "system"; text: string; hash?: string; prev?: string }
export interface Message { id: string; at: number; role: Role; text: string; doc?: DocType }
export interface Port { code: string; name: string; coord: [number, number] }
export interface Shipment {
  id: string;
  product: string;
  hsPrefix: string;
  from: string;
  to: string;
  mode: "Sea" | "Air";
  cutoff: number;
  parties: Record<Role, string>;
  iec: string;
  gstin: string;
  loadPort: Port;
  dischPort: Port;
  via: [number, number][];
  containers: number;
  containerType: string;
  valueInr: number;
  transitDays: number;
  docs: Doc[];
  pending: Partial<Record<DocType, Doc["fields"]>>;
  tasks: Task[];
  milestones: Milestone[];
  activity: Activity[];
  messages: Message[];
}
export type BlockerKind = "missing" | "mismatch" | "overdue" | "compliance";
export interface Blocker {
  id: string;
  kind: BlockerKind;
  title: string;
  detail: string;
  owner: Role;
  due: number;
  refDocs: DocType[];
  field?: FieldKey;
  fix?: { label: string; meta: "gstin" | "iec"; value: string };
}
export interface RuleResult { id: string; group: "Consistency" | "Compliance" | "Timing"; name: string; status: "pass" | "warn" | "fail"; detail: string; owner: Role; hint?: string }
export interface Analysis {
  score: number;
  parts: { docs: number; consistency: number; tasks: number };
  mismatches: { field: FieldKey; values: { doc: DocType; value: string }[]; deviating: DocType[] }[];
  missing: DocType[];
  blockers: Blocker[];
  clean: boolean;
  risk: "low" | "medium" | "high";
  rules?: RuleResult[];
}
export type Sharing = Record<FieldKey, Record<Role, boolean>>;
export interface Assumptions { freeDays: number; ratePerDay: number; rolloverDays: number; carryPct: number; penaltyPct: number }
export interface Integ {
  bridge: Record<string, { at: number; ref: string; irn: string; targets: string[] }>;
  brain: { at?: number; count: number };
  icegate: Record<string, { at: number; checks: number }>;
  carrier: Record<string, { at: number; refreshes: number }>;
  pay: Record<string, { at: number; ref: string; amount: number; method: string }>;
  notified: Record<string, number>;
  lsync: Record<string, number>;
}
export interface AppState {
  integ: Integ;
  ships: Shipment[];
  sharing: Sharing;
  assumptions: Assumptions;
  pushed: Record<string, { at: number; ref: string }>;
  invites: { id: string; ship: string; role: Role; at: number }[];
}
