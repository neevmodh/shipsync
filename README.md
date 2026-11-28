# ShipSync

**Clear to ship, before it costs you.** A shared shipment record for exporters, freight forwarders, customs brokers and transporters. ShipSync checks documents before customs filing, names who must fix what, and prices the delay in rupees.

Built by **Team Beyond Logic** for **LogiTHON 2026** (Softlink Global), Track 1: Digital Logistics Connectivity and Collaboration.

## What it does
- **Pre-flight:** consistency, compliance and timing rules run before filing; filing stays locked until they pass.
- **Role-specific workspaces:** each persona gets its own control tower and two desk pages (exporter: document vault, cash and exposure; forwarder: cut-off board, bookings; broker: filing queue, compliance desk; transporter: pickup schedule, proof of delivery).
- **Neutral trust layer:** the data owner sets who sees which field; every action goes into a SHA-256 hash-chained ledger with a tamper test.
- **Visibility:** real map (Leaflet) with routes and vessel position, public consignee tracking, no-login partner links.
- **Cost of delay:** an assumption-driven model with editable inputs.
- **Integrations (simulated):** Logi-Sys, LogiTRACK, LogiBRIDGE, LogiBRAIN, ULIP/ICEGATE, carrier tracking, Bharat Connect.
- **Landing page:** a real-time WebGL ocean and container ship (Three.js).

## Run locally
```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
```

## Deploy
Import the repo into Vercel (framework: Next.js, no environment variables needed). The map tiles and fonts load from the internet at runtime.

## Stack
Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, Three.js, Leaflet, Recharts, d3-geo.

## Honest limits
- Data is seeded and kept in the browser (localStorage, synced across tabs). There is no backend yet.
- Document extraction and every integration are simulated. Cost figures use editable assumptions, not carrier tariffs. HS and rule tables are small samples, not legal or customs advice.
- Planned: server API with live sync, LLM-vision document extraction, Postgres, signed partner tokens, real ULIP/ICEGATE and Logi-Sys connectors.

## Docs
`docs/ShipSync_Round1_Deck.pptx` (Round 1 deck) and `docs/ShipSync_Video_Script.md` (video script).
