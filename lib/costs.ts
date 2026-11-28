import { Analysis, Assumptions, Shipment } from "./types";

export interface CostModel {
  p: number;
  factors: { label: string; delta: number }[];
  detention: number;
  carry: number;
  penalty: number;
  exposure: number;
  expected: number;
  etaBest: number;
  etaLate: number;
}
/** Transparent, assumption-driven model. Probabilities are heuristic, not statistical. */
export function costModel(s: Shipment, a: Analysis, as: Assumptions, now: number): CostModel {
  const hrs = (s.cutoff - now) / 3600e3;
  const filed = !!s.milestones.find((m) => m.key === "filed")?.at;
  const factors = [{ label: "Base risk", delta: 0.05 }];
  if (a.blockers.length) factors.push({ label: `${a.blockers.length} open blocker${a.blockers.length > 1 ? "s" : ""} (+17% each)`, delta: 0.17 * a.blockers.length });
  if (!filed && hrs < 24) factors.push({ label: "Under 24h to cut-off", delta: 0.25 });
  else if (!filed && hrs < 48) factors.push({ label: "Under 48h to cut-off", delta: 0.1 });
  if (filed) factors.push({ label: "Shipping bill already filed", delta: -0.3 });
  const sum = factors.reduce((x, f) => x + f.delta, 0);
  const sailed = !!s.milestones.find((m) => m.key === "sailed")?.at;
  const p = sailed ? 0 : Math.min(0.97, Math.max(0.02, sum));
  const extra = Math.max(0, as.rolloverDays - as.freeDays);
  const detention = extra * s.containers * as.ratePerDay;
  const carry = (s.valueInr * (as.carryPct / 100) * as.rolloverDays) / 365;
  const penalty = s.valueInr * (as.penaltyPct / 100) * Math.ceil(as.rolloverDays / 7);
  const exposure = detention + carry + penalty;
  return { p, factors, detention, carry, penalty, exposure, expected: p * exposure, etaBest: s.transitDays, etaLate: s.transitDays + as.rolloverDays };
}
