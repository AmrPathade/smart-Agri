import { useEffect, useState } from "react";
import {
  Truck,
  MapPin,
  UserRound,
  Phone,
  PackageCheck,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import "./ActiveTrips.css";

const API = "http://localhost:5000/api/transport-active-trips";

export default function ActiveTrips() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");

  const token = sessionStorage.getItem("kc_token");

  const fetchTrips = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await fetch(API, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to fetch trips");
      }

      //   setTrips(data.trips || []);
      setTrips(Array.isArray(data.trips) ? data.trips : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, []);

  const updateStatus = async (id, status) => {
    try {
      setUpdating(id);
      setError("");

      const res = await fetch(`${API}/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Status update failed");
      }

      await fetchTrips();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating("");
    }
  };

  // const getNextStatus = (status) => {
  //   if (status === "accepted") return "picked-up";
  //   if (status === "picked-up") return "in-transit";
  //   if (status === "in-transit") return "delivered";
  //   return null;
  // };
  const getNextStatus = (status) => {
    if (status === "accepted") return "pickup";
    if (status === "pickup") return "in-transit";
    if (status === "in-transit") return "delivered";
    return null;
  };

  const getNextLabel = (status) => {
    if (status === "accepted") return "Mark Picked Up";
    if (status === "pickup") return "Start Transit";
    if (status === "in-transit") return "Mark Delivered";
    return "Completed";
  };

  const getStatusLabel = (status) => {
    if (status === "accepted") return "Pickup Pending";
    if (status === "pickup") return "Picked Up";
    if (status === "in-transit") return "In Transit";
    if (status === "delivered") return "Delivered";
    return status;
  };
  // const getStatusLabel = (status) => {
  //   if (status === "accepted") return "Pickup Pending";
  //   if (status === "picked-up") return "Picked Up";
  //   if (status === "in-transit") return "In Transit";
  //   if (status === "delivered") return "Delivered";
  //   return status;
  // };

  if (loading) {
    return (
      <div className="active-trips-loading">
        <RefreshCw className="spin" size={30} />
        <p>Loading active trips...</p>
      </div>
    );
  }

  return (
    <div className="active-trips-page">
      <div className="at-header">
        <div>
          <span className="at-eyebrow">TRANSPORT MANAGEMENT</span>
          <h1>Active Trips</h1>
          <p>Manage accepted bookings and update delivery progress.</p>
        </div>

        <button className="at-refresh" onClick={fetchTrips}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="at-stats">
        <div className="at-stat">
          <Truck size={22} />
          <div>
            <span>Total Active Trips</span>
            <h2>
              {trips.filter((t) => t.bookingStatus === "pickup").length}
            </h2>
            {/* <h2>{trips.length}</h2> */}
          </div>
        </div>

        <div className="at-stat">
          <PackageCheck size={22} />
          <div>
            <span>Picked Up</span>
            <h2>
              {trips.filter((t) => t.status === "picked-up").length}
            </h2>
          </div>
        </div>

        <div className="at-stat">
          <ArrowRight size={22} />
          <div>
            <span>In Transit</span>
            <h2>
              {/* {trips.filter((t) => t.status === "in-transit").length} */}

              {trips.filter((t) => t.bookingStatus === "in-transit").length}
            </h2>
          </div>
        </div>
      </div>

      {error && <div className="at-error">{error}</div>}

      {trips.length === 0 ? (
        <div className="at-empty">
          <Truck size={55} />
          <h2>No Active Trips</h2>
          <p>
            Accepted transport bookings will appear here.
          </p>
          <button onClick={fetchTrips}>Refresh Trips</button>
        </div>
      ) : (
        <div className="at-trip-grid">
          {trips.map((trip) => {
            // const nextStatus = getNextStatus(trip.bookingStatus);
            const nextStatus = getNextStatus(trip.bookingStatus);

            return (
              <article className="at-trip-card" key={trip._id}>
                <div className="at-trip-top">
                  <div className="at-trip-icon">
                    <Truck size={24} />
                  </div>

                  <span className={`at-status ${trip.bookingStatus}`}>
                    {getStatusLabel(trip.bookingStatus)}
                  </span>
                </div>

                <div className="at-trip-id">
                  Booking #{trip._id.slice(-6).toUpperCase()}
                </div>

                <div className="at-route">
                  <div className="at-route-point">
                    <span className="at-dot pickup"></span>
                    <div>
                      <small>Pickup Location</small>
                      {/* <p>
                        {trip.pickupLocation?.address ||
                          trip.pickupLocation ||
                          "Pickup address"}
                      </p> */}

                      <p>
                        {trip.pickupAddress || "Pickup address unavailable"}
                      </p>
                    </div>
                  </div>

                  <div className="at-route-line"></div>

                  <div className="at-route-point">
                    <span className="at-dot delivery"></span>
                    <div>
                      <small>Delivery Location</small>
                      {/* <p>
                        {trip.deliveryLocation?.address ||
                          trip.deliveryLocation ||
                          "Delivery address"}
                      </p> */}
                      <p>
                        {trip.deliveryAddress || "Delivery address unavailable"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="at-customer">
                  <UserRound size={18} />
                  <div>
                    <small>Buyer</small>
                    <strong>
                      {trip.buyer?.name || "Buyer"}
                    </strong>
                  </div>
                </div>

                {trip.buyer?.phone && (
                  <div className="at-customer">
                    <Phone size={18} />
                    <div>
                      <small>Phone</small>
                      <strong>{trip.buyer.phone}</strong>
                    </div>
                  </div>
                )}

                <div className="at-vehicle">
                  <Truck size={18} />
                  <div>
                    <small>Vehicle</small>
                    <strong>
                      {trip.vehicle?.vehicleName ||
                        trip.vehicle?.vehicleType ||
                        "Vehicle"}
                    </strong>
                    {trip.vehicle?.vehicleNumber && (
                      <span>{trip.vehicle.vehicleNumber}</span>
                    )}
                  </div>
                </div>

                <div className="at-trip-progress">
                  <div
                    className={`at-progress-step ${["picked-up", "in-transit"].includes(trip.bookingStatus === "in-transit")
                      ? "done"
                      : ""
                      }`}
                  >
                    <CheckCircle2 size={15} />
                    Pickup
                  </div>

                  <div
                    className={`at-progress-step ${trip.bookingStatus === "in-transit" ? "done" : ""
                      }`}
                  >
                    <CheckCircle2 size={15} />
                    Transit
                  </div>

                  <div className="at-progress-step">
                    <CheckCircle2 size={15} />
                    Delivery
                  </div>
                </div>

                {nextStatus && (
                  <button
                    className="at-update-btn"
                    disabled={updating === trip._id}
                    onClick={() => updateStatus(trip._id, nextStatus)}
                  >
                    {updating === trip._id
                      ? "Updating..."
                      : getNextLabel(trip.bookingStatus)}
                    <ArrowRight size={18} />
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}