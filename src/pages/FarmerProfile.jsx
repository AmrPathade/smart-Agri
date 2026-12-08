
import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { ArrowLeft, Sprout, Save } from "lucide-react";

const API_BASE_URL = "http://localhost:5000/api";

const emptyForm = {
  name: "",
  mobile: "",
  village: "",
  district: "",
  state: "",
  preferredLanguage: "Marathi",
};

export default function FarmerProfile() {
  const token = sessionStorage.getItem("kc_token");

  const [user, setUser] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const result = await response.json();

        if (!response.ok || !result.success || !result.user) {
          throw new Error("Unable to verify your account.");
        }

        if (!active) return;

        setUser(result.user);

        const profile = result.user.profile || {};

        setForm({
          name: result.user.name || "",
          mobile: result.user.mobile || "",
          village: profile.village || "",
          district: profile.district || "",
          state: profile.state || "",
          preferredLanguage:
            profile.preferredLanguage || "Marathi",
        });

        sessionStorage.setItem(
          "kc_user",
          JSON.stringify(result.user)
        );
      } catch (error) {
        if (!active) return;

        sessionStorage.removeItem("kc_token");
        sessionStorage.removeItem("kc_user");
        setUser(null);
        setMessage(error.message || "Unable to load profile.");
        setMessageType("error");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [token]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setSaving(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/profile`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Profile update failed.");
      }

      setUser(result.user);

      const profile = result.user.profile || {};

      setForm({
        name: result.user.name || "",
        mobile: result.user.mobile || "",
        village: profile.village || "",
        district: profile.district || "",
        state: profile.state || "",
        preferredLanguage:
          profile.preferredLanguage || "Marathi",
      });

      sessionStorage.setItem(
        "kc_user",
        JSON.stringify(result.user)
      );

      setMessage("Profile updated successfully!");
      setMessageType("success");
    } catch (error) {
      setMessage(error.message || "Unable to update profile.");
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="profile-page">
        <p>Loading your profile...</p>
      </main>
    );
  }

  if (!token || !user) {
    return <Navigate to="/farmer/login" replace />;
  }

  if (user.role !== "farmer") {
    return <Navigate to={`/${user.role}/dashboard`} replace />;
  }

  return (
    <main className="profile-page">
      <header className="profile-header">
        <Link to="/farmer/dashboard" className="profile-brand">
          <Sprout size={28} />
          KrishiConnect
        </Link>

        <Link to="/farmer/dashboard" className="profile-back">
          <ArrowLeft size={17} />
          Dashboard
        </Link>
      </header>

      <section className="profile-container">
        <div className="profile-heading">
          <span className="eyebrow">FARMER ACCOUNT</span>
          <h1>My Profile</h1>
          <p>Manage your personal and farming location details.</p>
        </div>

        <div className="farmer-id-card">
          <div>
            <span className="profile-label">Permanent Farmer ID</span>
            <h2>{user.farmerId || "ID not assigned yet"}</h2>
            <p>This ID is read-only and cannot be edited here.</p>
          </div>

          <div className="farmer-id-icon">
            <Sprout size={30} />
          </div>
        </div>

        <form className="profile-form" onSubmit={handleSubmit}>
          <h2>Personal Information</h2>

          <div className="profile-form-grid">
            <div className="profile-field">
              <label htmlFor="name">Full name</label>
              <input
                id="name"
                name="name"
                value={form.name}
                onChange={handleChange}
                minLength={2}
                maxLength={80}
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="email">Registered email</label>
              <input
                id="email"
                type="email"
                value={user.email || ""}
                readOnly
                disabled
              />
              <small>Email cannot be changed from this form.</small>
            </div>

            <div className="profile-field">
              <label htmlFor="mobile">Mobile number</label>
              <input
                id="mobile"
                name="mobile"
                type="tel"
                value={form.mobile}
                onChange={handleChange}
                pattern="[6-9][0-9]{9}"
                title="Enter a valid 10-digit Indian mobile number"
                required
              />
            </div>
          </div>

          <h2>Location Details</h2>

          <div className="profile-form-grid">
            <div className="profile-field">
              <label htmlFor="village">Village</label>
              <input
                id="village"
                name="village"
                value={form.village}
                onChange={handleChange}
                maxLength={100}
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="district">District</label>
              <input
                id="district"
                name="district"
                value={form.district}
                onChange={handleChange}
                maxLength={100}
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="state">State</label>
              <input
                id="state"
                name="state"
                value={form.state}
                onChange={handleChange}
                maxLength={100}
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="preferredLanguage">
                Preferred language
              </label>
              <select
                id="preferredLanguage"
                name="preferredLanguage"
                value={form.preferredLanguage}
                onChange={handleChange}
                required
              >
                <option value="Marathi">Marathi</option>
                <option value="Hindi">Hindi</option>
                <option value="English">English</option>
              </select>
            </div>
          </div>

          {message && (
            <p
              className={`profile-message ${messageType}`}
              role="status"
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            className="primary-btn profile-save-btn"
            disabled={saving}
          >
            <Save size={18} />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </section>
    </main>
  );
}
