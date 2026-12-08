
import { useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { Sprout, ArrowLeft, Eye, EyeOff } from "lucide-react";

const roles = {
  farmer: "Farmer",
  buyer: "Buyer",
  transport: "Transport Owner",
};

const API_BASE_URL = "http://localhost:5000/api";

const languages = ["Hindi", "Marathi", "English"];

export default function AuthPage() {
  const { role, mode } = useParams();

  const [showPassword, setShowPassword] = useState(false);
  const [loginMethod, setLoginMethod] = useState("password");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");

  const isRegister = mode === "register";
  const isLogin = mode === "login";
  const isForgot = mode === "forgot-password";
  const validRole = Object.hasOwn(roles, role);
  const validMode = isRegister || isLogin || isForgot;

  function showInfo(text, type = "info") {
    setMessage(text);
    setMessageType(type);
  }

const navigate = useNavigate();

async function handleSubmit(event) {
  event.preventDefault();
  setMessage("");

  const form = new FormData(event.currentTarget);
  const data = Object.fromEntries(form.entries());

  if (isForgot) {
    showInfo(
      "Password reset will be available after email service integration."
    );
    return;
  }

  if (isLogin && loginMethod === "otp") {
    showInfo(
      "OTP login is not connected yet. Use Email Login for now."
    );
    return;
  }

  if (isRegister) {
    if (data.password !== data.confirmPassword) {
      showInfo("Passwords do not match.", "error");
      return;
    }

    // Backend expects preferredLanguage, not language.
    if (data.language) {
      data.preferredLanguage = data.language;
      delete data.language;
    }

    data.role = role;
  } else {
    // Login API needs only email, password and role.
    data.role = role;
  }

  try {
    const endpoint = isRegister ? "register" : "login";

    const response = await fetch(
      `${API_BASE_URL}/auth/${endpoint}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      showInfo(
        result.message || "Request failed. Please try again.",
        "error"
      );
      return;
    }

    if (!result.token || !result.user) {
      showInfo("The server returned an incomplete response.", "error");
      return;
    }

    // Demo session storage; not the final production security design.
    sessionStorage.setItem("kc_token", result.token);
    sessionStorage.setItem(
      "kc_user",
      JSON.stringify(result.user)
    );

    navigate(`/${result.user.role}/dashboard`, {
      replace: true,
    });
  } catch (error) {
    console.error("Authentication request failed:", error);

    showInfo(
      "Cannot connect to the backend. Check that the server is running on port 5000.",
      "error"
    );
  }
}




  if (!validRole || !validMode) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <h1>Page not found</h1>
          <Link to="/">Return to home</Link>
        </section>
      </main>
    );
  }

  const title = roles[role];

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link to="/" className="back-link">
          <ArrowLeft size={17} /> Back to home
        </Link>

        <div className="auth-logo">
          <Sprout size={32} />
        </div>

        <span className="eyebrow">{title.toUpperCase()} ACCOUNT</span>

        <h1>
          {isRegister
            ? "Create your account"
            : isForgot
              ? "Reset your password"
              : "Welcome back"}
        </h1>

        <p className="auth-description">
          {isRegister
            ? `Join KrishiConnect as a ${title}.`
            : isForgot
              ? "Enter your registered email to begin password recovery."
              : `Access your ${title} account securely.`}
        </p>

        {isLogin && (
          <>
            <div className="method-switch">
              <button
                type="button"
                className={loginMethod === "password" ? "method-active" : ""}
                onClick={() => {
                  setLoginMethod("password");
                  setMessage("");
                }}
              >
                Email Login
              </button>

              <button
                type="button"
                className={loginMethod === "otp" ? "method-active" : ""}
                onClick={() => {
                  setLoginMethod("otp");
                  setMessage("");
                }}
              >
                Phone OTP
              </button>
            </div>
          </>
        )}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <label htmlFor="name">Full name *</label>
              <input
                id="name"
                name="name"
                placeholder="Enter your full name"
                autoComplete="name"
                minLength={2}
                required
              />

              <label htmlFor="email">Email address *</label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                required
              />

              <label htmlFor="mobile">Mobile number *</label>
              <input
                id="mobile"
                name="mobile"
                type="tel"
                placeholder="10-digit Indian mobile number"
                autoComplete="tel"
                pattern="[6-9][0-9]{9}"
                title="Enter a valid 10-digit Indian mobile number"
                required
              />

              {role === "farmer" && (
                <>
                  <label htmlFor="village">Village *</label>
                  <input
                    id="village"
                    name="village"
                    placeholder="Enter village"
                    required
                  />

                  <label htmlFor="district">District *</label>
                  <input
                    id="district"
                    name="district"
                    placeholder="Enter district"
                    required
                  />

                  <label htmlFor="state">State *</label>
                  <input
                    id="state"
                    name="state"
                    placeholder="Enter state"
                    defaultValue="Maharashtra"
                    required
                  />

                  <label htmlFor="language">Preferred language</label>
                  <select id="language" name="language" defaultValue="Marathi">
                    {languages.map((language) => (
                      <option key={language} value={language}>
                        {language}
                      </option>
                    ))}
                  </select>
                </>
              )}

              {role === "buyer" && (
                <>
                  <label htmlFor="businessName">
                    Business / Organization name
                  </label>
                  <input
                    id="businessName"
                    name="businessName"
                    placeholder="Shop or company name"
                  />

                  <label htmlFor="buyerType">Buyer type *</label>
                  <select
                    id="buyerType"
                    name="buyerType"
                    defaultValue=""
                    required
                  >
                    <option value="" disabled>
                      Select buyer type
                    </option>
                    <option value="individual">Individual</option>
                    <option value="retailer">Retailer</option>
                    <option value="wholesaler">Wholesaler</option>
                    <option value="processor">Food processor</option>
                    <option value="restaurant">Restaurant / Hotel</option>
                  </select>

                  <label htmlFor="address">Business / Home address *</label>
                  <input
                    id="address"
                    name="address"
                    placeholder="Enter address"
                    required
                  />
                </>
              )}

              {role === "transport" && (
                <>
                  <label htmlFor="address">Address *</label>
                  <input
                    id="address"
                    name="address"
                    placeholder="House number, street or area"
                    required
                  />

                  <label htmlFor="city">Village / City *</label>
                  <input
                    id="city"
                    name="city"
                    placeholder="Enter village or city"
                    required
                  />

                  <label htmlFor="district">District *</label>
                  <input
                    id="district"
                    name="district"
                    placeholder="Enter district"
                    required
                  />

                  <label htmlFor="state">State *</label>
                  <input
                    id="state"
                    name="state"
                    placeholder="Enter state"
                    defaultValue="Maharashtra"
                    required
                  />
                </>
              )}
            </>
          )}

          {isForgot && (
            <>
              <label htmlFor="email">Registered email *</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
              />
            </>
          )}

          {isLogin && loginMethod === "password" && (
            <>
              <label htmlFor="email">Email address *</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
              />

              <label htmlFor="password">Password *</label>
              <div className="password-field">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  className="eye-btn"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>

              <div className="forgot-link">
                <Link to={`/${role}/forgot-password`}>
                  Forgot password?
                </Link>
              </div>
            </>
          )}

          {isLogin && loginMethod === "otp" && (
            <>
              <label htmlFor="mobile">Mobile number *</label>
              <input
                id="mobile"
                name="mobile"
                type="tel"
                autoComplete="tel"
                pattern="[6-9][0-9]{9}"
                placeholder="Enter your registered mobile"
                required
              />
              <p className="security-note">
                OTP delivery will be enabled after backend and SMS provider
                integration.
              </p>
            </>
          )}

          {isRegister && (
            <>
              <label htmlFor="password">Create password *</label>
              <div className="password-field">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  className="eye-btn"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>

              <label htmlFor="confirmPassword">Confirm password *</label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter your password"
                minLength={8}
                required
              />
            </>
          )}

          {message && (
            <p className={`form-message ${messageType}`} role="status">
              {message}
            </p>
          )}

          <button type="submit" className="primary-btn submit-btn">
            {isRegister
              ? "Create account"
              : isForgot
                ? "Request password reset"
                : loginMethod === "otp"
                  ? "Continue with phone"
                  : "Login securely"}
          </button>
        </form>

        {isLogin && (
          <button
            type="button"
            className="google-btn"
            onClick={() =>
              showInfo(
                "Google sign-in will be enabled after provider configuration and backend integration."
              )
            }
          >
            Continue with Google
          </button>
        )}

        <div className="auth-switch">
          {isRegister ? (
            <>
              Already registered?{" "}
              <Link to={`/${role}/login`}>Login</Link>
            </>
          ) : isForgot ? (
            <>
              Remembered your password?{" "}
              <Link to={`/${role}/login`}>Login</Link>
            </>
          ) : (
            <>
              New to KrishiConnect?{" "}
              <Link to={`/${role}/register`}>Create account</Link>
            </>
          )}
        </div>

        <p className="security-note">
          Keep your password private. Never share your OTP.
        </p>
      </section>
    </main>
  );
}
