"use client";
import { useEffect, useRef, useState } from "react";
import { Bot, Send, Sparkles, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { evaluate } from "@/lib/rules";
import { answer, SUGGESTIONS } from "@/lib/assistant";
import { Shipment } from "@/lib/types";

interface Msg { who: "me" | "ai"; text: string; sources?: string[] }
export default function Assistant({ s, onClose }: { s: Shipment; onClose: () => void }) {
  const { role, now, sharing } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>([{ who: "ai", text: `Hi! Ask me anything about ${s.id}. I answer only from this shipment's record and cite where each answer comes from.` }]);
  const [q, setQ] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);
  const send = (text: string) => {
    if (!text.trim()) return;
    const n = now || Date.now();
    const r = answer(text, s, evaluate(s, n), role, n, sharing);
    setMsgs((m) => [...m, { who: "me", text }, { who: "ai", text: r.text, sources: r.sources }]);
    setQ("");
  };
  return (
    <div className="fixed inset-y-0 right-0 z-30 flex w-[400px] max-w-full flex-col border-l border-line bg-white shadow-2xl slide-in">
      <header className="flex items-center justify-between bg-navy px-5 py-4 text-white">
        <div className="flex items-center gap-2.5"><span className="flex size-8 items-center justify-center rounded-lg bg-teal"><Sparkles size={16} /></span><div><div className="text-sm font-semibold">Shipment assistant</div><div className="text-[11px] text-slate-300">Grounded in {s.id}</div></div></div>
        <button onClick={onClose} className="rounded-md p-1 hover:bg-white/10" aria-label="Close"><X size={18} /></button>
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto bg-canvas p-4">
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.who === "me" ? "justify-end" : "gap-2"} fade-up`}>
            {m.who === "ai" && <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full bg-navy text-white"><Bot size={13} /></span>}
            <div className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.who === "me" ? "bg-teal text-white" : "border border-line bg-white text-ink"}`}>
              {m.text}
              {!!m.sources?.length && <div className="mt-2 flex flex-wrap gap-1.5 border-t border-line pt-2">{m.sources.map((x) => <span key={x} className="rounded-md bg-canvas px-1.5 py-0.5 text-[10px] font-medium text-mute">{x}</span>)}</div>}
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <div className="space-y-3 border-t border-line p-4">
        <div className="flex flex-wrap gap-1.5">{SUGGESTIONS.map((x) => <button key={x} onClick={() => send(x)} className="rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-medium text-navy hover:bg-canvas">{x}</button>)}</div>
        <form onSubmit={(e) => { e.preventDefault(); send(q); }} className="flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about blockers, weight, cut-off..." className="flex-1 rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-teal focus:ring-2 focus:ring-teal/20" />
          <button className="flex size-10 items-center justify-center rounded-xl bg-navy text-white hover:bg-navy2" aria-label="Send"><Send size={16} /></button>
        </form>
      </div>
    </div>
  );
}
