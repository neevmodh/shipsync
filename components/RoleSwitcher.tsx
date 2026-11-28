"use client";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useStore } from "@/lib/store";
import { ROLE_LABEL } from "@/lib/engine";
import { Role } from "@/lib/types";
import { Avatar } from "./ui";

export const PERSONAS: { role: Role; blurb: string; can: string }[] = [
  { role: "exporter", blurb: "Owns the documents and decides who sees what", can: "Upload, fix data, set sharing" },
  { role: "forwarder", blurb: "Books the carrier and coordinates the shipment", can: "Confirm booking, mark sailed" },
  { role: "broker", blurb: "Files the shipping bill with customs", can: "Upload bill, file when clear" },
  { role: "transporter", blurb: "Moves cargo to the port and gates it in", can: "Pickup and gate-in" },
];
export default function RoleSwitcher() {
  const { role, setRole } = useStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const c = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", c); document.addEventListener("keydown", k);
    return () => { document.removeEventListener("mousedown", c); document.removeEventListener("keydown", k); };
  }, []);
  const cur = PERSONAS.find((p) => p.role === role)!;
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} className="persona transition hover:shadow">
        <Avatar role={role} size={34} />
        <span className="text-left leading-tight"><small>DEMO PERSONA</small><b>{ROLE_LABEL[role]}</b></span>
        <ChevronDown size={16} className={`text-mute transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-40 mt-2 w-[340px] overflow-hidden rounded-2xl border border-line bg-white shadow-2xl slide-in">
          <div className="border-b border-line bg-canvas/70 px-4 py-3 text-xs text-mute">Switch who you are. Each persona sees different actions and fields, and changes sync live across tabs.</div>
          {PERSONAS.map((p) => (
            <button key={p.role} role="menuitem" onClick={() => { setRole(p.role); setOpen(false); }} className={`flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-canvas ${p.role === role ? "bg-teal/5" : ""}`}>
              <Avatar role={p.role} size={38} />
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-navy">{ROLE_LABEL[p.role]}</span><span className="block text-xs text-mute">{p.blurb}</span><span className="mt-0.5 block text-[11px] font-medium text-teal">{p.can}</span></span>
              {p.role === cur.role && <Check size={16} className="text-teal" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
