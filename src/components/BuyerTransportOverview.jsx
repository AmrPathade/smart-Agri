
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Tractor,
  Truck,
  RefreshCw,
  ArrowRight,
  Package,
  UserRound,
  Phone,
  IndianRupee,
  AlertCircle,
} from "lucide-react";
import "./BuyerTransportOverview.css";

const API = "http://localhost:5000/api/buyer-transport/vehicles";

export default function BuyerTransportOverview() {
  const navigate = useNavigate();

  const [vehicles, setVehicles] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchVehicles = async () => {
    setLoading(true);
    setError("");

    try {
      const token = sessionStorage.getItem("kc_token");

      const res = await fetch(API, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to load vehicles");
      }

      setVehicles(data.vehicles || []);
      setCounts(data.counts || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, []);

  const getIcon = (type) => {
    return type === "tractor" ? (
      <Tractor size={30} />
    ) : (
      <Truck size={30} />
    );
  };

  return (
    <div className="buyer-transport-page">
      <div className="bt-hero">
        <div>
          <span className="bt-tag">DELIVERY NETWORK</span>

          <h1>Available Transport</h1>

          <p>
            Find vehicles for transporting your crops
            directly from farmers to buyers.
          </p>
        </div>

        <div className="bt-hero-icon">
          <Tractor size={65} />
        </div>
      </div>

      <div className="bt-stats">
        <div className="bt-stat">
          <Truck size={25} />
          <div>
            <h3>{counts.total || 0}</h3>
            <p>Available Vehicles</p>
          </div>
        </div>

        <div className="bt-stat">
          <Tractor size={25} />
          <div>
            <h3>{counts.tractor || 0}</h3>
            <p>Tractors</p>
          </div>
        </div>

        <div className="bt-stat">
          <Truck size={25} />
          <div>
            <h3>{counts.pickup || 0}</h3>
            <p>Pickups</p>
          </div>
        </div>

        <div className="bt-stat">
          <Truck size={25} />
          <div>
            <h3>
              {(counts.truck || 0) + (counts.miniTruck || 0)}
            </h3>
            <p>Trucks</p>
          </div>
        </div>
      </div>

      <div className="bt-heading">
        <div>
          <h2>Vehicles near the network</h2>
          <p>Choose a vehicle for your crop delivery.</p>
        </div>

        <button className="bt-refresh" onClick={fetchVehicles}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {loading && (
        <div className="bt-message">
          Loading available vehicles...
        </div>
      )}

      {error && (
        <div className="bt-error">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {!loading && !error && vehicles.length === 0 && (
        <div className="bt-empty">
          <Truck size={50} />
          <h3>No vehicles available</h3>
          <p>Currently no transport owner has listed an available vehicle.</p>
        </div>
      )}

      {!loading && vehicles.length > 0 && (
        <div className="bt-vehicle-grid">
          {vehicles.map((vehicle) => (
            <div className="bt-vehicle-card" key={vehicle._id}>
              <div className="bt-vehicle-top">
                <div className="bt-vehicle-icon">
                  {getIcon(vehicle.vehicleType)}
                </div>

                <span className="bt-available">
                  Available
                </span>
              </div>

              <h3>{vehicle.vehicleName}</h3>

              <p className="bt-type">
                {vehicle.vehicleType}
              </p>

              <div className="bt-details">
                <div>
                  <Package size={17} />
                  <span>
                    {vehicle.capacity} {vehicle.capacityUnit}
                  </span>
                </div>

                <div>
                  <Truck size={17} />
                  <span>{vehicle.vehicleNumber}</span>
                </div>

                <div>
                  <UserRound size={17} />
                  <span>{vehicle.driverName}</span>
                </div>

                <div>
                  <Phone size={17} />
                  <span>{vehicle.driverPhone}</span>
                </div>
              </div>

              <div className="bt-price">
                <IndianRupee size={19} />
                <strong>{vehicle.pricePerKm}</strong>
                <span>per km</span>
              </div>

              <button
                className="bt-book-btn"
                onClick={() =>
                  navigate(
                    `/buyer/bookings?vehicleId=${vehicle._id}`
                  )
                }
              >
                Book Transport
                <ArrowRight size={18} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
