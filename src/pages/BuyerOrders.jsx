import { useEffect, useState } from "react";
import {
  Package,
  RefreshCw,
  ShoppingBag,
  MapPin,
  CalendarDays,
  IndianRupee,
} from "lucide-react";

import "./BuyerOrders.css";

const API = "http://localhost:5000/api/buyer-orders";

function getToken() {
  return sessionStorage.getItem("kc_token");
}

function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function titleCase(value = "") {
  return value.replaceAll("-", " ").replace(/\b\w/g, (letter) =>
    letter.toUpperCase()
  );
}

export default function BuyerOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchOrders() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(API, {
        headers: {
          Authorization: `Bearer ${getToken()}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to fetch orders."
        );
      }

      setOrders(result.orders || []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchOrders();
  }, []);

  const paidOrders = orders.filter(
    (order) => order.paymentStatus === "paid"
  );

  const totalSpent = paidOrders.reduce(
    (sum, order) => sum + Number(order.totalAmount || 0),
    0
  );

  return (
    <div className="buyer-orders-page">
      <div className="buyer-orders-header">
        <div>
          <span className="buyer-orders-kicker">
            BUYER WORKSPACE
          </span>

          <h1>My Orders</h1>

          <p>
            Track your purchases, payments and delivery status.
          </p>
        </div>

        <button
          className="buyer-orders-refresh"
          onClick={fetchOrders}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="buyer-orders-stats">
        <article>
          <ShoppingBag size={20} />
          <span>Total Orders</span>
          <strong>{orders.length}</strong>
        </article>

        <article>
          <IndianRupee size={20} />
          <span>Total Paid</span>
          <strong>{formatCurrency(totalSpent)}</strong>
        </article>

        <article>
          <Package size={20} />
          <span>Paid Orders</span>
          <strong>{paidOrders.length}</strong>
        </article>
      </div>

      {error && (
        <div className="buyer-orders-error">
          {error}
        </div>
      )}

      {loading ? (
        <div className="buyer-orders-empty">
          <RefreshCw className="buyer-orders-spin" size={26} />
          <p>Loading your orders...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="buyer-orders-empty">
          <ShoppingBag size={40} />

          <h3>No orders yet</h3>

          <p>
            Your purchased produce will appear here.
          </p>
        </div>
      ) : (
        <div className="buyer-orders-list">
          {orders.map((order) => {
            const delivery = order.deliveryDetails || {};

            return (
              <article
                className="buyer-order-card"
                key={order._id}
              >
                <div className="buyer-order-top">
                  <div className="buyer-order-crop">
                    <div className="buyer-order-icon">
                      <Package size={22} />
                    </div>

                    <div>
                      <h3>
                        {order.cropName || "Crop"}
                      </h3>

                      <small>
                        Order ID: {order._id}
                      </small>
                    </div>
                  </div>

                  <span
                    className={`buyer-payment-badge ${
                      order.paymentStatus || "pending"
                    }`}
                  >
                    {titleCase(order.paymentStatus || "pending")}
                  </span>
                </div>

                <div className="buyer-order-details">
                  <div>
                    <span>Quantity</span>
                    <strong>
                      {order.quantity ?? "—"}{" "}
                      {order.quantityUnit || ""}
                    </strong>
                  </div>

                  <div>
                    <span>Price per unit</span>
                    <strong>
                      {formatCurrency(order.pricePerUnit)}
                    </strong>
                  </div>

                  <div>
                    <span>Total amount</span>
                    <strong className="buyer-order-amount">
                      {formatCurrency(order.totalAmount)}
                    </strong>
                  </div>

                  <div>
                    <span>Order date</span>
                    <strong>
                      {formatDate(order.createdAt)}
                    </strong>
                  </div>
                </div>

                <div className="buyer-order-status-section">
                  <span>Order status</span>

                  <strong
                    className={`buyer-order-status ${
                      order.orderStatus || "pending"
                    }`}
                  >
                    {titleCase(order.orderStatus || "pending")}
                  </strong>
                </div>

                <div className="buyer-order-delivery">
                  <MapPin size={18} />

                  <div>
                    <strong>Delivery address</strong>

                    <p>
                      {delivery.fullName || "Recipient"}{" "}
                      {delivery.phone
                        ? `(${delivery.phone})`
                        : ""}
                    </p>

                    <p>
                      {[
                        delivery.address,
                        delivery.city,
                        delivery.state,
                        delivery.pincode,
                      ]
                        .filter(Boolean)
                        .join(", ") || "Address not available"}
                    </p>
                  </div>
                </div>

                <div className="buyer-order-footer">
                  <span>
                    <CalendarDays size={15} />
                    Ordered {formatDate(order.createdAt)}
                  </span>

                  <span>
                    Payment: {titleCase(order.paymentMethod || "unknown")}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}