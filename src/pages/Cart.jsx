import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShoppingCart,
  Minus,
  Plus,
  Trash2,
  ArrowLeft,
  ArrowRight,
  ShoppingBag,
} from "lucide-react";
import "./Cart.css";

const CART_KEY = "buyer_cart";

function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
}

export default function Cart() {
  const navigate = useNavigate();
  const [cart, setCart] = useState(getCart);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  function updateQuantity(listingId, change) {
    setCart((previous) =>
      previous.map((item) => {
        if (item.listingId !== listingId) return item;

        const nextQuantity = item.quantity + change;

        if (nextQuantity < 1) return item;

        if (nextQuantity > item.availableQuantity) {
          return item;
        }

        return {
          ...item,
          quantity: nextQuantity,
        };
      })
    );
  }

  function removeItem(listingId) {
    setCart((previous) =>
      previous.filter(
        (item) => item.listingId !== listingId
      )
    );
  }

  const subtotal = cart.reduce(
    (total, item) =>
      total + item.pricePerUnit * item.quantity,
    0
  );

  const formatPrice = (price) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(price || 0);

  return (
    <main className="buyer-cart-page">
      <header className="buyer-cart-header">
        <Link to="/buyer/dashboard" className="cart-brand">
          <ShoppingBag size={24} />
          KrishiConnect
        </Link>

        <span className="cart-header-label">
          Shopping Cart
        </span>
      </header>

      <section className="buyer-cart-container">
        <div className="cart-heading">
          <div>
            <span className="cart-kicker">
              BUYER WORKSPACE
            </span>
            <h1>Your Cart</h1>
            <p>
              Review your selected produce before checkout.
            </p>
          </div>

          <span className="cart-item-count">
            {cart.length} {cart.length === 1 ? "item" : "items"}
          </span>
        </div>

        {cart.length === 0 ? (
          <div className="cart-empty">
            <div className="cart-empty-icon">
              <ShoppingCart size={36} />
            </div>

            <h2>Your cart is empty</h2>

            <p>
              Explore fresh produce from farmers and add
              products to your cart.
            </p>

            <Link
              to="/buyer/marketplace"
              className="cart-shop-btn"
            >
              Explore Marketplace
              <ArrowRight size={18} />
            </Link>
          </div>
        ) : (
          <>
            <div className="cart-layout">
              <div className="cart-items-panel">
                <div className="cart-items-title">
                  <h2>Selected produce</h2>
                  <span>{cart.length} products</span>
                </div>

                {cart.map((item) => (
                  <article
                    className="cart-item"
                    key={item.listingId}
                  >
                    <div className="cart-product-image">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.cropName}
                        />
                      ) : (
                        <ShoppingBag size={28} />
                      )}
                    </div>

                    <div className="cart-product-info">
                      <h3>{item.cropName}</h3>

                      <p>
                        Farmer: {item.farmerName || "Farmer"}
                      </p>

                      <span className="cart-unit-price">
                        {formatPrice(item.pricePerUnit)}
                        {" / "}
                        {item.quantityUnit}
                      </span>

                      <div className="cart-quantity-control">
                        <button
                          onClick={() =>
                            updateQuantity(item.listingId, -1)
                          }
                          disabled={item.quantity <= 1}
                          aria-label="Decrease quantity"
                        >
                          <Minus size={16} />
                        </button>

                        <span>{item.quantity}</span>

                        <button
                          onClick={() =>
                            updateQuantity(item.listingId, 1)
                          }
                          disabled={
                            item.quantity >=
                            item.availableQuantity
                          }
                          aria-label="Increase quantity"
                        >
                          <Plus size={16} />
                        </button>
                      </div>

                      <small className="cart-stock-info">
                        Available: {item.availableQuantity}{" "}
                        {item.quantityUnit}
                      </small>
                    </div>

                    <div className="cart-item-right">
                      <strong>
                        {formatPrice(
                          item.pricePerUnit * item.quantity
                        )}
                      </strong>

                      <button
                        className="cart-remove-btn"
                        onClick={() =>
                          removeItem(item.listingId)
                        }
                        aria-label="Remove product"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </article>
                ))}

                <Link
                  to="/buyer/marketplace"
                  className="cart-back-link"
                >
                  <ArrowLeft size={17} />
                  Continue shopping
                </Link>
              </div>

              <aside className="cart-summary">
                <h2>Order summary</h2>

                <div className="cart-summary-row">
                  <span>Products</span>
                  <span>{cart.length}</span>
                </div>

                <div className="cart-summary-row">
                  <span>Subtotal</span>
                  <strong>{formatPrice(subtotal)}</strong>
                </div>

                <div className="cart-summary-row">
                  <span>Delivery</span>
                  <span>Calculated later</span>
                </div>

                <div className="cart-summary-total">
                  <span>Total</span>
                  <strong>{formatPrice(subtotal)}</strong>
                </div>

                <button
                  className="cart-checkout-btn"
                  onClick={() =>
                    navigate("/buyer/checkout")
                  }
                >
                  Proceed to Checkout
                  <ArrowRight size={18} />
                </button>

                <p className="cart-summary-note">
                  Delivery charges, final availability
                  and payment will be confirmed at checkout.
                </p>
              </aside>
            </div>
          </>
        )}
      </section>
    </main>
  );
}