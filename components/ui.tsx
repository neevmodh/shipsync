import { Role } from "@/lib/types";
import { ROLE_LABEL } from "@/lib/engine";

export const scoreColor = (s: number) => (s >= 90 ? "#16805a" : s >= 70 ? "#b7791f" : "#b8321f");

export function Ring({ value, size = 96, stroke = 9, label = true }: { value: number; size?: number; stroke?: number; label?: boolean }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#d9e7e4" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={scoreColor(value)} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} style={{ transition: "stroke-dashoffset .6s ease, stroke .3s" }} />
        {size > 80 && <circle cx={size / 2} cy={size / 2} r={r - stroke - 3} fill="none" stroke="#b6cac6" strokeWidth={1} strokeDasharray="2 4" />}
      </svg>
      {label && (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-serif leading-none" style={{ fontSize: size * 0.36, color: scoreColor(value) }}>{value}</span>
          <span className="font-mono text-[9px] uppercase tracking-[.16em] text-mute">ready</span>
        </div>
      )}
    </div>
  );
}

export const ROLE_COLOR: Record<Role | "system", string> = { exporter: "#1f6fb2", forwarder: "#8f5f10", broker: "#b8402a", transporter: "#1e7a55", system: "#0a2b3e" };
const RCLS: Record<Role | "system", string> = { exporter: "r-ex", forwarder: "r-fw", broker: "r-br", transporter: "r-tr", system: "" };
export function RoleChip({ role, small }: { role: Role; small?: boolean }) {
  return <span className={`rc ${RCLS[role]}`} style={small ? { fontSize: 11, padding: "1px 8px" } : { fontSize: 12, padding: "3px 10px" }}>{ROLE_LABEL[role]}</span>;
}
/** Signal-flag avatar: a swallowtail pennant in the party's colour */
export function Avatar({ role, size = 28 }: { role: Role | "system"; size?: number }) {
  const txt = role === "system" ? "S" : ROLE_LABEL[role][0];
  return <span className={`flag ${RCLS[role]}`} style={{ width: size, height: size, fontSize: Math.max(10, size * 0.42), ...(role === "system" ? { ["--rc" as string]: "#0a2b3e" } : {}) }}>{txt}</span>;
}
export function Card({ title, right, children, className = "" }: { title?: React.ReactNode; right?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {title && (<header className="card-h"><h2>{title}</h2>{right}</header>)}
      {children}
    </section>
  );
}
export const ago = (ms: number) => {
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
};

export function PageHeader({ title, sub, right, eyebrow }: { title: string; sub?: string; right?: React.ReactNode; eyebrow?: string }) {
  return (
    <div className="ph">
      <div>{eyebrow && <div className="eyebrow mb-2">{eyebrow}</div>}<h1>{title}</h1>{sub && <p>{sub}</p>}</div>{right}
    </div>
  );
}
export function Kpi({ label, value, sub, tone = "text-deep", icon }: { label: string; value: string; sub?: string; tone?: string; icon?: React.ReactNode }) {
  return (
    <div className="card kpi">
      <div className="flex items-center justify-between"><div className="l">{label}</div><span className="text-mute">{icon}</span></div>
      <div className={`v ${tone}`}>{value}</div>
      {sub && <div className="s">{sub}</div>}
    </div>
  );
}
const PT = { slate: "ghost", green: "ok", amber: "warn", red: "bad", teal: "info", navy: "navy" } as const;
export function Pill({ children, tone = "slate" }: { children: React.ReactNode; tone?: "slate" | "green" | "amber" | "red" | "teal" | "navy" }) {
  return <span className={`pill ${PT[tone]}`}>{children}</span>;
}
export const riskTone = (r: string) => (r === "low" ? "green" : r === "medium" ? "amber" : "red") as "green" | "amber" | "red";
export const inr = (n: number) => (n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} Cr` : n >= 1e5 ? `₹${(n / 1e5).toFixed(1)} L` : `₹${Math.round(n).toLocaleString("en-IN")}`);
