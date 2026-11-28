"use client";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { useStore } from "@/lib/store";
import { ago, Avatar, Card } from "@/components/ui";
import { DOC_LABEL, DOC_ORDER, ROLE_LABEL } from "@/lib/engine";
import { DocType } from "@/lib/types";

export default function Messages() {
  const { id } = useParams<{ id: string }>();
  const { ships, role, dispatch } = useStore();
  const s = ships.find((x) => x.id === id);
  const [text, setText] = useState("");
  const [doc, setDoc] = useState<DocType | "">("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [s?.messages.length]);
  if (!s) return null;
  return (
    <Card title="Shipment thread" right={<span className="text-xs text-mute">Visible to all four parties</span>}>
      <div className="max-h-[420px] min-h-[260px] space-y-4 overflow-y-auto bg-canvas/60 p-5">
        {s.messages.length === 0 && <p className="py-10 text-center text-sm text-mute">No messages yet. Questions here stay attached to the shipment, not buried in WhatsApp.</p>}
        {s.messages.map((m) => (
          <div key={m.id} className={`flex gap-3 fade-up ${m.role === role ? "flex-row-reverse" : ""}`}>
            <Avatar role={m.role} size={30} />
            <div className={`max-w-[70%] rounded-2xl px-4 py-2.5 text-sm ${m.role === role ? "bg-teal text-white" : "border border-line bg-white"}`}>
              <div className={`mb-0.5 text-[11px] font-semibold ${m.role === role ? "text-white/80" : "text-mute"}`}>{ROLE_LABEL[m.role]} · {ago(m.at)}</div>
              {m.doc && <div className={`mb-1 inline-block rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${m.role === role ? "bg-white/20" : "bg-canvas text-mute"}`}>on {DOC_LABEL[m.doc]}</div>}
              <div className="leading-relaxed">{m.text}</div>
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; dispatch({ t: "msg", id: s.id, role, text: text.trim(), doc: doc || undefined }); setText(""); }} className="flex gap-2 border-t border-line p-4">
        <select value={doc} onChange={(e) => setDoc(e.target.value as DocType | "")} className="rounded-xl border border-line bg-white px-3 text-sm"><option value="">General</option>{DOC_ORDER.map((d) => <option key={d} value={d}>On: {DOC_LABEL[d]}</option>)}</select>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={`Message as ${ROLE_LABEL[role].toLowerCase()}...`} className="flex-1 rounded-xl border border-line px-4 py-2.5 text-sm outline-none focus:border-teal focus:ring-2 focus:ring-teal/20" />
        <button className="flex items-center gap-2 rounded-xl bg-navy px-4 text-sm font-semibold text-white"><Send size={15} />Send</button>
      </form>
    </Card>
  );
}
