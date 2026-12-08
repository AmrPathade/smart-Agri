
import { useEffect, useState } from "react";
import "./Orders.css";

// const API = "http://localhost:5000/api/orders";
const API = "http://localhost:5000/api/buyer-orders";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");

  const token =
    sessionStorage.getItem("token") ||
    sessionStorage.getItem("authToken");

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API, {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem("kc_token")}`,
        },
      });
      const result = await response.json();

      setOrders(result.orders || []);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch orders");
      }

      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const respondToOrder = async (id, action) => {
    try {
      setUpdating(id);

      const response = await fetch(`${API}/${id}/respond`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Action failed");
      }

      await fetchOrders();
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdating("");
    }
  };

  const updateStatus = async (id, status) => {
    try {
      setUpdating(id);

      const response = await fetch(`${API}/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Status update failed");
      }

      await fetchOrders();
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdating("");
    }
  };

  const getNextAction = (status) => {
    const actions = {
      accepted: { label: "Mark as Ready", value: "ready" },
      ready: { label: "Mark as Shipped", value: "shipped" },
      shipped: { label: "Mark as Delivered", value: "delivered" },
      delivered: { label: "Complete Order", value: "completed" },
    };

    return actions[status];
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const totalOrders = orders.length;
  const pendingOrders = orders.filter(
    (order) => order.orderStatus === "pending"
  ).length;
  const completedOrders = orders.filter(
    (order) => order.orderStatus === "completed"
  ).length;

  if (loading) {
    return (
      <div className="orders-loading">
        <div className="orders-spinner"></div>
        <p>Loading orders...</p>
      </div>
    );
  }

  return (
    <div className="farmer-orders">
      <div className="orders-header">
        <div>
          <span className="orders-eyebrow">FARMER MANAGEMENT</span>
          <h1>Orders Management</h1>
          <p>Manage buyer orders and track your produce deliveries.</p>
        </div>

        <button className="orders-refresh" onClick={fetchOrders}>
          Refresh Orders
        </button>
      </div>

      <div className="orders-stats">
        <div className="orders-stat-card">
          <span>Total Orders</span>
          <strong>{totalOrders}</strong>
          <small>All received orders</small>
        </div>

        <div className="orders-stat-card">
          <span>Pending Orders</span>
          <strong>{pendingOrders}</strong>
          <small>Waiting for response</small>
        </div>

        <div className="orders-stat-card">
          <span>Completed</span>
          <strong>{completedOrders}</strong>
          <small>Successfully delivered</small>
        </div>
      </div>

      {error && (
        <div className="orders-error">
          {error}
        </div>
      )}

      <div className="orders-list-header">
        <h2>Your Orders</h2>
        <span>{orders.length} orders</span>
      </div>

      {orders.length === 0 ? (
        <div className="orders-empty">
          <div className="orders-empty-icon">O</div>
          <h3>No orders yet</h3>
          <p>
            When buyers purchase your listed produce, their orders will
            appear here.
          </p>
        </div>
      ) : (
        <div className="orders-grid">
          {orders.map((order) => {
            const nextAction = getNextAction(order.orderStatus);

            return (
              <article className="order-card" key={order._id}>
                <div className="order-card-top">
                  <div>
                    <span className="order-label">ORDER ID</span>
                    <h3>#{order._id.slice(-8).toUpperCase()}</h3>
                  </div>

                  <span
                    className={`order-status ${order.orderStatus}`}
                  >
                    {order.orderStatus}
                  </span>
                </div>

                <div className="order-crop">
                  <div className="order-crop-image">
                    {order.listing?.image ? (
                      <img
                        src={order.listing.image}
                        alt={order.cropName}
                      />
                    ) : (
                      <div className="order-image-placeholder">
                        {order.cropName?.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                  </div>

                  <div className="order-crop-details">
                    <h3>{order.cropName}</h3>
                    <p>
                      {order.quantity} {order.quantityUnit}
                    </p>
                    <p>
                      ₹{order.pricePerUnit} / {order.quantityUnit}
                    </p>
                  </div>
                </div>

                <div className="order-details">
                  <div>
                    <span>Order Amount</span>
                    <strong>₹{order.totalAmount?.toLocaleString("en-IN")}</strong>
                  </div>

                  <div>
                    <span>Payment</span>
                    <strong className="order-payment-method">
                      {order.paymentMethod === "cod"
                        ? "Cash on Delivery"
                        : "Online Payment"}
                    </strong>
                  </div>

                  <div>
                    <span>Payment Status</span>
                    <strong
                      className={`payment-status ${order.paymentStatus}`}
                    >
                      {order.paymentStatus}
                    </strong>
                  </div>

                  <div>
                    <span>Order Date</span>
                    <strong>{formatDate(order.createdAt)}</strong>
                  </div>
                </div>

                <div className="order-progress">
                  <span>Order Progress</span>
                  <div className="order-progress-track">
                    <div
                      className={`order-progress-fill ${order.orderStatus}`}
                    ></div>
                  </div>
                </div>

                <div className="order-actions">
                  {order.orderStatus === "pending" && (
                    <>
                      <button
                        className="order-accept"
                        disabled={updating === order._id}
                        onClick={() =>
                          respondToOrder(order._id, "accept")
                        }
                      >
                        Accept Order
                      </button>

                      <button
                        className="order-reject"
                        disabled={updating === order._id}
                        onClick={() =>
                          respondToOrder(order._id, "reject")
                        }
                      >
                        Reject
                      </button>
                    </>
                  )}

                  {nextAction && (
                    <button
                      className="order-update"
                      disabled={updating === order._id}
                      onClick={() =>
                        updateStatus(order._id, nextAction.value)
                      }
                    >
                      {updating === order._id
                        ? "Updating..."
                        : nextAction.label}
                    </button>
                  )}

                  {order.orderStatus === "completed" && (
                    <div className="order-completed">
                      Order completed
                    </div>
                  )}

                  {order.orderStatus === "rejected" && (
                    <div className="order-rejected">
                      Order rejected
                    </div>
                  )}

                  {order.orderStatus === "cancelled" && (
                    <div className="order-rejected">
                      Order cancelled
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
