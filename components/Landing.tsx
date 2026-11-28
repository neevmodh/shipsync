"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Check, CircleAlert, Volume2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { Role } from "@/lib/types";
import { ROLE_LABEL } from "@/lib/engine";
import { PERSONAS } from "./RoleSwitcher";
import { BrandMark } from "./Shell";
import Ocean3D from "./Ocean3D";

const RC: Record<Role, string> = { exporter: "r-ex", forwarder: "r-fw", broker: "r-br", transporter: "r-tr" };
const WAVE = "M0 70 C120 30 240 110 360 70 C480 30 600 110 720 70 C840 30 960 110 1080 70 C1200 30 1320 110 1440 70 V120 H0 Z";

const ISSUES = [{ t: "Gross weight mismatch", who: "Exporter", d: "Invoice 1,200 kg vs packing list 1,180 kg" }, { t: "Incoterm mismatch", who: "Forwarder", d: "Invoice FOB vs booking CIF" }, { t: "Shipping bill not uploaded", who: "Broker", d: "Needed before filing" }];
const COST = [37860, 24800, 12400, 0];
function MiniCard() {
  const [fixed, setFixed] = useState(0);
  useEffect(() => { const id = setInterval(() => setFixed((f) => (f >= 3 ? 0 : f + 1)), 2300); return () => clearInterval(id); }, []);
  const clear = fixed === 3;
  return (
    <div className="tilt card" style={{ maxWidth: 560, margin: "0 auto", boxShadow: "0 40px 70px -30px rgba(5,22,31,.55)" }}>
      <div className="card-h"><h2>SH-1042 · Pre-flight</h2><span className={`pill ${clear ? "ok" : "bad"}`}>{clear ? "clear" : `${3 - fixed} blockers`}</span></div>
      <div className="pad">
        <div className={`verdict ${clear ? "yes" : "no"} shimmer`} style={{ padding: "16px 18px", gap: 14 }}>
          <span className="ico" style={{ width: 44, height: 44 }}>{clear ? <Check size={24} /> : <CircleAlert size={24} />}</span>
          <div className="grow"><div className="serif" style={{ fontSize: 26, lineHeight: 1 }}>{clear ? "Clear to sail" : "Not clear to sail"}</div><div className="xs mute mt8">{clear ? "Customs broker can file now" : "Fix these before filing"}</div></div>
          <div className="r"><div className="lbl" style={{ margin: 0 }}>Delay cost</div><div className={`serif ${clear ? "t-ok" : "t-bad"}`} style={{ fontSize: 30, lineHeight: 1 }}>₹{COST[fixed].toLocaleString("en-IN")}</div></div>
        </div>
        <ul className="mt12">
          {ISSUES.map((i, k) => { const ok = k < fixed; return (
            <li key={i.t} className="li" style={{ padding: "12px 0", alignItems: "center" }}>
              <span className={`pill ${ok ? "ok" : "bad"}`} style={{ padding: "2px 8px" }}>{ok ? "✓" : "✕"}</span>
              <div className="grow"><div className="b" style={ok ? { textDecoration: "line-through", color: "var(--mute)" } : undefined}>{i.t}</div><div className="xs mute">{ok ? "Resolved" : i.d}</div></div>
              <span className="rc">{i.who}</span>
            </li>); })}
        </ul>
      </div>
    </div>
  );
}

