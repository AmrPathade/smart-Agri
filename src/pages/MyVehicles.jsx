import { useEffect, useState } from "react";
import {
  Truck,
  Plus,
  Search,
  Trash2,
  Pencil,
  X,
  RefreshCw,
  Fuel,
  UserRound,
  Phone,
  IndianRupee,
  Package,
  CheckCircle2,
  CircleOff,
} from "lucide-react";
import "./MyVehicles.css";

const API = "http://localhost:5000/api/vehicles";

const initialForm = {
  vehicleName: "",
  vehicleType: "tractor",
  vehicleNumber: "",
  capacity: "",
  capacityUnit: "kg",
  driverName: "",
  driverPhone: "",
  pricePerKm: "",
  image: "",
};

export default function MyVehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const token = sessionStorage.getItem("kc_token");

  const fetchVehicles = async () => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch(API, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.message || "Failed to fetch vehicles");

      setVehicles(data.vehicles || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const openAddForm = () => {
    setEditingId(null);
    setForm(initialForm);
    setShowForm(true);
    setError("");
  };

  const openEditForm = (vehicle) => {
    setEditingId(vehicle._id);

    setForm({
      vehicleName: vehicle.vehicleName || "",
      vehicleType: vehicle.vehicleType || "tractor",
      vehicleNumber: vehicle.vehicleNumber || "",
      capacity: vehicle.capacity || "",
      capacityUnit: vehicle.capacityUnit || "kg",
      driverName: vehicle.driverName || "",
      driverPhone: vehicle.driverPhone || "",
      pricePerKm: vehicle.pricePerKm || "",
      image: vehicle.image || "",
    });

    setShowForm(true);
    setError("");
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(initialForm);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      const method = editingId ? "PUT" : "POST";
      const url = editingId ? `${API}/${editingId}` : API;

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...form,
          capacity: Number(form.capacity),
          pricePerKm: Number(form.pricePerKm || 0),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Unable to save vehicle");
      }

      closeForm();
      fetchVehicles();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteVehicle = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this vehicle?"
    );

    if (!confirmed) return;

    try {
      const res = await fetch(`${API}/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Unable to delete vehicle");
      }

      fetchVehicles();
    } catch (err) {
      alert(err.message);
    }
  };

  const toggleAvailability = async (vehicle) => {
    try {
      const res = await fetch(`${API}/${vehicle._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          available: !vehicle.available,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Unable to update availability");
      }

      fetchVehicles();
    } catch (err) {
      alert(err.message);
    }
  };

  const filteredVehicles = vehicles.filter((vehicle) =>
    `${vehicle.vehicleName} ${vehicle.vehicleNumber} ${vehicle.vehicleType}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const availableCount = vehicles.filter((v) => v.available).length;
  const unavailableCount = vehicles.filter((v) => !v.available).length;

  return (
    <div className="mv-page">
      <div className="mv-header">
        <div>
          <span className="mv-eyebrow">TRANSPORT MANAGEMENT</span>
          <h1>My Vehicles</h1>
          <p>Manage your fleet and keep your vehicles ready for bookings.</p>
        </div>

        <button className="mv-add-btn" onClick={openAddForm}>
          <Plus size={18} />
          Add Vehicle
        </button>
      </div>

      <div className="mv-stats">
        <div className="mv-stat-card">
          <div className="mv-stat-icon">
            <Truck size={21} />
          </div>
          <div>
            <span>Total Vehicles</span>
            <h2>{vehicles.length}</h2>
          </div>
        </div>

        <div className="mv-stat-card">
          <div className="mv-stat-icon mv-green">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Available</span>
            <h2>{availableCount}</h2>
          </div>
        </div>

        <div className="mv-stat-card">
          <div className="mv-stat-icon mv-orange">
            <CircleOff size={21} />
          </div>
          <div>
            <span>Unavailable</span>
            <h2>{unavailableCount}</h2>
          </div>
        </div>
      </div>

      <div className="mv-toolbar">
        <div className="mv-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search vehicles..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <button className="mv-refresh" onClick={fetchVehicles}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {error && !showForm && (
        <div className="mv-error">{error}</div>
      )}

      {loading ? (
        <div className="mv-loading">
          <RefreshCw size={25} className="mv-spin" />
          <p>Loading vehicles...</p>
        </div>
      ) : filteredVehicles.length === 0 ? (
        <div className="mv-empty">
          <div className="mv-empty-icon">
            <Truck size={38} />
          </div>
          <h3>No vehicles found</h3>
          <p>
            {search
              ? "Try another search term."
              : "Add your first vehicle to start accepting transport bookings."}
          </p>

          {!search && (
            <button className="mv-add-btn" onClick={openAddForm}>
              <Plus size={18} />
              Add Your Vehicle
            </button>
          )}
        </div>
      ) : (
        <div className="mv-grid">
          {filteredVehicles.map((vehicle) => (
            <div className="mv-card" key={vehicle._id}>
              <div className="mv-card-top">
                <div className="mv-vehicle-icon">
                  <Truck size={28} />
                </div>

                <span
                  className={`mv-status ${
                    vehicle.available ? "mv-status-on" : "mv-status-off"
                  }`}
                >
                  {vehicle.available ? "Available" : "Unavailable"}
                </span>
              </div>

              <h3>{vehicle.vehicleName}</h3>

              <div className="mv-number">
                {vehicle.vehicleNumber}
              </div>

              <div className="mv-details">
                <div>
                  <Package size={17} />
                  <span>
                    {vehicle.capacity} {vehicle.capacityUnit}
                  </span>
                </div>

                <div>
                  <Fuel size={17} />
                  <span>
                    {vehicle.vehicleType.replace("-", " ").toUpperCase()}
                  </span>
                </div>

                <div>
                  <UserRound size={17} />
                  <span>{vehicle.driverName}</span>
                </div>

                <div>
                  <Phone size={17} />
                  <span>{vehicle.driverPhone}</span>
                </div>

                <div>
                  <IndianRupee size={17} />
                  <span>₹{vehicle.pricePerKm || 0}/km</span>
                </div>
              </div>

              {vehicle.image && (
                <img
                  src={vehicle.image}
                  alt={vehicle.vehicleName}
                  className="mv-vehicle-image"
                />
              )}

              <div className="mv-card-actions">
                <button
                  className="mv-availability-btn"
                  onClick={() => toggleAvailability(vehicle)}
                >
                  {vehicle.available ? "Mark Unavailable" : "Mark Available"}
                </button>

                <button
                  className="mv-icon-btn"
                  title="Edit"
                  onClick={() => openEditForm(vehicle)}
                >
                  <Pencil size={17} />
                </button>

                <button
                  className="mv-icon-btn mv-delete"
                  title="Delete"
                  onClick={() => deleteVehicle(vehicle._id)}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="mv-modal-overlay" onClick={closeForm}>
          <div
            className="mv-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mv-modal-header">
              <div>
                <span className="mv-eyebrow">FLEET MANAGEMENT</span>
                <h2>{editingId ? "Edit Vehicle" : "Add New Vehicle"}</h2>
              </div>

              <button className="mv-close" onClick={closeForm}>
                <X size={21} />
              </button>
            </div>

            {error && <div className="mv-error">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="mv-form-grid">
                <div className="mv-field">
                  <label>Vehicle Name *</label>
                  <input
                    name="vehicleName"
                    value={form.vehicleName}
                    onChange={handleChange}
                    placeholder="e.g. Mahindra Tractor"
                    required
                  />
                </div>

                <div className="mv-field">
                  <label>Vehicle Type *</label>
                  <select
                    name="vehicleType"
                    value={form.vehicleType}
                    onChange={handleChange}
                    required
                  >
                    <option value="tractor">Tractor</option>
                    <option value="pickup">Pickup</option>
                    <option value="truck">Truck</option>
                    <option value="mini-truck">Mini Truck</option>
                  </select>
                </div>

                <div className="mv-field">
                  <label>Vehicle Number *</label>
                  <input
                    name="vehicleNumber"
                    value={form.vehicleNumber}
                    onChange={handleChange}
                    placeholder="MH 31 AB 1234"
                    required
                  />
                </div>

                <div className="mv-field">
                  <label>Capacity *</label>
                  <input
                    name="capacity"
                    type="number"
                    min="1"
                    value={form.capacity}
                    onChange={handleChange}
                    placeholder="e.g. 1000"
                    required
                  />
                </div>

                <div className="mv-field">
                  <label>Capacity Unit</label>
                  <select
                    name="capacityUnit"
                    value={form.capacityUnit}
                    onChange={handleChange}
                  >
                    <option value="kg">Kilogram (kg)</option>
                    <option value="quintal">Quintal</option>
                    <option value="ton">Ton</option>
                  </select>
                </div>

                <div className="mv-field">
                  <label>Driver Name *</label>
                  <input
                    name="driverName"
                    value={form.driverName}
                    onChange={handleChange}
                    placeholder="Driver name"
                    required
                  />
                </div>

                <div className="mv-field">
                  <label>Driver Phone *</label>
                  <input
                    name="driverPhone"
                    type="tel"
                    value={form.driverPhone}
                    onChange={handleChange}
                    placeholder="10 digit mobile number"
                    required
                  />
                </div>

                <div className="mv-field">
                  <label>Price Per KM (₹)</label>
                  <input
                    name="pricePerKm"
                    type="number"
                    min="0"
                    value={form.pricePerKm}
                    onChange={handleChange}
                    placeholder="e.g. 25"
                  />
                </div>

                <div className="mv-field mv-field-full">
                  <label>Vehicle Image URL</label>
                  <input
                    name="image"
                    value={form.image}
                    onChange={handleChange}
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div className="mv-form-actions">
                <button
                  type="button"
                  className="mv-cancel"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="mv-save"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Vehicle"
                    : "Save Vehicle"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}