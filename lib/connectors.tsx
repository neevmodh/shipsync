import { Banknote, BarChart3, Landmark, MapPinned, Package, Radar, Send } from "lucide-react";

export const CONNECTORS = [
  { slug: "logi-sys", name: "Logi-Sys", icon: Package, desc: "Push the cleared shipment as a job into the forwarder's back office, and sync status back." },
  { slug: "logitrack", name: "LogiTRACK", icon: MapPinned, desc: "Public consignee tracking page, share link and e-mail notification." },
  { slug: "logibridge", name: "LogiBRIDGE", icon: Send, desc: "Hand cleared documents and the e-invoice on to the port, bank and customs." },
  { slug: "logibrain", name: "LogiBRAIN", icon: BarChart3, desc: "Feed pre-flight KPIs into forwarder BI dashboards." },
  { slug: "icegate", name: "ULIP / ICEGATE", icon: Landmark, desc: "Shipping bill and let-export status from government systems." },
  { slug: "carrier", name: "Carrier tracking APIs", icon: Radar, desc: "Vessel events, position and ETA for the tracking tab." },
  { slug: "bharat-connect", name: "Bharat Connect", icon: Banknote, desc: "Freight invoice payment and reconciliation after delivery." },
];
