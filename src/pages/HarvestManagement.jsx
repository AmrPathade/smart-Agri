
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Wheat,
  CalendarDays,
  Package,
  CheckCircle2,
  Clock,
  RefreshCw,
  X,
  MapPin,
  ClipboardList,
  Leaf,
} from "lucide-react";

import FarmerNavigation from "../components/FarmerNavigation.jsx";
import "./HarvestManagement.css";

const API_URL = "http://localhost:5000/api";

const initialForm = {
  cropId: "",
  harvestDate: new Date().toISOString().slice(0, 10),
  quantity: "",
  quantityUnit: "kg",
  quality: "ungraded",
  storageLocation: "",
  notes: "",
};

function getHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${sessionStorage.getItem("kc_token")}`,
  };
}

function formatDate(value) {
  if (!value) return "Not available";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function convertToKg(quantity, unit) {
  const value = Number(quantity);

  if (unit === "quintal") return value * 100;
  if (unit === "ton") return value * 1000;

  return value;
}

function formatQuantity(quantity) {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(quantity);
}

export default function HarvestManagement() {
  const [crops, setCrops] = useState([]);
  const [harvests, setHarvests] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [filter, setFilter] = useState("all");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const headers = getHeaders();

      const [cropResponse, harvestResponse] = await Promise.all([
        fetch(`${API_URL}/crops`, { headers }),
        fetch(`${API_URL}/harvests`, { headers }),
      ]);

      const [cropData, harvestData] = await Promise.all([
        cropResponse.json(),
        harvestResponse.json(),
      ]);

      if (!cropResponse.ok) {
        throw new Error(cropData.message || "Unable to load crops.");
      }

      if (!harvestResponse.ok) {
        throw new Error(
          harvestData.message || "Unable to load harvest records."
        );
      }

      setCrops(cropData.crops || []);
      setHarvests(harvestData.harvests || []);
    } catch (err) {
      setError(err.message || "Unable to load harvest information.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalHarvestKg = useMemo(() => {
    return harvests.reduce(
      (total, item) =>
        total + convertToKg(item.quantity, item.quantityUnit),
      0
    );
  }, [harvests]);

  const readyCrops = crops.filter(
    (crop) => crop.status === "growing"
  );

  const completedCrops = crops.filter(
    (crop) => crop.status === "harvested"
  );

  const filteredHarvests = harvests.filter((item) => {
    if (filter === "A" || filter === "B" || filter === "C") {
      return item.quality === filter;
    }

    if (filter === "ungraded") {
      return !item.quality || item.quality === "ungraded";
    }

    return true;
  });

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  }

  function openForm() {
    if (readyCrops.length === 0) {
      setError("Add a growing crop before recording a harvest.");
      return;
    }

    setForm({
      ...initialForm,
      cropId: readyCrops[0]._id,
    });

    setShowForm(true);
    setError("");
    setSuccess("");
  }

  function closeForm() {
    setShowForm(false);
    setForm(initialForm);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API_URL}/harvests`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          ...form,
          quantity: Number(form.quantity),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save harvest.");
      }

      setSuccess("Harvest record saved successfully!");
      closeForm();
      await loadData();
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  async function completeCrop(crop) {
    const confirmed = window.confirm(
      `Mark ${crop.cropType} as fully harvested?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/harvests/complete-crop/${crop._id}`,
        {
          method: "PATCH",
          headers: getHeaders(),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not complete crop.");
      }

      setSuccess(`${crop.cropType} marked as fully harvested.`);
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to update crop.");
    }
  }

  return (
    <main className="harvest-page">
      <FarmerNavigation />

      <div className="harvest-container">
        <header className="harvest-header">
          <div>
            <span className="harvest-eyebrow">
              FARMER WORKSPACE
            </span>

            <h1>Harvest Management</h1>

            <p>
              Record your harvest, monitor production and manage crop completion.
            </p>
          </div>

          <button
            className="harvest-primary-btn"
            onClick={openForm}
          >
            <Plus size={18} />
            Record harvest
          </button>
        </header>

        {error && (
          <div className="harvest-alert error">
            <span>{error}</span>
            <button onClick={() => setError("")}>
              <X size={16} />
            </button>
          </div>
        )}

        {success && (
          <div className="harvest-alert success">
            <CheckCircle2 size={17} />
            {success}
          </div>
        )}

        {/* STATISTICS */}

        <section className="harvest-stats">
          <article className="harvest-stat">
            <span className="harvest-stat-icon green">
              <Wheat size={21} />
            </span>
            <p>Total harvest records</p>
            <strong>{loading ? "—" : harvests.length}</strong>
            <small>Recorded harvest batches</small>
          </article>

          <article className="harvest-stat">
            <span className="harvest-stat-icon yellow">
              <Package size={21} />
            </span>
            <p>Total production</p>
            <strong>
              {loading ? "—" : formatQuantity(totalHarvestKg / 1000)}
            </strong>
            <small>Metric tonnes equivalent</small>
          </article>

          <article className="harvest-stat">
            <span className="harvest-stat-icon blue">
              <Clock size={21} />
            </span>
            <p>Growing crops</p>
            <strong>{loading ? "—" : readyCrops.length}</strong>
            <small>Eligible for harvest records</small>
          </article>

          <article className="harvest-stat">
            <span className="harvest-stat-icon purple">
              <CheckCircle2 size={21} />
            </span>
            <p>Completed crops</p>
            <strong>{loading ? "—" : completedCrops.length}</strong>
            <small>Fully harvested crops</small>
          </article>
        </section>

        {/* FORM */}

        {showForm && (
          <section className="harvest-form-card">
            <div className="harvest-form-heading">
              <div>
                <span className="harvest-eyebrow">
                  NEW HARVEST ENTRY
                </span>
                <h2>Record crop harvest</h2>
                <p>Enter the actual quantity collected from your farm.</p>
              </div>

              <button
                className="harvest-close-btn"
                onClick={closeForm}
                type="button"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="harvest-form-grid">
                <label>
                  Select crop *
                  <select
                    name="cropId"
                    value={form.cropId}
                    onChange={handleChange}
                    required
                  >
                    {readyCrops.map((crop) => (
                      <option key={crop._id} value={crop._id}>
                        {crop.cropType} ({crop.cropId})
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Harvest date *
                  <input
                    type="date"
                    name="harvestDate"
                    value={form.harvestDate}
                    onChange={handleChange}
                    required
                    max={new Date().toISOString().slice(0, 10)}
                  />
                </label>

                <label>
                  Harvest quantity *
                  <input
                    type="number"
                    name="quantity"
                    min="0.01"
                    step="0.01"
                    value={form.quantity}
                    onChange={handleChange}
                    placeholder="Enter quantity"
                    required
                  />
                </label>

                <label>
                  Quantity unit *
                  <select
                    name="quantityUnit"
                    value={form.quantityUnit}
                    onChange={handleChange}
                  >
                    <option value="kg">Kilogram (kg)</option>
                    <option value="quintal">Quintal</option>
                    <option value="ton">Metric tonne</option>
                  </select>
                </label>

                <label>
                  Crop quality
                  <select
                    name="quality"
                    value={form.quality}
                    onChange={handleChange}
                  >
                    <option value="ungraded">Not graded</option>
                    <option value="A">Grade A - Premium</option>
                    <option value="B">Grade B - Standard</option>
                    <option value="C">Grade C - Basic</option>
                  </select>
                </label>

                <label>
                  Storage location
                  <input
                    name="storageLocation"
                    value={form.storageLocation}
                    onChange={handleChange}
                    placeholder="e.g. Warehouse or storage room"
                    maxLength="150"
                  />
                </label>
              </div>

              <label className="harvest-notes-label">
                Additional notes
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="Add details about the harvest..."
                  maxLength="500"
                  rows="3"
                />
              </label>

              <div className="harvest-form-actions">
                <button
                  type="button"
                  className="harvest-secondary-btn"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="harvest-primary-btn"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save harvest record"}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* CROPS READY FOR HARVEST */}

        <section className="harvest-section">
          <div className="harvest-section-heading">
            <div>
              <span className="harvest-eyebrow">
                CROP OVERVIEW
              </span>
              <h2>Active crops</h2>
            </div>

            <button
              className="harvest-refresh-btn"
              onClick={loadData}
              disabled={loading}
            >
              <RefreshCw size={15} />
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="harvest-empty">
              Loading crop information...
            </div>
          ) : readyCrops.length === 0 ? (
            <div className="harvest-empty">
              <Leaf size={28} />
              <strong>No growing crops found</strong>
              <span>
                Add a crop or check your existing crop status.
              </span>
            </div>
          ) : (
            <div className="harvest-crop-grid">
              {readyCrops.map((crop) => {
                const cropHarvests = harvests.filter(
                  (item) => item.cropId === crop.cropId
                );

                const totalKg = cropHarvests.reduce(
                  (total, item) =>
                    total + convertToKg(item.quantity, item.quantityUnit),
                  0
                );

                return (
                  <article
                    className="harvest-crop-card"
                    key={crop._id}
                  >
                    <div className="harvest-crop-top">
                      <span className="harvest-crop-icon">
                        <Wheat size={23} />
                      </span>

                      <span className="harvest-growing-badge">
                        Growing
                      </span>
                    </div>

                    <h3>{crop.cropType}</h3>

                    <p className="harvest-crop-id">
                      {crop.cropId}
                    </p>

                    <div className="harvest-crop-details">
                      <span>
                        <CalendarDays size={14} />
                        Expected: {formatDate(crop.expectedHarvestDate)}
                      </span>

                      <span>
                        <MapPin size={14} />
                        {crop.farm?.farmName || "Farm"}
                      </span>
                    </div>

                    <div className="harvest-progress-info">
                      <span>Recorded production</span>
                      <strong>
                        {formatQuantity(totalKg / 1000)} tonnes
                      </strong>
                    </div>

                    <button
                      className="harvest-record-btn"
                      onClick={() => {
                        setForm({
                          ...initialForm,
                          cropId: crop._id,
                        });
                        setShowForm(true);
                      }}
                    >
                      <Plus size={15} />
                      Add harvest batch
                    </button>

                    <button
                      className="harvest-complete-btn"
                      onClick={() => completeCrop(crop)}
                      disabled={cropHarvests.length === 0}
                    >
                      <CheckCircle2 size={15} />
                      Mark fully harvested
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* HARVEST HISTORY */}

        <section className="harvest-section">
          <div className="harvest-section-heading">
            <div>
              <span className="harvest-eyebrow">
                PRODUCTION HISTORY
              </span>
              <h2>Harvest records</h2>
            </div>

            <ClipboardList size={23} color="#75917b" />
          </div>

          <div className="harvest-filters">
            {["all", "A", "B", "C", "ungraded"].map((item) => (
              <button
                key={item}
                className={filter === item ? "active" : ""}
                onClick={() => setFilter(item)}
              >
                {item === "all" ? "All records" : item === "ungraded" ? "Ungraded" : `Grade ${item}`}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="harvest-empty">
              Loading records...
            </div>
          ) : filteredHarvests.length === 0 ? (
            <div className="harvest-empty">
              <Package size={28} />
              <strong>No harvest records yet</strong>
              <span>
                Your saved harvest batches will appear here.
              </span>
            </div>
          ) : (
            <div className="harvest-table-wrapper">
              <table className="harvest-table">
                <thead>
                  <tr>
                    <th>Crop</th>
                    <th>Harvest date</th>
                    <th>Quantity</th>
                    <th>Quality</th>
                    <th>Storage</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredHarvests.map((item) => (
                    <tr key={item._id}>
                      <td>
                        <strong>
                          {item.crop?.cropType || "Crop"}
                        </strong>
                        <small>{item.cropId}</small>
                      </td>

                      <td>{formatDate(item.harvestDate)}</td>

                      <td className="harvest-quantity">
                        {formatQuantity(item.quantity)} {item.quantityUnit}
                      </td>

                      <td>
                        <span className={`quality-badge quality-${item.quality}`}>
                          {item.quality === "ungraded" ? "Ungraded" : `Grade ${item.quality}`}
                        </span>
                      </td>

                      <td>
                        {item.storageLocation || "Not specified"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="harvest-footer">
          <CalendarDays size={15} />
          Harvest quantities are recorded from farmer-entered data.
          Production totals are converted to kilograms for comparison.
        </footer>
      </div>
    </main>
  );
}
