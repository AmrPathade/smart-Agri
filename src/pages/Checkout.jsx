import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
    ArrowLeft,
    MapPin,
    ShoppingBag,
    Package,
} from "lucide-react";
import "./Checkout.css";

const CART_KEY = "buyer_cart";

function readCart() {
    try {
        return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    } catch {
        return [];
    }
}


function loadRazorpay() {
    return new Promise((resolve) => {
        if (window.Razorpay) {
            resolve(true);
            return;
        }

        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });
}

export default function Checkout() {
    const [cart, setCart] = useState(readCart);
    const [user, setUser] = useState(null);

    const [form, setForm] = useState({
        fullName: "",
        phone: "",
        address: "",
        city: "",
        state: "",
        pincode: "",
        notes: "",
    });

    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState("");

    useEffect(() => {
        try {
            const savedUser = JSON.parse(
                sessionStorage.getItem("kc_user") || "{}"
            );

            setUser(savedUser);

            setForm((previous) => ({
                ...previous,
                fullName: savedUser.name || "",
            }));
        } catch {
            setUser(null);
        }
    }, []);




    const subtotal = cart.reduce(
        (total, item) =>
            total +
            Number(item.pricePerUnit || 0) *
            Number(item.quantity || 0),
        0
    );

    const formatPrice = (price) =>
        new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        }).format(price || 0);

    function handleChange(e) {
        const { name, value } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    }





    async function handleSubmit(e) {
        e.preventDefault();

        setError("");
        setSuccess("");
        setSubmitting(true);

        try {
            const token = sessionStorage.getItem("kc_token");

            const cart = JSON.parse(
                localStorage.getItem("buyer_cart") || "[]"
            );

            if (!cart.length) {
                throw new Error("Your cart is empty.");
            }

            const scriptLoaded = await loadRazorpay();

            if (!scriptLoaded) {
                throw new Error("Unable to load Razorpay Checkout.");
            }

            // Step 1: Create KrishiConnect orders
            const orderResponse = await fetch(
                "http://localhost:5000/api/buyer-orders",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        items: cart.map((item) => ({
                            listingId: item.listingId,
                            quantity: Number(item.quantity),
                        })),

                        deliveryDetails: {
                            fullName: form.fullName,
                            phone: form.phone,
                            address: form.address,
                            city: form.city,
                            state: form.state,
                            pincode: form.pincode,
                        },

                        notes: form.notes || "",
                    }),
                }
            );

            const orderData = await orderResponse.json();

            if (!orderResponse.ok) {
                throw new Error(
                    orderData.message || "Unable to create orders."
                );
            }

            // Step 2: Pay each created order
            for (const order of orderData.orders) {
                const paymentResponse = await fetch(
                    "http://localhost:5000/api/payments/create",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${token}`,
                        },
                        body: JSON.stringify({
                            orderId: order._id,
                        }),
                    }
                );

                const paymentData = await paymentResponse.json();

                if (!paymentResponse.ok) {
                    throw new Error(
                        paymentData.message || "Unable to create payment."
                    );
                }

                const paymentResult = await new Promise(
                    (resolve, reject) => {
                        const options = {
                            key: paymentData.key,
                            amount: paymentData.razorpayOrder.amount,
                            currency: paymentData.razorpayOrder.currency,
                            name: "KrishiConnect",
                            description: `Payment for ${order.cropName}`,
                            order_id: paymentData.razorpayOrder.id,

                            prefill: {
                                name: form.fullName,
                                contact: form.phone,
                            },

                            theme: {
                                color: "#15803d",
                            },

                            handler: async function (response) {
                                try {
                                    const verifyResponse = await fetch(
                                        "http://localhost:5000/api/payments/verify",
                                        {
                                            method: "POST",
                                            headers: {
                                                "Content-Type": "application/json",
                                                Authorization: `Bearer ${token}`,
                                            },
                                            body: JSON.stringify({
                                                internalOrderId:
                                                    paymentData.internalOrderId,

                                                razorpay_order_id:
                                                    response.razorpay_order_id,

                                                razorpay_payment_id:
                                                    response.razorpay_payment_id,

                                                razorpay_signature:
                                                    response.razorpay_signature,
                                            }),
                                        }
                                    );

                                    const verifyData =
                                        await verifyResponse.json();

                                    if (!verifyResponse.ok) {
                                        reject(
                                            new Error(
                                                verifyData.message ||
                                                "Payment verification failed."
                                            )
                                        );
                                        return;
                                    }

                                    resolve(verifyData);
                                } catch (err) {
                                    reject(err);
                                }
                            },

                            modal: {
                                ondismiss: function () {
                                    reject(
                                        new Error("Payment popup was closed.")
                                    );
                                },
                            },
                        };

                        const razorpay = new window.Razorpay(options);

                        razorpay.on("payment.failed", function (response) {
                            reject(
                                new Error(
                                    response.error.description ||
                                    "Payment failed."
                                )
                            );
                        });

                        razorpay.open();
                    }
                );

                if (!paymentResult.success) {
                    throw new Error("Payment verification failed.");
                }
            }

            // Step 3: Clear cart only after all payments succeed
            localStorage.removeItem("buyer_cart");

            setSuccess("All orders paid successfully!");

        } catch (err) {
            setError(err.message || "Something went wrong.");
        } finally {
            setSubmitting(false);
        }
    }

    if (!cart.length) {
        return (
            <main className="checkout-page">
                <div className="checkout-empty">
                    <ShoppingBag size={42} />
                    <h2>Your cart is empty</h2>
                    <p>Add produce from Marketplace before checkout.</p>

                    <Link to="/buyer/marketplace">
                        Explore Marketplace
                    </Link>
                </div>
            </main>
        );
    }

    return (
        <main className="checkout-page">
            <header className="checkout-header">
                <Link
                    to="/buyer/dashboard"
                    className="checkout-brand"
                >
                    <Package size={23} />
                    KrishiConnect
                </Link>

                <span>Secure Checkout</span>
            </header>

            <div className="checkout-container">
                <div className="checkout-title">
                    <Link to="/buyer/cart" className="checkout-back">
                        <ArrowLeft size={17} />
                        Back to Cart
                    </Link>

                    <h1>Checkout</h1>
                    <p>Complete your delivery details to continue.</p>
                </div>

                <form
                    className="checkout-layout"
                    onSubmit={handleSubmit}
                >
                    <div className="checkout-form-panel">
                        <section className="checkout-section">
                            <div className="checkout-section-heading">
                                <span className="checkout-section-icon">
                                    <MapPin size={20} />
                                </span>

                                <div>
                                    <h2>Delivery details</h2>
                                    <p>Where should your produce be delivered?</p>
                                </div>
                            </div>

                            <div className="checkout-fields">
                                <label>
                                    Full name *
                                    <input
                                        name="fullName"
                                        value={form.fullName}
                                        onChange={handleChange}
                                        placeholder="Enter your full name"
                                        required
                                    />
                                </label>

                                <label>
                                    Mobile number *
                                    <input
                                        name="phone"
                                        inputMode="numeric"
                                        maxLength={10}
                                        value={form.phone}
                                        onChange={handleChange}
                                        placeholder="10-digit mobile number"
                                        required
                                    />
                                </label>

                                <label className="checkout-full">
                                    Delivery address *
                                    <textarea
                                        name="address"
                                        value={form.address}
                                        onChange={handleChange}
                                        placeholder="House number, street, area..."
                                        rows={3}
                                        required
                                    />
                                </label>

                                <label>
                                    City *
                                    <input
                                        name="city"
                                        value={form.city}
                                        onChange={handleChange}
                                        placeholder="City"
                                        required
                                    />
                                </label>

                                <label>
                                    State *
                                    <input
                                        name="state"
                                        value={form.state}
                                        onChange={handleChange}
                                        placeholder="State"
                                        required
                                    />
                                </label>

                                <label>
                                    PIN code *
                                    <input
                                        name="pincode"
                                        inputMode="numeric"
                                        maxLength={6}
                                        value={form.pincode}
                                        onChange={handleChange}
                                        placeholder="6-digit PIN code"
                                        required
                                    />
                                </label>

                                <label className="checkout-full">
                                    Delivery instructions
                                    <textarea
                                        name="notes"
                                        value={form.notes}
                                        onChange={handleChange}
                                        placeholder="Optional instructions for delivery"
                                        rows={2}
                                    />
                                </label>
                            </div>
                        </section>
                    </div>

                    <aside className="checkout-summary">
                        <h2>Order summary</h2>

                        <div className="checkout-products">
                            {cart.map((item) => (
                                <div
                                    className="checkout-product"
                                    key={item.listingId}
                                >
                                    <div className="checkout-product-image">
                                        {item.image ? (
                                            <img
                                                src={item.image}
                                                alt={item.cropName}
                                            />
                                        ) : (
                                            <Package size={22} />
                                        )}
                                    </div>

                                    <div className="checkout-product-info">
                                        <strong>{item.cropName}</strong>

                                        <small>
                                            {item.quantity} {item.quantityUnit}
                                        </small>

                                        <small>
                                            Farmer: {item.farmerName || "Farmer"}
                                        </small>
                                    </div>

                                    <strong className="checkout-product-price">
                                        {formatPrice(
                                            item.pricePerUnit * item.quantity
                                        )}
                                    </strong>
                                </div>
                            ))}
                        </div>

                        <div className="checkout-total-row">
                            <span>Subtotal</span>
                            <strong>{formatPrice(subtotal)}</strong>
                        </div>

                        <div className="checkout-total-row">
                            <span>Delivery charges</span>
                            <span>Calculated later</span>
                        </div>

                        <div className="checkout-grand-total">
                            <span>Total</span>
                            <strong>{formatPrice(subtotal)}</strong>
                        </div>

                        {error && (
                            <div className="checkout-message checkout-error">
                                {error}
                            </div>
                        )}

                        {success && (
                            <div className="checkout-message checkout-success">
                                {success}
                            </div>
                        )}




                        {/* <button
                            className="checkout-place-order"
                            type="submit"
                            disabled={submitting || !!success}
                        >
                            {submitting
                                ? "Creating Orders..."
                                : success
                                    ? "Orders Created"
                                    : "Place Order"}
                        </button> */}


                        <button type="submit" disabled={submitting}>
                            {submitting ? "Processing Payment..." : "Pay Now"}
                        </button>

                        <p className="checkout-disclaimer">
                            Final price, stock and delivery charges
                            will be verified before payment.
                        </p>
                    </aside>
                </form>
            </div>
        </main>
    );
}