export default function Landing() {
  const router = useRouter();
  const { setRole } = useStore();
  const enter = (r: Role) => { setRole(r); router.push("/dashboard"); };
  return (
    <div className="land">
      {/* ===== HERO: real-time 3D ocean and ship ===== */}
      <section className="hero" style={{ height: 880, background: "linear-gradient(#03101a,#0a2d44 50%,#176b7e)" }}>
        <Ocean3D className="absolute inset-0" />
        <header className="glass" style={{ position: "absolute", left: 0, right: 0, top: 0, zIndex: 8 }}>
          <div style={{ maxWidth: 1240, margin: "0 auto", padding: "14px 32px", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
            <Link href="/" className="brand"><BrandMark /><span><b>ShipSync</b><small>Clear to sail</small></span></Link>
            <nav className="row g24" style={{ fontSize: 14, fontWeight: 600, color: "#c6dadd" }}><a href="#problem">The problem</a><a href="#how">The voyage</a><a href="#product">Product</a><a href="#compare">Compare</a></nav>
            <Link href="/dashboard" className="btn b-buoy">Open live demo</Link>
          </div>
        </header>
        <div className="hero-in" style={{ paddingTop: 170, pointerEvents: "none" }}>
          <span className="chip-glass">LogiTHON 2026 · Track 1 · Team Beyond Logic</span>
          <h1 className="mt24" style={{ maxWidth: 680, textShadow: "0 4px 30px rgba(3,16,26,.55)" }}>Clear to sail, <em>before</em> it costs you.</h1>
          <p className="mt24" style={{ maxWidth: 520, fontSize: 19, lineHeight: 1.65, color: "#d6e8ea", textShadow: "0 2px 14px rgba(3,16,26,.7)" }}>One shared chart for exporters, forwarders, customs brokers and transporters. ShipSync checks the documents before filing, names who must fix what, and prices the delay in rupees.</p>
          <div className="row g16 wrap-f mt32" style={{ pointerEvents: "auto" }}><Link href="/dashboard" className="btn b-buoy b-lg">Open the live demo</Link><a href="#how" className="btn btn-line b-lg">Follow the voyage</a></div>
        </div>
        <div className="hud" style={{ right: 32, top: 112 }}>LIVE 3D · WAVES, WAKE AND SHIP SIMULATED IN YOUR BROWSER</div>
        <div className="hud" style={{ left: 32, bottom: 40 }}>MOVE THE MOUSE TO ORBIT THE SHIP</div>
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none" style={{ position: "absolute", left: 0, right: 0, bottom: -1, width: "100%", height: 70, zIndex: 7 }} aria-hidden="true"><path d={WAVE} fill="#ebf3f1" /></svg>
      </section>

      {/* ===== PROBLEM ===== */}
      <section id="problem" className="sec"><div className="sec-in"><div className="split" style={{ alignItems: "center", gap: 64 }}>
        <div className="w1 reveal" style={{ flexBasis: 440 }}>
          <div className="eyebrow">The problem</div>
          <h2 className="h2 mt12">Five crews, one cargo, no common chart.</h2>
          <p className="lead mt20">Everyone works in their own system, or in email, WhatsApp and PDFs. A 20 kg difference between two documents is found at filing, and the cut-off is missed.</p>
          <ul className="col g16 mt24" style={{ fontSize: 16 }}>
            {["Nobody can see why a shipment is stuck", "The same data is re-typed into every system", "Delay costs surface only after the damage"].map((x) => <li key={x} className="row" style={{ alignItems: "flex-start" }}><CircleAlert size={22} color="#b8321f" style={{ flex: "none", marginTop: 2 }} />{x}</li>)}
          </ul>
        </div>
        <div className="w1 card dk reveal" style={{ flexBasis: 420 }}>
          <div className="card-h" style={{ borderColor: "#17506a" }}><h2 style={{ color: "#8fd9d2" }}>VHF channel 16 · today</h2><span className="tag" style={{ background: "rgba(255,106,61,.2)", color: "#ffb59b" }}>NO SHARED RECORD</span></div>
          <div className="pad col g16 mono sm" style={{ lineHeight: 1.6 }}>
            {[["06:12", "EXPORTER", "#7fb8e6", "Which weight is right? Invoice says 1,200."], ["06:15", "BROKER", "#ff9f86", "Packing list says 1,180. Can't file like this."], ["06:21", "FORWARDER", "#e3b869", "Need it today or we roll to next week's sailing."], ["06:48", "EXPORTER", "#7fb8e6", "Checking with the factory, new PDF soon..."]].map(([t, w, c, m]) => (
              <div key={t + w} className="row" style={{ alignItems: "flex-start" }}><span style={{ color: "#6fd3cb", flex: "none" }}>{t}</span><span><b style={{ color: c }}>{w}</b> {m}</span></div>))}
            <div className="hr" style={{ borderColor: "#2a6580" }} /><div style={{ color: "#ffb59b" }}>CUT-OFF MISSED · ROLL-OVER 7 DAYS</div>
          </div>
        </div>
      </div></div></section>

      {/* ===== HOW ===== */}
      <section id="how" className="sec" style={{ background: "#e1ece9", position: "relative", overflow: "hidden" }}>
        <svg className="compass" width="320" height="320" viewBox="0 0 100 100" aria-hidden="true" style={{ position: "absolute", right: -60, top: -40, opacity: 0.18 }}><circle cx="50" cy="50" r="46" fill="none" stroke="#0a2b3e" strokeWidth=".6" /><circle cx="50" cy="50" r="38" fill="none" stroke="#0a2b3e" strokeWidth=".4" strokeDasharray="1 2" /><path d="M50 4 L56 50 L50 96 L44 50 Z" fill="#0a2b3e" /><path d="M4 50 L50 44 L96 50 L50 56 Z" fill="#0a2b3e" opacity=".6" /></svg>
        <div className="sec-in" style={{ position: "relative" }}>
          <div className="eyebrow">The voyage</div>
          <h2 className="h2 mt12" style={{ maxWidth: 760 }}>From first upload to clear-to-sail in four waypoints.</h2>
          <div className="reveal" style={{ marginTop: 40 }}><svg viewBox="0 0 1200 190" width="100%" role="img" aria-label="A dashed voyage route through four waypoint buoys" style={{ display: "block" }}>
            <path className="route-dash" d="M70 120 C230 20 330 190 450 110 S690 20 790 100 S1010 170 1130 70" fill="none" stroke="#0e7c78" strokeWidth="3" strokeLinecap="round" />
            {[[70, 120, 0], [450, 110, 0.5], [790, 100, 1]].map(([x, y, d]) => <g key={x} className="buoy" style={{ animationDelay: `${d}s` }}><circle cx={x} cy={y} r="13" fill="#fff" stroke="#0e7c78" strokeWidth="4" /></g>)}
            <g className="buoy" style={{ animationDelay: "1.5s" }}><circle cx="1130" cy="70" r="15" fill="#ff6a3d" stroke="#fff" strokeWidth="4" /></g>
            <g fontFamily="IBM Plex Mono,monospace" fontSize="12" fill="#0a2b3e" letterSpacing="2"><text x="40" y="160">WP 01</text><text x="420" y="150">WP 02</text><text x="760" y="140">WP 03</text><text x="1100" y="110">WP 04</text></g>
          </svg></div>
          <div className="grid4 mt24">
            {[["01", "Invite", "Create a shipment and invite every party by link. No account or ERP needed."], ["02", "Upload", "Documents are read and every field is cross-checked against the others."], ["03", "Pre-flight", "Twelve rules run before filing. Each failure gets an owner, a deadline and a rupee cost."]].map(([n, t, d]) => (
              <div key={n} className="card lift pad reveal"><div className="step-n">{n}</div><h3 className="b mt8" style={{ fontSize: 18, color: "var(--deep)" }}>{t}</h3><p className="mute mt8">{d}</p></div>))}
            <div className="card dk lift pad reveal"><div className="step-n" style={{ color: "#2b6a7e" }}>04</div><h3 className="b mt8" style={{ fontSize: 18 }}>Clear to sail</h3><p className="mt8" style={{ color: "#b4cdd1" }}>Filing unlocks, the next party is told, and consignee tracking goes live.</p></div>
          </div>
        </div>
      </section>

      {/* ===== PRODUCT ===== */}
      <section id="product" className="sec"><div className="sec-in"><div className="split" style={{ alignItems: "center", gap: 64 }}>
        <div className="w1 reveal" style={{ flexBasis: 420 }}>
          <div className="eyebrow">The product</div>
          <h2 className="h2 mt12">A pre-flight check, priced in rupees.</h2>
          <p className="lead mt20">Consistency, compliance and timing rules run before customs filing, and the same page shows what an unresolved problem is expected to cost.</p>
          <ul className="col g16 mt24" style={{ fontSize: 16 }}>
            <li className="row"><span className="flag sm2 r-ex">1</span>The data owner sets who sees which field</li>
            <li className="row"><span className="flag sm2 r-fw">2</span>Every action lands in a hash-chained ledger</li>
            <li className="row"><span className="flag sm2 r-tr">3</span>Forwarders keep Logi-Sys as their back office</li>
          </ul>
        </div>
        <div className="w1" style={{ flexBasis: 520, padding: "20px 0" }}><MiniCard /></div>
      </div></div></section>

      {/* ===== COMPARE ===== */}
      <section id="compare" className="sec" style={{ background: "#e1ece9" }}><div className="sec-in">
        <div className="eyebrow">How we compare</div>
        <h2 className="h2 mt12" style={{ maxWidth: 820 }}>Strong tools exist. This gap does not.</h2>
        <div className="card mt32 scroll-x reveal"><table className="tbl" style={{ minWidth: 760 }}>
          <thead><tr><th>Capability</th>{["Logi-Sys", "CargoWise", "Flexport", "Shipsy / GoComet"].map((h) => <th key={h} className="c">{h}</th>)}<th className="c" style={{ background: "var(--lagoon-d)", color: "#fff" }}>ShipSync</th></tr></thead>
          <tbody>
            {[["Pre-filing document and compliance check", "none found", "none found", "partial", "none found", "Yes"], ["Delay risk priced in rupees", "none found", "none found", "none found", "partial", "Yes"], ["Owner-set sharing and tamper-evident audit", "none found", "none found", "none found", "none found", "Yes"], ["Forwarder back office", "Yes", "Yes", "partial", "none found", "via connector"]].map((r) => (
              <tr key={r[0]}><td className="b">{r[0]}</td>{r.slice(1, 5).map((c, i) => <td key={i} className={`c ${c === "Yes" ? "t-ok b" : c === "partial" ? "t-warn b" : "mute"}`}>{c}</td>)}<td className="c t-ok b" style={{ background: "#e4f4ee" }}>{r[5]}</td></tr>))}
          </tbody></table></div>
        <p className="xs mute mt12">From public vendor pages and review sites. "None found" means not seen in public sources, not proof it is absent.</p>
      </div></section>

      {/* ===== STATIONS ===== */}
      <section id="stations" className="sec" style={{ background: "var(--abyss)", color: "#fff", position: "relative", overflow: "hidden" }}>
        <svg className="compass" width="520" height="520" viewBox="0 0 100 100" aria-hidden="true" style={{ position: "absolute", left: -120, bottom: -200, opacity: 0.14 }}><circle cx="50" cy="50" r="46" fill="none" stroke="#6fd3cb" strokeWidth=".6" /><circle cx="50" cy="50" r="36" fill="none" stroke="#6fd3cb" strokeWidth=".4" strokeDasharray="1 2" /><path d="M50 4 L56 50 L50 96 L44 50 Z" fill="#6fd3cb" /><path d="M4 50 L50 44 L96 50 L50 56 Z" fill="#6fd3cb" opacity=".6" /></svg>
        <div className="sec-in c" style={{ position: "relative" }}>
          <div className="eyebrow" style={{ color: "#6fd3cb" }}>Choose your station</div>
          <h2 className="h2 mt12" style={{ color: "#fff" }}>Take the wheel as any party on the shipment.</h2>
          <p className="mt20" style={{ maxWidth: 560, margin: "20px auto 0", fontSize: 17, lineHeight: 1.6, color: "#b4cdd1" }}>Each station sees different actions and fields. Open a second tab as someone else and changes sync live.</p>
          <div className="grid4 mt32" style={{ textAlign: "left" }}>
            {PERSONAS.map((p) => (
              <button key={p.role} onClick={() => enter(p.role)} className="card dk lift pad" style={{ display: "block", textAlign: "left", cursor: "pointer" }}>
                <span className={`flag lg ${RC[p.role]}`}>{ROLE_LABEL[p.role][0]}</span>
                <div className="b mt16" style={{ fontSize: 18 }}>{ROLE_LABEL[p.role]}</div>
                <p className="mt8" style={{ color: "#b4cdd1" }}>{p.blurb}</p>
                <div className="b mt16 row g8" style={{ color: "#6fd3cb" }}>Enter as {ROLE_LABEL[p.role].toLowerCase()} <ArrowRight size={15} /></div>
              </button>))}
          </div>
        </div>
      </section>

      <footer style={{ background: "#031019", color: "#8fb4bb", padding: "56px 32px 40px" }}><div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <div className="serif" style={{ fontSize: 84, lineHeight: 1, color: "#fff" }}>Fair winds.</div>
        <div className="row sp wrap-f mt24 mono xs" style={{ letterSpacing: ".1em" }}><span>13°04′N · 080°17′E · CHENNAI</span><span>53°33′N · 009°59′E · HAMBURG</span><span><Volume2 size={12} className="inline" /> LOGITHON 2026 · TEAM BEYOND LOGIC</span></div>
        <p className="xs mt16" style={{ maxWidth: 720, lineHeight: 1.7 }}>ShipSync is a hackathon prototype. It runs on sample data, document extraction and integrations are simulated, and cost figures use editable assumptions. Not legal or customs advice.</p>
      </div></footer>
    </div>
  );
}
