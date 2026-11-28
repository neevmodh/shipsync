"use client";
import dynamic from "next/dynamic";

export interface MapRoute { id: string; color: string; points: [number, number][]; progress?: number; label?: string; highlight?: boolean }
const Inner = dynamic(() => import("./RouteMapInner"), { ssr: false, loading: () => <div className="h-full min-h-[240px] w-full animate-pulse rounded-xl bg-slate-100" /> });
export default function WorldMap({ routes, height = 360 }: { routes: MapRoute[]; height?: number }) {
  return <div style={{ height }} className="relative z-0 overflow-hidden rounded-xl"><Inner routes={routes} /></div>;
}
