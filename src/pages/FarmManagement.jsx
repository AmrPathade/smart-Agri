
import { useCallback, useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
// import FarmMap from "../components/FarmMap";
import FarmMap from "../components/FarmMap";
import FarmBoundaryPreview from "../components/FarmBoundaryPreview";
import {
  Sprout,
  Plus,
  Pencil,
  Trash2,
  X,
  MapPin,
  LandPlot,
} from "lucide-react";

const API_BASE_URL = "http://localhost:5000/api";

const initialForm = {
  farmName: "",
  village: "",
  district: "",
  state: "Maharashtra",
  area: "",
  areaUnit: "acre",
  soilType: "",
  irrigationType: "other",
  mainCrop: "",
  ownershipType: "owned",
  gpsLocation: null,
  boundary: null,
};

export default function FarmManagement() {
  const token = sessionStorage.getItem("kc_token");

  const [farms, setFarms] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingFarmId, setEditingFarmId] = useState(null);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");
  const [authExpired, setAuthExpired] = useState(false);

  const loadFarms = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/farms`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (response.status === 401) {
        sessionStorage.removeItem("kc_token");
        sessionStorage.removeItem("kc_user");
        setAuthExpired(true);
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not load farms.");
      }

      setFarms(result.farms || []);
    } catch (error) {
      setMessage(error.message || "Unable to load farms.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadFarms();
  }, [loadFarms]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }


  function handleLocationChange(location) {
    setForm((current) => ({
      ...current,
      gpsLocation: location,
    }));
  }

  function handleBoundaryChange({ boundary, areaM2 }) {
    setForm((current) => {
      let area = current.area;

      if (boundary && typeof areaM2 === "number") {
        const divisor =
          current.areaUnit === "acre" ? 4046.8564224 : 10000;

        area = (areaM2 / divisor).toFixed(3);
      }

      return {
        ...current,
        boundary,
        area,
      };
    });
  }

  function resetForm() {
    setForm(initialForm);
    setEditingFarmId(null);
    setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const isEditing = Boolean(editingFarmId);

      const endpoint = isEditing
        ? `${API_BASE_URL}/farms/${encodeURIComponent(editingFarmId)}`
        : `${API_BASE_URL}/farms`;

      const response = await fetch(endpoint, {
        method: isEditing ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...form,
          area: Number(form.area),
        }),
      });

      const result = await response.json();

      if (response.status === 401) {
        sessionStorage.removeItem("kc_token");
        sessionStorage.removeItem("kc_user");
        setAuthExpired(true);
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not save farm.");
      }

      setMessage(
        isEditing
          ? "Farm updated successfully!"
          : "Farm created successfully!"
      );
      setMessageType("success");

      setForm(initialForm);
      setEditingFarmId(null);

      await loadFarms();
    } catch (error) {
      setMessage(error.message || "Unable to save farm.");
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  }

  function startEditing(farm) {
    setEditingFarmId(farm.farmId);
    setForm({
      farmName: farm.farmName || "",
      village: farm.village || "",
      district: farm.district || "",
      state: farm.state || "",
      area: String(farm.area ?? ""),
      areaUnit: farm.areaUnit || "acre",
      soilType: farm.soilType || "",
      irrigationType: farm.irrigationType || "other",
      mainCrop: farm.mainCrop || "",
      ownershipType: farm.ownershipType || "owned",

    });

    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteFarm(farm) {
    const confirmed = window.confirm(
      `Delete "${farm.farmName}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/farms/${encodeURIComponent(farm.farmId)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (response.status === 401) {
        sessionStorage.removeItem("kc_token");
        sessionStorage.removeItem("kc_user");
        setAuthExpired(true);
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not delete farm.");
      }

      if (editingFarmId === farm.farmId) {
        resetForm();
      }

      setMessage("Farm deleted successfully.");
      setMessageType("success");

      await loadFarms();
    } catch (error) {
      setMessage(error.message || "Unable to delete farm.");
      setMessageType("error");
    }
  }

  if (!token || authExpired) {
    return <Navigate to="/farmer/login" replace />;
  }

  return (
    <main className="farm-page">
      <header className="farm-header">
        <Link to="/farmer/dashboard" className="farm-brand">
          <Sprout size={28} />
          KrishiConnect
        </Link>

        <Link to="/farmer/dashboard" className="farm-back">
          Back to Dashboard
        </Link>
      </header>

      <section className="farm-container">
        <div className="farm-heading">
          <span className="eyebrow">FARMER WORKSPACE</span>
          <h1>Farm Management</h1>
          <p>Create and manage your farms from one place.</p>
        </div>

        <div className="farm-summary">
          <div className="farm-summary-icon">
            <LandPlot size={25} />
          </div>
          <div>
            <span>Total registered farms</span>
            <strong>{farms.length}</strong>
          </div>
        </div>

        <section className="farm-form-card">
          <div className="farm-section-heading">
            <div>
              <h2>
                {editingFarmId ? "Edit Farm" : "Add New Farm"}
              </h2>
              <p>
                Enter your farm information below.
              </p>
            </div>

            {editingFarmId && (
              <button
                type="button"
                className="farm-cancel-btn"
                onClick={resetForm}
              >
                <X size={16} />
                Cancel
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="farm-form-grid">
              <div className="farm-field">
                <label htmlFor="farmName">Farm name *</label>
                <input
                  id="farmName"
                  name="farmName"
                  value={form.farmName}
                  onChange={handleChange}
                  placeholder="e.g. Green Valley Farm"
                  minLength={2}
                  maxLength={100}
                  required
                />
                <div className="farm-map-section">
                  <h3>Farm GPS Location & Boundary</h3>

                  <p>
                    Current location select karo ya map par click karke farm location set karo.
                    Boundary banane ke liye map par farm ke corners click karo.
                  </p>

                  <FarmMap
                    initialLocation={form.gpsLocation}
                    initialBoundary={form.boundary}
                    onLocationChange={handleLocationChange}
                    onBoundaryChange={handleBoundaryChange}
                  />

                  {form.gpsLocation && (
                    <p>
                      Latitude: {form.gpsLocation.latitude.toFixed(6)}
                      <br />
                      Longitude: {form.gpsLocation.longitude.toFixed(6)}
                    </p>
                  )}
                </div>
              </div>

              <div className="farm-field">
                <label htmlFor="mainCrop">Main crop</label>
                <input
                  id="mainCrop"
                  name="mainCrop"
                  value={form.mainCrop}
                  onChange={handleChange}
                  placeholder="e.g. Wheat, Rice, Cotton"
                  maxLength={100}
                />
              </div>

              <div className="farm-field">
                <label htmlFor="village">Village *</label>
                <input
                  id="village"
                  name="village"
                  value={form.village}
                  onChange={handleChange}
                  required
                  maxLength={100}
                />
              </div>

              <div className="farm-field">
                <label htmlFor="district">District *</label>
                <input
                  id="district"
                  name="district"
                  value={form.district}
                  onChange={handleChange}
                  required
                  maxLength={100}
                />
              </div>

              <div className="farm-field">
                <label htmlFor="state">State *</label>
                <input
                  id="state"
                  name="state"
                  value={form.state}
                  onChange={handleChange}
                  required
                  maxLength={100}
                />
              </div>

              <div className="farm-field">
                <label htmlFor="area">Land area *</label>
                <input
                  id="area"
                  name="area"
                  type="number"
                  min="0.01"
                  step="any"
                  value={form.area}
                  onChange={handleChange}
                  placeholder="Enter land area"
                  required
                />
              </div>

              <div className="farm-field">
                <label htmlFor="areaUnit">Area unit *</label>
                <select
                  id="areaUnit"
                  name="areaUnit"
                  value={form.areaUnit}
                  onChange={handleChange}
                  required
                >
                  <option value="acre">Acres</option>
                  <option value="hectare">Hectares</option>
                </select>
              </div>

              <div className="farm-field">
                <label htmlFor="soilType">Soil type</label>
                <select
                  id="soilType"
                  name="soilType"
                  value={form.soilType}
                  onChange={handleChange}
                >
                  <option value="">Select soil type</option>
                  <option value="Black Soil">Black soil</option>
                  <option value="Alluvial Soil">Alluvial soil</option>
                  <option value="Red Soil">Red soil</option>
                  <option value="Laterite Soil">Laterite soil</option>
                  <option value="Sandy Soil">Sandy soil</option>
                  <option value="Unknown">Unknown</option>
                </select>
              </div>

              <div className="farm-field">
                <label htmlFor="irrigationType">Irrigation type *</label>
                <select
                  id="irrigationType"
                  name="irrigationType"
                  value={form.irrigationType}
                  onChange={handleChange}
                  required
                >
                  <option value="other">Other</option>
                  <option value="rainfed">Rainfed</option>
                  <option value="canal">Canal</option>
                  <option value="borewell">Borewell</option>
                  <option value="drip">Drip irrigation</option>
                  <option value="sprinkler">Sprinkler</option>
                </select>
              </div>

              <div className="farm-field">
                <label htmlFor="ownershipType">Land ownership *</label>
                <select
                  id="ownershipType"
                  name="ownershipType"
                  value={form.ownershipType}
                  onChange={handleChange}
                  required
                >
                  <option value="owned">Owned</option>
                  <option value="leased">Leased</option>
                  <option value="shared">Shared</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            {message && (
              <p
                className={`farm-message ${messageType}`}
                role="status"
              >
                {message}
              </p>
            )}

            <button
              type="submit"
              className="primary-btn farm-submit-btn"
              disabled={saving}
            >
              {editingFarmId ? <Pencil size={17} /> : <Plus size={18} />}
              {saving
                ? "Saving..."
                : editingFarmId
                  ? "Update Farm"
                  : "Create Farm"}
            </button>
          </form>
        </section>

        <section className="farm-list-section">
          <div className="farm-section-heading">
            <div>
              <h2>My Farms</h2>
              <p>Only farms belonging to your account are shown.</p>
            </div>
          </div>

          {loading ? (
            <p className="farm-empty">Loading farms...</p>
          ) : farms.length === 0 ? (
            <div className="farm-empty">
              <Sprout size={34} />
              <h3>No farms added yet</h3>
              <p>Create your first farm using the form above.</p>
            </div>
          ) : (
            <div className="farm-card-grid">
              {farms.map((farm) => (
                <article className="farm-card" key={farm.farmId}>
                  <div className="farm-card-top">
                    <div className="farm-card-icon">
                      <Sprout size={23} />
                    </div>

                    <span className="farm-status">Registered</span>
                  </div>

                  <h3>{farm.farmName}</h3>

                  <p className="farm-id-text">
                    ID: {farm.farmId}
                  </p>

                  <p className="farm-location">
                    <MapPin size={15} />
                    {farm.village}, {farm.district}, {farm.state}
                  </p>

                  <div className="farm-card-details">
                    <div>
                      <span>Land area</span>
                      <strong>
                        {farm.area} {farm.areaUnit}
                      </strong>
                    </div>

                    <div>
                      <span>Main crop</span>
                      <strong>{farm.mainCrop || "Not added"}</strong>
                    </div>

                    <div>
                      <span>Soil type</span>
                      <strong>{farm.soilType || "Unknown"}</strong>
                    </div>

                    <div>
                      <span>Irrigation</span>
                      <strong>{farm.irrigationType || "Other"}</strong>
                    </div>
                  </div>

                <FarmBoundaryPreview boundary={farm.boundary} />
                  <div className="farm-card-actions">
                    <button
                      type="button"
                      className="farm-edit-btn"
                      onClick={() => startEditing(farm)}
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                    <button
                      type="button"
                      className="farm-delete-btn"
                      onClick={() => deleteFarm(farm)}
                    >
                      <Trash2 size={15} />
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </section>
    </main>
  );
}
