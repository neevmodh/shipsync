"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BarChart3, ClipboardCheck, FileCheck2, FolderOpen, Home, IndianRupee, Inbox, LayoutDashboard, Plug, RotateCcw, Scale, Ship, ShieldCheck, Sparkles, Package, Timer, Truck } from "lucide-react";
import { DESK } from "./roles/Desk";
import { useStore } from "@/lib/store";
import { gateReason, ROLE_LABEL } from "@/lib/engine";
import { evaluate } from "@/lib/rules";
import Assistant from "./Assistant";
import RoleSwitcher from "./RoleSwitcher";

const GROUPS = [
  { label: "WORKSPACE", items: [{ href: "/dashboard", label: "Control tower", icon: LayoutDashboard }, { href: "/shipments", label: "Shipments", icon: Package }, { href: "/inbox", label: "Inbox", icon: Inbox }] },
  { label: "NETWORK", items: [{ href: "/partners", label: "Partners and trust", icon: ShieldCheck }, { href: "/analytics", label: "Analytics", icon: BarChart3 }] },
  { label: "CONNECT", items: [{ href: "/integrations", label: "Integrations", icon: Plug }] },
];
const ICONS = { folder: FolderOpen, rupee: IndianRupee, timer: Timer, ship: Ship, file: FileCheck2, scale: Scale, truck: Truck, clip: ClipboardCheck } as const;
const TITLES: Record<string, string> = { desk: "Your desk", dashboard: "Control tower", shipments: "Shipments", inbox: "Inbox", partners: "Partners and trust", analytics: "Analytics", integrations: "Integrations" };
const WAVE = "M0 6 C90 0 270 12 360 6 C450 0 630 12 720 6 C810 0 990 12 1080 6 C1170 0 1350 12 1440 6 V12 H0 Z";

/** ShipSync logo: a loaded container ship riding a wave, in a rounded lagoon tile */
export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="ShipSync logo" className="shrink-0">
      <rect width="48" height="48" rx="12" fill="#17a79f" />
      <g fill="#05161f">
        <rect x="14" y="9" width="8" height="6" rx="1" />
        <rect x="10" y="15.5" width="8" height="6" rx="1" />
        <rect x="19" y="15.5" width="8" height="6" rx="1" fill="#ff6a3d" />
        <rect x="28" y="15.5" width="8" height="6" rx="1" />
        <rect x="31" y="9.5" width="5" height="6" rx="1" />
        <path d="M6 24h36l-5.5 9.5c-.5.9-1.4 1.4-2.4 1.4H13.9c-1 0-1.9-.5-2.4-1.4L6 24z" />
      </g>
      <path d="M5 40c3-3.2 6-3.2 9 0s6 3.2 9 0 6-3.2 9 0 6 3.2 9 0" fill="none" stroke="#05161f" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const { ships, role, dispatch, ready, now } = useStore();
  const path = usePathname();
  const [chat, setChat] = useState(false);
  if (!ready || !ships.length) return <div className="grid h-screen place-items-center text-mute">Loading ShipSync...</div>;
  const cur = ships.find((s) => path.startsWith(`/shipments/${s.id}`)) ?? ships[0];
  const [, seg = "dashboard", subRaw] = path.split("/");
  const sub = seg === "desk" ? DESK[role].find((d) => d.slug === subRaw)?.label : subRaw;
  const n = now || Date.now();
  const inbox = ships.reduce((c, s) => { const a = evaluate(s, n); return c + a.blockers.filter((b) => b.owner === role).length + s.tasks.filter((t) => !t.done && t.owner === role && !gateReason(s, t.id, a)).length; }, 0);
  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="side h-screen !max-w-[248px] !min-w-[248px] shrink-0 overflow-y-auto" style={{ flex: "none", width: 248 }}>
        <Link href="/" className="brand"><BrandMark /><span><b>ShipSync</b><small>Clear to sail</small></span></Link>
        <Link href="/shipments/new" className="btn b-buoy mx-1.5">+ New shipment</Link>
        <nav className="relative z-[1] flex flex-col gap-[18px]">
          {[GROUPS[0], { label: `YOUR DESK · ${ROLE_LABEL[role].toUpperCase()}`, items: DESK[role].map((d) => ({ href: `/desk/${d.slug}`, label: d.label, icon: ICONS[d.icon as keyof typeof ICONS] })) }, ...GROUPS.slice(1)].map((g) => (
            <div key={g.label}>
              <div className="navh">{g.label}</div>
              {g.items.map(({ href, label, icon: Icon }) => {
                const on = path.startsWith(href) && !(href === "/shipments" && path.startsWith("/shipments/new"));
                return (
                  <Link key={href} href={href} className={`nav ${on ? "on" : ""}`}>
                    <Icon size={18} />{label}{href === "/inbox" && inbox > 0 && <span className="n">{inbox}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="relative z-[1] mt-auto">
          <svg width="84" height="84" viewBox="0 0 100 100" role="img" aria-label="Compass" className="mx-auto mb-2.5 block">
            <circle cx="50" cy="50" r="46" fill="none" stroke="#6fd3cb" strokeWidth="1.5" /><circle cx="50" cy="50" r="38" fill="none" stroke="#6fd3cb" strokeWidth=".7" strokeDasharray="1.5 3" />
            <text x="50" y="17" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono,monospace" fill="#6fd3cb">N</text>
            <g className="needle"><path d="M50 22 L56 50 L50 78 L44 50 Z" fill="#ff6a3d" /><path d="M50 78 L56 50 L44 50 Z" fill="#cfe3e5" /></g>
            <circle cx="50" cy="50" r="3.5" fill="#05161f" stroke="#6fd3cb" />
          </svg>
          <Link href="/" className="nav !py-2 text-xs"><Home size={14} />Back to landing page</Link>
          <div className="mt-2 px-2 text-center text-xs leading-relaxed text-[#8fb4bb]">Open a second tab as another party and watch changes sync live.</div>
        </div>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="top">
          <div className="top-in">
            <nav className="crumb" aria-label="Breadcrumb">ShipSync<i>/</i>{sub ? <Link href={`/${seg}`}>{TITLES[seg] ?? "Workspace"}</Link> : <b>{TITLES[seg] ?? "Workspace"}</b>}{sub && <><i>/</i><b>{sub}</b></>}</nav>
            <div className="flex flex-wrap items-center gap-3">
              <button onClick={() => dispatch({ t: "reset" })} className="btn b-gh"><RotateCcw size={14} />Reset demo</button>
              <button onClick={() => setChat(true)} className="btn b-dk"><Sparkles size={14} />Ask assistant</button>
              <RoleSwitcher />
            </div>
          </div>
          <div className="wvwrap" aria-hidden="true"><div className="wvrow"><svg viewBox="0 0 1440 12" preserveAspectRatio="none"><path d={WAVE} fill="#17a79f" /></svg><svg viewBox="0 0 1440 12" preserveAspectRatio="none"><path d={WAVE} fill="#17a79f" /></svg></div></div>
        </header>
        <div className="flex-1 overflow-y-auto" style={{ backgroundColor: "var(--foam)", backgroundImage: "linear-gradient(rgba(15,76,92,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(15,76,92,.045) 1px,transparent 1px)", backgroundSize: "32px 32px" }}><div className="fade-up mx-auto max-w-[1240px] p-8">{children}</div></div>
      </main>
      {chat && <Assistant key={cur.id} s={cur} onClose={() => setChat(false)} />}
    </div>
  );
}
