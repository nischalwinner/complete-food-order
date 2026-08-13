import Link from "next/link";

export default function LandingPage() {
  return (
    <main style={{ fontFamily: "Inter, system-ui, -apple-system, Roboto, \"Segoe UI\", Arial", padding: "3rem", maxWidth: 980, margin: "0 auto" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", marginBottom: "2rem" }}>
        <div>
          <h1 style={{ margin: 0 }}>Restaurant Platform</h1>
          <p style={{ margin: 0, color: "#6b7280" }}>All-in-one operations: POS, reservations, kitchen, and restaurant marketing.</p>
        </div>
        <nav>
          <Link href="/dashboard" style={{ marginRight: 12 }}>Dashboard</Link>
          <Link href="/login" style={{ marginRight: 12 }}>Sign in</Link>
          <a href="/api/docs" target="_blank" rel="noreferrer">API</a>
        </nav>
      </header>

      <section style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: "2rem", alignItems: "center" }}>
        <div>
          <h2 style={{ marginTop: 0 }}>Manage restaurants, staff, orders and reservations.</h2>
          <p style={{ color: "#374151" }}>Fast onboarding for multi-tenant restaurant operations with role-based access control, tenant isolation, and a modular architecture built with NestJS, Next.js, Prisma, and Expo.</p>

          <div style={{ marginTop: "1.25rem", display: "flex", gap: "0.75rem" }}>
            <Link href="/dashboard" className="ui-button ui-button-primary">Open dashboard</Link>
            <a href="/api/docs" className="ui-button ui-button-ghost" target="_blank" rel="noreferrer">View API docs</a>
          </div>
        </div>

        <aside style={{ background: "#f8fafc", borderRadius: 8, padding: "1rem" }}>
          <h3 style={{ marginTop: 0 }}>Quick links</h3>
          <ul style={{ paddingLeft: "1rem", margin: 0 }}>
            <li><Link href="/dashboard">Dashboard (admin)</Link></li>
            <li><a href="/api/docs" target="_blank" rel="noreferrer">Swagger API</a></li>
            <li><a href="https://github.com/" target="_blank" rel="noreferrer">Repository</a></li>
          </ul>
        </aside>
      </section>

      <section style={{ marginTop: "2.5rem" }}>
        <h3>Project status</h3>
        <ul>
          <li>Core API, auth, and data models implemented.</li>
          <li>Frontend dashboard skeleton and mobile shell present.</li>
          <li>Remaining: payments, realtime events, CI/CD, tests, observability.</li>
        </ul>
      </section>
    </main>
  );
}
