import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <main className="auth-link-page">
      <section>
        <p className="auth-link-brand">ALTASH</p>
        <h1>Page not found</h1>
        <p className="auth-link-message">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          to="/"
          className="auth-link-back"
          style={{
            display: "inline-block",
            textDecoration: "none",
            textAlign: "center",
          }}
        >
          Back to store
        </Link>
      </section>
    </main>
  );
}
