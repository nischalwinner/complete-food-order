import type { Metadata } from "next";
import "../../../guest/guest.css";

export const metadata: Metadata = { title: "Website widget preview", robots: { index: false } };

type Query = { color?: string; position?: string; show?: string; inline?: string };

/** A stand-in for the restaurant's own website, so owners can try the widget before adding it. */
export default function WidgetPreview({ params, searchParams }: { params: { slug: string }; searchParams: Query }): JSX.Element {
  return (
    <main className="g-preview">
      <h1>Your website</h1>
      <p>This is a sample page. The buttons work as they will on your real website, so orders and bookings made here are real.</p>
      {searchParams.inline ? <div data-restaurant-inline={searchParams.inline} /> : <div className="g-preview-photo" />}
      <p>Your own text, photos and menu go here.</p>
      <script async src="/widget.js" data-restaurant={params.slug} data-color={searchParams.color} data-position={searchParams.position} data-show={searchParams.show} />
    </main>
  );
}
