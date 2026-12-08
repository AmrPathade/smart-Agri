import { useEffect, useMemo, useState } from "react";
import {
  Wallet,
  TrendingUp,
  Clock,
  CheckCircle2,
  Search,
  RefreshCw,
  ArrowUpRight,
  CreditCard,
  Banknote,
  Receipt,
} from "lucide-react";
import "./Earnings.css";

const API = "http://localhost:5000/api/orders";

export default function Earnings() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  // const token =
  //   sessionStorage.getItem("token") ||
  //   sessionStorage.getItem("authToken");

    const token = sessionStorage.getItem("kc_token");

  const fetchEarnings = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch earnings");
      }

      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message || "Unable to load earnings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEarnings();
  }, []);

  const isPaid = (status) => {
    return ["paid", "captured", "success", "completed"].includes(
      String(status || "").toLowerCase()
    );
  };

  const isPending = (status) => {
    return ["pending", "created", "processing"].includes(
      String(status || "").toLowerCase()
    );
  };

  const isFailed = (status) => {
    return ["failed", "cancelled", "canceled"].includes(
      String(status || "").toLowerCase()
    );
  };

  const paidOrders = orders.filter((order) =>
    isPaid(order.paymentStatus)
  );

  const pendingOrders = orders.filter((order) =>
    isPending(order.paymentStatus)
  );

  const failedOrders = orders.filter((order) =>
    isFailed(order.paymentStatus)
  );

  const totalEarnings = paidOrders.reduce(
    (total, order) => total + Number(order.totalAmount || 0),
    0
  );

  const pendingAmount = pendingOrders.reduce(
    (total, order) => total + Number(order.totalAmount || 0),
    0
  );

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const status = String(order.paymentStatus || "").toLowerCase();

      const matchesFilter =
        filter === "all" ||
        (filter === "paid" && isPaid(status)) ||
        (filter === "pending" && isPending(status)) ||
        (filter === "failed" && isFailed(status));

      const searchText = search.toLowerCase();

      const matchesSearch =
        String(order.cropName || "")
          .toLowerCase()
          .includes(searchText) ||
        String(order._id || "")
          .toLowerCase()
          .includes(searchText) ||
        String(order.paymentMethod || "")
          .toLowerCase()
          .includes(searchText);

      return matchesFilter && matchesSearch;
    });
  }, [orders, filter, search]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(amount || 0));
  };

  const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getPaymentClass = (status) => {
    if (isPaid(status)) return "earnings-status paid";
    if (isPending(status)) return "earnings-status pending";
    if (isFailed(status)) return "earnings-status failed";

    return "earnings-status unknown";
  };

  const getPaymentLabel = (status) => {
    if (isPaid(status)) return "Paid";
    if (isPending(status)) return "Pending";
    if (isFailed(status)) return "Failed";
    return status || "Unknown";
  };

  if (loading) {
    return (
      <div className="earnings-loading">
        <div className="earnings-spinner"></div>
        <p>Loading earnings...</p>
      </div>
    );
  }

  return (
    <div className="farmer-earnings">
      {/* Header */}
      <header className="earnings-header">
        <div>
          <span className="earnings-eyebrow">
            FARMER FINANCIAL OVERVIEW
          </span>

          <h1>My Earnings</h1>

          <p>
            Track your crop sales, payments and pending amounts.
          </p>
        </div>

        <button
          className="earnings-refresh"
          onClick={fetchEarnings}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </header>

      {/* Stats */}
      <section className="earnings-stats">
        <article className="earnings-stat-card earnings-main-card">
          <div className="earnings-stat-top">
            <div className="earnings-icon green">
              <Wallet size={21} />
            </div>

            <span className="earnings-stat-tag">
              Successful payments
            </span>
          </div>

          <span className="earnings-stat-label">
            Total Earnings
          </span>

          <h2>{formatCurrency(totalEarnings)}</h2>

          <div className="earnings-stat-bottom">
            <CheckCircle2 size={15} />
            {paidOrders.length} paid orders
          </div>
        </article>

        <article className="earnings-stat-card">
          <div className="earnings-stat-top">
            <div className="earnings-icon orange">
              <Clock size={21} />
            </div>
          </div>

          <span className="earnings-stat-label">
            Pending Payments
          </span>

          <h2>{formatCurrency(pendingAmount)}</h2>

          <div className="earnings-stat-bottom neutral">
            {pendingOrders.length} orders awaiting payment
          </div>
        </article>

        <article className="earnings-stat-card">
          <div className="earnings-stat-top">
            <div className="earnings-icon blue">
              <Receipt size={21} />
            </div>
          </div>

          <span className="earnings-stat-label">
            Total Orders
          </span>

          <h2>{orders.length}</h2>

          <div className="earnings-stat-bottom neutral">
            All farmer orders
          </div>
        </article>

        <article className="earnings-stat-card">
          <div className="earnings-stat-top">
            <div className="earnings-icon teal">
              <TrendingUp size={21} />
            </div>
          </div>

          <span className="earnings-stat-label">
            Payment Success
          </span>

          <h2>{paidOrders.length}</h2>

          <div className="earnings-stat-bottom neutral">
            {orders.length > 0
              ? `${Math.round(
                  (paidOrders.length / orders.length) * 100
                )}% of total orders`
              : "No orders yet"}
          </div>
        </article>
      </section>

      {/* Payment Summary */}
      <section className="earnings-summary">
        <div className="earnings-summary-heading">
          <div>
            <h2>Payment Overview</h2>
            <p>Your payment activity across all orders.</p>
          </div>
        </div>

        <div className="earnings-summary-grid">
          <div className="earnings-summary-item">
            <div className="summary-indicator paid-indicator"></div>

            <div>
              <span>Received Payments</span>
              <strong>{formatCurrency(totalEarnings)}</strong>
              <small>{paidOrders.length} transactions</small>
            </div>
          </div>

          <div className="earnings-summary-item">
            <div className="summary-indicator pending-indicator"></div>

            <div>
              <span>Pending Payments</span>
              <strong>{formatCurrency(pendingAmount)}</strong>
              <small>{pendingOrders.length} transactions</small>
            </div>
          </div>

          <div className="earnings-summary-item">
            <div className="summary-indicator failed-indicator"></div>

            <div>
              <span>Failed Payments</span>
              <strong>{failedOrders.length}</strong>
              <small>Failed or cancelled payments</small>
            </div>
          </div>
        </div>
      </section>

      {/* History */}
      <section className="earnings-history">
        <div className="earnings-history-header">
          <div>
            <h2>Payment History</h2>
            <p>Details of payments associated with your orders.</p>
          </div>

          <span className="earnings-count">
            {filteredOrders.length} records
          </span>
        </div>

        {/* Search */}
        <div className="earnings-toolbar">
          <div className="earnings-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search crop, order ID or method..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="earnings-filters">
            {["all", "paid", "pending", "failed"].map((item) => (
              <button
                key={item}
                className={filter === item ? "active" : ""}
                onClick={() => setFilter(item)}
              >
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="earnings-error">
            {error}
            <button onClick={fetchEarnings}>Retry</button>
          </div>
        )}

        {/* Desktop table */}
        {filteredOrders.length > 0 ? (
          <div className="earnings-table-wrap">
            <table className="earnings-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Crop</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Payment Status</th>
                  <th>Date</th>
                </tr>
              </thead>

              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order._id}>
                    <td>
                      <div className="earnings-order-id">
                        #{order._id?.slice(-8).toUpperCase()}
                      </div>
                    </td>

                    <td>
                      <div className="earnings-crop-cell">
                        {order.listing?.image ? (
                          <img
                            src={order.listing.image}
                            alt={order.cropName}
                          />
                        ) : (
                          <div className="earnings-crop-placeholder">
                            {order.cropName?.slice(0, 1).toUpperCase() || "C"}
                          </div>
                        )}

                        <div>
                          <strong>{order.cropName || "Crop"}</strong>

                          <small>
                            {order.quantity} {order.quantityUnit}
                          </small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <strong className="earnings-amount">
                        {formatCurrency(order.totalAmount)}
                      </strong>
                    </td>

                    <td>
                      <div className="earnings-method">
                        {order.paymentMethod === "cod" ? (
                          <Banknote size={16} />
                        ) : (
                          <CreditCard size={16} />
                        )}

                        <span>
                          {order.paymentMethod === "cod"
                            ? "Cash on Delivery"
                            : order.paymentMethod || "Online"}
                        </span>
                      </div>
                    </td>

                    <td>
                      <span className={getPaymentClass(order.paymentStatus)}>
                        <span className="status-dot"></span>
                        {getPaymentLabel(order.paymentStatus)}
                      </span>
                    </td>

                    <td className="earnings-date">
                      {formatDate(order.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="earnings-empty">
            <div className="earnings-empty-icon">
              <Wallet size={27} />
            </div>

            <h3>No payment records found</h3>

            <p>
              {orders.length === 0
                ? "Your payment records will appear here when buyers place orders."
                : "Try changing your search or payment filter."}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}