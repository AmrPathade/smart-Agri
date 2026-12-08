
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import FarmerProfile from "./pages/FarmerProfile";
import FarmManagement from "./pages/FarmManagement";
import CropManagement from "./pages/CropManagement.jsx";
import LeafDiseaseDiagnosis from "./pages/LeafDiseaseDiagnosis.jsx";
import CropDetails from "./pages/CropDetails.jsx";
import HarvestManagement from "./pages/HarvestManagement.jsx";
import SellProduce from "./pages/SellProduce";
import Order from "./pages/Orders.jsx";
import Earnings from "./pages/Earnings.jsx";
import Analytics from "./pages/Analytics.jsx";
import Marketplace from "./pages/Marketplace.jsx";
import Cart from "./pages/Cart.jsx";
import Checkout from "./pages/Checkout.jsx";
import BuyerOrders from "./pages/BuyerOrders.jsx";
import MyOrders from "./pages/MyOrders.jsx";
import BuyerPayment from "./pages/BuyerPayments.jsx";
import Wishlist from "./pages/Wishlist.jsx";
import TransportBooking from "./pages/BookTransport.jsx";
import TransportRequests from "./pages/TransportRequests.jsx";
import MyVehicles from "./pages/MyVehicles.jsx";
import BuyerTransportOverview from "./components/BuyerTransportOverview.jsx";
import ActiveTrips from "./pages/ActiveTrips.jsx";
import TransportEarnings from "./pages/TransportEarnings";
import TransportProfile from "./pages/TransportProfile";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />

        {/* Authentication */}
        <Route
          path="/:role/:mode"
          element={<AuthPage />}
        />

        {/* Dashboard */}
        <Route
          path="/:role/dashboard"
          element={<Dashboard />}
        />

        {/* Farmer modules */}
        <Route
          path="/farmer/farms"
          element={<FarmManagement />}
        />

        <Route
          path="/farmer/crops"
          element={<CropManagement />}
        />

        {/* Crop details before wildcard */}
        <Route
          path="/farmer/crops/:cropId"
          element={<CropDetails />}
        />

        <Route
          path="/farmer/profile"
          element={<FarmerProfile />}
        />

        <Route
          path="/farmer/diagnose"
          element={<LeafDiseaseDiagnosis />}
        />

        {/* Keep fallback last */}
        <Route path="*" element={<Home />} />

        <Route
          path="/farmer/harvests"
          element={<HarvestManagement />}
        />

        <Route path="/farmer/sell-produce" element={<SellProduce />} />
        <Route path="/farmer/orders" element={<Order />} />
        <Route path="/farmer/earnings" element={<Earnings />} />
        <Route path="/farmer/analytics" element={<Analytics />} />
        <Route path="/buyer/marketplace" element={<Marketplace />} />
        <Route path="/buyer/cart" element={<Cart />} />
        <Route path="/buyer/checkout" element={<Checkout />} />
        <Route path="/buyer/orders" element={<BuyerOrders />} />
        <Route path="/buyer/myorders" element={<MyOrders />} />
        <Route path="/buyer/payments" element={<BuyerPayment />} />
        <Route path="/buyer/wishlist" element={<Wishlist />} />
        <Route path="/buyer/bookings" element={<TransportBooking />} />
        <Route path="/transport/requests" element={<TransportRequests />} />
        <Route path="/transport/vehicles" element={<MyVehicles />} />
        <Route
          path="/buyer/available-transport"
          element={<BuyerTransportOverview />}
        />
        <Route path="/transport/active-trips" element={<ActiveTrips />} />
        <Route path="/transport/earnings" element={<TransportEarnings />} />
        <Route
          path="/transport/profile"
          element={<TransportProfile />}
        />
      </Routes>
    </BrowserRouter>
  );
}
