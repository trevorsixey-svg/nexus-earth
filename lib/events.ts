import type { EarthEvent } from "@/lib/types";

export const DEMO_EVENTS: EarthEvent[] = [
  {id:"demo-fire-1",title:"Illustrative wildfire activity — Western North America",category:"wildfires",categoryTitle:"Wildfires",status:"demo",date:"2026-12-01",latitude:39.2,longitude:-120.4,source:"DEMO DATA"},
  {id:"demo-storm-1",title:"Illustrative storm system — North Atlantic",category:"severeStorms",categoryTitle:"Severe storms",status:"demo",date:"2026-11-29",latitude:38.5,longitude:-48,source:"DEMO DATA"},
  {id:"demo-volcano-1",title:"Illustrative volcanic activity — South Pacific",category:"volcanoes",categoryTitle:"Volcanoes",status:"demo",date:"2026-11-27",latitude:-15.2,longitude:-173.8,source:"DEMO DATA"},
  {id:"demo-flood-1",title:"Illustrative flood monitoring area — East Africa",category:"floods",categoryTitle:"Floods",status:"demo",date:"2026-11-25",latitude:-1.29,longitude:36.82,source:"DEMO DATA"},
  {id:"demo-ice-1",title:"Illustrative sea ice monitoring — Arctic Ocean",category:"seaLakeIce",categoryTitle:"Sea & ice",status:"demo",date:"2026-11-22",latitude:82,longitude:25,source:"DEMO DATA"}
];

export function filterEvents(events: EarthEvent[], category: string): EarthEvent[] {
  return category === "all" ? events : events.filter(e => e.category === category);
}

export function normaliseEonetEvent(raw: unknown): EarthEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const geometry = Array.isArray(item.geometry) ? item.geometry as Record<string, unknown>[] : [];
  const latest = [...geometry].reverse().find(g => {
    const coords = g.coordinates;
    return Array.isArray(coords) && coords.length >= 2 &&
      Number.isFinite(Number(coords[0])) && Number.isFinite(Number(coords[1])) &&
      Math.abs(Number(coords[1])) <= 90 && Math.abs(Number(coords[0])) <= 180;
  });
  if (!latest || !Array.isArray(latest.coordinates)) return null;
  const coords = latest.coordinates as number[];
  const categories = Array.isArray(item.categories) ? item.categories as Record<string, unknown>[] : [];
  const sources = Array.isArray(item.sources) ? item.sources as Record<string, unknown>[] : [];
  const category = categories[0] ?? {};
  const url = typeof sources[0]?.url === "string" ? String(sources[0].url) : undefined;
  return {
    id:String(item.id ?? "unknown"), title:String(item.title ?? "Untitled Earth event"),
    category:String(category.id ?? "other"), categoryTitle:String(category.title ?? "Other"),
    status:item.closed ? "closed" : "open", date:String(latest.date ?? ""),
    longitude:Number(coords[0]), latitude:Number(coords[1]), source:"NASA EONET", url
  };
}