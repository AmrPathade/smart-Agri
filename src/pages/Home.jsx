
import { Link } from "react-router-dom";
import { Sprout, Tractor, ShoppingBasket } from "lucide-react";

const roles = [
  {
    id: "farmer",
    name: "Farmer",
    icon: Sprout,
    description: "Manage farms, crops and sell produce.",
  },
  {
    id: "buyer",
    name: "Buyer",
    icon: ShoppingBasket,
    description: "Discover fresh produce directly from farmers.",
  },
  {
    id: "transport",
    name: "Transport Owner",
    icon: Tractor,
    description: "Manage vehicles and delivery requests.",
  },
];

export default function Home() {
  return (
    <main className="home">
      <nav className="navbar">
        <Link to="/" className="brand">
          <Sprout size={28} />
          KrishiConnect
        </Link>
        <span className="nav-tag">Farm to Market</span>
      </nav>

      <section className="hero">
        <span className="eyebrow">SMART AGRICULTURE PLATFORM</span>
        <h1>Grow together.<br /><span>Connect smarter.</span></h1>
        <p>
          One platform connecting farmers, buyers and
          transport owners for a better agricultural future.
        </p>
      </section>

      <section className="roles">
        <h2>Get started with KrishiConnect</h2>
        <p className="section-subtitle">
          Select your role to continue
        </p>

        <div className="role-grid">
          {roles.map((role) => {
            const Icon = role.icon;

            return (
              <article className="role-card" key={role.id}>
                <div className="role-icon">
                  <Icon size={30} />
                </div>

                <h3>{role.name}</h3>
                <p>{role.description}</p>

                <Link
                  className="primary-btn"
                  to={`/${role.id}/register`}
                >
                  Create account
                </Link>

                <div className="login-link">
                  Already registered?{" "}
                  <Link to={`/${role.id}/login`}>
                    Login
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <footer>
        © 2026 KrishiConnect · Connecting India's agriculture
      </footer>
    </main>
  );
}
