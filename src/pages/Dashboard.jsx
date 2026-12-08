
import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import {
  Sprout,
  LogOut,
  MapPinned,
  Wheat,
  CalendarDays,
  CircleCheck,
  Plus,
  ArrowUpRight,
  CloudSun,
  Leaf,
  AlertCircle,
  RefreshCw,
  ClipboardList,
  ScanSearch,
  UserRound,
  Tractor,
  ShoppingBasket,
  Store,
  ChevronRight,
  Heart,
  CreditCard,
} from "lucide-react";

import FarmerNavigation from "../components/FarmerNavigation.jsx";
import "./Dashboard.css";

const API_BASE_URL = "http://localhost:5000/api";

const dashboardInfo = {
  farmer: {
    title: "Farmer Dashboard",
    description: "Your farm activity, crops and important tasks at a glance.",
  },
  buyer: {
    title: "Buyer Dashboard",
    description: "Discover agricultural produce from farmers.",
  },
  transport: {
    title: "Transport Owner Dashboard",
    description: "Manage vehicles and delivery requests.",
  },
};

const formatDate = (value) => {
  if (!value) return "Date not set";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date not set";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
};

const titleCase = (value = "") =>
  value.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function Dashboard() {
  const navigate = useNavigate();
  const { role: routeRole } = useParams();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dashboardLoading, setDashboardLoading] = useState(false);

  const [farms, setFarms] = useState([]);
  const [crops, setCrops] = useState([]);
  const [orders, setOrders] = useState([]);
  const [dataError, setDataError] = useState("");


  useEffect(() => {
    const token = sessionStorage.getItem("kc_token");
    let active = true;

    if (!token) {
      setLoading(false);
      return () => {
        active = false;
      };
    }

    async function verifySession() {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const result = await response.json();

        if (!response.ok || !result?.success || !result?.user) {
          throw new Error(
            result?.message || "Session verification failed."
          );
        }

        if (active) {
          setUser(result.user);
          sessionStorage.setItem(
            "kc_user",
            JSON.stringify(result.user)
          );
        }
      } catch {
        if (active) {
          sessionStorage.removeItem("kc_token");
          sessionStorage.removeItem("kc_user");
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    verifySession();

    return () => {
      active = false;
    };
  }, []);

  async function loadFarmerData() {
    const token = sessionStorage.getItem("kc_token");

    if (!token) return;

    setDashboardLoading(true);
    setDataError("");

    try {
      const headers = {
        Authorization: `Bearer ${token}`,
      };

      // const [farmResponse, cropResponse] = await Promise.all([
      //   fetch(`${API_BASE_URL}/farms`, { headers }),
      //   fetch(`${API_BASE_URL}/crops`, { headers }),
      // ]);


      const [farmResponse, cropResponse, orderResponse] =
        await Promise.all([
          fetch(`${API_BASE_URL}/farms`, { headers }),
          fetch(`${API_BASE_URL}/crops`, { headers }),
          fetch(`${API_BASE_URL}/orders`, { headers }),
        ]);


      if (
        farmResponse.status === 401 ||
        cropResponse.status === 401
      ) {
        sessionStorage.removeItem("kc_token");
        sessionStorage.removeItem("kc_user");
        setUser(null);
        navigate("/", { replace: true });
        return;
      }

      const [farmResult, cropResult, orderResult] =
        await Promise.all([
          farmResponse.json(),
          cropResponse.json(),
          orderResponse.json(),
        ]);



      if (!farmResponse.ok || farmResult?.success === false) {
        throw new Error(
          farmResult?.message || "Unable to load your farms."
        );
      }

      if (!cropResponse.ok || cropResult?.success === false) {
        throw new Error(
          cropResult?.message || "Unable to load your crops."
        );
      }

      setFarms(farmResult?.farms || []);
      setCrops(cropResult?.crops || []);
      if (orderResponse.ok) {
        setOrders(orderResult?.orders || []);
      } else {
        setOrders([]);
      }
    } catch (error) {
      setDataError(
        error.message || "Could not load dashboard information."
      );
    } finally {
      setDashboardLoading(false);
    }
  }

  useEffect(() => {
    if (user?.role === "farmer") {
      loadFarmerData();
    }
  }, [user?.role]);

  const taskSummary = useMemo(() => {
    const tasks = crops.flatMap((crop) =>
      (crop.calendarTasks || []).map((task) => ({
        ...task,
        cropName: crop.cropType,
        cropId: crop.cropId,
      }))
    );

    const pending = tasks.filter(
      (task) => task.status === "pending"
    );

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcoming = pending
      .filter(
        (task) =>
          task.dueDate &&
          new Date(task.dueDate) >= today
      )
      .sort(
        (a, b) =>
          new Date(a.dueDate) - new Date(b.dueDate)
      )
      .slice(0, 4);

    return {
      pending: pending.length,
      completed: tasks.filter(
        (task) => task.status === "completed"
      ).length,
      upcoming,
    };
  }, [crops]);

  const growingCrops = crops.filter(
    (crop) => crop.status === "growing"
  ).length;


  const paidOrders = orders.filter(
    (order) => order.paymentStatus === "paid"
  );

  const pendingOrders = orders.filter(
    (order) => order.paymentStatus === "pending"
  );

  const totalEarnings = paidOrders.reduce(
    (sum, order) => sum + Number(order.totalAmount || 0),
    0
  );

  const pendingAmount = pendingOrders.reduce(
    (sum, order) => sum + Number(order.totalAmount || 0),
    0
  );

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);

  const recentCrops = [...crops]
    .sort(
      (a, b) =>
        new Date(b.createdAt) - new Date(a.createdAt)
    )
    .slice(0, 4);

  function handleLogout() {
    sessionStorage.removeItem("kc_token");
    sessionStorage.removeItem("kc_user");
    navigate("/", { replace: true });
  }

  if (loading) {
    return (
      <main className="kc-loading-screen">
        <div className="kc-loading-mark">
          <Sprout size={28} />
        </div>
        <p>Verifying your KrishiConnect session...</p>
      </main>
    );
  }

  if (!user || !dashboardInfo[user.role]) {
    return <Navigate to="/" replace />;
  }

  if (routeRole !== user.role) {
    return (
      <Navigate
        to={`/${user.role}/dashboard`}
        replace
      />
    );
  }

  if (user.role !== "farmer") {
    const roleItems =
      user.role === "buyer"
        ? [
          "Marketplace",
          "My Orders",
          "Wishlist",
          "Payments",
          "Available Transport",
        ]
        : [
          "My Vehicles",
          "Transport Requests",
          "Active Trips",
          "Earnings",
          "Earnings",
        ];



    return (
      <main className="dashboard-page">
        <header className="dashboard-header">
          <Link
            to={`/${user.role}/dashboard`}
            className="brand"
          >
            <Sprout size={26} />
            KrishiConnect
          </Link>

          <button
            className="logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={17} />
            Logout
          </button>
        </header>

        <section className="dashboard-content">
          <span className="eyebrow">
            {user.role.toUpperCase()} ACCOUNT
          </span>

          <h1>Welcome, {user.name}!</h1>

          <p>
            {dashboardInfo[user.role].description}
          </p>

          <div className="dashboard-profile">
            <div>
              <span className="profile-label">
                Registered email
              </span>
              <strong>{user.email}</strong>
            </div>

            <div>
              <span className="profile-label">
                Account role
              </span>
              <strong>
                {dashboardInfo[user.role].title}
              </strong>
            </div>
          </div>

          <h2>Your workspace</h2>




          <div className="dashboard-grid">
            {roleItems.map((item) =>
              user.role === "buyer" && item === "Marketplace" ? (
                <Link
                  to="/buyer/marketplace"
                  className="dashboard-card"
                  key={item}
                  style={{ textDecoration: "none", color: "inherit" }}
                >
                  <div className="role-icon">
                    <Store size={24} />
                  </div>

                  <h3>Marketplace</h3>

                  <p>
                    Explore fresh produce listed by farmers
                    and purchase crops directly.
                  </p>

                  <span className="dashboard-card-link">
                    Explore Marketplace
                    <ChevronRight size={16} />
                  </span>
                </Link>
              ) : user.role === "buyer" && item === "My Orders" ? (
                <Link
                  to="/buyer/orders"
                  className="dashboard-card"
                  key={item}
                  style={{ textDecoration: "none", color: "inherit" }}
                >
                  <div className="role-icon">
                    <ClipboardList size={24} />
                  </div>

                  <h3>My Orders</h3>

                  <p>
                    Track purchased crops, payments and delivery updates.
                  </p>

                  <span className="dashboard-card-link">
                    View Orders
                    <ChevronRight size={16} />
                  </span>
                </Link>
              ) : user.role === "buyer" && item === "Wishlist" ? (
                <Link
                  to="/buyer/wishlist"
                  className="dashboard-card"
                  key={item}
                  style={{ textDecoration: "none", color: "inherit" }}
                >
                  <div className="role-icon">
                    <Heart size={24} />
                  </div>

                  <h3>My Wishlist</h3>

                  <p>
                    View your saved crops and products for future purchases.
                  </p>

                  <span className="dashboard-card-link">
                    View Wishlist
                    <ChevronRight size={16} />
                  </span>
                </Link>
              ) : user.role === "buyer" && item === "Payments" ? (
                <Link
                  to="/buyer/payments"
                  className="dashboard-card"
                  key={item}
                  style={{ textDecoration: "none", color: "inherit" }}
                >
                  <div className="role-icon">
                    <CreditCard size={24} />
                  </div>

                  <h3>Payments</h3>

                  <p>
                    Check your transaction history, payment status and spending.
                  </p>

                  <span className="dashboard-card-link">
                    View Payments
                    <ChevronRight size={16} />
                  </span>
                </Link>
              ) : user.role === "transport" && item === "Earnings" ? (
                <Link to="/transport/earnings">
                  Earnings
                </Link>
              ) : user.role === "buyer" && item === "Available Transport" ? (
                <Link
                  to="/buyer/available-transport"
                  className="dashboard-card"
                  key={item}
                  style={{ textDecoration: "none", color: "inherit" }}
                >
                  <div className="role-icon">
                    <Tractor size={24} />
                  </div>

                  <h3>Available Transport</h3>

                  <p>
                    Find available tractors, pickups, trucks and mini trucks
                    for crop delivery.
                  </p>

                  <span className="dashboard-card-link">
                    Find Transport
                    <ChevronRight size={16} />
                  </span>
                </Link>
              ) : user.role === "transport" && item === "My Vehicles" ? (
                <Link
                  to="/transport/vehicles"
                  className="dashboard-card"
                  key={item}
                  style={{ textDecoration: "none", color: "inherit" }}
                >
                  <div className="role-icon">
                    <Tractor size={24} />
                  </div>

                  <h3>My Vehicles</h3>

                  <p>Manage your registered vehicles and availability.</p>

                  <span className="dashboard-card-link">
                    Manage Vehicles
                    <ChevronRight size={16} />
                  </span>
                </Link>
              ) : user.role === "transport" && item === "Transport Requests" ? (
                <Link
                  to="/transport/requests"
                  className="dashboard-card"
                  key={item}
                  style={{ textDecoration: "none", color: "inherit" }}
                >
                  <div className="role-icon">
                    <ClipboardList size={24} />
                  </div>

                  <h3>Transport Requests</h3>

                  <p>View and manage incoming transport bookings.</p>

                  <span className="dashboard-card-link">
                    View Requests
                    <ChevronRight size={16} />
                  </span>
                </Link>
              ) : user.role === "transport" && item === "Active Trips" ? (
                <Link to="/transport/active-trips" className="dashboard-card">
                  <div className="dashboard-card-content">
                    <h3>Active Trips</h3>
                    <p>Manage your accepted trips and delivery status.</p>
                  </div>
                </Link>
              ) :
                (
                  <article className="dashboard-card" key={item}>
                    <div className="role-icon">
                      <Sprout size={24} />
                    </div>

                    <h3>{item}</h3>

                    <p>
                      This module will be developed in the next stages.
                    </p>
                  </article>
                )
            )}
          </div>



        </section>
      </main>
    );
  }

  return (
    <main className="dashboard-page farmer-dashboard-page">
      <header className="dashboard-header">
        <Link
          to="/farmer/dashboard"
          className="brand"
        >
          <Sprout size={28} />
          KrishiConnect
        </Link>

        <div className="dashboard-header-actions">
          <span className="dashboard-role-pill">
            <Leaf size={15} />
            Farmer workspace
          </span>

          <button
            className="logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={17} />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <div className="farmer-dashboard-shell">
        <FarmerNavigation />

        <section className="farmer-dashboard-content">
          <div className="farmer-module-buttons">
            <Link
              to="/farmer/harvests"
              className="module-btn harvest-btn"
            >
              <Wheat size={18} />
              Harvest Management
              <ChevronRight size={16} />
            </Link>

            <Link
              to="/farmer/sell-produce"
              className="module-btn sell-btn"
            >
              <ShoppingBasket size={18} />
              Sell Produce
              <ChevronRight size={16} />
            </Link>
          </div>

          <div className="farmer-welcome-row">
            <div>
              <span className="eyebrow">
                FARMER WORKSPACE
              </span>

              <h1>
                Good day,{" "}
                {user.name?.split(" ")[0] || "Farmer"}
                <span className="welcome-sprout">
                  {" "}🌱
                </span>
              </h1>

              <p>
                Here's what's happening with your
                farm today.
              </p>
            </div>

            <Link
              to="/farmer/farms"
              className="farmer-add-button"
            >
              <Plus size={18} />
              Add a farm
            </Link>
          </div>

          {dataError && (
            <div
              className="farmer-dashboard-alert"
              role="alert"
            >
              <AlertCircle size={18} />

              <span>{dataError}</span>

              <button onClick={loadFarmerData}>
                <RefreshCw size={15} />
                Retry
              </button>
            </div>
          )}

          <div className="farmer-stat-grid">
            <article className="farmer-stat-card stat-farms">
              <div className="farmer-stat-icon">
                <MapPinned size={21} />
              </div>

              <span>Total farms</span>

              <strong>
                {dashboardLoading ? "—" : farms.length}
              </strong>

              <small>Registered farm locations</small>
            </article>

            <article className="farmer-stat-card stat-crops">
              <div className="farmer-stat-icon">
                <Wheat size={21} />
              </div>

              <span>Total crops</span>

              <strong>
                {dashboardLoading ? "—" : crops.length}
              </strong>

              <small>Crop records added</small>
            </article>

            <article className="farmer-stat-card stat-growing">
              <div className="farmer-stat-icon">
                <Sprout size={21} />
              </div>

              <span>Growing crops</span>

              <strong>
                {dashboardLoading ? "—" : growingCrops}
              </strong>

              <small>Currently in growing stage</small>
            </article>

            <article className="farmer-stat-card stat-tasks">
              <div className="farmer-stat-icon">
                <CalendarDays size={21} />
              </div>

              <span>Pending tasks</span>

              <strong>
                {dashboardLoading
                  ? "—"
                  : taskSummary.pending}
              </strong>

              <small>
                {taskSummary.completed} tasks completed
              </small>
            </article>
          </div>
          <section className="farmer-earnings-overview">
            <div className="farmer-earnings-heading">
              <div>
                <span className="panel-kicker">
                  FINANCIAL OVERVIEW
                </span>
                <h2>Your Earnings</h2>
                <p>Track your crop sales and payment activity.</p>
              </div>

              <Link to="/farmer/earnings">
                View Earnings
                <ArrowUpRight size={17} />
              </Link>
            </div>

            <div className="farmer-earnings-cards">
              <article>
                <span>Total Earnings</span>
                <strong>{formatCurrency(totalEarnings)}</strong>
                <small>{paidOrders.length} successful payments</small>
              </article>

              <article>
                <span>Pending Payments</span>
                <strong>{formatCurrency(pendingAmount)}</strong>
                <small>{pendingOrders.length} payments awaiting confirmation</small>
              </article>
            </div>
          </section>

          <div className="farmer-dashboard-main-grid">
            <section className="farmer-panel farmer-quick-panel">
              <div className="farmer-panel-heading">
                <div>
                  <span className="panel-kicker">
                    GET STARTED
                  </span>

                  <h2>Quick actions</h2>
                </div>

                <CloudSun size={23} />
              </div>

              <div className="farmer-quick-actions">
                <Link to="/farmer/farms">
                  <span className="quick-action-icon">
                    <MapPinned size={20} />
                  </span>

                  <span>
                    <strong>Manage farms</strong>
                    <small>
                      Add or update your land details
                    </small>
                  </span>

                  <ArrowUpRight size={17} />
                </Link>

                <Link to="/farmer/crops">
                  <span className="quick-action-icon quick-crop">
                    <Wheat size={20} />
                  </span>

                  <span>
                    <strong>Manage crops</strong>
                    <small>
                      Add crops and track their growth
                    </small>
                  </span>

                  <ArrowUpRight size={17} />
                </Link>

                <Link to="/farmer/diagnose">
                  <span className="quick-action-icon quick-diagnose">
                    <ScanSearch size={20} />
                  </span>

                  <span>
                    <strong>Check crop health</strong>
                    <small>
                      Get a preliminary leaf assessment
                    </small>
                  </span>

                  <ArrowUpRight size={17} />
                </Link>

                <Link to="/farmer/profile">
                  <span className="quick-action-icon quick-profile">
                    <UserRound size={20} />
                  </span>

                  <span>
                    <strong>Update profile</strong>
                    <small>
                      Keep your contact details updated
                    </small>
                  </span>

                  <ArrowUpRight size={17} />
                </Link>

                <Link to="/farmer/harvests">
                  <span className="quick-action-icon quick-harvest">
                    <Wheat size={20} />
                  </span>

                  <span>
                    <strong>Harvest records</strong>
                    <small>
                      Track collected produce
                    </small>
                  </span>

                  <ArrowUpRight size={17} />
                </Link>

                <Link to="/farmer/sell-produce">
                  <span className="quick-action-icon quick-sell">
                    <Store size={20} />
                  </span>

                  <span>
                    <strong>Sell produce</strong>
                    <small>
                      Publish produce for buyers
                    </small>
                  </span>

                  <ArrowUpRight size={17} />
                </Link>
              </div>
            </section>

            <section className="farmer-panel farmer-task-panel">
              <div className="farmer-panel-heading">
                <div>
                  <span className="panel-kicker">
                    CROP CALENDAR
                  </span>

                  <h2>Upcoming tasks</h2>
                </div>

                <Link to="/farmer/crops">
                  View crops
                  <ArrowUpRight size={15} />
                </Link>
              </div>

              {dashboardLoading ? (
                <div className="farmer-empty-state">
                  Loading your crop tasks...
                </div>
              ) : taskSummary.upcoming.length ? (
                <div className="farmer-task-list">
                  {taskSummary.upcoming.map(
                    (task, index) => (
                      <div
                        className="farmer-task-item"
                        key={`${task.cropId}-${task._id || index}`}
                      >
                        <span className="task-date">
                          <strong>
                            {new Date(
                              task.dueDate
                            ).getDate()}
                          </strong>

                          <small>
                            {new Date(
                              task.dueDate
                            ).toLocaleString("en-IN", {
                              month: "short",
                            })}
                          </small>
                        </span>

                        <div>
                          <strong>{task.title}</strong>

                          <small>
                            {task.cropName} ·{" "}
                            {titleCase(task.category)}
                          </small>
                        </div>

                        <span className="task-status">
                          Pending
                        </span>
                      </div>
                    ))
                  }
                </div>
              ) : (
                <div className="farmer-empty-state">
                  <CircleCheck size={26} />

                  <strong>
                    You're all caught up
                  </strong>

                  <span>
                    No upcoming pending tasks found
                    in your crop calendar.
                  </span>
                </div>
              )}
            </section>
          </div>

          <section className="farmer-panel farmer-crops-panel">
            <div className="farmer-panel-heading">
              <div>
                <span className="panel-kicker">
                  YOUR CULTIVATION
                </span>

                <h2>Recently added crops</h2>
              </div>

              <Link to="/farmer/crops">
                Manage all crops
                <ArrowUpRight size={15} />
              </Link>
            </div>

            {dashboardLoading ? (
              <div className="farmer-empty-state">
                Loading crop records...
              </div>
            ) : recentCrops.length ? (
              <div className="farmer-recent-crops">
                {recentCrops.map((crop) => (
                  <article
                    className="farmer-recent-crop"
                    key={crop.cropId || crop._id}
                  >
                    <div className="recent-crop-icon">
                      <Wheat size={20} />
                    </div>

                    <div className="recent-crop-info">
                      <strong>
                        {titleCase(
                          crop.cropType || "Crop"
                        )}
                      </strong>

                      <small>
                        {crop.farm?.farmName ||
                          "Farm not available"}{" "}
                        · {crop.area} {crop.areaUnit}
                      </small>
                    </div>

                    <span
                      className={`crop-status crop-status-${crop.status || "planned"}`}
                    >
                      {titleCase(
                        crop.status || "planned"
                      )}
                    </span>

                    <small className="crop-date">
                      Added {formatDate(crop.createdAt)}
                    </small>
                  </article>
                ))}
              </div>
            ) : (
              <div className="farmer-empty-state">
                <Wheat size={26} />

                <strong>No crops added yet</strong>

                <span>
                  Add a crop to start tracking sowing,
                  growth and harvest tasks.
                </span>

                <Link
                  to="/farmer/crops"
                  className="farmer-empty-link"
                >
                  Add your first crop
                  <ArrowUpRight size={15} />
                </Link>
              </div>
            )}
          </section>

          <section className="farmer-bottom-banner">
            <div className="banner-icon">
              <Tractor size={25} />
            </div>

            <div>
              <strong>
                Your farm journey starts here
              </strong>

              <span>
                Keep your farm and crop details up
                to date to make the most of
                KrishiConnect.
              </span>
            </div>

            <Link to="/farmer/farms">
              Explore farms
              <ArrowUpRight size={16} />
            </Link>
          </section>

          <p className="farmer-dashboard-footnote">
            <ClipboardList size={14} />
            Dashboard figures are based on the farm
            and crop records saved in your account.
          </p>
        </section>
      </div>
    </main>
  );
}