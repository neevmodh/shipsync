import { Activity, AppState, Doc, DocType, Port, Shipment } from "./types";
import { DEFAULT_SHARING } from "./engine";
import { entryHash } from "./hash";

const H = 3600e3;
let n = 0;
const id = () => `x${++n}${Math.random().toString(36).slice(2, 6)}`;
const doc = (type: DocType, name: string, by: Doc["uploadedBy"], ago: number, fields: Doc["fields"], now: number): Doc => ({ id: id(), type, name, uploadedBy: by, uploadedAt: now - ago * H, fields });
type Raw = Omit<Activity, "id" | "hash" | "prev">;
const act = (now: number, ago: number, role: Activity["role"], text: string): Raw => ({ at: now - ago * H, role, text });
/** oldest to newest hash chain, returned newest-first */
export function chain(raw: Raw[]): Activity[] {
  let prev = "genesis";
  const out = [...raw].sort((a, b) => a.at - b.at).map((e) => { const hash = entryHash(prev, e); const a = { id: id(), ...e, prev, hash }; prev = hash; return a; });
  return out.reverse();
}
const MS = (now: number, done: Record<string, number>) =>
  (["booked", "docsReady", "filed", "gateIn", "sailed", "delivered"] as const).map((key) => ({
    key, label: { booked: "Booked", docsReady: "Docs ready", filed: "Customs filed", gateIn: "Gate-in", sailed: "Sailed", delivered: "Delivered" }[key],
    at: key in done ? now - done[key] * H : undefined,
  }));
const P = (code: string, name: string, lon: number, lat: number): Port => ({ code, name, coord: [lon, lat] });
const MAA = P("INMAA1", "Chennai", 80.27, 13.08), HAM = P("DEHAM", "Hamburg", 9.99, 53.55);
const COK = P("INCOK1", "Kochi", 76.27, 9.93), JEA = P("AEJEA", "Jebel Ali", 55.03, 25.0);
const NSA = P("INNSA1", "Nhava Sheva", 72.95, 18.95), RTM = P("NLRTM", "Rotterdam", 4.48, 51.92);
const MUN = P("INMUN1", "Mundra", 69.7, 22.74), JED = P("SAJED", "Jeddah", 39.17, 21.49);
const RED_SEA: [number, number][] = [[45, 12.8], [43.4, 12.6], [38, 20], [32.6, 29.9], [32.3, 31.3]];
const MED: [number, number][] = [[22, 35], [11, 37.6], [-5.6, 36], [-9.5, 37], [-9.5, 43], [-4.5, 48.5], [1.2, 51.2]];
const SUEZ_ROUTE: [number, number][] = [[79.8, 6.9], ...RED_SEA, ...MED, [5, 54]];

