"use client";

import Link from "next/link";
import { MapPin, Phone } from "lucide-react";
import { useEmbed } from "./embed";
import type { GuestRestaurant } from "./guest";

export function GuestHead({ restaurant, page }: { restaurant: GuestRestaurant; page: "order" | "book" }): JSX.Element {
  useEmbed();
  return (
    <header className="g-head">
      <div className="g-width">
        <div>
          <h1>{restaurant.name}</h1>
          <p>
            {restaurant.address ? <span><MapPin size={18} aria-hidden="true" /> {restaurant.address}</span> : null}
            {restaurant.phone ? <a href={`tel:${restaurant.phone.replace(/\s/g, "")}`}><Phone size={18} aria-hidden="true" /> {restaurant.phone}</a> : null}
          </p>
        </div>
        {restaurant.orderingEnabled && restaurant.bookingEnabled ? (
          <nav aria-label="Order or book">
            <Link href={`/r/${restaurant.slug}`} aria-current={page === "order" ? "page" : undefined}>Order</Link>
            <Link href={`/r/${restaurant.slug}/book`} aria-current={page === "book" ? "page" : undefined}>Book a table</Link>
          </nav>
        ) : null}
      </div>
    </header>
  );
}
