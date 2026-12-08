import { useEffect, useState } from "react";
import "./LeafDiseaseDiagnosis.css";

const API_URL = "http://localhost:5000";

export default function LeafDiseaseDiagnosis() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [cropType, setCropType] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function handleFileChange(event) {
    const selected = event.target.files?.[0];

    setError("");
    setResult(null);

    if (!selected) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(selected.type)) {
      setError("Please upload a JPG, PNG, or WEBP image.");
      event.target.value = "";
      return;
    }

    if (selected.size > 5 * 1024 * 1024) {
      setError("Image size must be 5 MB or less.");
      event.target.value = "";
      return;
    }

    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setResult(null);

    if (!file) {
      setError("Please select a clear photo of the crop leaf.");
      return;
    }

    const token = sessionStorage.getItem("kc_token");

    if (!token) {
      setError("Login session not found. Please log in again.");
      return;
    }

    const formData = new FormData();
    formData.append("leafImage", file);

    if (cropType.trim()) {
      formData.append("cropType", cropType.trim());
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/crops/diagnose-leaf`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || `Diagnosis request failed (${response.status}).`
        );
      }

      const diagnosis =
        data.diagnosis ??
        data.analysis ??
        data.result ??
        data.data ??
        data;

      setResult(diagnosis);
    } catch (err) {
      setError(
        err.message ||
          "Unable to analyse the image. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function clearPhoto() {
    setFile(null);
    setPreview("");
    setResult(null);
    setError("");
  }

  function formatLabel(value) {
    return value
      .replace(/([A-Z])/g, " $1")
      .replace(/[_-]/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  function formatValue(value) {
    if (value == null) return "Not provided";
    if (typeof value === "string") return value;

    return JSON.stringify(value, null, 2);
  }

  const resultEntries =
    result && typeof result === "object" && !Array.isArray(result)
      ? Object.entries(result).filter(([key]) => key !== "success")
      : null;

  return (
    <main className="leaf-page">
      <header className="leaf-header">
        <div>
          <p className="leaf-eyebrow">SMART AGRICULTURE</p>
          <h1>AI Leaf Doctor</h1>
          <p>
            Upload a crop-leaf photo to check for possible disease symptoms
            and learn what to inspect next.
          </p>
        </div>

        <div className="leaf-header-icon">🌿</div>
      </header>

      {error && (
        <div className="leaf-alert leaf-error" role="alert">
          <strong>Something went wrong</strong>
          <p>{error}</p>
        </div>
      )}

      <div className="leaf-layout">
        <section className="leaf-panel">
          <div className="leaf-panel-heading">
            <span className="leaf-step">01</span>
            <div>
              <h2>Upload leaf photo</h2>
              <p>Choose a clear photo with visible symptoms.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <label className="leaf-field">
              Crop name <span>(optional)</span>
              <input
                value={cropType}
                onChange={(event) => setCropType(event.target.value)}
                placeholder="e.g. Wheat, Rice, Soybean"
              />
            </label>

            <label className="leaf-upload-area">
              {preview ? (
                <img
                  src={preview}
                  alt="Selected crop leaf preview"
                  className="leaf-preview"
                />
              ) : (
                <div className="leaf-upload-placeholder">
                  <span className="leaf-upload-icon">📷</span>
                  <strong>Choose a leaf image</strong>
                  <span>JPG, PNG or WEBP · Maximum 5 MB</span>
                </div>
              )}

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                hidden
              />
            </label>

            {file && (
              <div className="leaf-file-info">
                <span>{file.name}</span>
                <button type="button" onClick={clearPhoto}>
                  Remove
                </button>
              </div>
            )}

            <div className="leaf-photo-tips">
              <strong>For better results</strong>
              <p>
                Take a clear, well-lit photo. Include the affected areas and
                avoid blurry or very dark images.
              </p>
            </div>

            <button
              type="submit"
              className="leaf-analyse-button"
              disabled={loading || !file}
            >
              {loading ? "Analysing image..." : "Analyse leaf"}
              {!loading && <span> →</span>}
            </button>
          </form>
        </section>

        <section className="leaf-panel leaf-result-panel">
          <div className="leaf-panel-heading">
            <span className="leaf-step">02</span>
            <div>
              <h2>Diagnosis report</h2>
              <p>Review the result returned by the diagnosis service.</p>
            </div>
          </div>

          {loading ? (
            <div className="leaf-result-empty">
              <span className="leaf-loading-icon">🔬</span>
              <h3>Checking your leaf...</h3>
              <p>Please wait while the image is processed.</p>
            </div>
          ) : result ? (
            <div className="leaf-result-content">
              <div className="leaf-result-banner">
                <span>✓</span>
                <div>
                  <strong>Analysis received</strong>
                  <p>Review the findings below.</p>
                </div>
              </div>

              {resultEntries ? (
                resultEntries.map(([key, value]) => (
                  <article className="leaf-result-item" key={key}>
                    <h3>{formatLabel(key)}</h3>
                    <p>{formatValue(value)}</p>
                  </article>
                ))
              ) : (
                <article className="leaf-result-item">
                  <p>{formatValue(result)}</p>
                </article>
              )}

              <p className="leaf-disclaimer">
                AI results are estimates, not a confirmed diagnosis. Verify
                uncertain symptoms with a local agricultural expert before
                applying pesticides or other treatments.
              </p>
            </div>
          ) : (
            <div className="leaf-result-empty">
              <span className="leaf-empty-leaf">🌱</span>
              <h3>Your report will appear here</h3>
              <p>
                Upload a photo and click Analyse leaf to begin.
              </p>
            </div>
          )}
        </section>
      </div>

      <footer className="leaf-footer">
        <span>🌾</span>
        <p>
          KrishiConnect helps farmers inspect crop symptoms and organise
          their next steps.
        </p>
      </footer>
    </main>
  );
}