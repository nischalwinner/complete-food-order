"use client";

import { useEffect, useState } from "react";
import { BRAND_BLUE } from "../kit/logo";
import { Btn, Choice, Field, useNotice } from "../kit/kit";
import { useWorkspace } from "./context";

type Style = "both" | "order" | "book" | "inline";

/** Builds the code an owner pastes into their own website. */
export function WidgetSetup(): JSX.Element {
  const { restaurant } = useWorkspace();
  const notice = useNotice();
  const [style, setStyle] = useState<Style>("both");
  const [color, setColor] = useState(BRAND_BLUE);
  const [position, setPosition] = useState<"right" | "left">("right");
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  const show = style === "both" ? "order,book" : style === "inline" ? "none" : style;
  const code = [
    ...(style === "inline" ? ['<div data-restaurant-inline="book"></div>'] : []),
    `<script async src="${origin}/widget.js" data-restaurant="${restaurant.slug}"${style === "inline" ? "" : ` data-color="${color}" data-position="${position}"`} data-show="${show}"></script>`
  ].join("\n");
  const preview = `/r/${restaurant.slug}/widget-preview?${new URLSearchParams({ color, position, show, ...(style === "inline" ? { inline: "book" } : {}) }).toString()}`;
  const local = /^https?:\/\/(localhost|127\.|192\.168\.|10\.)/.test(origin);

  return (
    <section className="w-panel">
      <h2>Add to your website</h2>
      <p>Paste this code into your website, just before the end of the page. Guests order and book without leaving your site.</p>
      <div className="w-field">
        <span className="w-label">Show</span>
        <Choice label="Show" value={style} options={[{ value: "both", label: "Both buttons" }, { value: "order", label: "Order button" }, { value: "book", label: "Booking button" }, { value: "inline", label: "Booking form in the page" }]} onChange={setStyle} />
      </div>
      {style === "inline" ? null : (
        <div className="w-cols">
          <Field label="Button colour"><input className="w-input" type="color" value={color} onChange={(event) => setColor(event.target.value)} /></Field>
          <div className="w-field"><span className="w-label">Side of the screen</span><Choice label="Side of the screen" value={position} options={[{ value: "left", label: "Left" }, { value: "right", label: "Right" }]} onChange={setPosition} /></div>
        </div>
      )}
      <Field label="Code"><textarea className="w-input" readOnly rows={5} value={code} spellCheck={false} onFocus={(event) => event.target.select()} /></Field>
      {local ? <p className="w-callout w-callout-warn w-field">This code points to your own computer, so it only works here. Once the app is on its public address, copy the code again from there.</p> : null}
      <div className="w-row w-wrap">
        <Btn tone="main" onClick={() => void notice.attempt(() => navigator.clipboard.writeText(code), "Code copied")}>Copy code</Btn>
        <a className="w-btn w-btn-plain" href={preview} target="_blank" rel="noreferrer">Preview</a>
      </div>
    </section>
  );
}
