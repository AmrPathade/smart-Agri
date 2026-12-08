
import { useEffect, useState } from "react";
import "./SellProduce.css";

const API_URL = "http://localhost:5000/api";

export default function SellProduce() {
  const [harvests, setHarvests] = useState([]);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    harvestId: "",
    sellingQuantity: "",
    quantityUnit: "kg",
    pricePerUnit: "",
    description: "",
    image: "",
  });

  const token = sessionStorage.getItem("kc_token");

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      setMessage("");

      if (!token) {
        setMessage("Please login first.");
        return;
      }

      const [harvestResponse, listingResponse] = await Promise.all([
        fetch(`${API_URL}/harvests`, { headers }),
        fetch(`${API_URL}/produce`, { headers }),
      ]);

      const harvestData = await harvestResponse.json();
      const listingData = await listingResponse.json();

      if (!harvestResponse.ok) {
        throw new Error(harvestData.message || "Could not load harvests");
      }

      if (!listingResponse.ok) {
        throw new Error(listingData.message || "Could not load listings");
      }

      setHarvests(harvestData.harvests || []);
      setListings(listingData.listings || []);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  const selectedHarvest = harvests.find(
    (item) => item._id === form.harvestId
  );

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function selectHarvest(event) {
    const harvestId = event.target.value;

    const harvest = harvests.find(
      (item) => item._id === harvestId
    );

    setForm((previous) => ({
      ...previous,
      harvestId,
      quantityUnit: harvest?.quantityUnit || "kg",
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    if (!selectedHarvest) {
      setMessage("Please select a harvested crop.");
      return;
    }

    const quantity = Number(form.sellingQuantity);
    const price = Number(form.pricePerUnit);

    if (!Number.isFinite(quantity) || quantity <= 0) {
      setMessage("Enter a valid selling quantity.");
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      setMessage("Enter a valid price.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/produce`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          harvestId: form.harvestId,
          sellingQuantity: quantity,
          quantityUnit: form.quantityUnit,
          pricePerUnit: price,
          description: form.description,
          image: form.image,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to publish listing");
      }

      setMessage("Your produce has been listed successfully!");

      setForm({
        harvestId: "",
        sellingQuantity: "",
        quantityUnit: "kg",
        pricePerUnit: "",
        description: "",
        image: "",
      });

      await loadData();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function updateStatus(listingId, status) {
    try {
      const response = await fetch(
        `${API_URL}/produce/${listingId}/status`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update listing");
      }

      setMessage("Listing status updated.");
      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  }

  function getCropName(harvest) {
    return (
      harvest?.cropName ||
      harvest?.crop?.cropName ||
      harvest?.crop?.name ||
      "Crop"
    );
  }

  if (loading) {
    return <div className="sell-loading">Loading Sell Produce...</div>;
  }

  return (
    <div className="sell-page">
      <div className="sell-header">
        <div>
          <span className="sell-eyebrow">FARMER MARKETPLACE</span>
          <h1>Sell Your Produce</h1>
          <p>List your harvested crops and connect with buyers.</p>
        </div>
        <div className="sell-header-icon">🌾</div>
      </div>

      {message && (
        <div className="sell-message" role="status">
          {message}
        </div>
      )}

      <div className="sell-layout">
        <section className="sell-form-card">
          <h2>Create New Listing</h2>
          <p className="sell-subtitle">
            Add your harvested crop to the marketplace.
          </p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="harvestId">Select Harvested Crop</label>
            <select
              id="harvestId"
              name="harvestId"
              value={form.harvestId}
              onChange={selectHarvest}
              required
            >
              <option value="">Choose a crop</option>
              {harvests.map((harvest) => (
                <option key={harvest._id} value={harvest._id}>
                  {getCropName(harvest)} — {harvest.quantity}{" "}
                  {harvest.quantityUnit}
                </option>
              ))}
            </select>

            {selectedHarvest && (
              <div className="available-box">
                <span>Harvest quantity</span>
                <strong>
                  {selectedHarvest.quantity} {selectedHarvest.quantityUnit}
                </strong>
              </div>
            )}

            <label htmlFor="sellingQuantity">Selling Quantity</label>
            <input
              id="sellingQuantity"
              type="number"
              name="sellingQuantity"
              placeholder="Enter quantity"
              min="0.01"
              step="any"
              value={form.sellingQuantity}
              onChange={handleChange}
              required
            />

            <label htmlFor="quantityUnit">Quantity Unit</label>
            <select
              id="quantityUnit"
              name="quantityUnit"
              value={form.quantityUnit}
              disabled={!!selectedHarvest}
              onChange={handleChange}
            >
              <option value="kg">Kilogram (kg)</option>
              <option value="quintal">Quintal</option>
              <option value="ton">Ton</option>
            </select>

            <label htmlFor="pricePerUnit">
              Price per {form.quantityUnit}
            </label>
            <input
              id="pricePerUnit"
              type="number"
              name="pricePerUnit"
              placeholder="Enter price in ₹"
              min="0.01"
              step="any"
              value={form.pricePerUnit}
              onChange={handleChange}
              required
            />

            <label htmlFor="image">Image URL (Optional)</label>
            <input
              id="image"
              type="url"
              name="image"
              placeholder="Paste crop image URL"
              value={form.image}
              onChange={handleChange}
            />

            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              placeholder="Describe your crop quality and details..."
              rows="4"
              value={form.description}
              onChange={handleChange}
            />

            <button
              className="publish-btn"
              type="submit"
              disabled={submitting || !harvests.length}
            >
              {submitting ? "Publishing..." : "Publish Listing →"}
            </button>

            {!harvests.length && (
              <p className="sell-hint">
                No harvest records found. Add a harvest before selling.
              </p>
            )}
          </form>
        </section>

        <section className="sell-listings-section">
          <div className="listing-heading">
            <div>
              <h2>My Listings</h2>
              <p>Manage your marketplace products.</p>
            </div>
            <span className="listing-count">{listings.length}</span>
          </div>

          {listings.length === 0 ? (
            <div className="empty-listings">
              <span>🌱</span>
              <h3>No Listings Yet</h3>
              <p>Your published produce will appear here.</p>
            </div>
          ) : (
            <div className="listing-grid">
              {listings.map((listing) => (
                <article className="produce-card" key={listing._id}>
                  <div className="produce-image">
                    {listing.image ? (
                      <img src={listing.image} alt={listing.cropName} />
                    ) : (
                      <span>🌾</span>
                    )}
                  </div>

                  <div className="produce-card-content">
                    <div className="produce-card-top">
                      <h3>{listing.cropName}</h3>
                      <span className={`status ${listing.status}`}>
                        {listing.status}
                      </span>
                    </div>

                    <p className="produce-quantity">
                      {listing.sellingQuantity} {listing.quantityUnit}
                    </p>

                    <h3 className="produce-price">
                      ₹{listing.pricePerUnit}
                      <small> / {listing.quantityUnit}</small>
                    </h3>

                    <p className="produce-description">
                      {listing.description || "No description added."}
                    </p>

                    {listing.status !== "sold" && (
                      <button
                        className="status-btn"
                        onClick={() =>
                          updateStatus(
                            listing._id,
                            listing.status === "active"
                              ? "inactive"
                              : "active"
                          )
                        }
                      >
                        {listing.status === "active"
                          ? "Deactivate"
                          : "Activate"}
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
