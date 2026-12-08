
import { useEffect, useState } from "react";
import {
    RefreshCw,
    MapPin,
    Package,
    IndianRupee,
    CheckCircle2,
    XCircle,
    Truck,
    Clock,
} from "lucide-react";
import "./TransportRequests.css";

// const API = "http://localhost:5000/api/transport-owner";
const API = "http://localhost:5000/api/transport-owner";
export default function TransportRequests() {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionLoading, setActionLoading] = useState("");

    const token = sessionStorage.getItem("kc_token");

    const loadRequests = async () => {
        setLoading(true);
        setError("");

        try {
            const res = await fetch(`${API}/requests`, {
                headers: {
                    Authorization: `Bearer ${sessionStorage.getItem("kc_token")}`,
                },
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || "Requests load failed");
            }

            setRequests(data.requests || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadRequests();
    }, []);

    const performAction = async (id, action) => {
        setActionLoading(id);
        setError("");

        try {
            const res = await fetch(`${API}/${id}/${action}`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || "Action failed");
            }

            await loadRequests();
        } catch (err) {
            setError(err.message);
        } finally {
            setActionLoading("");
        }
    };

    const statusLabel = (status) => {
        switch (status) {
            case "requested":
                return "New Request";
            case "accepted":
                return "Accepted";
            case "pickup":
                return "Pickup";
            case "in-transit":
                return "In Transit";
            case "delivered":
                return "Delivered";
            default:
                return status;
        }
    };

    const getLocation = (location) => {
        if (!location) return "Location not provided";

        if (location.address) return location.address;

        if (
            location.lat !== undefined &&
            location.lng !== undefined
        ) {
            return `${location.lat}, ${location.lng}`;
        }

        if (
            location.latitude !== undefined &&
            location.longitude !== undefined
        ) {
            return `${location.latitude}, ${location.longitude}`;
        }

        return "Location not provided";
    };

    if (loading) {
        return (
            <div className="tr-loading">
                <RefreshCw className="tr-spin" size={28} />
                <p>Loading transport requests...</p>
            </div>
        );
    }

    return (
        <div className="tr-page">
            <div className="tr-container">
                <header className="tr-header">
                    <div>
                        <span className="tr-tag">TRANSPORT PARTNER</span>
                        <h1>Transport Requests</h1>
                        <p>
                            Buyers ki crop delivery requests manage karo.
                        </p>
                    </div>

                    <button
                        className="tr-refresh"
                        onClick={loadRequests}
                    >
                        <RefreshCw size={17} />
                        Refresh
                    </button>
                </header>

                {error && (
                    <div className="tr-error">{error}</div>
                )}

                <div className="tr-stats">
                    <div className="tr-stat">
                        <span>Available</span>
                        <strong>
                            {
                                requests.filter(
                                    (r) => r.bookingStatus === "requested"
                                ).length
                            }
                        </strong>
                    </div>

                    <div className="tr-stat">
                        <span>Accepted</span>
                        <strong>
                            {
                                requests.filter(
                                    (r) => r.bookingStatus === "accepted"
                                ).length
                            }
                        </strong>
                    </div>

                    <div className="tr-stat">
                        <span>In Transit</span>
                        <strong>
                            {
                                requests.filter(
                                    (r) => r.bookingStatus === "in-transit"
                                ).length
                            }
                        </strong>
                    </div>

                    <div className="tr-stat">
                        <span>Delivered</span>
                        <strong>
                            {
                                requests.filter(
                                    (r) => r.bookingStatus === "delivered"
                                ).length
                            }
                        </strong>
                    </div>
                </div>

                {requests.length === 0 ? (
                    <div className="tr-empty">
                        <Truck size={48} />
                        <h2>No transport requests</h2>
                        <p>New buyer requests yahan show hongi.</p>
                    </div>
                ) : (
                    <div className="tr-grid">
                        {requests.map((booking) => {
                            const isNew =
                                booking.bookingStatus === "requested";

                            const isAssigned =
                                booking.transportOwner != null;

                            const busy =
                                actionLoading === booking._id;

                            return (
                                <article
                                    className="tr-card"
                                    key={booking._id}
                                >
                                    <div className="tr-card-top">
                                        <div className="tr-crop">
                                            <div className="tr-crop-icon">
                                                <Package size={22} />
                                            </div>

                                            <div>
                                                <h2>
                                                    {booking.cropName ||
                                                        booking.order?.cropName ||
                                                        booking.order?.listing?.cropName ||
                                                        "Crop Delivery"}
                                                </h2>

                                                <span>
                                                    {booking.quantity}{" "}
                                                    {booking.quantityUnit || "kg"}
                                                </span>
                                            </div>
                                        </div>

                                        <span
                                            className={`tr-status tr-${booking.bookingStatus}`}
                                        >
                                            {statusLabel(booking.bookingStatus)}
                                        </span>
                                    </div>

                                    <div className="tr-price">
                                        <IndianRupee size={19} />
                                        <strong>
                                            {booking.estimatedPrice ?? 0}
                                        </strong>
                                        <span>Transport</span>
                                    </div>

                                    <div className="tr-route">
                                        <div className="tr-route-item">
                                            <span className="tr-dot pickup-dot" />

                                            <div>
                                                <label>Pickup</label>
                                                <p>
                                                    {getLocation(
                                                        booking.pickupLocation
                                                    )}
                                                </p>
                                                {booking.pickupAddress && (
                                                    <small>
                                                        {booking.pickupAddress}
                                                    </small>
                                                )}
                                            </div>
                                        </div>

                                        <div className="tr-route-line" />

                                        <div className="tr-route-item">
                                            <span className="tr-dot delivery-dot" />

                                            <div>
                                                <label>Delivery</label>
                                                <p>
                                                    {getLocation(
                                                        booking.deliveryLocation
                                                    )}
                                                </p>
                                                {booking.deliveryAddress && (
                                                    <small>
                                                        {booking.deliveryAddress}
                                                    </small>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="tr-info">
                                        <div>
                                            <Clock size={16} />
                                            <span>
                                                {new Date(
                                                    booking.createdAt
                                                ).toLocaleDateString()}
                                            </span>
                                        </div>

                                        <div>
                                            <Truck size={16} />
                                            <span>
                                                {booking.vehicleType || "Any Vehicle"}
                                            </span>
                                        </div>
                                    </div>

                                    {booking.buyer && (
                                        <div className="tr-buyer">
                                            <span>Buyer</span>
                                            <strong>
                                                {booking.buyer.name ||
                                                    booking.buyer.email ||
                                                    "Buyer"}
                                            </strong>
                                        </div>
                                    )}

                                    {isNew ? (
                                        <div className="tr-actions">
                                            <button
                                                className="tr-accept"
                                                disabled={busy}
                                                onClick={() =>
                                                    performAction(
                                                        booking._id,
                                                        "accept"
                                                    )
                                                }
                                            >
                                                <CheckCircle2 size={17} />
                                                {busy ? "Processing..." : "Accept"}
                                            </button>

                                            <button
                                                className="tr-reject"
                                                disabled={busy}
                                                onClick={() =>
                                                    performAction(
                                                        booking._id,
                                                        "reject"
                                                    )
                                                }
                                            >
                                                <XCircle size={17} />
                                                Reject
                                            </button>
                                        </div>
                                    ) : isAssigned ? (
                                        <div className="tr-accepted">
                                            <CheckCircle2 size={18} />
                                            Request accepted by you
                                        </div>
                                    ) : null}
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
