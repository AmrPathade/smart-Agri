import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./CropManagement.css";
import FarmerNavigation from "../components/FarmerNavigation.jsx";

const API_URL = "http://localhost:5000";

const initialForm = {
  farmId: "",
  cropType: "",
  season: "kharif",
  seedVariety: "",
  seedBrand: "",
  seedSource: "",
  sowingMethod: "direct-seeding",
  sowingDate: "",
  expectedHarvestDate: "",
  cropDurationDays: 120,
  area: "",
  areaUnit: "acres",
  seedQuantityKg: "",
  status: "planned",
};

function getItems(data, key) {
  if (Array.isArray(data)) {
    return data;
  }

  const possibleArrays = [
    data?.[key],
    data?.data?.[key],
    data?.data,
    data?.items,
    data?.results,
  ];

  return possibleArrays.find(Array.isArray) || [];
}

function getToken() {
  return sessionStorage.getItem("kc_token");
}

function getHeaders(json = true) {
  const token = getToken();

  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function addDays(dateString, days) {
  if (!dateString || !days) return "";

  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";

  date.setDate(date.getDate() + Number(days));

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  if (!value) return "Not set";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not set";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function CropManagement() {
  const [farms, setFarms] = useState([]);
  const [crops, setCrops] = useState([]);
  const [form, setForm] = useState(initialForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    const headers = getHeaders();

    // Load farms independently
    try {
      const farmResponse = await fetch(`${API_URL}/api/farms`, {
        headers,
      });

      const farmData = await farmResponse.json().catch(() => ({}));

      if (!farmResponse.ok) {
        throw new Error(farmData.message || "Could not load farms.");
      }

      const farmList = getItems(farmData, "farms");
      setFarms(farmList);
    } catch (err) {
      setFarms([]);
      setCrops([]);
      setError(err.message || "Could not load farms.");
      setLoading(false);
      return;
    }

    // Load crops separately, so crop API errors do not hide farms
    try {
      const cropResponse = await fetch(`${API_URL}/api/crops`, {
        headers,
      });

      const cropData = await cropResponse.json().catch(() => ({}));

      if (!cropResponse.ok) {
        throw new Error(cropData.message || "Could not load crops.");
      }

      setCrops(getItems(cropData, "crops"));
    } catch (err) {
      setCrops([]);
      setError(err.message || "Could not load crops.");
    } finally {
      setLoading(false);
    }
  }, []);



  useEffect(() => {
    loadData();
  }, [loadData]);

  function handleChange(event) {
    const { name, value } = event.target;

    setSuccess("");
    setError("");

    setForm((current) => {
      const updated = { ...current, [name]: value };

      if (name === "sowingDate" || name === "cropDurationDays") {
        updated.expectedHarvestDate = addDays(
          updated.sowingDate,
          updated.cropDurationDays
        );
      }

      return updated;
    });
  }

  function resetForm() {
    setForm(initialForm);
    setShowForm(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      if (!getToken()) {
        throw new Error("Your login session was not found. Please log in again.");
      }

      const payload = {
        ...form,
        area: Number(form.area),
        cropDurationDays: Number(form.cropDurationDays),
        seedQuantityKg:
          form.seedQuantityKg === "" ? null : Number(form.seedQuantityKg),
      };

      const response = await fetch(`${API_URL}/api/crops`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Could not save the crop.");
      }

      setSuccess("Crop added successfully!");
      setCrops((current) => [
        data.crop || data,
        ...current,
      ].filter((crop) => crop && (crop._id || crop.cropId)));

      resetForm();
      await loadData();
    } catch (err) {
      setError(err.message || "Something went wrong while saving the crop.");
    } finally {
      setSaving(false);
    }
  }

  async function markHarvested(crop) {
    const cropId = crop.cropId;

    if (!cropId) {
      setError("Crop ID not found. Please refresh your crops.");
      return;
    }

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API_URL}/api/crops/${encodeURIComponent(cropId)}`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify({ status: "harvested" }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Could not update crop status.");
      }

      setSuccess("Crop successfully marked as harvested!");

      await loadData();
    } catch (err) {
      setError(err.message || "Could not update this crop.");
    }
  }

  function getFarmName(crop) {
    const linkedFarm = crop.farm;

    if (linkedFarm && typeof linkedFarm === "object") {
      return linkedFarm.farmName || linkedFarm.name || "Farm";
    }

    const farmId =
      typeof linkedFarm === "string"
        ? linkedFarm
        : crop.farmId;

    const farm = farms.find(
      (item) => item._id === farmId || item.farmId === farmId
    );

    return farm?.farmName || "Farm";
  }

  return (
    <main className="crop-page">
      <FarmerNavigation />
      <header className="crop-header">
        <div>
          <p className="crop-eyebrow">FARMER WORKSPACE</p>
          <h1>Crop Management</h1>
          <p className="crop-subtitle">
            Manage crops, record seed details, and track your growing calendar.
          </p>
        </div>

        <button
          type="button"
          className="crop-primary-button"
          onClick={() => {
            setShowForm((current) => !current);
            setError("");
            setSuccess("");
          }}
        >
          {showForm ? "Close form" : "+ Add new crop"}
        </button>
      </header>

      <section className="crop-stats">
        <article className="crop-stat-card">
          <span className="crop-stat-icon">🌱</span>
          <p>Total crops</p>
          <strong>{crops.length}</strong>
        </article>

        <article className="crop-stat-card">
          <span className="crop-stat-icon">🌿</span>
          <p>Growing</p>
          <strong>
            {crops.filter((crop) => crop.status === "growing").length}
          </strong>
        </article>

        <article className="crop-stat-card">
          <span className="crop-stat-icon">🗓️</span>
          <p>Planned</p>
          <strong>
            {crops.filter((crop) => crop.status === "planned").length}
          </strong>
        </article>

        <article className="crop-stat-card">
          <span className="crop-stat-icon">🌾</span>
          <p>Harvested</p>
          <strong>
            {crops.filter((crop) => crop.status === "harvested").length}
          </strong>
        </article>
      </section>

      {error && <div className="crop-alert crop-alert-error">{error}</div>}
      {success && (
        <div className="crop-alert crop-alert-success">{success}</div>
      )}

      {showForm && (
        <section className="crop-form-card">
          <div className="crop-section-heading">
            <div>
              <h2>Add crop details</h2>
              <p>Enter the farm, crop, seed, and schedule information.</p>
            </div>
          </div>

          {farms.length === 0 && !loading && (
            <div className="crop-alert crop-alert-error">
              No farms were found. Add a farm first, then return here to create
              a crop.
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <h3 className="crop-form-section-title">Farm and crop</h3>

            <div className="crop-form-grid">
              <label>
                Select farm *
                <select
                  name="farmId"
                  value={form.farmId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Choose your farm</option>
                  {farms.map((farm) => (
                    <option key={farm._id} value={farm._id}>
                      {farm.farmName || farm.name || farm.farmId}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Crop name *
                <input
                  name="cropType"
                  value={form.cropType}
                  onChange={handleChange}
                  placeholder="e.g. Wheat, Rice, Soybean"
                  required
                />
              </label>

              <label>
                Season *
                <select
                  name="season"
                  value={form.season}
                  onChange={handleChange}
                  required
                >
                  <option value="kharif">Kharif</option>
                  <option value="rabi">Rabi</option>
                  <option value="summer">Summer</option>
                  <option value="whole-year">Whole year</option>
                  <option value="other">Other</option>
                </select>
              </label>

              <label>
                Cultivation area *
                <input
                  name="area"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.area}
                  onChange={handleChange}
                  placeholder="e.g. 2.5"
                  required
                />
              </label>

              <label>
                Area unit *
                <select
                  name="areaUnit"
                  value={form.areaUnit}
                  onChange={handleChange}
                >
                  <option value="acres">Acres</option>
                  <option value="hectares">Hectares</option>
                </select>
              </label>

              <label>
                Crop status
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  <option value="planned">Planned</option>
                  <option value="growing">Growing</option>
                </select>
              </label>
            </div>

            <h3 className="crop-form-section-title">Seed information</h3>

            <div className="crop-form-grid">
              <label>
                Seed variety
                <input
                  name="seedVariety"
                  value={form.seedVariety}
                  onChange={handleChange}
                  placeholder="e.g. Variety or hybrid name"
                />
              </label>

              <label>
                Seed brand
                <input
                  name="seedBrand"
                  value={form.seedBrand}
                  onChange={handleChange}
                  placeholder="Brand or company"
                />
              </label>

              <label>
                Seed source
                <input
                  name="seedSource"
                  value={form.seedSource}
                  onChange={handleChange}
                  placeholder="Dealer, cooperative, saved seed..."
                />
              </label>

              <label>
                Seed quantity (kg)
                <input
                  name="seedQuantityKg"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.seedQuantityKg}
                  onChange={handleChange}
                  placeholder="Total seed used"
                />
              </label>

              <label>
                Sowing method
                <select
                  name="sowingMethod"
                  value={form.sowingMethod}
                  onChange={handleChange}
                >
                  <option value="direct-seeding">Direct seeding</option>
                  <option value="transplanting">Transplanting</option>
                  <option value="dibbling">Dibbling</option>
                  <option value="broadcasting">Broadcasting</option>
                  <option value="nursery-transplanting">
                    Nursery transplanting
                  </option>
                  <option value="other">Other</option>
                </select>
              </label>
            </div>

            <h3 className="crop-form-section-title">Sowing and harvest plan</h3>

            <div className="crop-form-grid">
              <label>
                Sowing date *
                <input
                  type="date"
                  name="sowingDate"
                  value={form.sowingDate}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Crop duration (days) *
                <input
                  type="number"
                  name="cropDurationDays"
                  min="1"
                  max="500"
                  value={form.cropDurationDays}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Expected harvest date *
                <input
                  type="date"
                  name="expectedHarvestDate"
                  value={form.expectedHarvestDate}
                  onChange={handleChange}
                  required
                />
              </label>
            </div>

            <p className="crop-form-hint">
              The expected harvest date is estimated from the sowing date and
              crop duration. Check local agricultural guidance for the
              variety-specific schedule.
            </p>

            <div className="crop-form-actions">
              <button
                type="button"
                className="crop-secondary-button"
                onClick={resetForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="crop-primary-button"
                disabled={saving || farms.length === 0}
              >
                {saving ? "Saving crop..." : "Save crop"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="crop-list-section">
        <div className="crop-section-heading">
          <div>
            <h2>Your crops</h2>
            <p>View your saved crops and their planned dates.</p>
          </div>

          <button
            type="button"
            className="crop-secondary-button"
            onClick={loadData}
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="crop-empty-state">Loading your crops...</div>
        ) : crops.length === 0 ? (
          <div className="crop-empty-state">
            <span>🌱</span>
            <h3>No crops added yet</h3>
            <p>Add a crop to start tracking its seed details and schedule.</p>
            <button
              type="button"
              className="crop-primary-button"
              onClick={() => setShowForm(true)}
            >
              Add your first crop
            </button>
          </div>
        ) : (
          <div className="crop-card-grid">
            {crops.map((crop) => {
              const cropId = crop._id || crop.cropId;
              const tasks = Array.isArray(crop.calendarTasks)
                ? crop.calendarTasks
                : [];

              return (
                <article className="crop-record-card" key={cropId}>
                  <div className="crop-record-top">
                    <span className="crop-record-emoji">🌾</span>
                    <span
                      className={`crop-status crop-status-${crop.status || "planned"}`}
                    >
                      {crop.status || "planned"}
                    </span>
                  </div>

                  <h3>{crop.cropType || "Unnamed crop"}</h3>
                  <p className="crop-record-farm">{getFarmName(crop)}</p>

                  <div className="crop-record-details">
                    <div>
                      <span>Season</span>
                      <strong>{crop.season || "Not set"}</strong>
                    </div>
                    <div>
                      <span>Area</span>
                      <strong>
                        {crop.area ?? "—"} {crop.areaUnit || "acres"}
                      </strong>
                    </div>
                    <div>
                      <span>Seed variety</span>
                      <strong>{crop.seedVariety || "Not set"}</strong>
                    </div>
                    <div>
                      <span>Seed quantity</span>
                      <strong>
                        {crop.seedQuantityKg != null
                          ? `${crop.seedQuantityKg} kg`
                          : "Not set"}
                      </strong>
                    </div>
                    <div>
                      <span>Sowing date</span>
                      <strong>{formatDate(crop.sowingDate)}</strong>
                    </div>
                    <div>
                      <span>Expected harvest</span>
                      <strong>{formatDate(crop.expectedHarvestDate)}</strong>
                    </div>
                  </div>

                  <div className="crop-calendar">
                    <h4>Growing calendar</h4>

                    {tasks.length > 0 ? (
                      <div className="crop-task-list">
                        {tasks.slice(0, 5).map((task, index) => (
                          <div className="crop-task" key={task._id || index}>
                            <span
                              className={`crop-task-dot crop-task-${task.status || "pending"}`}
                            />
                            <div>
                              <strong>{task.title || task.category}</strong>
                              <p>{formatDate(task.dueDate)}</p>
                            </div>
                            <span className="crop-task-status">
                              {task.status || "pending"}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="crop-calendar-empty">
                        No calendar tasks returned for this crop.
                      </p>
                    )}
                  </div>

                  {crop.cropId && (
                    <Link
                      to={`/farmer/crops/${encodeURIComponent(crop.cropId)}`}
                      className="crop-details-link"
                    >
                      View crop details & calendar →
                    </Link>
                  )}

                  {crop.status !== "harvested" && (
                    <button
                      type="button"
                      className="crop-harvest-button"
                      onClick={() => markHarvested(crop)}
                    >
                      Mark as harvested
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}