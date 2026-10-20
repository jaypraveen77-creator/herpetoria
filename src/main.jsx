import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";

class AppErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error("Herpetoria UI error boundary caught an error:", error, info); }
  render() {
    if (this.state.error) return <main className="fatal-error" role="alert"><h1>Herpetoria could not display this page</h1><p>Your saved observations have not been deliberately cleared. Reload the application, or export a backup if the journal becomes available again.</p><details><summary>Technical details</summary><pre>{String(this.state.error?.message || this.state.error)}</pre></details><button type="button" onClick={() => window.location.reload()}>Reload application</button></main>;
    return this.props.children;
  }
}

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(error => console.warn("Offline cache could not be enabled:", error)));
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode><AppErrorBoundary><App /></AppErrorBoundary></React.StrictMode>
);
