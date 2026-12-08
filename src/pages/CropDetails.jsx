import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, CheckCircle2, Sprout } from "lucide-react";
import FarmerNavigation from "../components/FarmerNavigation.jsx";
import "./CropDetails.css";

const API_URL = "http://localhost:5000";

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

function formatLabel(value = "") {
  return String(value)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function CropDetails() {
  const { cropId } = useParams();

  const [crop, setCrop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [updatingTaskId, setUpdatingTaskId] = useState("");

  const loadCrop = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = sessionStorage.getItem("kc_token");

      if (!token) {
        throw new Error("Login session not found. Please log in again.");
      }

      const response = await fetch(
        `${API_URL}/api/crops/${encodeURIComponent(cropId)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success || !data.crop) {
        throw new Error(data.message || "Could not load crop details.");
      }

      setCrop(data.crop);
    } catch (err) {
      setError(err.message || "Unable to load crop details.");
    } finally {
      setLoading(false);
    }
  }, [cropId]);

  useEffect(() => {
    loadCrop();
  }, [loadCrop]);

  async function completeTask(task) {
    if (!task._id) {
      setError("This calendar task does not have an update ID.");
      return;
    }

    const token = sessionStorage.getItem("kc_token");

    if (!token) {
      setError("Login session not found. Please log in again.");
      return;
    }

    setUpdatingTaskId(task._id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/api/crops/${encodeURIComponent(cropId)}/tasks/${encodeURIComponent(task._id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: "completed",
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not update the calendar task.");
      }

      const updatedTask = data.task;

      setCrop((current) => {
        if (!current) return current;

        return {
          ...current,
          calendarTasks: (current.calendarTasks || []).map((item) =>
            item._id === task._id
              ? {
                  ...item,
                  ...(updatedTask || {}),
                  status: "completed",
                }
              : item
          ),
        };
      });

      setSuccess("Calendar task marked as completed.");
    } catch (err) {
      setError(err.message || "Unable to update this task.");
    } finally {
      setUpdatingTaskId("");
    }
  }

  if (loading) {
    return (
      <main className="crop-detail-page">
        <FarmerNavigation />
        <p className="crop-detail-message">Loading crop details...</p>
      </main>
    );
  }

  if (!crop) {
    return (
      <main className="crop-detail-page">
        <FarmerNavigation />

        <div className="crop-detail-alert crop-detail-error">
          {error || "Crop not found."}
        </div>

        <Link to="/farmer/crops" className="crop-detail-back">
          <ArrowLeft size={17} /> Back to Crop Management
        </Link>
      </main>
    );
  }

  const farmName =
    crop.farm && typeof crop.farm === "object"
      ? crop.farm.farmName || crop.farm.farmId || "Farm"
      : "Farm";

  const tasks = Array.isArray(crop.calendarTasks)
    ? crop.calendarTasks
    : [];

  const completedTasks = tasks.filter(
    (task) => task.status === "completed"
  ).length;

  const seedDetails = [
    ["Seed variety", crop.seedVariety],
    ["Seed brand", crop.seedBrand],
    ["Seed source", crop.seedSource],
    ["Seed lot number", crop.seedLotNumber],
    ["Sowing method", crop.sowingMethod],
    ["Seed quantity", crop.seedQuantityKg != null
      ? `${crop.seedQuantityKg} kg`
      : null],
    ["Seed rate", crop.seedRatePerAreaUnit != null
      ? `${crop.seedRatePerAreaUnit} per ${crop.areaUnit || "area unit"}`
      : null],
    ["Seed treatment notes", crop.seedTreatmentNotes],
  ];

  return (
    <main className="crop-detail-page">
      <FarmerNavigation />

      <Link to="/farmer/crops" className="crop-detail-back">
        <ArrowLeft size={17} />
        Back to Crop Management
      </Link>

      <header className="crop-detail-header">
        <div className="crop-detail-title-icon">
          <Sprout size={30} />
        </div>

        <div className="crop-detail-heading">
          <p className="crop-detail-eyebrow">CROP INFORMATION</p>
          <h1>{crop.cropType || "Crop Details"}</h1>
          <p>
            {farmName}
            {crop.cropId ? ` · ${crop.cropId}` : ""}
          </p>
        </div>

        <span
          className={`crop-detail-status status-${crop.status || "planned"}`}
        >
          {formatLabel(crop.status || "planned")}
        </span>
      </header>

      {error && (
        <div className="crop-detail-alert crop-detail-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="crop-detail-alert crop-detail-success" role="status">
          {success}
        </div>
      )}

      <section className="crop-detail-stats">
        <article className="crop-detail-stat">
          <span>Season</span>
          <strong>{formatLabel(crop.season || "Not set")}</strong>
        </article>

        <article className="crop-detail-stat">
          <span>Cultivation area</span>
          <strong>
            {crop.area ?? "—"} {crop.areaUnit || "acres"}
          </strong>
        </article>

        <article className="crop-detail-stat">
          <span>Sowing date</span>
          <strong>{formatDate(crop.sowingDate)}</strong>
        </article>

        <article className="crop-detail-stat">
          <span>Expected harvest</span>
          <strong>{formatDate(crop.expectedHarvestDate)}</strong>
        </article>
      </section>

      <div className="crop-detail-columns">
        <section className="crop-detail-panel">
          <div className="crop-detail-panel-heading">
            <span className="crop-detail-panel-icon">🌱</span>
            <div>
              <h2>Seed information</h2>
              <p>Recorded details for this crop.</p>
            </div>
          </div>

          <div className="crop-seed-list">
            {seedDetails.map(([label, value]) => (
              <div className="crop-seed-row" key={label}>
                <span>{label}</span>
                <strong>
                  {value !== undefined && value !== null && value !== ""
                    ? String(value)
                    : "Not provided"}
                </strong>
              </div>
            ))}
          </div>
        </section>

        <section className="crop-detail-panel">
          <div className="crop-detail-panel-heading">
            <span className="crop-detail-panel-icon">
              <CalendarDays size={24} />
            </span>
            <div>
              <h2>Growing calendar</h2>
              <p>Track your crop's planned activities.</p>
            </div>
          </div>

          <div className="crop-calendar-progress">
            <div>
              <strong>{completedTasks} of {tasks.length}</strong>
              <span> tasks completed</span>
            </div>

            <div className="crop-calendar-progress-track">
              <div
                className="crop-calendar-progress-fill"
                style={{
                  width: tasks.length
                    ? `${(completedTasks / tasks.length) * 100}%`
                    : "0%",
                }}
              />
            </div>
          </div>

          {tasks.length === 0 ? (
            <div className="crop-calendar-no-tasks">
              <CalendarDays size={28} />
              <p>No calendar tasks are available for this crop yet.</p>
            </div>
          ) : (
            <div className="crop-detail-tasks">
              {tasks.map((task, index) => (
                <article
                  className="crop-detail-task"
                  key={task._id || `${task.title}-${index}`}
                >
                  <div
                    className={`crop-task-marker task-${task.status || "pending"}`}
                  >
                    {task.status === "completed"
                      ? <CheckCircle2 size={17} />
                      : <CalendarDays size={16} />}
                  </div>

                  <div className="crop-detail-task-content">
                    <div className="crop-detail-task-top">
                      <h3>{task.title || formatLabel(task.category || "Task")}</h3>

                      <span className={`crop-task-badge task-badge-${task.status || "pending"}`}>
                        {formatLabel(task.status || "pending")}
                      </span>
                    </div>

                    <p className="crop-task-date">
                      {formatDate(task.dueDate)}
                      {task.category ? ` · ${formatLabel(task.category)}` : ""}
                    </p>

                    {task.description && (
                      <p className="crop-task-description">
                        {task.description}
                      </p>
                    )}

                    {task.status !== "completed" &&
                      task.status !== "skipped" && (
                        <button
                          type="button"
                          className="crop-task-complete-button"
                          disabled={
                            updatingTaskId === task._id || !task._id
                          }
                          onClick={() => completeTask(task)}
                        >
                          {updatingTaskId === task._id
                            ? "Updating..."
                            : "Mark completed"}
                        </button>
                      )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}