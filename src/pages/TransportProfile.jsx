import { useEffect, useState } from "react";
import {
  UserRound,
  Building2,
  MapPin,
  Phone,
  FileText,
  Save,
  Send,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import "./TransportProfile.css";

const API = "http://localhost:5000/api/transport-profile";

const initialForm = {
  businessName: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  licenseNumber: "",
  licenseDocumentUrl: "",
};

export default function TransportProfile() {
  const [form, setForm] = useState(initialForm);
  const [status, setStatus] = useState("not-submitted");
  const [rejectionReason, setRejectionReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const token = sessionStorage.getItem("kc_token");

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await fetch(API, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to load profile");
      }

      const profile = data.profile || {};

      setForm({
        businessName: profile.businessName || "",
        phone: profile.phone || "",
        address: profile.address || "",
        city: profile.city || "",
        state: profile.state || "",
        pincode: profile.pincode || "",
        licenseNumber: profile.licenseNumber || "",
        licenseDocumentUrl: profile.licenseDocumentUrl || "",
      });

      setStatus(profile.profileStatus || "not-submitted");
      setRejectionReason(profile.rejectionReason || "");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const saveProfile = async () => {
    try {
      setSaving(true);
      setError("");
      setMessage("");

      const res = await fetch(API, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to save profile");
      }

      setStatus(data.profile.profileStatus);
      setRejectionReason(data.profile.rejectionReason || "");
      setMessage("Profile saved successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const submitVerification = async () => {
    try {
      setSaving(true);
      setError("");
      setMessage("");

      // Save the current form first
      const saveRes = await fetch(API, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      const saveData = await saveRes.json();

      if (!saveRes.ok) {
        throw new Error(saveData.message || "Failed to save profile");
      }

      const res = await fetch(`${API}/submit`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Submission failed");
      }

      setStatus(data.profile.profileStatus);
      setRejectionReason(data.profile.rejectionReason || "");
      setMessage("Profile submitted for verification successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const statusLabel = {
    "not-submitted": "Not Submitted",
    pending: "Pending Verification",
    verified: "Verified",
    rejected: "Rejected",
  };

  const filledFields = Object.values(form).filter(
    (value) => value.trim() !== ""
  ).length;

  const completion = Math.round(
    (filledFields / Object.keys(initialForm).length) * 100
  );

  if (loading) {
    return (
      <div className="tp-loading">
        <RefreshCw size={28} className="tp-spin" />
        <p>Loading transport profile...</p>
      </div>
    );
  }

  return (
    <div className="tp-page">
      <div className="tp-header">
        <div>
          <span className="tp-eyebrow">TRANSPORT ACCOUNT</span>
          <h1>Transport Profile</h1>
          <p>Manage your business details and verification.</p>
        </div>

        <button className="tp-refresh" onClick={fetchProfile}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {error && <div className="tp-alert tp-alert-error">{error}</div>}
      {message && <div className="tp-alert tp-alert-success">{message}</div>}

      <div className="tp-layout">
        <div className="tp-main">
          <div className="tp-card">
            <div className="tp-card-title">
              <div className="tp-icon">
                <Building2 size={22} />
              </div>
              <div>
                <h2>Business Information</h2>
                <p>Enter your transport business details.</p>
              </div>
            </div>

            <div className="tp-form-grid">
              <div className="tp-field full">
                <label>Business / Owner Name *</label>
                <input
                  name="businessName"
                  value={form.businessName}
                  onChange={handleChange}
                  placeholder="Enter business name"
                />
              </div>

              <div className="tp-field">
                <label>Phone Number *</label>
                <div className="tp-input-icon">
                  <Phone size={17} />
                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                  />
                </div>
              </div>

              <div className="tp-field">
                <label>Pincode *</label>
                <input
                  name="pincode"
                  value={form.pincode}
                  onChange={handleChange}
                  placeholder="Enter pincode"
                />
              </div>

              <div className="tp-field full">
                <label>Business Address *</label>
                <div className="tp-input-icon">
                  <MapPin size={17} />
                  <input
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    placeholder="Street, locality, area"
                  />
                </div>
              </div>

              <div className="tp-field">
                <label>City *</label>
                <input
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  placeholder="City"
                />
              </div>

              <div className="tp-field">
                <label>State *</label>
                <input
                  name="state"
                  value={form.state}
                  onChange={handleChange}
                  placeholder="State"
                />
              </div>
            </div>
          </div>

          <div className="tp-card">
            <div className="tp-card-title">
              <div className="tp-icon">
                <FileText size={22} />
              </div>
              <div>
                <h2>Transport License</h2>
                <p>Enter your license information.</p>
              </div>
            </div>

            <div className="tp-form-grid">
              <div className="tp-field full">
                <label>License Number *</label>
                <input
                  name="licenseNumber"
                  value={form.licenseNumber}
                  onChange={handleChange}
                  placeholder="Enter transport license number"
                />
              </div>

              <div className="tp-field full">
                <label>Document URL *</label>
                <input
                  name="licenseDocumentUrl"
                  value={form.licenseDocumentUrl}
                  onChange={handleChange}
                  placeholder="https://..."
                />
                <small>
                  Paste a secure document link. Avoid public links to
                  sensitive documents.
                </small>
              </div>
            </div>
          </div>

          <div className="tp-actions">
            <button
              className="tp-save"
              disabled={saving}
              onClick={saveProfile}
            >
              <Save size={18} />
              {saving ? "Saving..." : "Save Profile"}
            </button>

            <button
              className="tp-submit"
              disabled={saving}
              onClick={submitVerification}
            >
              <Send size={18} />
              {saving ? "Submitting..." : "Submit Verification"}
            </button>
          </div>
        </div>

        <aside className="tp-sidebar">
          <div className="tp-card tp-verification">
            <div className="tp-verify-icon">
              <ShieldCheck size={30} />
            </div>

            <h2>Verification Status</h2>

            <span className={`tp-badge ${status}`}>
              {statusLabel[status] || status}
            </span>

            {status === "verified" && (
              <p>Your transport profile is marked as verified.</p>
            )}

            {status === "pending" && (
              <p>Your profile is submitted and waiting for review.</p>
            )}

            {status === "not-submitted" && (
              <p>Complete your profile and submit for verification.</p>
            )}

            {status === "rejected" && (
              <div className="tp-rejection">
                <strong>Reason for rejection</strong>
                <p>{rejectionReason || "Please review your details."}</p>
              </div>
            )}
          </div>

          <div className="tp-card tp-completion">
            <h2>Profile Completion</h2>

            <div className="tp-progress-header">
              <span>Completed</span>
              <strong>{completion}%</strong>
            </div>

            <div className="tp-progress">
              <div style={{ width: `${completion}%` }} />
            </div>

            <p>
              Complete all required details to submit your profile
              for verification.
            </p>
          </div>

          <div className="tp-card tp-tips">
            <h2>Verification Checklist</h2>

            <ul>
              <li>Business name is correct</li>
              <li>Contact number is valid</li>
              <li>Complete address is provided</li>
              <li>License details are correct</li>
              <li>Document link is accessible to reviewers</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}