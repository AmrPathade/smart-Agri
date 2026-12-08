
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export default function FarmBoundaryPreview({ boundary }) {
  const containerRef = useRef(null);

  const boundaryKey = boundary
    ? JSON.stringify(boundary)
    : "";

  const isValidBoundary =
    boundary?.type === "Polygon" &&
    Array.isArray(boundary.coordinates) &&
    Array.isArray(boundary.coordinates[0]) &&
    boundary.coordinates[0].length >= 4;

  useEffect(() => {
    if (!containerRef.current || !isValidBoundary) return;

    let map;

    try {
      map = L.map(containerRef.current, {
        zoomControl: false,
        dragging: false,
        scrollWheelZoom: false,
        doubleClickZoom: false,
        boxZoom: false,
        keyboard: false,
        attributionControl: false,
      });

      L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          maxZoom: 19,
          attribution: "&copy; OpenStreetMap contributors",
        }
      ).addTo(map);

      const polygonLayer = L.geoJSON(boundary, {
        style: {
          color: "#287b45",
          weight: 3,
          fillColor: "#62aa70",
          fillOpacity: 0.35,
        },
      }).addTo(map);

      const bounds = polygonLayer.getBounds();

      if (bounds.isValid()) {
        map.fitBounds(bounds, {
          padding: [20, 20],
          maxZoom: 17,
        });
      }

      const resizeTimer = setTimeout(() => {
        map?.invalidateSize();
      }, 150);

      return () => {
        clearTimeout(resizeTimer);
        map?.remove();
      };
    } catch (error) {
      console.error("Farm boundary preview error:", error);
      map?.remove();
    }
  }, [boundaryKey, isValidBoundary]);

  if (!isValidBoundary) {
    return (
      <div className="farm-boundary-empty">
        Farm boundary has not been saved yet.
      </div>
    );
  }

  return (
    <div className="farm-boundary-preview">
      <div className="farm-boundary-preview-title">
        Saved farm boundary
      </div>

      <div
        ref={containerRef}
        className="farm-boundary-preview-map"
        aria-label="Saved farm boundary preview"
      />
    </div>
  );
}
