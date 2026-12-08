
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const DEFAULT_CENTER = [21.1458, 79.0882];
const EARTH_RADIUS = 6378137;

function calculateAreaM2(points) {
  if (!Array.isArray(points) || points.length < 3) return 0;

  const radians = Math.PI / 180;
  let area = 0;

  for (let i = 0; i < points.length; i++) {
    const current = points[i];
    const next = points[(i + 1) % points.length];

    area +=
      (next.lng - current.lng) *
      radians *
      (2 +
        Math.sin(current.lat * radians) +
        Math.sin(next.lat * radians));
  }

  return Math.abs((area * EARTH_RADIUS * EARTH_RADIUS) / 2);
}

export default function FarmMap({
  initialLocation,
  initialBoundary,
  onLocationChange,
  onBoundaryChange,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const boundaryLayerRef = useRef(null);
  const draftLayerRef = useRef(null);
  const drawingRef = useRef(false);
  const pointsRef = useRef([]);
  const callbacksRef = useRef({});

  const [drawing, setDrawing] = useState(false);
  const [pointCount, setPointCount] = useState(0);

  callbacksRef.current = {
    onLocationChange,
    onBoundaryChange,
  };

  useEffect(() => {
    if (!containerRef.current) return;

    const map = L.map(containerRef.current).setView(
      DEFAULT_CENTER,
      7
    );

    mapRef.current = map;

    L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }
    ).addTo(map);

    const boundaryLayer = L.layerGroup().addTo(map);
    const draftLayer = L.layerGroup().addTo(map);

    boundaryLayerRef.current = boundaryLayer;
    draftLayerRef.current = draftLayer;

    function placeMarker(latitude, longitude, notify = true) {
      const position = [latitude, longitude];

      if (!markerRef.current) {
        markerRef.current = L.circleMarker(position, {
          radius: 8,
          color: "#176b3a",
          weight: 3,
          fillColor: "#43a65d",
          fillOpacity: 0.9,
        }).addTo(map);
      } else {
        markerRef.current.setLatLng(position);
      }

      map.panTo(position);

      if (notify) {
        callbacksRef.current.onLocationChange?.({
          latitude,
          longitude,
        });
      }
    }

    // Restore saved GPS marker.
    const location = initialLocation;

    if (
      location &&
      Number.isFinite(location.latitude) &&
      Number.isFinite(location.longitude)
    ) {
      placeMarker(
        location.latitude,
        location.longitude,
        false
      );
      map.setView(
        [location.latitude, location.longitude],
        15
      );
    }

    // Restore saved boundary when editing an existing farm.
    if (initialBoundary?.type === "Polygon") {
      const savedPolygon = L.geoJSON(initialBoundary);
      savedPolygon.eachLayer((layer) => {
        boundaryLayer.addLayer(layer);
      });

      if (boundaryLayer.getLayers().length) {
        map.fitBounds(boundaryLayer.getBounds(), {
          padding: [25, 25],
          maxZoom: 16,
        });
      }
    }

    function addDraftPoint(latlng) {
      pointsRef.current = [...pointsRef.current, latlng];
      setPointCount(pointsRef.current.length);

      draftLayer.clearLayers();

      if (pointsRef.current.length >= 2) {
        L.polyline(pointsRef.current, {
          color: "#287b45",
          weight: 3,
          dashArray: "6 5",
        }).addTo(draftLayer);
      }

      pointsRef.current.forEach((point, index) => {
        L.circleMarker(point, {
          radius: index === 0 ? 6 : 4,
          color: "#fff",
          weight: 2,
          fillColor: "#287b45",
          fillOpacity: 1,
        }).addTo(draftLayer);
      });
    }

    map.on("click", (event) => {
      if (drawingRef.current) {
        addDraftPoint(event.latlng);
      } else {
        placeMarker(
          event.latlng.lat,
          event.latlng.lng
        );
      }
    });

    function onLocationRestore(event) {
      const savedLocation = event.detail;

      if (
        savedLocation &&
        Number.isFinite(savedLocation.latitude) &&
        Number.isFinite(savedLocation.longitude)
      ) {
        placeMarker(
          savedLocation.latitude,
          savedLocation.longitude,
          false
        );
      }
    }

    map._placeFarmMarker = placeMarker;
    window.addEventListener(
      "krishiconnect:restore-location",
      onLocationRestore
    );

    map.invalidateSize();

    return () => {
      window.removeEventListener(
        "krishiconnect:restore-location",
        onLocationRestore
      );

      map.remove();

      mapRef.current = null;
      markerRef.current = null;
      boundaryLayerRef.current = null;
      draftLayerRef.current = null;
      pointsRef.current = [];
      drawingRef.current = false;
    };
    // Map initialization is intentionally performed once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const locationKey = initialLocation
    ? `${initialLocation.latitude},${initialLocation.longitude}`
    : "";

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!initialLocation || !locationKey) return;

    // Map clicks already update the marker immediately.
    // This effect is mainly useful when an existing farm is loaded.
    if (!markerRef.current) {
      map._placeFarmMarker?.(
        initialLocation.latitude,
        initialLocation.longitude,
        false
      );
    }
  }, [locationKey, initialLocation]);

  const boundaryKey = initialBoundary
    ? JSON.stringify(initialBoundary)
    : "";

  useEffect(() => {
    const map = mapRef.current;
    const boundaryLayer = boundaryLayerRef.current;

    if (!map || !boundaryLayer) return;

    boundaryLayer.clearLayers();

    if (initialBoundary?.type === "Polygon") {
      const savedPolygon = L.geoJSON(initialBoundary);

      savedPolygon.eachLayer((layer) => {
        boundaryLayer.addLayer(layer);
      });
    }
  }, [boundaryKey, initialBoundary]);

  function startDrawing() {
    pointsRef.current = [];
    setPointCount(0);

    draftLayerRef.current?.clearLayers();

    drawingRef.current = true;
    setDrawing(true);
  }

  function undoPoint() {
    if (!drawingRef.current || !pointsRef.current.length) return;

    pointsRef.current = pointsRef.current.slice(0, -1);
    setPointCount(pointsRef.current.length);

    const draftLayer = draftLayerRef.current;
    if (!draftLayer) return;

    draftLayer.clearLayers();

    if (pointsRef.current.length >= 2) {
      L.polyline(pointsRef.current, {
        color: "#287b45",
        weight: 3,
        dashArray: "6 5",
      }).addTo(draftLayer);
    }

    pointsRef.current.forEach((point, index) => {
      L.circleMarker(point, {
        radius: index === 0 ? 6 : 4,
        color: "#fff",
        weight: 2,
        fillColor: "#287b45",
        fillOpacity: 1,
      }).addTo(draftLayer);
    });
  }

  function finishDrawing() {
    const points = pointsRef.current;
    const map = mapRef.current;
    const boundaryLayer = boundaryLayerRef.current;

    if (points.length < 3 || !map || !boundaryLayer) {
      window.alert("Boundary banane ke liye kam se kam 3 corners click karo.");
      return;
    }

    const polygon = L.polygon(points, {
      color: "#287b45",
      weight: 3,
      fillColor: "#76b982",
      fillOpacity: 0.3,
    });

    boundaryLayer.clearLayers();
    boundaryLayer.addLayer(polygon);

    const geometry = polygon.toGeoJSON().geometry;
    const areaM2 = calculateAreaM2(points);

    callbacksRef.current.onBoundaryChange?.({
      boundary: geometry,
      areaM2,
    });

    draftLayerRef.current?.clearLayers();

    pointsRef.current = [];
    setPointCount(0);

    drawingRef.current = false;
    setDrawing(false);

    map.fitBounds(polygon.getBounds(), {
      padding: [25, 25],
    });
  }

  function clearBoundary() {
    boundaryLayerRef.current?.clearLayers();
    draftLayerRef.current?.clearLayers();

    pointsRef.current = [];
    setPointCount(0);

    drawingRef.current = false;
    setDrawing(false);

    callbacksRef.current.onBoundaryChange?.({
      boundary: null,
      areaM2: null,
    });
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      window.alert("This browser does not support geolocation.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const map = mapRef.current;
        if (!map) return;

        map._placeFarmMarker?.(
          position.coords.latitude,
          position.coords.longitude
        );

        map.setView(
          [
            position.coords.latitude,
            position.coords.longitude,
          ],
          16
        );
      },
      (error) => {
        const messages = {
          1: "Location permission denied. Allow location access in browser settings.",
          2: "Current location unavailable. Check GPS or network.",
          3: "Location request timed out. Please try again.",
        };

        window.alert(
          messages[error.code] || "Could not get your location."
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
      }
    );
  }

  return (
    <section className="farm-map-widget">
      <div className="farm-map-toolbar">
        <div>
          <strong>Farm GPS & boundary</strong>
          <p>
            Select the location, then draw the boundary by clicking
            the corners of your farm on the map.
          </p>
        </div>

        <button
          type="button"
          className="farm-location-btn"
          onClick={useCurrentLocation}
        >
          Use my current location
        </button>
      </div>

      <div className="farm-drawing-toolbar">
        {!drawing ? (
          <button
            type="button"
            className="farm-draw-btn"
            onClick={startDrawing}
          >
            Start boundary
          </button>
        ) : (
          <>
            <span className="farm-points-count">
              Corners selected: {pointCount}
            </span>

            <button
              type="button"
              className="farm-draw-btn"
              onClick={finishDrawing}
              disabled={pointCount < 3}
            >
              Finish boundary
            </button>

            <button
              type="button"
              className="farm-cancel-btn"
              onClick={undoPoint}
              disabled={pointCount === 0}
            >
              Undo point
            </button>

            <button
              type="button"
              className="farm-cancel-btn"
              onClick={clearBoundary}
            >
              Cancel drawing
            </button>
          </>
        )}

        {!drawing && (
          <button
            type="button"
            className="farm-cancel-btn"
            onClick={clearBoundary}
          >
            Clear boundary
          </button>
        )}
      </div>

      <div
        ref={containerRef}
        className="farm-map-canvas"
        aria-label="Interactive farm map"
      />

      <p className="farm-map-help">
        During drawing, click each corner around your field.
        Select at least 3 corners, then choose Finish boundary.
        The estimated area will fill the land-area field.
      </p>
    </section>
  );
}