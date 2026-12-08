import { useEffect, useState } from "react";
import {
  Wallet,
  TrendingUp,
  CheckCircle2,
  Clock,
  RefreshCw,
  Truck,
  UserRound,
} from "lucide-react";
import "./TransportEarnings.css";

const API = "http://localhost:5000/api/transport-earnings";

export default function TransportEarnings() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = sessionStorage.getItem("kc_token");

  const fetchEarnings = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await fetch(API, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.message || "Failed to fetch earnings");
      }

      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEarnings();
  }, []);

  const formatMoney = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount || 0);

  if (loading) {
    return (
      <div className="te-loading">
        <RefreshCw className="spin" size={28} />
        <p>Loading earnings...</p>
      </div>
    );
  }

  return (
    <div className="te-page">
      <div className="te-header">
        <div>
          <span className="te-eyebrow">TRANSPORT BUSINESS</span>
          <h1>My Earnings</h1>
          <p>Track your delivery income and completed trips.</p>
        </div>

        <button className="te-refresh" onClick={fetchEarnings}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {error && <div className="te-error">{error}</div>}

      <div className="te-stats">
        <div className="te-stat te-main-stat">
          <div className="te-stat-icon">
            <Wallet size={24} />
          </div>
          <div>
            <span>Total Earnings</span>
            <h2>{formatMoney(data?.totalEarnings)}</h2>
            <small>From delivered trips</small>
          </div>
        </div>

        <div className="te-stat">
          <div className="te-stat-icon">
            <CheckCircle2 size={24} />
          </div>
          <div>
            <span>Completed Trips</span>
            <h2>{data?.completedTrips || 0}</h2>
            <small>Successfully delivered</small>
          </div>
        </div>

        <div className="te-stat">
          <div className="te-stat-icon">
            <Clock size={24} />
          </div>
          <div>
            <span>Pending Trips</span>
            <h2>{data?.pendingTrips || 0}</h2>
            <small>Trips not yet delivered</small>
          </div>
        </div>

        <div className="te-stat">
          <div className="te-stat-icon">
            <TrendingUp size={24} />
          </div>
          <div>
            <span>Pending Amount</span>
            <h2>{formatMoney(data?.pendingAmount)}</h2>
            <small>Estimated active bookings</small>
          </div>
        </div>
      </div>

      <div className="te-table-section">
        <div className="te-table-heading">
          <div>
            <h2>Booking History</h2>
            <p>Income and status of your transport bookings</p>
          </div>
        </div>

        {!data?.bookings?.length ? (
          <div className="te-empty">
            <Wallet size={45} />
            <h3>No Booking Records</h3>
            <p>Your transport booking history will appear here.</p>
          </div>
        ) : (
          <div className="te-table-wrap">
            <table className="te-table">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Buyer</th>
                  <th>Vehicle</th>
                  <th>Status</th>
                  <th>Amount</th>
                </tr>
              </thead>

              <tbody>
                {data.bookings.map((booking) => (
                  <tr key={booking._id}>
                    <td>
                      <strong>
                        #{booking._id.slice(-6).toUpperCase()}
                      </strong>
                    </td>

                    <td>
                      <div className="te-buyer">
                        <UserRound size={16} />
                        {booking.buyer?.name || "Buyer"}
                      </div>
                    </td>

                    <td>
                      <div className="te-vehicle">
                        <Truck size={16} />
                        {booking.vehicle?.vehicleNumber ||
                          booking.vehicle?.vehicleName ||
                          booking.vehicle?.vehicleType ||
                          "Vehicle"}
                      </div>
                    </td>

                    <td>
                      <span
                        className={`te-status ${booking.status}`}
                      >
                        {booking.status}
                      </span>
                    </td>

                    <td>
                      <strong className="te-amount">
                        {formatMoney(booking.earningAmount)}
                      </strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}