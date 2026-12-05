"use client";

import { useEffect, useRef } from "react";
import type { GlobeInstance } from "globe.gl";
import type { EarthEvent } from "@/lib/types";

type Props = {
  events: EarthEvent[];
  selectedId: string | null;
  onSelect: (event: EarthEvent) => void;
};

const colors: Record<string, string> = {
  wildfires: "#ff8a4c",
  severeStorms: "#a78bfa",
  volcanoes: "#fb7185",
  floods: "#38bdf8",
  seaLakeIce: "#bae6fd",
  earthquakes: "#facc15",
};

const asEarthEvent = (value: object): EarthEvent => value as EarthEvent;

export default function EarthGlobe({ events, selectedId, onSelect }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const globe = useRef<GlobeInstance | null>(null);
  const callback = useRef(onSelect);
  callback.current = onSelect;

  useEffect(() => {
    let instance: GlobeInstance | undefined;
    let observer: ResizeObserver | undefined;
    let disposed = false;

    import("globe.gl")
      .then(({ default: Globe }) => {
        const element = host.current;
        if (disposed || !element) return;

        instance = new Globe(element, { animateIn: true })
          .backgroundColor("rgba(0,0,0,0)")
          .showAtmosphere(true)
          .atmosphereColor("#48a8ff")
          .atmosphereAltitude(0.19)
          .globeImageUrl("https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg")
          .bumpImageUrl("https://unpkg.com/three-globe/example/img/earth-topology.png")
          .pointsData(events)
          .pointLat((value: object) => asEarthEvent(value).latitude)
          .pointLng((value: object) => asEarthEvent(value).longitude)
          .pointAltitude((value: object) =>
            asEarthEvent(value).id === selectedId ? 0.16 : 0.075
          )
          .pointRadius((value: object) =>
            asEarthEvent(value).id === selectedId ? 0.48 : 0.25
          )
          .pointColor((value: object) => {
            const event = asEarthEvent(value);
            return event.id === selectedId ? "#fff" : (colors[event.category] ?? "#5eead4");
          })
          .pointLabel((value: object) => {
            const event = asEarthEvent(value);
            return `${escapeHtml(event.title)}<br/>${escapeHtml(event.categoryTitle)} · ${escapeHtml(event.source)}`;
          })
          .onPointClick((value: object) => callback.current(asEarthEvent(value)));

        instance.pointOfView({ lat: 15, lng: 5, altitude: 2.25 }, 0);
        const controls = instance.controls();
        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.22;
        controls.enableDamping = true;
        globe.current = instance;

        observer = new ResizeObserver(([entry]) => {
          if (entry && instance) {
            instance.width(entry.contentRect.width).height(entry.contentRect.height);
          }
        });
        observer.observe(element);
      })
      .catch((error: unknown) => console.error("Globe initialisation failed", error));

    const focus = (event: Event) => {
      const detail = (event as CustomEvent<EarthEvent>).detail;
      const current = globe.current;
      if (current && detail) {
        current.pointOfView(
          { lat: detail.latitude, lng: detail.longitude, altitude: 1.25 },
          1000
        );
      }
    };

    window.addEventListener("nexus-focus", focus);
    return () => {
      disposed = true;
      window.removeEventListener("nexus-focus", focus);
      observer?.disconnect();
      instance?._destructor();
      if (globe.current === instance) globe.current = null;
    };
    // Globe is mounted once; points and selection update in the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    globe.current?.pointsData(events);
  }, [events]);

  useEffect(() => {
    const current = globe.current;
    if (!current) return;

    current.pointAltitude((value: object) =>
      asEarthEvent(value).id === selectedId ? 0.16 : 0.075
    );
    current.pointRadius((value: object) =>
      asEarthEvent(value).id === selectedId ? 0.48 : 0.25
    );
    current.pointColor((value: object) => {
      const event = asEarthEvent(value);
      return event.id === selectedId ? "#fff" : (colors[event.category] ?? "#5eead4");
    });
  }, [selectedId]);

  return <div className="globe-host" ref={host} aria-label="Interactive three-dimensional Earth globe" />;
}

function escapeHtml(value: string): string {
  const entities: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };
  return value.replace(/[&<>"']/g, (character) => entities[character] ?? character);
}