export function seed(now = Date.now()): AppState {
  const a: Shipment = {
    id: "SH-1042", product: "Cotton knit T-shirts", hsPrefix: "6109", from: "Tiruppur, IN (via Chennai)", to: "Hamburg, DE", mode: "Sea", cutoff: now + 30 * H,
    parties: { exporter: "Kaveri Knitwear Pvt Ltd", forwarder: "Meridian Freight", broker: "Rao & Sons CHA", transporter: "BlueLine Carriers" },
    iec: "AABCK1234F", gstin: "33AABCK1234F1Z7", loadPort: MAA, dischPort: HAM, via: SUEZ_ROUTE, containers: 1, containerType: "40HC", valueInr: 3200000, transitDays: 26,
    docs: [
      doc("invoice", "INV-2291.pdf", "exporter", 20, { grossWeight: "1,200 kg", packages: "48", hsCode: "6109.10", consignee: "Nordwind Handels GmbH", incoterm: "FOB", invoiceValue: "USD 38,400" }, now),
      doc("packing", "PL-2291.pdf", "exporter", 20, { grossWeight: "1,180 kg", packages: "48", hsCode: "6109.10", consignee: "Nordwind Handels GmbH" }, now),
      doc("booking", "BKG-77812.pdf", "forwarder", 8, { grossWeight: "1,200 kg", packages: "48", consignee: "Nordwind Handels GmbH", incoterm: "CIF" }, now),
    ],
    pending: { shippingBill: { grossWeight: "1,200 kg", hsCode: "6109.10", consignee: "Nordwind Handels GmbH", invoiceValue: "USD 38,400" } },
    tasks: [
      { id: "t1", title: "Upload commercial invoice", owner: "exporter", due: now - 18 * H, done: true },
      { id: "t2", title: "Upload packing list", owner: "exporter", due: now - 18 * H, done: true },
      { id: "t3", title: "Confirm booking with carrier", owner: "forwarder", due: now - 6 * H, done: true },
      { id: "t4", title: "Prepare and file shipping bill", owner: "broker", due: now + 22 * H, done: false, requires: "clean" },
      { id: "t5", title: "Arrange pickup and gate-in at port", owner: "transporter", due: now + 28 * H, done: false, requires: "filed" },
    ],
    milestones: MS(now, { booked: 8 }),
    activity: chain([act(now, 20, "exporter", "Uploaded Commercial invoice and Packing list"), act(now, 8, "forwarder", "Uploaded Booking confirmation"), act(now, 7, "system", "Pre-flight found 2 mismatches: Gross weight, Incoterm")]),
    messages: [
      { id: id(), at: now - 6 * H, role: "broker", text: "Weight on the packing list is 20 kg lower than the invoice. Can you confirm which is right before I file?", doc: "packing" },
      { id: id(), at: now - 5 * H, role: "exporter", text: "Invoice is right, final weighbridge slip says 1,200 kg. Will correct the packing list." },
    ],
  };
  const b: Shipment = {
    id: "SH-1043", product: "Whole spices (cardamom, cumin)", hsPrefix: "0908", from: "Kochi, IN", to: "Jebel Ali, AE", mode: "Sea", cutoff: now + 52 * H,
    parties: { exporter: "Malabar Spice Co.", forwarder: "Meridian Freight", broker: "Rao & Sons CHA", transporter: "Coastal Haulage" },
    iec: "AAHCM5678K", gstin: "32AAHCM5678K1Z2", loadPort: COK, dischPort: JEA, via: [], containers: 2, containerType: "20GP", valueInr: 1800000, transitDays: 7,
    docs: [
      doc("invoice", "INV-0815.pdf", "exporter", 30, { grossWeight: "2,400 kg", packages: "96", hsCode: "0908.31", consignee: "Al Noor Trading LLC", incoterm: "CIF", invoiceValue: "USD 21,600" }, now),
      doc("packing", "PL-0815.pdf", "exporter", 30, { grossWeight: "2,400 kg", packages: "96", hsCode: "0908.31", consignee: "Al Noor Trading LLC" }, now),
      doc("booking", "BKG-77903.pdf", "forwarder", 12, { grossWeight: "2,400 kg", packages: "96", consignee: "Al Noor Trading LLC", incoterm: "CIF" }, now),
    ],
    pending: { shippingBill: { grossWeight: "2,400 kg", hsCode: "0908.31", consignee: "Al Noor Trading LLC", invoiceValue: "USD 21,600" } },
    tasks: [
      { id: "t1", title: "Upload commercial invoice", owner: "exporter", due: now - 28 * H, done: true },
      { id: "t2", title: "Upload packing list", owner: "exporter", due: now - 28 * H, done: true },
      { id: "t3", title: "Confirm booking with carrier", owner: "forwarder", due: now - 10 * H, done: true },
      { id: "t4", title: "Prepare and file shipping bill", owner: "broker", due: now + 30 * H, done: false, requires: "clean" },
      { id: "t5", title: "Arrange pickup and gate-in at port", owner: "transporter", due: now + 48 * H, done: false, requires: "filed" },
    ],
    milestones: MS(now, { booked: 12 }),
    activity: chain([act(now, 30, "exporter", "Uploaded Commercial invoice and Packing list"), act(now, 12, "forwarder", "Uploaded Booking confirmation")]),
    messages: [],
  };
  const c: Shipment = {
    id: "SH-1044", product: "Brake assemblies", hsPrefix: "8708", from: "Pune, IN (via Nhava Sheva)", to: "Rotterdam, NL", mode: "Sea", cutoff: now + 20 * H,
    parties: { exporter: "Sahyadri Auto Components", forwarder: "Meridian Freight", broker: "Rao & Sons CHA", transporter: "BlueLine Carriers" },
    iec: "AAFCS9012L", gstin: "27AAFCS9012L1Z", loadPort: NSA, dischPort: RTM, via: [...RED_SEA, ...MED], containers: 1, containerType: "40HC", valueInr: 5400000, transitDays: 24,
    docs: [doc("invoice", "INV-5530.pdf", "exporter", 26, { grossWeight: "3,150 kg", packages: "30", hsCode: "8708.30", consignee: "Van Dijk Parts BV", incoterm: "FOB", invoiceValue: "USD 64,900" }, now)],
    pending: {
      packing: { grossWeight: "3,015 kg", packages: "30", hsCode: "8708.30", consignee: "Van Dijk Parts BV" },
      booking: { grossWeight: "3,150 kg", packages: "30", consignee: "Van Dijk Parts B.V.", incoterm: "FOB" },
      shippingBill: { grossWeight: "3,150 kg", hsCode: "8708.30", consignee: "Van Dijk Parts BV", invoiceValue: "USD 64,900" },
    },
    tasks: [
      { id: "t1", title: "Upload commercial invoice", owner: "exporter", due: now - 24 * H, done: true },
      { id: "t2", title: "Upload packing list", owner: "exporter", due: now - 2 * H, done: false },
      { id: "t3", title: "Confirm booking with carrier", owner: "forwarder", due: now + 4 * H, done: false },
      { id: "t4", title: "Prepare and file shipping bill", owner: "broker", due: now + 14 * H, done: false, requires: "clean" },
      { id: "t5", title: "Arrange pickup and gate-in at port", owner: "transporter", due: now + 18 * H, done: false, requires: "filed" },
    ],
    milestones: MS(now, {}),
    activity: chain([act(now, 26, "exporter", "Uploaded Commercial invoice"), act(now, 2, "system", "Packing list is overdue; cut-off in 20 hours")]),
    messages: [{ id: id(), at: now - 3 * H, role: "forwarder", text: "Need the packing list today or we roll to next week's sailing." }],
  };
  const d: Shipment = {
    id: "SH-1041", product: "Basmati rice", hsPrefix: "1006", from: "Karnal, IN (via Mundra)", to: "Jeddah, SA", mode: "Sea", cutoff: now - 90 * H,
    parties: { exporter: "Haryana Grains Ltd", forwarder: "Meridian Freight", broker: "Rao & Sons CHA", transporter: "Coastal Haulage" },
    iec: "AAGCH3456M", gstin: "06AAGCH3456M1Z9", loadPort: MUN, dischPort: JED, via: [[45, 12.8], [43.4, 12.6]], containers: 2, containerType: "20GP", valueInr: 2600000, transitDays: 9,
    docs: [
      doc("invoice", "INV-0771.pdf", "exporter", 150, { grossWeight: "24,000 kg", packages: "480", hsCode: "1006.30", consignee: "Red Sea Foods Co", incoterm: "CIF", invoiceValue: "USD 31,200" }, now),
      doc("packing", "PL-0771.pdf", "exporter", 150, { grossWeight: "24,000 kg", packages: "480", hsCode: "1006.30", consignee: "Red Sea Foods Co" }, now),
      doc("booking", "BKG-77601.pdf", "forwarder", 140, { grossWeight: "24,000 kg", packages: "480", consignee: "Red Sea Foods Co", incoterm: "CIF" }, now),
      doc("shippingBill", "SB-9921.pdf", "broker", 110, { grossWeight: "24,000 kg", hsCode: "1006.30", consignee: "Red Sea Foods Co", invoiceValue: "USD 31,200" }, now),
    ],
    pending: {},
    tasks: [
      { id: "t1", title: "Upload commercial invoice", owner: "exporter", due: now - 140 * H, done: true },
      { id: "t2", title: "Upload packing list", owner: "exporter", due: now - 140 * H, done: true },
      { id: "t3", title: "Confirm booking with carrier", owner: "forwarder", due: now - 130 * H, done: true },
      { id: "t4", title: "Prepare and file shipping bill", owner: "broker", due: now - 100 * H, done: true, requires: "clean" },
      { id: "t5", title: "Arrange pickup and gate-in at port", owner: "transporter", due: now - 96 * H, done: true, requires: "filed" },
    ],
    milestones: MS(now, { booked: 140, docsReady: 112, filed: 108, gateIn: 96, sailed: 72 }),
    activity: chain([act(now, 150, "exporter", "Uploaded Commercial invoice and Packing list"), act(now, 140, "forwarder", "Uploaded Booking confirmation"), act(now, 112, "system", "All documents complete and consistent. Ready for customs filing."), act(now, 108, "broker", "Completed: Prepare and file shipping bill"), act(now, 72, "forwarder", "Milestone reached: Sailed")]),
    messages: [],
  };
  return { ships: [a, b, c, d], sharing: DEFAULT_SHARING, assumptions: { freeDays: 3, ratePerDay: 4500, rolloverDays: 7, carryPct: 12, penaltyPct: 1 }, pushed: {}, invites: [], integ: { bridge: {}, brain: { count: 0 }, icegate: {}, carrier: {}, pay: {}, notified: {}, lsync: {} } };
}

