"use client";
import "leaflet/dist/leaflet.css";
import { useEffect, useMemo } from "react";
import L from "leaflet";
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";
import { geoDistance, geoInterpolate } from "d3-geo";
import type { MapRoute } from "./WorldMap";

type LL = [number, number];
const arc = (pts: [number, number][]): LL[] => {
  const out: LL[] = [];
  pts.slice(1).forEach((b, i) => { const a = pts[i]; const f = geoInterpolate(a, b); const n = Math.max(8, Math.round(geoDistance(a, b) * 40)); for (let k = i === 0 ? 0 : 1; k <= n; k++) { const [lo, la] = f(k / n); out.push([la, lo]); } });
  return out;
};
function pointAt(pts: [number, number][], t: number): LL {
  const segs = pts.slice(1).map((p, i) => ({ a: pts[i], b: p, d: geoDistance(pts[i], p) }));
  let want = t * segs.reduce((x, s) => x + s.d, 0);
  for (const s of segs) { if (want <= s.d) { const [lo, la] = geoInterpolate(s.a, s.b)(s.d ? want / s.d : 0); return [la, lo]; } want -= s.d; }
  const last = pts[pts.length - 1]; return [last[1], last[0]];
}
const dot = (color: string, fill: boolean) => L.divIcon({ className: "", iconSize: [16, 16], iconAnchor: [8, 8], html: `<span style="display:block;width:16px;height:16px;border-radius:50%;border:3px solid ${color};background:${fill ? color : "#fff"};box-shadow:0 1px 4px rgba(0,0,0,.35)"></span>` });
const vessel = (color: string) => L.divIcon({ className: "", iconSize: [34, 34], iconAnchor: [17, 17], html: `<span class="vessel-pulse" style="--c:${color}"><svg width="18" height="18" viewBox="0 0 24 24" fill="#fff"><path d="M3 17l1.5-7h15L21 17c-1 2-2.5 3-4.5 3-1.5 0-2.5-.8-4.5-.8S9 20 7.5 20C5.5 20 4 19 3 17zM11 3h2v4h4l1 2H6l1-2h4V3z"/></svg></span>` });

function Fit({ bounds }: { bounds: L.LatLngBoundsExpression }) {
  const map = useMap();
  useEffect(() => { map.fitBounds(bounds, { padding: [36, 36], maxZoom: 5 }); }, [map, bounds]);
  return null;
}
export default function RouteMapInner({ routes }: { routes: MapRoute[] }) {
  const paths = useMemo(() => routes.map((r) => ({ r, line: arc(r.points) })), [routes]);
  const bounds = useMemo(() => L.latLngBounds(paths.flatMap((p) => p.line)), [paths]);
  return (
    <MapContainer bounds={bounds} scrollWheelZoom={false} worldCopyJump className="h-full w-full" style={{ background: "#e6eef4" }} attributionControl>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Fit bounds={bounds} />
      {paths.map(({ r, line }) => {
        const first = r.points[0], last = r.points[r.points.length - 1];
        const ves = r.progress !== undefined ? pointAt(r.points, Math.min(1, Math.max(0, r.progress))) : null;
        const cut = r.progress !== undefined ? Math.round(Math.min(1, Math.max(0, r.progress)) * (line.length - 1)) : 0;
        return (
          <span key={r.id}>
            <Polyline positions={line} pathOptions={{ color: r.color, weight: r.highlight === false ? 2 : 3, dashArray: "6 7", opacity: 0.85 }} />
            {r.progress !== undefined && cut > 0 && <Polyline positions={line.slice(0, cut + 1)} pathOptions={{ color: r.color, weight: 4, opacity: 1 }} />}
            <Marker position={[first[1], first[0]]} icon={dot(r.color, false)} />
            <Marker position={[last[1], last[0]]} icon={dot(r.color, true)}>{r.label && <Tooltip permanent direction="top" offset={[0, -8]}>{r.label}</Tooltip>}</Marker>
            {ves && <Marker position={ves} icon={vessel(r.color)} zIndexOffset={500}><Tooltip direction="top" offset={[0, -14]}>{r.id}: {Math.round((r.progress ?? 0) * 100)}% of voyage</Tooltip></Marker>}
          </span>
        );
      })}
    </MapContainer>
  );
}
