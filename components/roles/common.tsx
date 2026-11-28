"use client";
import { useStore } from "@/lib/store";
import { evaluate } from "@/lib/rules";
import { costModel } from "@/lib/costs";
import { Shipment } from "@/lib/types";
import WorldMap from "@/components/WorldMap";
import { Card } from "@/components/ui";

export const ms = (s: Shipment, k: string) => s.milestones.find((m) => m.key === k)?.at;
export function useRows() {
  const { ships, assumptions, now } = useStore();
  const n = now || Date.now();
  const rows = ships.map((s) => {
    const a = evaluate(s, n);
    return { s, a, c: costModel(s, a, assumptions, n), hrs: (s.cutoff - n) / 36e5, sailed: !!ms(s, "sailed"), filed: !!ms(s, "filed"), gate: !!ms(s, "gateIn"), delivered: !!ms(s, "delivered"), hasDoc: (t: string) => s.docs.some((d) => d.type === t) };
  });
  return { n, rows };
}
export type Row = ReturnType<typeof useRows>["rows"][number];
const COLORS = ["#17a79f", "#1f6fb2", "#b8402a", "#8f5f10", "#1e7a55"];
export function LanesCard({ rows, title = "Live lanes", height = 360 }: { rows: Row[]; title?: string; height?: number }) {
  const { n } = useRows();
  const routes = rows.map((r, i) => ({ id: r.s.id, color: COLORS[i % COLORS.length], points: [r.s.loadPort.coord, ...r.s.via, r.s.dischPort.coord] as [number, number][], label: r.s.dischPort.name, highlight: true, progress: ms(r.s, "sailed") ? Math.min(1, (n - (ms(r.s, "sailed") as number)) / (r.s.transitDays * 864e5)) : undefined }));
  return (
    <Card title={title} right={<span className="xs mute">Dashed = planned · solid = travelled</span>}>
      <div className="p-4"><WorldMap routes={routes} height={height} /></div>
    </Card>
  );
}
export const left = (hrs: number) => (hrs < 0 ? "passed" : hrs < 24 ? `${Math.floor(hrs)}h left` : `${Math.floor(hrs / 24)}d ${Math.floor(hrs % 24)}h left`);
export const riskPill = (r: string) => (r === "low" ? "ok" : r === "medium" ? "warn" : "bad");
