import Link from "next/link";
import "./landing.css";

export default function LandingPage() {
  return (
    <main className="landing-page">
      {/* Navigation */}
      <nav className="landing-nav">
        <div className="landing-nav-content">
          <div className="landing-logo">
            <div className="logo-icon">🍽️</div>
            <span className="logo-text">RestaurantOS</span>
          </div>
          <div className="landing-nav-links">
            <Link href="/login" className="nav-link">Sign in</Link>
            <a href="/api/docs" target="_blank" rel="noreferrer" className="nav-link">API Docs</a>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <h1 className="hero-title">
            Complete Restaurant<br />Management Platform
          </h1>
          <p className="hero-subtitle">
            Manage restaurants, menus, reservations, staff, and operations from one powerful dashboard. Built for multi-location restaurants with role-based access and real-time coordination.
          </p>
          <div className="hero-actions">
            <Link href="/login" className="ui-button ui-button-primary">Get Started</Link>
            <a href="/api/docs" target="_blank" rel="noreferrer" className="ui-button ui-button-secondary">Explore API</a>
          </div>
        </div>
        <div className="hero-visual">
          <div className="feature-preview">
            <div className="preview-card dashboard-preview">
              <div className="preview-header">
                <div className="preview-dot"></div>
                <div className="preview-dot"></div>
                <div className="preview-dot"></div>
              </div>
              <div className="preview-content">
                <div className="preview-line short"></div>
                <div className="preview-line"></div>
                <div className="preview-line medium"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section">
        <h2 className="section-title">Powerful Features for Restaurant Operations</h2>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">📋</div>
            <h3>Restaurant Management</h3>
            <p>Create and manage multiple restaurant locations with their own settings, staff, and menus.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🍽️</div>
            <h3>Menu Management</h3>
            <p>Organize menus by categories, items, modifiers, and pricing. Control what&apos;s available across locations.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">📅</div>
            <h3>Reservations</h3>
            <p>Table management, reservation booking, and real-time availability tracking across all branches.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">👥</div>
            <h3>Staff Management</h3>
            <p>Invite and manage staff with role-based access control. Assign roles like Manager, Chef, FOH, and Driver.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🏪</div>
            <h3>POS System</h3>
            <p>Order management, payment processing, and integrated reporting across all sales channels.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">📊</div>
            <h3>Analytics & Reports</h3>
            <p>Real-time insights into sales, reservations, staff performance, and kitchen operations.</p>
          </div>
        </div>
      </section>

      {/* Tech Stack Section */}
      <section className="tech-stack-section">
        <h2 className="section-title">Built with Modern Technology</h2>
        <p className="section-subtitle">Enterprise-grade stack for reliability and scalability</p>
        <div className="tech-grid">
          <div className="tech-item">
            <span className="tech-name">Backend</span>
            <span className="tech-detail">NestJS + Node.js</span>
          </div>
          <div className="tech-item">
            <span className="tech-name">Frontend</span>
            <span className="tech-detail">Next.js + React</span>
          </div>
          <div className="tech-item">
            <span className="tech-name">Mobile</span>
            <span className="tech-detail">React Native + Expo</span>
          </div>
          <div className="tech-item">
            <span className="tech-name">Database</span>
            <span className="tech-detail">MySQL + Prisma ORM</span>
          </div>
          <div className="tech-item">
            <span className="tech-name">Auth</span>
            <span className="tech-detail">JWT + Role-Based Access</span>
          </div>
          <div className="tech-item">
            <span className="tech-name">Deployment</span>
            <span className="tech-detail">Docker + PM2</span>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="cta-content">
          <h2>Ready to streamline your restaurant operations?</h2>
          <p>Join restaurants using RestaurantOS to manage their business efficiently.</p>
          <Link href="/login" className="ui-button ui-button-primary">Sign In to Dashboard</Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="footer-content">
          <div className="footer-info">
            <div className="footer-logo">RestaurantOS</div>
            <p>Complete restaurant management platform for modern operations.</p>
          </div>
          <div className="footer-links">
            <div className="footer-column">
              <h4>Product</h4>
              <a href="/api/docs">API Documentation</a>
              <a href="https://github.com/" target="_blank" rel="noreferrer">Repository</a>
            </div>
            <div className="footer-column">
              <h4>Quick Links</h4>
              <Link href="/login">Sign In</Link>
              <Link href="/dashboard">Dashboard</Link>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <p>&copy; 2026 RestaurantOS. All rights reserved.</p>
        </div>
      </footer>
    </main>
  );
}