/** Illustrative history for analytics (labelled as sample data on the page) */
export const HISTORY = {
  weekly: [
    { week: "W1", caught: 6, filed: 18 }, { week: "W2", caught: 9, filed: 21 }, { week: "W3", caught: 7, filed: 19 }, { week: "W4", caught: 12, filed: 24 },
    { week: "W5", caught: 11, filed: 26 }, { week: "W6", caught: 14, filed: 28 },
  ],
  byField: [{ f: "Gross weight", n: 21 }, { f: "Incoterm", n: 14 }, { f: "Consignee", n: 9 }, { f: "HS code", n: 7 }, { f: "Invoice value", n: 6 }, { f: "GSTIN/IEC", n: 5 }],
  partners: [
    { name: "Kaveri Knitwear", role: "exporter", respHrs: 5.2, errRate: 12 }, { name: "Malabar Spice Co.", role: "exporter", respHrs: 2.8, errRate: 4 },
    { name: "Sahyadri Auto", role: "exporter", respHrs: 11.4, errRate: 18 }, { name: "Meridian Freight", role: "forwarder", respHrs: 1.9, errRate: 6 },
    { name: "Rao & Sons CHA", role: "broker", respHrs: 3.1, errRate: 3 }, { name: "BlueLine Carriers", role: "transporter", respHrs: 4.6, errRate: 8 },
    { name: "Coastal Haulage", role: "transporter", respHrs: 3.4, errRate: 5 },
  ],
};
