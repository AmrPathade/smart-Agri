
import { useEffect, useMemo, useState } from "react";
import {
    TrendingUp,
    ShoppingBag,
    IndianRupee,
    Package,
    RefreshCw,
    ChartColumnIncreasing,
} from "lucide-react";
import "./Analytics.css";

const API = "http://localhost:5000/api/orders";

const PAID_STATUSES = ["paid", "captured", "success", "completed"];



function getToken() {
    return sessionStorage.getItem("kc_token");
}

function isPaid(order) {
    return PAID_STATUSES.includes(
        String(order.paymentStatus || "").toLowerCase()
    );
}

function getAmount(order) {
    return Number(order.totalAmount || 0);
}

function getCrop(order) {
    return (
        order.cropName ||
        order.crop ||
        order.harvest?.crop ||
        order.listing?.crop ||
        order.produce?.name ||
        order.productName ||
        "Unknown Crop"
    );
}

function getDate(order) {
  const date = order.paidAt || order.createdAt || order.orderDate;
  return date ? new Date(date) : null;
}

function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(amount || 0);
}

export default function Analytics() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function fetchAnalytics() {
        setLoading(true);
        setError("");

        try {
            const token = getToken();

            const response = await fetch(API, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (!response.ok) {
                throw new Error("Unable to fetch analytics data.");
            }

            const data = await response.json();

            setOrders(
                Array.isArray(data)
                    ? data
                    : data.orders || data.data || []
            );
        } catch (err) {
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchAnalytics();
    }, []);

    const paidOrders = useMemo(
        () => orders.filter(isPaid),
        [orders]
    );

    const totalRevenue = useMemo(
        () =>
            paidOrders.reduce(
                (sum, order) => sum + getAmount(order),
                0
            ),
        [paidOrders]
    );

    const totalQuantity = useMemo(
        () =>
            paidOrders.reduce(
                (sum, order) => sum + Number(order.quantity || 0),
                0
            ),
        [paidOrders]
    );

    const cropStats = useMemo(() => {
        const map = {};

        paidOrders.forEach((order) => {
            const crop = getCrop(order);

            if (!map[crop]) {
                map[crop] = {
                    name: crop,
                    revenue: 0,
                    orders: 0,
                    quantity: 0,
                };
            }

            map[crop].revenue += getAmount(order);
            map[crop].orders += 1;
            map[crop].quantity += Number(order.quantity || 0);
        });

        return Object.values(map).sort(
            (a, b) => b.revenue - a.revenue
        );
    }, [paidOrders]);

    const bestCrop = cropStats[0];

    const monthlyStats = useMemo(() => {
        const months = [];

        for (let i = 5; i >= 0; i--) {
            const date = new Date();
            date.setDate(1);
            date.setMonth(date.getMonth() - i);

            months.push({
                key: `${date.getFullYear()}-${date.getMonth()}`,
                label: date.toLocaleString("en-IN", {
                    month: "short",
                }),
                revenue: 0,
                orders: 0,
            });
        }

        paidOrders.forEach((order) => {
            const date = getDate(order);

            if (!date || isNaN(date.getTime())) return;

            const key = `${date.getFullYear()}-${date.getMonth()}`;

            const month = months.find((item) => item.key === key);

            if (month) {
                month.revenue += getAmount(order);
                month.orders += 1;
            }
        });

        return months;
    }, [paidOrders]);

    const maxRevenue = Math.max(
        ...monthlyStats.map((month) => month.revenue),
        1
    );

    const recentOrders = useMemo(
        () =>
            [...paidOrders]
                .sort((a, b) => {
                    const dateA = getDate(a)?.getTime() || 0;
                    const dateB = getDate(b)?.getTime() || 0;
                    return dateB - dateA;
                })
                .slice(0, 5),
        [paidOrders]
    );

    if (loading) {
        return (
            <div className="analytics-loading">
                <RefreshCw size={22} className="analytics-spin" />
                <p>Loading analytics...</p>
            </div>
        );
    }

    return (
        <div className="analytics-page">
            <div className="analytics-header">
                <div>
                    <span className="analytics-eyebrow">
                        FARM PERFORMANCE
                    </span>
                    <h1>Analytics</h1>
                    <p>
                        Track your sales, revenue and crop performance.
                    </p>
                </div>

                <button
                    className="analytics-refresh"
                    onClick={fetchAnalytics}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="analytics-error">
                    {error}
                </div>
            )}

            <div className="analytics-stat-grid">
                <div className="analytics-stat-card">
                    <div className="analytics-stat-top">
                        <span>Total Revenue</span>
                        <div className="analytics-icon revenue-icon">
                            <IndianRupee size={20} />
                        </div>
                    </div>
                    <h2>{formatCurrency(totalRevenue)}</h2>
                    <span className="analytics-stat-caption">
                        From successful payments
                    </span>
                </div>

                <div className="analytics-stat-card">
                    <div className="analytics-stat-top">
                        <span>Paid Orders</span>
                        <div className="analytics-icon order-icon">
                            <ShoppingBag size={20} />
                        </div>
                    </div>
                    <h2>{paidOrders.length}</h2>
                    <span className="analytics-stat-caption">
                        Successfully paid orders
                    </span>
                </div>

                <div className="analytics-stat-card">
                    <div className="analytics-stat-top">
                        <span>Quantity Sold</span>
                        <div className="analytics-icon quantity-icon">
                            <Package size={20} />
                        </div>
                    </div>
                    <h2>{totalQuantity.toLocaleString("en-IN")}</h2>
                    <span className="analytics-stat-caption">
                        Across all recorded orders
                    </span>
                </div>

                <div className="analytics-stat-card">
                    <div className="analytics-stat-top">
                        <span>Top Crop</span>
                        <div className="analytics-icon topcrop-icon">
                            <TrendingUp size={20} />
                        </div>
                    </div>
                    <h2 className="analytics-topcrop-name">
                        {bestCrop?.name || "—"}
                    </h2>
                    <span className="analytics-stat-caption">
                        {bestCrop
                            ? `${formatCurrency(bestCrop.revenue)} revenue`
                            : "No sales recorded"}
                    </span>
                </div>
            </div>

            <div className="analytics-main-grid">
                <section className="analytics-panel analytics-chart-panel">
                    <div className="analytics-panel-header">
                        <div>
                            <h3>Revenue Overview</h3>
                            <p>Paid revenue over the last 6 months</p>
                        </div>
                        <div className="analytics-chart-legend">
                            <span />
                            Revenue
                        </div>
                    </div>

                    <div className="analytics-chart">
                        <div className="analytics-y-axis">
                            {[100, 75, 50, 25, 0].map((value) => (
                                <span key={value}>
                                    {formatCurrency(
                                        (maxRevenue * value) / 100
                                    )}
                                </span>
                            ))}
                        </div>

                        <div className="analytics-chart-body">
                            <div className="analytics-grid-lines">
                                {[0, 1, 2, 3, 4].map((line) => (
                                    <span key={line} />
                                ))}
                            </div>

                            <div className="analytics-bars">
                                {monthlyStats.map((month) => (
                                    <div
                                        className="analytics-bar-column"
                                        key={month.key}
                                    >
                                        <div className="analytics-bar-wrapper">
                                            <div
                                                className={`analytics-bar ${month.revenue > 0
                                                        ? "analytics-bar-active"
                                                        : ""
                                                    }`}
                                                style={{
                                                    height: `${(month.revenue / maxRevenue) * 100
                                                        }%`,
                                                }}
                                                title={formatCurrency(month.revenue)}
                                            />
                                        </div>
                                        <span className="analytics-month-label">
                                            {month.label}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                <section className="analytics-panel">
                    <div className="analytics-panel-header">
                        <div>
                            <h3>Crop Performance</h3>
                            <p>Revenue by crop</p>
                        </div>
                    </div>

                    {cropStats.length === 0 ? (
                        <div className="analytics-empty">
                            No paid crop sales yet.
                        </div>
                    ) : (
                        <div className="analytics-crop-list">
                            {cropStats.slice(0, 5).map((crop) => {
                                const percentage =
                                    totalRevenue > 0
                                        ? (crop.revenue / totalRevenue) * 100
                                        : 0;

                                return (
                                    <div
                                        className="analytics-crop-item"
                                        key={crop.name}
                                    >
                                        <div className="analytics-crop-info">
                                            <div>
                                                <strong>{crop.name}</strong>
                                                <span>
                                                    {crop.orders}{" "}
                                                    {crop.orders === 1
                                                        ? "order"
                                                        : "orders"}
                                                </span>
                                            </div>
                                            <strong>
                                                {formatCurrency(crop.revenue)}
                                            </strong>
                                        </div>

                                        <div className="analytics-progress">
                                            <div
                                                style={{
                                                    width: `${percentage}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>

            <section className="analytics-panel analytics-monthly-panel">
                <div className="analytics-panel-header">
                    <div>
                        <h3>Monthly Order Activity</h3>
                        <p>Paid orders received each month</p>
                    </div>
                    <ChartColumnIncreasing size={20} />
                </div>

                <div className="analytics-month-grid">
                    {monthlyStats.map((month) => (
                        <div
                            className="analytics-month-card"
                            key={month.key}
                        >
                            <span>{month.label}</span>
                            <strong>{month.orders}</strong>
                            <small>
                                {month.orders === 1 ? "order" : "orders"}
                            </small>
                        </div>
                    ))}
                </div>
            </section>

            <section className="analytics-panel analytics-recent-panel">
                <div className="analytics-panel-header">
                    <div>
                        <h3>Recent Paid Orders</h3>
                        <p>Your latest successful transactions</p>
                    </div>
                </div>

                {recentOrders.length === 0 ? (
                    <div className="analytics-empty">
                        No successful orders found.
                    </div>
                ) : (
                    <div className="analytics-table-wrapper">
                        <table className="analytics-table">
                            <thead>
                                <tr>
                                    <th>Crop</th>
                                    <th>Quantity</th>
                                    <th>Amount</th>
                                    <th>Date</th>
                                    <th>Payment</th>
                                </tr>
                            </thead>

                            <tbody>
                                {recentOrders.map((order, index) => {
                                    const date = getDate(order);

                                    return (
                                        <tr key={order._id || index}>
                                            <td>
                                                <strong>{getCrop(order)}</strong>
                                            </td>
                                            <td>
                                                {order.quantity ?? "—"}
                                                {order.unit
                                                    ? ` ${order.unit}`
                                                    : ""}
                                            </td>
                                            <td>
                                                <strong>
                                                    {formatCurrency(getAmount(order))}
                                                </strong>
                                            </td>
                                            <td>
                                                {date && !isNaN(date.getTime())
                                                    ? date.toLocaleDateString("en-IN")
                                                    : "—"}
                                            </td>
                                            <td>
                                                <span className="analytics-paid-badge">
                                                    Paid
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}
