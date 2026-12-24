import Link from "next/link";
import { APP_NAME, Logo } from "./kit/logo";
import "./landing.css";

const FEATURES = [
  { title: "Bookings that find their own table", text: "Guests pick a free time online. You drag a booking to another table or time, and double bookings are blocked." },
  { title: "Online orders with no middleman", text: "Your menu gets its own ordering page. Orders ring through to the same screen as the ones your staff take." },
  { title: "Cash, card and split bills", text: "Work out change, add a tip or split the bill. Guests can also pay on their phone with a link." },
  { title: "One menu everywhere", text: "Change a price or mark a dish sold out once. The till and your ordering page both follow." },
  { title: "Emails that send themselves", text: "Confirmations, order updates and receipts go out for you. Write to your guests from the same place." },
  { title: "The right screen for each person", text: "The kitchen sees what to cook. The floor sees tables and orders. You see the takings." }
];

const FLOOR = [
  { n: "1", x: 6, y: 10, look: "free", note: "2 seats" },
  { n: "2", x: 29, y: 10, look: "used", note: "42 min" },
  { n: "3", x: 52, y: 10, look: "used", note: "18 min" },
  { n: "4", x: 75, y: 10, look: "soon", note: "19:00" },
  { n: "5", x: 6, y: 56, look: "used", note: "1h 5m", wide: true },
  { n: "6", x: 43, y: 56, look: "free", note: "4 seats" },
  { n: "7", x: 70, y: 56, look: "soon", note: "19:30" }
];

const DAY = [
  { name: "Table 2", bars: [{ from: 6, size: 30, text: "Priya, 2", look: "seated" }, { from: 52, size: 28, text: "Tom, 2", look: "booked" }] },
  { name: "Table 4", bars: [{ from: 26, size: 34, text: "Lena, 4", look: "booked" }] },
  { name: "Table 5", bars: [{ from: 0, size: 38, text: "Birthday, 6", look: "seated" }, { from: 60, size: 34, text: "Sam, 5", look: "ask" }] }
];

export default function LandingPage(): JSX.Element {
  return (
    <main className="l-page">
      <header className="l-top"><div className="l-nav l-width">
        <Link href="/" className="l-brand"><Logo size={44} /> {APP_NAME}</Link>
        <nav aria-label="Main"><a href="#service">How it works</a><a href="#features">Features</a><Link href="/login" className="l-btn l-btn-small l-btn-light">Sign in</Link></nav>
      </div></header>

      <section className="l-hero">
        <div className="l-width l-hero-row"><div>
          <h1>Run tonight&apos;s service from one screen</h1>
          <p>Bookings, tables, orders and payments, built for a touch screen in a busy restaurant.</p>
          <Link href="/login" className="l-btn l-btn-light">Open your restaurant</Link>
        </div><Logo size={380} /></div>
        <div className="l-width l-stage" role="img" aria-label="The table map beside an open order for table 5">
          <div className="l-floor">
            {FLOOR.map((table) => <div key={table.n} className={`l-table l-${table.look} ${table.wide ? "l-table-wide" : ""}`} style={{ left: `${table.x}%`, top: `${table.y}%` }}><strong>{table.n}</strong><span>{table.note}</span></div>)}
          </div>
          <div className="l-ticket">
            <div className="l-ticket-head"><strong>Table 5</strong><span>6 guests</span></div>
            <ul><li><b>3</b>Beef tacos<span>$57</span></li><li><b>1</b>Nachos, add chicken<span>$24</span></li><li><b>2</b>Corn ribs<span>$26</span></li></ul>
            <div className="l-ticket-total"><span>Total</span><strong>$107</strong></div>
            <div className="l-ticket-pay"><span>Cash</span><span>Card</span></div>
          </div>
        </div>
      </section>

      <section id="service" className="l-width l-service">
        <div>
          <h2>See the whole evening before it starts</h2>
          <p>Every table and every booking sits on one timeline. Walk-ins and the waitlist go on it too, so whoever is at the door knows what&apos;s free and when.</p>
        </div>
        <div className="l-day" role="img" aria-label="A timeline of bookings for three tables between 5 and 9 in the evening">
          <div className="l-day-hours"><span>17:00</span><span>18:00</span><span>19:00</span><span>20:00</span><span>21:00</span></div>
          {DAY.map((row) => <div key={row.name} className="l-day-row"><span>{row.name}</span><div>{row.bars.map((bar) => <b key={bar.text} className={`l-${bar.look}`} style={{ left: `${bar.from}%`, width: `${bar.size}%` }}>{bar.text}</b>)}</div></div>)}
        </div>
      </section>

      <section id="features" className="l-features">
        <div className="l-width">
          <h2>From the first booking to the last bill</h2>
          <dl>{FEATURES.map((feature) => <div key={feature.title}><dt>{feature.title}</dt><dd>{feature.text}</dd></div>)}</dl>
        </div>
      </section>

      <section className="l-end"><div className="l-width"><h2>Ready when the doors open</h2><Link href="/login" className="l-btn l-btn-light">Open your restaurant</Link></div></section>
      <footer className="l-foot l-width"><span className="l-brand"><Logo size={40} /> {APP_NAME}</span><Link href="/login">Sign in</Link></footer>
    </main>
  );
}
