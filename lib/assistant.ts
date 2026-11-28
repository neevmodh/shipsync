import { Analysis, Role, Sharing, Shipment } from "./types";
import { canSee, DOC_LABEL, FIELD_LABEL, FIELD_ORDER, ROLE_LABEL, timeLeft } from "./engine";

export interface Reply { text: string; sources: string[] }
export const SUGGESTIONS = ["What is blocking this shipment?", "Who is waiting on whom?", "Will we make the cut-off?", "What should I do next?", "How is the score calculated?"];

export function answer(q: string, s: Shipment, a: Analysis, role: Role, now: number, sharing?: Sharing): Reply {
  const t = q.toLowerCase();
  const src = (ids: string[]) => [...new Set(ids)];
  if (/block|stuck|hold|why|wrong|problem|issue/.test(t)) {
    if (!a.blockers.length) return { text: `Nothing is blocking ${s.id}. Documents are complete and consistent, and the readiness score is ${a.score}%.`, sources: ["Cross-check engine"] };
    return {
      text: `${a.blockers.length} blocker${a.blockers.length > 1 ? "s are" : " is"} holding up ${s.id}:\n` + a.blockers.map((b, i) => `${i + 1}. ${b.title} (${ROLE_LABEL[b.owner]}). ${b.detail}`).join("\n"),
      sources: src(a.blockers.flatMap((b) => b.refDocs.map((d) => DOC_LABEL[d]))),
    };
  }
  if (/who|waiting|owner|chase/.test(t)) {
    if (!a.blockers.length) return { text: "No one is waiting on anyone right now.", sources: ["Task list"] };
    const by = new Map<Role, string[]>();
    a.blockers.forEach((b) => by.set(b.owner, [...(by.get(b.owner) ?? []), b.title]));
    return { text: [...by].map(([r, l]) => `${ROLE_LABEL[r]} (${s.parties[r]}): ${l.join("; ")}`).join("\n"), sources: ["Task list", "Cross-check engine"] };
  }
  if (/cut|deadline|late|time|when|make it|eta/.test(t)) {
    const left = s.cutoff - now;
    const risk = a.risk === "low" ? "On track." : a.risk === "medium" ? "At risk if blockers are not cleared today." : "High risk of missing the cut-off.";
    return { text: `Port cut-off is ${new Date(s.cutoff).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })} (${timeLeft(left)}). ${risk} Open blockers: ${a.blockers.length}.`, sources: ["Booking", "Task list"] };
  }
  if (/next|todo|my task|what should|do now/.test(t)) {
    const mine = s.tasks.filter((x) => !x.done && x.owner === role);
    const bl = a.blockers.filter((b) => b.owner === role);
    if (!mine.length && !bl.length) return { text: `Nothing is pending for the ${ROLE_LABEL[role]} on ${s.id}.`, sources: ["Task list"] };
    return { text: `For the ${ROLE_LABEL[role]}:\n` + [...bl.map((b) => `- Resolve: ${b.title}`), ...mine.map((x) => `- Task: ${x.title} (due ${new Date(x.due).toLocaleString([], { dateStyle: "short", timeStyle: "short" })})`)].join("\n"), sources: ["Task list", "Cross-check engine"] };
  }
  if (/score|ready|readiness|%|calculat/.test(t)) {
    return { text: `Readiness is ${a.score}%: documents ${Math.round(a.parts.docs * 100)}% (weight 40), consistency ${Math.round(a.parts.consistency * 100)}% (weight 35), tasks ${Math.round(a.parts.tasks * 100)}% (weight 25).`, sources: ["Readiness engine"] };
  }
  const f = FIELD_ORDER.find((k) => t.includes(FIELD_LABEL[k].toLowerCase()) || t.includes(k.toLowerCase()) || (k === "grossWeight" && /weight/.test(t)) || (k === "hsCode" && /hs|tariff/.test(t)));
  if (f) {
    if (!canSee(role, f, sharing)) return { text: `${FIELD_LABEL[f]} is not shared with the ${ROLE_LABEL[role]} role.`, sources: ["Sharing rules"] };
    const vals = s.docs.filter((d) => d.fields[f]).map((d) => `${DOC_LABEL[d.type]}: ${d.fields[f]}`);
    return { text: `${FIELD_LABEL[f]}\n${vals.join("\n")}`, sources: s.docs.filter((d) => d.fields[f]).map((d) => DOC_LABEL[d.type]) };
  }
  return { text: "I can answer from this shipment's record: blockers, who is waiting, cut-off risk, your next tasks, the readiness score, or any field such as weight or HS code.", sources: [] };
}
