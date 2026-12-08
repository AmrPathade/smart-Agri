import { useEffect, useState } from "react";
import {
  Heart,
  Trash2,
  RefreshCw,
  ShoppingBag,
  ArrowRight,
  Sprout,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import "./Wishlist.css";

const API = "http://localhost:5000/api/wishlist";

function money(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });
}

export default function Wishlist() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState("");
  const navigate = useNavigate();

  const token = sessionStorage.getItem("kc_token");

  async function fetchWishlist() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(API, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Wishlist fetch failed");
      }

      setItems(result.wishlist || []);
    } catch (err) {
      setError(err.message || "Unable to load wishlist");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchWishlist();
  }, []);

  async function removeItem(listingId) {
    setRemoving(listingId);

    try {
      const response = await fetch(`${API}/${listingId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Remove failed");
      }

      setItems((prev) =>
        prev.filter(
          (item) => item.listing?._id !== listingId
        )
      );
    } catch (err) {
      alert(err.message || "Unable to remove item");
    } finally {
      setRemoving("");
    }
  }

  function getListing(item) {
    return item.listing || {};
  }

  function getCropName(listing) {
    return (
      listing.cropName ||
      listing.crop?.name ||
      listing.crop?.cropName ||
      listing.harvest?.cropName ||
      "Crop"
    );
  }

  function getPrice(listing) {
    return (
      listing.pricePerUnit ??
      listing.price ??
      listing.expectedPrice ??
      listing.harvest?.pricePerUnit ??
      0
    );
  }

  function getQuantity(listing) {
    return (
      listing.quantityAvailable ??
      listing.availableQuantity ??
      listing.quantity ??
      listing.harvest?.quantity ??
      0
    );
  }

  function getUnit(listing) {
    return (
      listing.quantityUnit ||
      listing.unit ||
      listing.harvest?.quantityUnit ||
      "kg"
    );
  }

  function getFarmer(listing) {
    return listing.farmer?.name || "Farmer";
  }

  function getImage(listing) {
    return (
      listing.image ||
      listing.imageUrl ||
      listing.cropImage ||
      listing.harvest?.image ||
      ""
    );
  }

  function isAvailable(listing) {
    if (listing.isAvailable === false) return false;
    if (listing.status && listing.status !== "active") return false;

    return true;
  }

  return (
    <div className="wishlist-page">
      <header className="wishlist-header">
        <div>
          <span className="wishlist-eyebrow">
            BUYER COLLECTION
          </span>
          <h1>My Wishlist</h1>
          <p>Keep your favourite produce saved for later.</p>
        </div>

        <button
          className="wishlist-refresh"
          onClick={fetchWishlist}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </header>

      <div className="wishlist-overview">
        <div className="wishlist-overview-icon">
          <Heart size={25} />
        </div>

        <div>
          <span>Saved Produce</span>
          <h3>{items.length} Items</h3>
        </div>
      </div>

      {loading ? (
        <div className="wishlist-state">
          <RefreshCw size={28} />
          <p>Loading wishlist...</p>
        </div>
      ) : error ? (
        <div className="wishlist-state error">
          <p>{error}</p>
          <button onClick={fetchWishlist}>Try Again</button>
        </div>
      ) : items.length === 0 ? (
        <div className="wishlist-empty">
          <div className="wishlist-empty-icon">
            <Heart size={38} />
          </div>

          <h3>Your Wishlist is Empty</h3>
          <p>
            Save produce from the marketplace to find it here later.
          </p>

          <button
            onClick={() => navigate("/buyer/marketplace")}
          >
            Explore Marketplace
            <ArrowRight size={18} />
          </button>
        </div>
      ) : (
        <div className="wishlist-grid">
          {items.map((item) => {
            const listing = getListing(item);
            const listingId = listing._id;
            const available = isAvailable(listing);
            const image = getImage(listing);

            return (
              <article
                className="wishlist-card"
                key={item._id}
              >
                <div className="wishlist-card-image">
                  {image ? (
                    <img src={image} alt={getCropName(listing)} />
                  ) : (
                    <div className="wishlist-no-image">
                      <Sprout size={45} />
                    </div>
                  )}

                  <span
                    className={`wishlist-availability ${
                      available ? "available" : "unavailable"
                    }`}
                  >
                    {available ? "Available" : "Unavailable"}
                  </span>

                  <button
                    className="wishlist-delete"
                    title="Remove from wishlist"
                    onClick={() => removeItem(listingId)}
                    disabled={removing === listingId}
                  >
                    {removing === listingId ? (
                      <RefreshCw size={17} />
                    ) : (
                      <Trash2 size={17} />
                    )}
                  </button>
                </div>

                <div className="wishlist-card-body">
                  <h3>{getCropName(listing)}</h3>

                  <p className="wishlist-farmer">
                    {getFarmer(listing)}
                  </p>

                  <div className="wishlist-price-row">
                    <strong>
                      {money(getPrice(listing))}
                    </strong>
                    <span>/ {getUnit(listing)}</span>
                  </div>

                  <div className="wishlist-quantity">
                    <span>Available quantity</span>
                    <strong>
                      {getQuantity(listing)} {getUnit(listing)}
                    </strong>
                  </div>

                  <button
                    className="wishlist-buy-btn"
                    disabled={!available}
                    onClick={() =>
                      navigate("/buyer/marketplace")
                    }
                  >
                    <ShoppingBag size={17} />
                    {available ? "View in Marketplace" : "Unavailable"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}