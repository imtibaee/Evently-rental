
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Package,
  Search,
  Sparkles,
  Users
} from "lucide-react";

export default function HomePage() {
  return (
    <main className="landing-page">
      <header className="landing-nav">
        <Link href="/" className="brand-lockup">
          <div className="brand-mark">E</div>
          <div>
            <strong>Evently</strong>
            <small>RENTAL PLATFORM</small>
          </div>
        </Link>

        <nav>
          <a href="#how-it-works">How it works</a>
          <a href="#features">Features</a>
        </nav>

        <div className="landing-nav-actions">
          <Link href="/login" className="login-link">Sign in</Link>
          <Link href="/register" className="button button-primary">
            Get started <ArrowRight size={15} />
          </Link>
        </div>
      </header>

      <section className="hero-section">
        <div className="hero-copy">
          <span className="eyebrow">
            <Sparkles size={14} /> EVENT RENTAL & SERVICE PLATFORM
          </span>

          <h1>
            Plan better events.<br />
            <em>Bring it all together.</em>
          </h1>

          <p>
            Discover trusted event providers, rent the equipment you need,
            book professional services and manage every request from one place.
          </p>

          <div className="hero-actions">
            <Link href="/register" className="button button-primary button-large">
              Start planning <ArrowRight size={17} />
            </Link>
            <Link href="/login" className="button button-outline button-large">
              Explore dashboard
            </Link>
          </div>

          <div className="hero-proof">
            <div className="proof-avatars">
              <span>R</span>
              <span>S</span>
              <span>A</span>
              <span>+</span>
            </div>
            <div>
              <strong>One shared platform</strong>
              <small>For customers and providers</small>
            </div>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-image-main">
            <div className="hero-image-overlay">
              <span>YOUR EVENT, YOUR WAY</span>
              <strong>Make moments<br />that matter.</strong>
            </div>
          </div>

          <div className="floating-stat floating-stat-top">
            <span className="float-icon">
              <CalendarCheck size={18} />
            </span>
            <div>
              <strong>Easy booking</strong>
              <small>Check available dates</small>
            </div>
          </div>

          <div className="floating-stat floating-stat-bottom">
            <span className="float-icon green">
              <CheckCircle2 size={18} />
            </span>
            <div>
              <strong>One place to manage</strong>
              <small>Bookings · rentals · services</small>
            </div>
          </div>

          <div className="hero-blob" />
        </div>
      </section>

      <section className="feature-strip">
        <div>
          <strong>One catalogue</strong>
          <span>Rental items & event services</span>
        </div>
        <div>
          <strong>Two workspaces</strong>
          <span>Provider · Customer</span>
        </div>
        <div>
          <strong>Connected records</strong>
          <span>Bookings, payments & reviews</span>
        </div>
      </section>

      <section className="landing-section" id="how-it-works">
        <div className="landing-section-heading">
          <span className="eyebrow">SIMPLE WORKFLOW</span>
          <h2>From discovery to event day.</h2>
          <p>
            A connected process that keeps customers and providers in sync.
          </p>
        </div>

        <div className="steps-grid">
          <article>
            <span>01</span>
            <div className="step-icon"><Search size={22} /></div>
            <h3>Discover</h3>
            <p>
              Browse approved rental listings and event service packages by
              category, price and location.
            </p>
          </article>

          <article>
            <span>02</span>
            <div className="step-icon"><CalendarCheck size={22} /></div>
            <h3>Request & confirm</h3>
            <p>
              Choose your event dates, check availability and send a booking
              request to the provider.
            </p>
          </article>

          <article>
            <span>03</span>
            <div className="step-icon"><CheckCircle2 size={22} /></div>
            <h3>Manage & review</h3>
            <p>
              Track booking status, record payments, communicate and leave
              reviews after completion.
            </p>
          </article>
        </div>
      </section>

      <section className="landing-section tinted-section" id="features">
        <div className="landing-section-heading">
          <span className="eyebrow">BUILT FOR EVERY ROLE</span>
          <h2>One system. Two perspectives.</h2>
          <p>
            Customers and providers have their own workspaces, while all
            changes stay connected through the same database.
          </p>
        </div>

        <div className="role-cards">
          <article>
            <div className="role-card-icon">
              <Package size={22} />
            </div>
            <h3>Provider</h3>
            <p>
              Publish rental items and services, create packages, manage stock
              and availability, respond to bookings and request payouts.
            </p>
            <Link href="/register">
              Join as a provider <ArrowRight size={14} />
            </Link>
          </article>

          <article>
            <div className="role-card-icon customer">
              <Users size={22} />
            </div>
            <h3>Customer</h3>
            <p>
              Compare providers, build custom event packages, request bookings,
              estimate budgets, pay and review completed services.
            </p>
            <Link href="/register">
              Create customer account <ArrowRight size={14} />
            </Link>
          </article>
        </div>
      </section>

      <section className="landing-cta">
        <div>
          <span className="eyebrow">READY TO GET STARTED?</span>
          <h2>Bring your event plans to life.</h2>
          <p>
            Create an account and explore the connected Evently platform.
          </p>
        </div>

        <Link href="/register" className="button button-white button-large">
          Create free account <ArrowRight size={16} />
        </Link>
      </section>

      <footer className="landing-footer">
        <Link href="/" className="brand-lockup">
          <div className="brand-mark">E</div>
          <div>
            <strong>Evently</strong>
            <small>RENTAL PLATFORM</small>
          </div>
        </Link>

        <span>Event Consultant Management & Rental System</span>
        <span>© 2026 Evently</span>
      </footer>
    </main>
  );
}
