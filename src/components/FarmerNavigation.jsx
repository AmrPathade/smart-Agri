import { NavLink } from "react-router-dom";
// import { Wallet } from "lucide-react";
import {
  LayoutDashboard,
  MapPinned,
  Sprout,
  ScanSearch,
  UserRound,
  Wheat,
  Wallet,
  ChartColumnIncreasing,
} from "lucide-react";

import "./FarmerNavigation.css";

const navItems = [
  {
    label: "Dashboard",
    path: "/farmer/dashboard",
    Icon: LayoutDashboard,
    Icon: Wheat,
    end: true,
  },
  {
    label: "My Farms",
    path: "/farmer/farms",
    Icon: MapPinned,
  },
  {
    label: "Crop Management",
    path: "/farmer/crops",
    Icon: Sprout,
  },
  {
    label: "Leaf Diagnosis",
    path: "/farmer/diagnose",
    Icon: ScanSearch,
  },
  {
    label: "My Profile",
    path: "/farmer/profile",
    Icon: UserRound,
  },
  {
    label: "Earnings",
    path: "/farmer/earnings",
    Icon: Wallet,
  },
  {
    label: "Analytics",
    path: "/farmer/analytics",
    Icon: ChartColumnIncreasing,
  }
];

export default function FarmerNavigation() {
  return (
    <nav
      className="farmer-navigation"
      aria-label="Farmer navigation"
    >
      {navItems.map(({ label, path, Icon, end }) => (
        <NavLink
          key={path}
          to={path}
          end={end}
          className={({ isActive }) =>
            `farmer-nav-link${isActive ? " active" : ""}`
          }
        >
          <Icon size={18} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}