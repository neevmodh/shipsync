"use client";
import { useParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { evaluate } from "@/lib/rules";
import { ActivityFeed, BlockerList, BlockerTitle, SectionCard, TaskList, Timeline } from "@/components/pieces";

export default function Overview() {
  const { id } = useParams<{ id: string }>();
  const { ships, now } = useStore();
  const s = ships.find((x) => x.id === id);
  if (!s) return null;
  const a = evaluate(s, now || Date.now());
  return (
    <div className="space-y-5">
      <SectionCard title="Milestones"><div className="bg-canvas/60 px-6 py-5"><Timeline s={s} /></div></SectionCard>
      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard title={<BlockerTitle n={a.blockers.length} />}><BlockerList s={s} blockers={a.blockers} /></SectionCard>
        <SectionCard title="Tasks and handoffs" right={<span className="text-xs text-mute">{s.tasks.filter((t) => t.done).length}/{s.tasks.length} done</span>}><TaskList s={s} a={a} /></SectionCard>
      </div>
      <SectionCard title="Recent activity"><div className="max-h-[300px] overflow-y-auto"><ActivityFeed s={s} limit={8} /></div></SectionCard>
    </div>
  );
}
