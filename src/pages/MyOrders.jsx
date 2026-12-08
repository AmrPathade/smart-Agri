import { useEffect, useMemo, useState } from "react";
import {
  Package,
  Search,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  CreditCard,
  MapPin,
  Sprout,
  ChevronDown,
  ChevronUp,
  Truck,
  CalendarDays,
} from "lucide-react";
import "./MyOrders.css";

const API = "http://localhost:5000/api/buyer-orders";

const steps = [
  "pending",
  "accepted",
  "ready",
  "shipped",
  "delivered",
  "completed",
];

const statusLabels = {
  pending: "Order Placed",
  accepted: "Accepted by Farmer",
  ready: "Crop Ready",
  shipped: "Shipped",
  delivered: "Delivered",
  completed: "Completed",
  rejected: "Rejected",
};

function formatDate(date) {
  if (!date) return "N/A";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatAmount(amount) {
  return Number(amount || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });
}

function getStatusClass(status) {
  return String(status || "pending").toLowerCase();
}

function OrderTimeline({ status }) {
  const currentIndex = steps.indexOf(status);

  if (status === "rejected") {
    return (
      <div className="buyer-rejected">
        <XCircle size={20} />
        <span>Farmer has rejected this order.</span>
      </div>
    );
  }

  return (
    <div className="buyer-timeline">
      {steps.map((step, index) => {
        const done = currentIndex >= index;
        const current = currentIndex === index;

        return (
          <div
            key={step}
            className={`buyer-timeline-step ${done ? "done" : ""} ${
              current ? "current" : ""
            }`}
          >
            <div className="buyer-timeline-dot">
              {done ? <CheckCircle2 size={18} /> : <span />}
            </div>

            <div className="buyer-timeline-label">
              <span>{statusLabels[step]}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [expandedOrders, setExpandedOrders] = useState({});

  async function fetchOrders() {
    setLoading(true);
    setError("");

    try {
      const token = sessionStorage.getItem("kc_token");

      const response = await fetch(API, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Orders fetch failed");
      }

      setOrders(result.orders || []);
    } catch (err) {
      setError(err.message || "Unable to fetch orders");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const crop = order.cropName || "";
      const id = order._id || "";
      const status = order.orderStatus || "pending";

      const matchesSearch =
        crop.toLowerCase().includes(search.toLowerCase()) ||
        id.toLowerCase().includes(search.toLowerCase());

      const matchesFilter =
        filter === "all" || status.toLowerCase() === filter;

      return matchesSearch && matchesFilter;
    });
  }, [orders, search, filter]);

  const toggleDetails = (id) => {
    setExpandedOrders((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const totalOrders = orders.length;

  const paidOrders = orders.filter(
    (order) => order.paymentStatus === "paid"
  ).length;

  const activeOrders = orders.filter(
    (order) =>
      !["completed", "rejected"].includes(
        String(order.orderStatus || "").toLowerCase()
      )
  ).length;

  return (
    <div className="buyer-orders-page">
      <div className="buyer-orders-header">
        <div>
          <span className="buyer-orders-eyebrow">BUYER DASHBOARD</span>
          <h1>My Orders</h1>
          <p>Track your crops, payments and delivery progress.</p>
        </div>

        <button
          className="buyer-refresh-btn"
          onClick={fetchOrders}
          disabled={loading}
        >
          <RefreshCw size={17} className={loading ? "spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="buyer-order-stats">
        <div className="buyer-order-stat">
          <div className="buyer-order-stat-icon blue">
            <Package size={21} />
          </div>
          <div>
            <span>Total Orders</span>
            <h3>{totalOrders}</h3>
          </div>
        </div>

        <div className="buyer-order-stat">
          <div className="buyer-order-stat-icon orange">
            <Truck size={21} />
          </div>
          <div>
            <span>Active Orders</span>
            <h3>{activeOrders}</h3>
          </div>
        </div>

        <div className="buyer-order-stat">
          <div className="buyer-order-stat-icon green">
            <CreditCard size={21} />
          </div>
          <div>
            <span>Paid Orders</span>
            <h3>{paidOrders}</h3>
          </div>
        </div>
      </div>

      <div className="buyer-orders-toolbar">
        <div className="buyer-orders-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search crop or order ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="buyer-orders-filter"
        >
          <option value="all">All Orders</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="ready">Ready</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="completed">Completed</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading ? (
        <div className="buyer-orders-loading">
          <RefreshCw className="spin" size={28} />
          <p>Loading your orders...</p>
        </div>
      ) : error ? (
        <div className="buyer-orders-error">
          <XCircle size={22} />
          <p>{error}</p>
          <button onClick={fetchOrders}>Try Again</button>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="buyer-orders-empty">
          <div className="buyer-empty-icon">
            <Package size={38} />
          </div>
          <h3>No Orders Found</h3>
          <p>
            {orders.length === 0
              ? "You haven't placed any orders yet."
              : "No orders match your search."}
          </p>
        </div>
      ) : (
        <div className="buyer-orders-list">
          {filteredOrders.map((order) => {
            const status = String(order.orderStatus || "pending").toLowerCase();
            const payment = String(
              order.paymentStatus || "pending"
            ).toLowerCase();

            const expanded = !!expandedOrders[order._id];

            return (
              <div className="buyer-order-card" key={order._id}>
                <div className="buyer-order-card-top">
                  <div className="buyer-order-crop">
                    <div className="buyer-order-crop-icon">
                      <Sprout size={23} />
                    </div>

                    <div>
                      <h3>{order.cropName || "Crop"}</h3>
                      <p>
                        Order #{String(order._id).slice(-8).toUpperCase()}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`buyer-order-status ${getStatusClass(status)}`}
                  >
                    {statusLabels[status] || status}
                  </span>
                </div>

                <div className="buyer-order-main-info">
                  <div className="buyer-order-info-item">
                    <span>Quantity</span>
                    <strong>
                      {order.quantity} {order.quantityUnit || "kg"}
                    </strong>
                  </div>

                  <div className="buyer-order-info-item">
                    <span>Total Amount</span>
                    <strong className="buyer-order-amount">
                      {formatAmount(order.totalAmount)}
                    </strong>
                  </div>

                  <div className="buyer-order-info-item">
                    <span>Payment</span>
                    <strong>
                      <span
                        className={`buyer-payment-status ${payment}`}
                      >
                        {payment.toUpperCase()}
                      </span>
                    </strong>
                  </div>

                  <div className="buyer-order-info-item">
                    <span>Order Date</span>
                    <strong>{formatDate(order.createdAt)}</strong>
                  </div>
                </div>

                <div className="buyer-order-track-section">
                  <div className="buyer-track-heading">
                    <h4>Order Tracking</h4>
                    <span>
                      {statusLabels[status] || status}
                    </span>
                  </div>

                  <OrderTimeline status={status} />
                </div>

                <button
                  className="buyer-order-details-btn"
                  onClick={() => toggleDetails(order._id)}
                >
                  {expanded ? "Hide Details" : "View Order Details"}

                  {expanded ? (
                    <ChevronUp size={18} />
                  ) : (
                    <ChevronDown size={18} />
                  )}
                </button>

                {expanded && (
                  <div className="buyer-order-details">
                    <div className="buyer-details-grid">
                      <div>
                        <span>Farmer</span>
                        <strong>
                          {order.farmer?.name || "Farmer"}
                        </strong>
                      </div>

                      <div>
                        <span>Price Per Unit</span>
                        <strong>
                          {formatAmount(order.pricePerUnit)}
                        </strong>
                      </div>

                      <div>
                        <span>Payment Method</span>
                        <strong>
                          {String(
                            order.paymentMethod || "N/A"
                          ).toUpperCase()}
                        </strong>
                      </div>

                      <div>
                        <span>Payment Status</span>
                        <strong>{payment.toUpperCase()}</strong>
                      </div>
                    </div>

                    {order.deliveryDetails && (
                      <div className="buyer-delivery-address">
                        <div className="buyer-delivery-title">
                          <MapPin size={19} />
                          <strong>Delivery Address</strong>
                        </div>

                        <p>
                          {order.deliveryDetails.fullName}
                        </p>
                        <p>
                          {order.deliveryDetails.phone}
                        </p>
                        <p>
                          {order.deliveryDetails.address},{" "}
                          {order.deliveryDetails.city},{" "}
                          {order.deliveryDetails.state} -{" "}
                          {order.deliveryDetails.pincode}
                        </p>
                      </div>
                    )}

                    <div className="buyer-order-date-detail">
                      <CalendarDays size={17} />
                      <span>
                        Placed on {formatDate(order.createdAt)}
                      </span>
                    </div>

                    {order.notes && (
                      <div className="buyer-order-notes">
                        <span>Order Notes</span>
                        <p>{order.notes}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}