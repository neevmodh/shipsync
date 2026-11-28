# ShipSync: Round 1 video script (target 2:45, limit 3:00)

**Format required by LogiTHON:** a 2-3 minute screen recording of the PowerPoint, with team members presenting. Explain the methodology, concepts and tech stack. Upload to YouTube or Google Drive and share a link that anyone can open.

**Pace:** about 150 words per minute. The script below is about 415 words, so it should land near 2:45. Time yourselves once and trim a sentence if you are over 3:00.

**Speakers:** Member A (slides 1-6) and Member B (slides 7-12). Add names on slides 1 and 12 first.

| # | Slide | Time | Say |
|---|---|---|---|
| 1 | Title | 0:00 | "We are Team Beyond Logic, and this is ShipSync: one shipment, one digital platform, for Track 1, Digital Logistics Connectivity and Collaboration." |
| 2 | Problem | 0:10 | "An export shipment passes through five parties who work in five separate places: email, WhatsApp and PDFs. A weight that differs by twenty kilos between two documents is found only at filing, and the cut-off is missed." |
| 3 | Users | 0:27 | "Four people feel it differently. The exporter cannot see why a shipment is stuck, the forwarder re-keys data, the broker receives wrong documents, and the transporter gets last-minute changes." |
| 4 | Gap | 0:39 | "Tools like CargoWise, Flexport and Shipsy are strong on records or tracking, and Softlink's Logi-Sys is strong in the forwarder's back office. None we found checks documents before filing, prices the delay, and lets every partner share one neutral record. TradeLens closed over trust, so trust is the design problem." |
| 5 | USP | 1:01 | "Our answer is Clear to Ship. Before filing, ShipSync says whether a shipment is ready, why not, who must fix it, and what the delay will cost. It rests on three pillars: pre-flight, a neutral trust layer, and fit with Softlink." |
| 6 | How it works | 1:16 | "Anyone creates a shipment and invites partners by link, with no ERP needed. Documents are uploaded and extracted, rules run, blockers get owners and deadlines, and each handoff notifies the next party." |
| 7 | Pre-flight | 1:29 | "Here, shipment 1042 is not clear: weight and incoterm disagree, and the expected delay cost is shown in rupees. After the owners fix their items, it turns clear to ship and the customs broker can file." |
| 8 | Trust | 1:49 | "The exporter controls which party sees which field; the transporter never sees HS code or invoice value. Every action goes into a hash-chained ledger, and our tamper test detects any edit to history." |
| 9 | Cost and control tower | 2:05 | "Costs come from visible, editable assumptions: detention, carrying cost and late penalties, with the reasons for the risk. The control tower shows every lane and what needs attention." |
| 10 | Tech stack | 2:19 | "It is built with Next.js, TypeScript and Tailwind, a declarative rules engine, a SHA-256 hash chain, and d3 maps. For the final round we add a server with live sync, LLM document extraction and Postgres." |
| 11 | Softlink fit and criteria | 2:31 | "For Softlink, ShipSync is a collaboration layer on top of Logi-Sys: push a cleared shipment as a job, share a LogiTRACK-style link. It is original, technically deep, feasible today, and its impact will be measured in a pilot." |
| 12 | Roadmap | 2:45 | "We will pilot with one exporter and forwarder pair, then integrate ULIP and ICEGATE. Thank you from Team Beyond Logic." |

The same lines are in the speaker notes of each slide in `ShipSync_Round1_Deck.pptx`.

## Say honestly (judges will ask in Round 3)
- The prototype runs on sample data, and document extraction is simulated today.
- Cost figures come from editable assumptions, not carrier tariffs.
- Connectors to Logi-Sys, ULIP and ICEGATE are simulated or on the roadmap.
- Competitor statements come from public vendor pages, not our own testing.

## Recording checklist (Mac)
1. Open the deck in PowerPoint or Keynote and start the slideshow in full screen. Do a dry run for timing.
2. Record the screen with QuickTime (File, New Screen Recording), or Zoom/Loom if you want the presenters' faces in a corner. Both members should speak, as the rules say team members present.
3. Use a quiet room and a headset microphone. Speak slower than feels natural.
4. Trim to under 3:00, then export an MP4.
5. Upload to YouTube (unlisted) or Google Drive. Set sharing to "Anyone with the link can view" and open the link in a private window to check it plays.

## Submission (deadline 30 Nov 2026, 11:59 PM IST)
Email `logithon@softlinkglobal.com` with the PPT attached (`ShipSync_Round1_Deck.pptx`, 12 slides) and the video link. Also confirm your team is registered on Unstop. Draft:

> Subject: LogiTHON 2026 Round 1 submission: Team Beyond Logic, Track 1
>
> Hello LogiTHON team,
>
> Please find our Round 1 submission for Track 1 (Digital Logistics Connectivity & Collaboration).
> Team name: Beyond Logic
> Team leader and members: [names, college, year]
> Solution: ShipSync, "Clear to Ship"
> Presentation: attached (12 slides)
> Video (2-3 minutes): [shareable link]
>
> Regards,
> [Name], on behalf of Team Beyond Logic

Check eligibility with the organizers if any member is outside BE/BTech: the brochure says BE/BTech SY/TY/final year or postgraduate, while the Unstop page says undergraduate and diploma.
