import { useEffect, useRef } from "react";
import { createMap } from "./map";

/** La carte en relief. */
export function MapView() {
  const holder = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!holder.current) return;
    const map = createMap(holder.current);
    return () => map.dispose();
  }, []);
  return <canvas ref={holder} className="map" />;
}
