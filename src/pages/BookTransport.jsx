
import { useEffect, useMemo, useState } from "react";
import {
    MapContainer,
    TileLayer,
    Marker,
    Popup,
    Polyline,
    useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./BookTransport.css";

const API = "http://localhost:5000/api";

const token = () => sessionStorage.getItem("kc_token");

const markerIcon = new L.Icon({
    iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
    iconRetinaUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
    shadowUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
});

function MapClick({ onSelect }) {
    useMapEvents({
        click(e) {
            onSelect({
                lat: e.latlng.lat,
                lng: e.latlng.lng,
            });
        },
    });

    return null;
}

function getPickup(order) {
    const listing =
        order?.listing ||
        order?.produceListing ||
        order?.product ||
        {};

    const farm =
        listing?.farm ||
        order?.farm ||
        order?.farmer?.farm ||
        {};

    const location =
        listing?.pickupLocation ||
        listing?.location ||
        farm?.gpsLocation ||
        farm?.location ||
        order?.pickupLocation ||
        {};

    const lat =
        location?.lat ??
        location?.latitude ??
        location?.coordinates?.[1];

    const lng =
        location?.lng ??
        location?.longitude ??
        location?.coordinates?.[0];

    const address =
        location?.address ||
        farm?.address ||
        [
            farm?.farmName,
            farm?.village,
            farm?.district,
            farm?.state,
        ]
            .filter(Boolean)
            .join(", ") ||
        listing?.farmAddress ||
        listing?.locationAddress ||
        order?.pickupAddress ||
        "";

    if (
        lat !== undefined &&
        lng !== undefined &&
        Number.isFinite(Number(lat)) &&
        Number.isFinite(Number(lng))
    ) {
        return {
            lat: Number(lat),
            lng: Number(lng),
            address,
        };
    }

    return null;
}

export default function BookTransport() {
    const [orders, setOrders] = useState([]);
    const [selectedOrder, setSelectedOrder] = useState("");
    const [pickup, setPickup] = useState(null);
    const [delivery, setDelivery] = useState(null);
    const [deliveryAddress, setDeliveryAddress] = useState("");
    const [vehicleType, setVehicleType] = useState("any");
    const [estimatedPrice, setEstimatedPrice] = useState("");
    const [route, setRoute] = useState([]);
    const [distance, setDistance] = useState("");
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const headers = useMemo(
        () => ({
            Authorization: `Bearer ${token()}`,
            "Content-Type": "application/json",
        }),
        []
    );

    // Fetch paid orders
    useEffect(() => {
        fetch(`${API}/buyer-orders`, {
            headers: {
                Authorization: `Bearer ${token()}`,
            },
        })
            .then(async (res) => {
                if (!res.ok) throw new Error("Orders fetch failed");
                return res.json();
            })
            .then((data) => {
                const list = Array.isArray(data)
                    ? data
                    : data.orders || data.data || [];

                const paid = list.filter(
                    (order) => order.paymentStatus === "paid"
                );

                setOrders(paid);
            })
            .catch(() => setError("Paid orders load nahi ho paaye."));
    }, []);

    // Select order and pickup location
    useEffect(() => {
        if (!selectedOrder) {
            setPickup(null);
            setRoute([]);
            setDistance("");
            return;
        }

        const order = orders.find(
            (item) => item._id === selectedOrder
        );

        if (!order) return;

        const pickupLocation = getPickup(order);

        setPickup(pickupLocation);
        setRoute([]);
        setDistance("");

        if (!pickupLocation) {
            setError(
                "Selected order ke farmer listing mein GPS coordinates nahi mile."
            );
        } else {
            setError("");
        }
    }, [selectedOrder, orders]);

    // Fetch road route using OSRM
    useEffect(() => {
        if (!pickup || !delivery) {
            setRoute([]);
            setDistance("");
            return;
        }

        const controller = new AbortController();

        async function fetchRoute() {
            try {
                const url =
                    `https://router.project-osrm.org/route/v1/driving/` +
                    `${pickup.lng},${pickup.lat};${delivery.lng},${delivery.lat}` +
                    `?overview=full&geometries=geojson`;

                const res = await fetch(url, {
                    signal: controller.signal,
                });

                if (!res.ok) throw new Error("Route unavailable");

                const data = await res.json();

                if (data.routes?.length) {
                    const roadRoute =
                        data.routes[0].geometry.coordinates.map(
                            ([lng, lat]) => [lat, lng]
                        );

                    setRoute(roadRoute);
                    setDistance(
                        (data.routes[0].distance / 1000).toFixed(1)
                    );
                }
            } catch (err) {
                if (err.name !== "AbortError") {
                    setRoute([]);
                    setDistance("");
                }
            }
        }

        fetchRoute();

        return () => controller.abort();
    }, [pickup, delivery]);

    const handleOrderChange = (id) => {
        setSelectedOrder(id);
        setDelivery(null);
        setDeliveryAddress("");
        setEstimatedPrice("");
        setSuccess("");
    };

    const selected = orders.find(
        (order) => order._id === selectedOrder
    );

    const selectDelivery = (location) => {
        setDelivery(location);
        setSuccess("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (!selected) {
            setError("Please select an order.");
            return;
        }

        if (!pickup) {
            setError("Farmer pickup GPS location available nahi hai.");
            return;
        }

        if (!delivery) {
            setError("Map par delivery location select karo.");
            return;
        }

        if (!deliveryAddress.trim()) {
            setError("Delivery address enter karo.");
            return;
        }

        if (estimatedPrice === "" || Number(estimatedPrice) < 0) {
            setError("Valid transport price enter karo.");
            return;
        }

        setSaving(true);

        try {
            const res = await fetch(`${API}/transport-bookings`, {
                method: "POST",
                headers,
                body: JSON.stringify({
                    orderId: selected._id,
                    pickupLocation: {
                        lat: pickup.lat,
                        lng: pickup.lng,
                        address: pickup.address || "",
                    },
                    pickupAddress: pickup.address || "Farmer pickup location",
                    deliveryLocation: {
                        lat: delivery.lat,
                        lng: delivery.lng,
                        address: deliveryAddress,
                    },
                    deliveryAddress,
                    vehicleType,
                    estimatedPrice: Number(estimatedPrice),
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(
                    data.message || data.error || "Booking failed"
                );
            }

            setSuccess("Transport booking successfully created!");
            setEstimatedPrice("");
        } catch (err) {
            setError(err.message || "Booking create nahi hui.");
        } finally {
            setSaving(false);
        }
    };

    const defaultCenter = pickup
        ? [pickup.lat, pickup.lng]
        : [20.5937, 78.9629];

    return (
        <div className="bt-page">
            <div className="bt-container">
                <header className="bt-header">
                    <div>
                        <span className="bt-tag">TRANSPORT SERVICE</span>
                        <h1>Book Transport</h1>
                        <p>
                            Farmer se buyer tak crops transport karne
                            ke liye vehicle book karo.
                        </p>
                    </div>
                </header>

                <form className="bt-card" onSubmit={handleSubmit}>
                    <div className="bt-section">
                        <h2>1. Select Purchased Order</h2>

                        <select
                            value={selectedOrder}
                            onChange={(e) => handleOrderChange(e.target.value)}
                        >
                            <option value="">Select paid order</option>

                            {orders.map((order) => (
                                <option key={order._id} value={order._id}>
                                    {order.cropName || order.listing?.cropName || "Crop"} -
                                    {" "}{order.quantity} {order.quantityUnit || "kg"}
                                    {" "} (₹{order.totalAmount})
                                </option>
                            ))}
                        </select>

                        {selected && (
                            <div className="bt-order-info">
                                <div>
                                    <span>Crop</span>
                                    <strong>
                                        {selected.cropName ||
                                            selected.listing?.cropName ||
                                            "Crop"}
                                    </strong>
                                </div>

                                <div>
                                    <span>Quantity</span>
                                    <strong>
                                        {selected.quantity}{" "}
                                        {selected.quantityUnit || "kg"}
                                    </strong>
                                </div>

                                <div>
                                    <span>Order Amount</span>
                                    <strong>₹{selected.totalAmount}</strong>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="bt-section">
                        <h2>2. Pickup Location</h2>

                        {pickup ? (
                            <div className="bt-location">
                                <div className="bt-location-icon">📍</div>
                                <div>
                                    <strong>Farmer Pickup Location</strong>
                                    <p>
                                        {pickup.address || "Farm GPS location"}
                                    </p>
                                    <small>
                                        {pickup.lat.toFixed(6)}, {pickup.lng.toFixed(6)}
                                    </small>
                                </div>
                            </div>
                        ) : (
                            <div className="bt-warning">
                                Order select karne par farmer pickup location
                                load hogi. GPS listing mein available hona chahiye.
                            </div>
                        )}
                    </div>

                    <div className="bt-section">
                        <h2>3. Select Delivery Location</h2>

                        <p className="bt-help">
                            Map par click karke buyer ki delivery location select karo.
                        </p>

                        <div className="bt-map">
                            <MapContainer
                                center={defaultCenter}
                                zoom={pickup ? 12 : 5}
                                scrollWheelZoom
                                key={selectedOrder || "default-map"}
                            >
                                <TileLayer
                                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                />

                                <MapClick onSelect={selectDelivery} />

                                {pickup && (
                                    <Marker
                                        position={[pickup.lat, pickup.lng]}
                                        icon={markerIcon}
                                    >
                                        <Popup>Farmer Pickup</Popup>
                                    </Marker>
                                )}

                                {delivery && (
                                    <Marker
                                        position={[delivery.lat, delivery.lng]}
                                        icon={markerIcon}
                                    >
                                        <Popup>Buyer Delivery</Popup>
                                    </Marker>
                                )}

                                {route.length > 0 && (
                                    <Polyline
                                        positions={route}
                                        pathOptions={{
                                            color: "#15803d",
                                            weight: 5,
                                        }}
                                    />
                                )}
                            </MapContainer>
                        </div>

                        {delivery && (
                            <div className="bt-location bt-delivery">
                                <div className="bt-location-icon">🚚</div>
                                <div>
                                    <strong>Selected Delivery Location</strong>
                                    <p>
                                        {delivery.lat.toFixed(6)},{" "}
                                        {delivery.lng.toFixed(6)}
                                    </p>
                                </div>
                            </div>
                        )}

                        <label className="bt-label">
                            Delivery Address
                        </label>

                        <textarea
                            placeholder="Enter complete delivery address..."
                            value={deliveryAddress}
                            onChange={(e) =>
                                setDeliveryAddress(e.target.value)
                            }
                            rows={3}
                        />

                        {distance && (
                            <div className="bt-distance">
                                <span>🛣️ Road Distance</span>
                                <strong>{distance} km</strong>
                            </div>
                        )}
                    </div>

                    <div className="bt-section">
                        <h2>4. Vehicle & Transport Price</h2>

                        <label className="bt-label">
                            Vehicle Type
                        </label>

                        <select
                            value={vehicleType}
                            onChange={(e) => setVehicleType(e.target.value)}
                        >
                            <option value="any">Any Suitable Vehicle</option>
                            <option value="tractor">Tractor</option>
                            <option value="pickup">Pickup</option>
                            <option value="mini-truck">Mini Truck</option>
                            <option value="truck">Truck</option>
                        </select>

                        <label className="bt-label">
                            Transport Amount (₹)
                        </label>

                        <input
                            type="number"
                            min="0"
                            placeholder="Enter transport price"
                            value={estimatedPrice}
                            onChange={(e) =>
                                setEstimatedPrice(e.target.value)
                            }
                        />
                    </div>

                    {error && (
                        <div className="bt-error">{error}</div>
                    )}

                    {success && (
                        <div className="bt-success">{success}</div>
                    )}

                    <button
                        type="submit"
                        className="bt-submit"
                        disabled={saving || !pickup || !delivery}
                    >
                        {saving
                            ? "Creating Booking..."
                            : "Confirm Transport Booking"}
                    </button>
                </form>
            </div>
        </div>
    );
}
