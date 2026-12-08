import { useEffect, useMemo, useState } from "react";
import {
  Wallet,
  CheckCircle2,
  Clock,
  Search,
  RefreshCw,
  CreditCard,
  ArrowDownLeft,
} from "lucide-react";
import "./BuyerPayments.css";

const API = "http://localhost:5000/api/buyer-orders";

const formatMoney = (amount) =>
  Number(amount || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export default function BuyerPayments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  async function fetchPayments() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(API, {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem("kc_token")}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to fetch payments");
      }

      // Payment-only records, not order details.
      setPayments(
        (result.orders || []).filter((item) =>
          ["paid", "pending", "failed", "refunded"].includes(
            String(item.paymentStatus || "").toLowerCase()
          )
        )
      );
    } catch (err) {
      setError(err.message || "Unable to load transactions");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchPayments();
  }, []);

  const paid = payments.filter(
    (p) => String(p.paymentStatus).toLowerCase() === "paid"
  );

  const pending = payments.filter(
    (p) => String(p.paymentStatus).toLowerCase() === "pending"
  );

  const failed = payments.filter(
    (p) => String(p.paymentStatus).toLowerCase() === "failed"
  );

  const totalSpent = paid.reduce(
    (total, p) => total + Number(p.totalAmount || 0),
    0
  );

  const filteredPayments = useMemo(() => {
    return payments.filter((payment) => {
      const status = String(payment.paymentStatus || "").toLowerCase();
      const paymentId = String(payment.paymentId || "").toLowerCase();
      const method = String(payment.paymentMethod || "").toLowerCase();

      const matchesSearch =
        paymentId.includes(search.toLowerCase()) ||
        method.includes(search.toLowerCase());

      const matchesFilter = filter === "all" || status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [payments, search, filter]);

  return (
    <div className="payment-dashboard">
      <header className="payment-header">
        <div>
          <span className="payment-overline">FINANCIAL OVERVIEW</span>
          <h1>Payments</h1>
          <p>Manage and review your payment transactions.</p>
        </div>

        <button
          className="payment-refresh"
          onClick={fetchPayments}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </header>

      {/* Summary */}

      <div className="payment-summary">
        <div className="payment-summary-card primary">
          <div className="payment-summary-top">
            <span>Total Spent</span>
            <div className="payment-summary-icon">
              <Wallet size={22} />
            </div>
          </div>

          <h2>{formatMoney(totalSpent)}</h2>
          <p>Successfully paid transactions</p>
        </div>

        <div className="payment-summary-card">
          <div className="payment-summary-top">
            <span>Successful</span>
            <div className="payment-summary-icon green">
              <CheckCircle2 size={22} />
            </div>
          </div>

          <h2>{paid.length}</h2>
          <p>Completed payments</p>
        </div>

        <div className="payment-summary-card">
          <div className="payment-summary-top">
            <span>Pending</span>
            <div className="payment-summary-icon orange">
              <Clock size={22} />
            </div>
          </div>

          <h2>{pending.length}</h2>
          <p>Awaiting confirmation</p>
        </div>

        <div className="payment-summary-card">
          <div className="payment-summary-top">
            <span>Failed</span>
            <div className="payment-summary-icon red">
              <CreditCard size={22} />
            </div>
          </div>

          <h2>{failed.length}</h2>
          <p>Failed transactions</p>
        </div>
      </div>

      {/* Transaction History */}

      <section className="payment-history-section">
        <div className="payment-history-heading">
          <div>
            <h2>Transaction History</h2>
            <p>All your payment transactions in one place.</p>
          </div>
        </div>

        <div className="payment-toolbar">
          <div className="payment-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search payment ID or method..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All Transactions</option>
            <option value="paid">Successful</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>

        {loading ? (
          <div className="payment-state">
            <RefreshCw size={28} />
            <p>Loading transactions...</p>
          </div>
        ) : error ? (
          <div className="payment-state error">
            <p>{error}</p>
            <button onClick={fetchPayments}>Try Again</button>
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="payment-state">
            <div className="payment-empty-icon">
              <CreditCard size={32} />
            </div>
            <h3>No Transactions Found</h3>
            <p>Your payment history will appear here.</p>
          </div>
        ) : (
          <div className="payment-table-wrapper">
            <table className="payment-table">
              <thead>
                <tr>
                  <th>Transaction</th>
                  <th>Payment Method</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredPayments.map((payment) => {
                  const status = String(
                    payment.paymentStatus || "pending"
                  ).toLowerCase();

                  return (
                    <tr key={payment._id}>
                      <td>
                        <div className="payment-transaction-cell">
                          <div className="payment-transaction-icon">
                            <ArrowDownLeft size={18} />
                          </div>

                          <div>
                            <strong>Transaction</strong>
                            <span>
                              {payment.paymentId || "Payment ID unavailable"}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="payment-method">
                          <CreditCard size={15} />
                          {String(
                            payment.paymentMethod || "N/A"
                          ).toUpperCase()}
                        </span>
                      </td>

                      <td className="payment-date">
                        {formatDate(
                          payment.paidAt || payment.createdAt
                        )}
                      </td>

                      <td className="payment-amount">
                        {formatMoney(payment.totalAmount)}
                      </td>

                      <td>
                        <span className={`payment-status-pill ${status}`}>
                          <span className="payment-status-dot" />
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="payment-history-bottom">
          Showing {filteredPayments.length} transactions
        </div>
      </section>
    </div>
  );
}