<div align="center">

<img src="app/icon.svg" alt="ShipSync logo" width="96" height="96" />

# ShipSync

### Clear to ship, before it costs you.

A shared shipment record for **exporters, freight forwarders, customs brokers and transporters**.<br/>
ShipSync checks the documents **before customs filing**, names **who must fix what**, and prices the delay **in rupees**.<br/>
**Live app:** [shipsync-pink.vercel.app](https://shipsync-pink.vercel.app) · **Demo video:** [youtu.be/pCGNcax8cwQ](https://youtu.be/pCGNcax8cwQ)

<br/>

[![Live demo](https://img.shields.io/badge/Live%20demo-shipsync--pink.vercel.app-17a79f?style=for-the-badge&logo=vercel&logoColor=white)](https://shipsync-pink.vercel.app)
[![Demo video](https://img.shields.io/badge/Demo%20video-YouTube-ff0000?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/pCGNcax8cwQ)
[![LogiTHON 2026](https://img.shields.io/badge/LogiTHON%202026-Track%201-ff6a3d?style=for-the-badge)](#-hackathon)
[![Team](https://img.shields.io/badge/Team-Beyond%20Logic-0a2b3e?style=for-the-badge)](#-team)

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Three.js](https://img.shields.io/badge/Three.js-r187-000000?style=flat-square&logo=threedotjs&logoColor=white)](https://threejs.org)
[![Leaflet](https://img.shields.io/badge/Leaflet-1.9-199900?style=flat-square&logo=leaflet&logoColor=white)](https://leafletjs.com)
[![Recharts](https://img.shields.io/badge/Recharts-3-22B5BF?style=flat-square)](https://recharts.org)
[![Deployed on Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://shipsync-pink.vercel.app)

<br/>

<a href="https://shipsync-pink.vercel.app"><img src="docs/screenshots/01-landing-3d-ocean.jpg" alt="ShipSync landing page with a real-time 3D container ship on a WebGL ocean" width="100%" /></a>

<sub>The landing page renders a real-time WebGL ocean and container ship in the browser. Move the mouse to orbit the ship.</sub>

</div>

---

## 📑 Contents

- [The problem](#-the-problem)
- [The idea: Clear to Ship](#-the-idea-clear-to-ship)
- [How it works](#-how-it-works)
- [Feature tour](#-feature-tour)
- [Four personas, four workspaces](#-four-personas-four-workspaces)
- [Architecture](#-architecture)
- [Tech stack](#-tech-stack)
- [Project structure](#-project-structure)
- [Run it locally](#-run-it-locally)
- [Two-minute demo script](#-two-minute-demo-script)
- [Deploy](#-deploy)
- [Honest limits and roadmap](#-honest-limits-and-roadmap)
- [Hackathon](#-hackathon) · [Team](#-team)

---

## 🌊 The problem

One export shipment passes through **five parties**: the exporter, the freight forwarder, the customs broker, the transporter and the shipping line. Each works in its own system, or in email, WhatsApp and PDFs.

> **06:12 Exporter:** Which weight is right? Invoice says 1,200.<br/>
> **06:15 Broker:** Packing list says 1,180. Can't file like this.<br/>
> **06:21 Forwarder:** Need it today or we roll to next week's sailing.

A 20 kg difference between two documents is found **at filing time**, the corrected PDF travels by email, and the cut-off is missed. Nobody can see why the shipment is stuck, the same data is re-typed into every system, and the cost of the delay shows up only after the damage.

## 🧭 The idea: Clear to Ship

> **ShipSync tells every party, before filing, whether a shipment is clear to ship, why not, who must fix it, and what the delay will cost, on a record no single party controls.**

| | Pillar | What it means |
|:---:|---|---|
| 🛫 | **Pre-flight** | Consistency, compliance and timing rules run **before** customs filing. Filing stays locked until they pass. Every failure gets an owner, a deadline and a rupee cost. |
| 🔐 | **Neutral trust layer** | The data owner sets **who sees which field**. Every action is written to a **SHA-256 hash-chained ledger** with a tamper test. Partners act from **no-login links**. |
| 🔌 | **Softlink-native** | A collaboration layer **on top of Logi-Sys**, not a replacement: push cleared jobs, share LogiTRACK-style tracking, feed LogiBRAIN KPIs. |

## ⚙️ How it works

```mermaid
flowchart LR
    A([📦 Create shipment]):::step --> B([🔗 Invite partners<br/>no login, no ERP]):::step
    B --> C([📄 Upload documents]):::step
    C --> D{{🛫 Pre-flight<br/>11 rules}}:::check
    D -- blockers --> E([🎯 Owner + deadline<br/>+ ₹ cost]):::warn
    E -- fixed --> D
    D -- all pass --> F([✅ Clear to ship<br/>filing unlocks]):::ok
    F --> G([🚛 Gate-in]):::step --> H([🚢 Sailed]):::step --> I([📍 Delivered]):::ok

    classDef step fill:#0a2b3e,stroke:#17a79f,color:#ffffff,stroke-width:2px
    classDef check fill:#ff6a3d,stroke:#0a2b3e,color:#05161f,stroke-width:2px
    classDef warn fill:#fbefd5,stroke:#8a5a0e,color:#5a3a06
    classDef ok fill:#dcf3e8,stroke:#16805a,color:#0d6a48,stroke-width:2px
```

## 🗺️ Feature tour

<table>
<tr>
<td width="50%" valign="top">

### 🛫 Pre-flight
A verdict banner with the expected delay cost, rule-by-rule results, and blockers with one-click fixes for their owner.

<img src="docs/screenshots/03-preflight.jpg" alt="Pre-flight page showing Not clear to ship and the blockers" />
</td>
<td width="50%" valign="top">

### 🎛️ Role-specific control towers
Each persona gets its own control tower. Here, the exporter sees what they owe, the delay cost they carry and who can see their data.

<img src="docs/screenshots/02-exporter-control-tower.jpg" alt="Exporter's control tower" />
</td>
</tr>
<tr>
<td valign="top">

### 📋 Filing queue for the customs broker
What can be filed now, what is blocked, and who is holding it up.

<img src="docs/screenshots/04-broker-control-tower.jpg" alt="Customs broker's control tower with the filing queue" />
</td>
<td valign="top">

### ✅ Compliance desk
Every pre-flight rule across every shipment on one grid: weight, incoterm, HS code, IEC, GSTIN, ports and the filing window.

<img src="docs/screenshots/05-compliance-desk.jpg" alt="Compliance desk rule matrix" />
</td>
</tr>
<tr>
<td valign="top">

### 📍 Live tracking on a real map
Leaflet and OpenStreetMap with sea routes, a vessel marker and an explainable arrival estimate.

<img src="docs/screenshots/06-tracking-map.jpg" alt="Tracking tab with the route map" />
</td>
<td valign="top">

### 🔐 Owner-set field sharing
The exporter decides which party sees which field. Here the transporter never sees the HS code or invoice value.

<img src="docs/screenshots/07-sharing-matrix.jpg" alt="Field sharing matrix" />
</td>
</tr>
<tr>
<td valign="top">

### 💸 Delay cost, priced in rupees
Detention, carrying cost and late penalties from editable assumptions, with the reasons behind the miss chance.

<img src="docs/screenshots/08-delay-costs.jpg" alt="Cost simulator" />
</td>
<td valign="top">

### ⛓️ Tamper-evident audit ledger
Each entry stores the SHA-256 hash of the one before it. Run the tamper test to watch the chain break.

<img src="docs/screenshots/09-audit-ledger.jpg" alt="Hash-chained audit ledger" />
</td>
</tr>
<tr>
<td valign="top">

### 🔌 Seven working connectors (simulated)
Logi-Sys, LogiTRACK, LogiBRIDGE, LogiBRAIN, ULIP / ICEGATE, carrier tracking and Bharat Connect, each with its own working page.

<img src="docs/screenshots/10-integrations.jpg" alt="Integrations hub" />
</td>
<td valign="top">

### 🌐 Public tracking for the consignee
A no-login page with the route, ETA and milestones. Commercial values and tariff codes are never shown.

<img src="docs/screenshots/11-public-tracking.jpg" alt="Public tracking page" />
</td>
</tr>
</table>

**Also in the app:** shipments list and search, a four-step new-shipment wizard with invite links, documents with a cross-check matrix, a per-shipment message thread, an inbox with WhatsApp-style notification previews, analytics, a grounded shipment assistant, and live sync across browser tabs.

## 👥 Four personas, four workspaces

Switch persona from the top-right menu. Each one gets its own control tower and two desk pages of its own.

| Persona | Control tower focus | Desk page 1 | Desk page 2 |
|---|---|---|---|
| 🟦 **Exporter** | What you owe, delay cost you carry, fields you keep hidden | **Document vault**: every document per shipment, upload what you owe | **Cash and exposure**: exposure by shipment, savings from fixing today |
| 🟫 **Freight forwarder** | Bookings to confirm, cut-offs in 48 h, roll-over exposure | **Cut-off board**: every sailing against its cut-off | **Bookings**: confirm, mark sailed, push to Logi-Sys |
| 🟥 **Customs broker** | Filing queue with the next action per shipment | **Filing queue**: four steps per shipment, ICEGATE check | **Compliance desk**: the rule matrix |
| 🟩 **Transporter** | Pickups and gate-in only, with no commercial values | **Pickup schedule**: gate-in unlocks after customs files | **Proof of delivery**: upload once the vessel has sailed |

## 🏗️ Architecture

```mermaid
flowchart TB
    subgraph UI["🖥️ Next.js App Router · React 19"]
        L[Landing<br/>Three.js ocean + ship]:::ui
        W[Role workspaces<br/>control towers + desks]:::ui
        S[Shipment tabs<br/>pre-flight · docs · tracking · costs · audit]:::ui
        P[Public pages<br/>partner link · consignee tracking]:::ui
    end
    subgraph CORE["⚙️ Domain logic (lib/)"]
        E[engine.ts<br/>cross-check · readiness]:::core
        R[rules.ts<br/>compliance + timing]:::core
        C[costs.ts<br/>delay-cost model]:::core
        H[hash.ts<br/>SHA-256 chain]:::core
    end
    ST[(store.tsx<br/>state + actions<br/>localStorage · cross-tab sync)]:::store
    X[[Simulated connectors<br/>Logi-Sys · LogiTRACK · LogiBRIDGE · LogiBRAIN<br/>ULIP/ICEGATE · Carrier · Bharat Connect]]:::ext

    W & S & P --> ST
    ST --> E & R & C & H
    S --> X

    classDef ui fill:#0a2b3e,stroke:#17a79f,color:#fff
    classDef core fill:#17a79f,stroke:#0a2b3e,color:#05161f
    classDef store fill:#ff6a3d,stroke:#0a2b3e,color:#05161f
    classDef ext fill:#fbefd5,stroke:#8a5a0e,color:#5a3a06
```

## 🧰 Tech stack

| Layer | Technology | Why |
|---|---|---|
| Framework | ![Next.js](https://img.shields.io/badge/Next.js-15-000?logo=nextdotjs) ![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black) | App Router, file-based routes for every page and tab |
| Language | ![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white) | A typed domain model for shipments, rules and actions |
| Styling | ![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white) | A custom "harbour chart" theme on top of utility classes |
| 3D | ![Three.js](https://img.shields.io/badge/Three.js-r187-000?logo=threedotjs) | Custom GLSL ocean (8 waves, foam, wake, sky reflection) and a procedural container ship |
| Maps | ![Leaflet](https://img.shields.io/badge/Leaflet-1.9-199900?logo=leaflet&logoColor=white) ![OSM](https://img.shields.io/badge/OpenStreetMap-tiles-7EBC6F?logo=openstreetmap&logoColor=white) | Real map tiles, great-circle sea routes via d3-geo |
| Charts | ![Recharts](https://img.shields.io/badge/Recharts-3-22B5BF) | Cost breakdown and analytics |
| Icons | ![Lucide](https://img.shields.io/badge/Lucide-icons-F56565) | Consistent stroke icons |
| Fonts | Instrument Serif · Manrope · IBM Plex Mono | Editorial titles, readable UI, chart-style labels |
| Hosting | ![Vercel](https://img.shields.io/badge/Vercel-000?logo=vercel) | Auto-deploys from `main` |

**Theme palette**

![#05161f](https://img.shields.io/badge/abyss-%2305161f-05161f?style=flat-square)
![#0a2b3e](https://img.shields.io/badge/deep%20sea-%230a2b3e-0a2b3e?style=flat-square)
![#17a79f](https://img.shields.io/badge/lagoon-%2317a79f-17a79f?style=flat-square)
![#ff6a3d](https://img.shields.io/badge/buoy-%23ff6a3d-ff6a3d?style=flat-square)
![#c9a24b](https://img.shields.io/badge/brass-%23c9a24b-c9a24b?style=flat-square)
![#ebf3f1](https://img.shields.io/badge/foam-%23ebf3f1-ebf3f1?style=flat-square)

## 📁 Project structure

```text
shipsync/
├── app/
│   ├── page.tsx                 # Landing page (3D hero)
│   ├── (app)/                   # Signed-in workspace with sidebar + top bar
│   │   ├── dashboard/           # Role-specific control tower
│   │   ├── desk/[slug]/         # Two desk pages per persona
│   │   ├── shipments/           # List, wizard and per-shipment tabs
│   │   ├── inbox/  partners/  analytics/
│   │   └── integrations/        # Hub + seven connector pages
│   ├── p/[token]/               # No-login partner link
│   └── track/[id]/              # Public consignee tracking
├── components/
│   ├── Ocean3D.tsx              # WebGL ocean, sky and ship
│   ├── Shell.tsx  RoleSwitcher.tsx  ui.tsx  pieces.tsx
│   └── roles/                   # Control towers and desk pages
├── lib/
│   ├── engine.ts  rules.ts      # Cross-check, readiness, compliance rules
│   ├── costs.ts   hash.ts       # Delay-cost model, SHA-256 hash chain
│   ├── store.tsx  seed.ts       # State, actions, sample data
│   └── types.ts   assistant.ts  connectors.tsx
└── docs/                        # Deck, video script, screenshots
```

## 🚀 Run it locally

```bash
git clone https://github.com/neevmodh/shipsync.git
cd shipsync
npm install
npm run dev          # http://localhost:3000
npm run build        # production build
```

Requires Node.js 18.18 or later. No environment variables or API keys are needed.

## 🎬 Two-minute demo script

1. **Landing:** watch the 3D ship, then click **Open the live demo**.
2. **SH-1042 → Pre-flight** as the **Exporter**: two mismatches and a ₹ cost. Click **Set packing list to 1,200 kg**.
3. Switch to **Freight forwarder** and fix the booking incoterm.
4. Switch to **Customs broker**, upload the shipping bill, then **File shipping bill**. The banner turns green.
5. **Transporter** marks gate-in; **Forwarder** marks sailed; open **Tracking** to see the vessel.
6. **Costs:** drag the assumption sliders. **Audit:** run the tamper test. **Partners and trust:** hide a field from the transporter.
7. Open a second browser tab as another persona to see changes sync live.

## ☁️ Deploy

Import the repository into [Vercel](https://vercel.com/new). It is detected as Next.js; keep the defaults and deploy. Every push to `main` redeploys automatically.

## 🧪 Honest limits and roadmap

| Today (prototype) | Next |
|---|---|
| Data is seeded and kept in the browser (localStorage), synced across tabs | Server API with live sync across devices, Postgres |
| Document extraction is simulated | LLM-vision extraction from real PDFs |
| All seven connectors are working simulations | Real ULIP / ICEGATE, carrier and Logi-Sys integrations |
| Partner links grant a demo role | Signed, expiring partner tokens |
| Costs use editable assumptions, not carrier tariffs | Line- and contract-specific D&D terms |

HS and rule tables are small samples; ShipSync flags likely problems and is not legal or customs advice. Competitor comparisons in the deck come from public vendor pages.

## 🏆 Hackathon

Built for **LogiTHON 2026** by **Softlink Global**, hosted at Atharva University, Mumbai.<br/>
**Track 1:** Digital Logistics Connectivity and Collaboration ("One Shipment, One Digital Platform").

| Submission | Link |
|---|---|
| Live app | [shipsync-pink.vercel.app](https://shipsync-pink.vercel.app) |
| Demo video (2:49) | [youtu.be/pCGNcax8cwQ](https://youtu.be/pCGNcax8cwQ) |
| Deck | [PDF](docs/ShipSync_Round1_Deck.pdf) · [PPTX](docs/ShipSync_Round1_Deck.pptx) |
| Video script | [`docs/ShipSync_Video_Script.md`](docs/ShipSync_Video_Script.md) |

## 👋 Team

**Team Beyond Logic**: Neev Modh and Om Vaghela, Nirma University, Ahmedabad.

<sub>Map data © OpenStreetMap contributors. Fonts from Google Fonts.</sub>
