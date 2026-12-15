import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { checkLocalLogin, getLocalUsers, registerLocalUser } from "../data/localStore.js";
import roleConfig from "../data/roleConfig.json";
import { useRole } from "../components/RoleContext.jsx";

const copy = {
  login: { title: "Log in", button: "Log in" },
  register: { title: "Create an account", button: "Register" },
  forgot: { title: "Forgot password?", button: "Continue" },
};

export function AuthPage({ mode }) {
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");
  const navigate = useNavigate();
  const { logIn } = useRole();
  const isRegister = mode === "register";
  const isForgot = mode === "forgot";
  const hasAdminAccount = isRegister && getLocalUsers().some((profile) => profile.role === "Admin");

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");

    try {
      if (mode === "login") {
        const profile = await checkLocalLogin(email, password);
        if (profile?.pendingRole) {
          setMessageType("info");
          setMessage("Your profile does not have a role yet. An Admin or Manager must assign one in Staff Management on this browser before you can log in.");
          return;
        }
        if (!profile) {
          setMessageType("error");
          setMessage("Email or password is incorrect, or this profile is not registered in this browser.");
          return;
        }
        logIn(profile);
        navigate("/dashboard", { replace: true });
        return;
      }

      if (isRegister) {
        const confirmPassword = String(form.get("confirmPassword") ?? "");
        if (password !== confirmPassword) {
          setMessageType("error");
          setMessage("The passwords do not match.");
          return;
        }

        const result = await registerLocalUser({
          name: String(form.get("name") ?? ""),
          email,
          password,
          role: String(form.get("role") ?? ""),
        });

        if (!result.ok) {
          setMessageType("error");
          const errors = {
            exists: "This email is already registered in this browser. Try logging in.",
            name: "Enter a name between 2 and 60 characters.",
            email: "Enter a valid email address.",
            password: "Password must be between 8 and 128 characters.",
            role: "Choose Receptionist or Waiter as the demo role.",
            storage: "Could not save this profile in browser storage. Check browser storage settings.",
          };
          setMessage(errors[result.reason] || "Could not create the demo profile.");
          return;
        }

        setMessageType("success");
        setMessage(`Registration successful for ${result.profile.name} as ${result.profile.role}. Your demo profile is saved in this browser. You can now log in.`);
        formElement.reset();
        return;
      }

      setMessageType("info");
      setMessage("This demo does not send email or change passwords. A real reset needs a backend service.");
    } catch {
      setMessageType("error");
      setMessage("Something went wrong in this browser. Please try again.");
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
          <Link className="brand auth-brand" to="/login">DineFlow</Link>
        <p className="section-label">INTERNSHIP DEMO</p>
        <h1>{copy[mode].title}</h1>
        <p className="muted">
          {isRegister ? "Create a sample profile for this browser." : isForgot
            ? "Enter the email for your demo profile."
            : "Log in to view your saved demo profile."}
        </p>

        <form className="form-stack" onSubmit={handleSubmit}>
          {isRegister && (
            <label>Full name
              <input name="name" autoComplete="name" maxLength={60} required />
            </label>
          )}
          <label>Email address
            <input name="email" type="email" autoComplete="email" required />
          </label>
          {!isForgot && (
            <label>Password
              <input
                name="password"
                type="password"
                autoComplete={isRegister ? "new-password" : "current-password"}
                minLength={8}
                maxLength={128}
                required
              />
            </label>
          )}
          {isRegister && (
            <>
              <label>Demo role
                <select name="role" defaultValue={hasAdminAccount ? "" : "Admin"} disabled={!hasAdminAccount} required>
                  {hasAdminAccount
                    ? <option value="" disabled>Choose a role</option>
                    : <option value="Admin">Admin setup</option>}
                  {hasAdminAccount && <>
                    <option value="Receptionist">Receptionist</option>
                    <option value="Waiter">Waiter</option>
                  </>}
                </select>
              </label>
              <p className="field-note">{hasAdminAccount
                ? "Registration can create Waiter or Receptionist profiles. Only an Admin or Manager can assign Admin or Manager roles in Staff Management."
                : "The first profile in this browser becomes Admin so the local demo can be managed."}</p>
              <label>Confirm password
                <input name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={128} required />
              </label>
            </>
          )}
          <button className="button-primary" type="submit">{copy[mode].button}</button>
        </form>

        <p className={`form-message message-${messageType}`} role="status" aria-live="polite">{message}</p>
        {messageType === "success" && isRegister && <p><Link to="/login">Go to login</Link></p>}
        {mode === "login" && <p><Link to="/forgot-password">Forgot password?</Link></p>}
        {mode !== "login" && <p><Link to="/login">Back to login</Link></p>}
        {mode !== "register" && <p className="muted">New here? <Link to="/register">Create an account</Link></p>}
        {mode === "register" && <p className="muted">Already registered? <Link to="/login">Log in</Link></p>}
        <p className="demo-warning">Demo only. Do not use a password you use elsewhere.</p>
      </section>
    </main>
  );
}
