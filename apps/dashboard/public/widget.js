/**
 * Online ordering and booking for a restaurant's own website.
 *
 * Floating buttons:   <script async src="https://YOUR-APP/widget.js" data-restaurant="taco-paco"></script>
 * Optional settings:  data-color="#223e92"  data-position="left"  data-show="order" | "book" | "none"
 * Booking in a page:  <div data-restaurant-inline="book"></div>   (or "order")
 * Your own button:    <a href="#" data-restaurant-open="order">Order now</a>   (or "book")
 */
(function () {
  "use strict";
  var script = document.currentScript || document.querySelector('script[data-restaurant][src*="widget.js"]');
  if (!script || window.__restaurantWidget) return;
  var slug = script.getAttribute("data-restaurant");
  if (!slug) {
    console.error("Restaurant widget: add data-restaurant to the script tag.");
    return;
  }
  window.__restaurantWidget = true;

  var origin = new URL(script.src).origin;
  var base = origin + "/r/" + encodeURIComponent(slug);
  var PAGES = { order: { url: base, label: "Order online" }, book: { url: base + "/book", label: "Book a table" } };
  var color = /^#[0-9a-f]{6}$/i.test(script.getAttribute("data-color") || "") ? script.getAttribute("data-color") : "#223e92";
  var left = script.getAttribute("data-position") === "left";
  var show = script.getAttribute("data-show") || "order,book";
  var frames = [];

  /** Black or white, whichever is easier to read on the chosen colour. */
  function textOn(hex) {
    var parts = [1, 3, 5].map(function (start) {
      var value = parseInt(hex.slice(start, start + 2), 16) / 255;
      return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2] > 0.179 ? "#000000" : "#ffffff";
  }

  function makeFrame(page, mode) {
    var frame = document.createElement("iframe");
    frame.src = PAGES[page].url + "?embed=" + mode;
    frame.title = PAGES[page].label;
    frames.push({ element: frame, grows: mode === "inline" && page === "book" });
    return frame;
  }

  var CSS =
    ":host{all:initial}" +
    "*{box-sizing:border-box;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif}" +
    ".bar{position:fixed;z-index:2147483000;bottom:calc(20px + env(safe-area-inset-bottom));" + (left ? "left" : "right") + ":20px;display:flex;gap:10px}" +
    ".bar a{display:flex;align-items:center;justify-content:center;min-height:54px;padding:0 24px;border-radius:14px;font-size:17px;font-weight:700;line-height:1.2;text-align:center;text-decoration:none;box-shadow:0 6px 20px rgba(0,0,0,.25);background:" + color + ";color:" + textOn(color) + "}" +
    ".bar a+a{background:#fff;color:#0e1530}" +
    ".bar a:hover{filter:brightness(.94)}" +
    "a:focus-visible,button:focus-visible{outline:3px solid #2453c4;outline-offset:3px}" +
    "dialog{width:min(1080px,calc(100vw - 48px));height:min(860px,calc(100vh - 48px));max-width:none;max-height:none;margin:auto;padding:0;border:0;border-radius:18px;overflow:hidden;background:#eef2ee}" +
    "dialog[open]{display:flex;flex-direction:column}" +
    "dialog::backdrop{background:rgba(0,0,0,.55)}" +
    ".top{display:flex;align-items:center;justify-content:space-between;padding:6px 8px 6px 20px;background:#fff;color:#0e1530;font-size:17px;font-weight:700}" +
    ".top button{min-width:48px;height:48px;padding:0 16px;border:0;border-radius:12px;background:#e5e9f3;color:#0e1530;font-size:16px;font-weight:600;cursor:pointer}" +
    "iframe{flex:1;width:100%;border:0}iframe[hidden]{display:none}" +
    "@media(max-width:640px){.bar{left:0;right:0;bottom:0;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:#fff;box-shadow:0 -4px 16px rgba(0,0,0,.15)}.bar a{flex:1;padding:0 10px;font-size:16px;box-shadow:none}.bar a+a{border:2px solid #0e1530}" +
    "dialog{width:100vw;height:100vh;height:100dvh;border-radius:0}}" +
    "@media print{.bar{display:none}}";

  var root, bar, dialog, heading, popups = {}, scrollStyle = "";

  function build() {
    var host = document.createElement("div");
    document.body.appendChild(host);
    root = host.attachShadow({ mode: "open" });
    var style = document.createElement("style");
    style.textContent = CSS;
    root.appendChild(style);

    dialog = document.createElement("dialog");
    var top = document.createElement("div");
    top.className = "top";
    heading = document.createElement("span");
    var close = document.createElement("button");
    close.type = "button";
    close.textContent = "Close";
    close.addEventListener("click", function () { dialog.close(); });
    top.append(heading, close);
    dialog.append(top);
    dialog.setAttribute("aria-label", "Order or book");
    dialog.addEventListener("click", function (event) { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener("close", function () { document.documentElement.style.overflow = scrollStyle; });
    root.append(dialog);
  }

  /** Pages stay loaded after closing, so a half-finished order is still there. */
  function open(page) {
    if (!popups[page]) {
      popups[page] = makeFrame(page, "popup");
      dialog.append(popups[page]);
    }
    Object.keys(popups).forEach(function (key) { popups[key].hidden = key !== page; });
    heading.textContent = PAGES[page].label;
    if (dialog.open) return;
    scrollStyle = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    dialog.showModal();
  }

  function addButtons(available) {
    bar = document.createElement("div");
    bar.className = "bar";
    ["order", "book"].forEach(function (page) {
      if (!available[page] || show.split(",").map(function (part) { return part.trim(); }).indexOf(page) < 0) return;
      var link = document.createElement("a");
      link.href = PAGES[page].url;
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = PAGES[page].label;
      link.addEventListener("click", function (event) {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        open(page);
      });
      bar.append(link);
    });
    if (bar.children.length) root.append(bar);
  }

  function fillInline() {
    document.querySelectorAll("[data-restaurant-inline]").forEach(function (place) {
      var page = place.getAttribute("data-restaurant-inline");
      if (!Object.prototype.hasOwnProperty.call(PAGES, page) || place.querySelector("iframe")) return;
      var frame = makeFrame(page, "inline");
      frame.style.cssText = "display:block;width:100%;border:0;height:" + (page === "book" ? "640px" : "min(860px,90vh)");
      place.append(frame);
    });
  }

  document.addEventListener("click", function (event) {
    var trigger = event.target instanceof Element && event.target.closest("[data-restaurant-open]");
    if (!trigger || !dialog) return;
    var page = trigger.getAttribute("data-restaurant-open");
    if (!Object.prototype.hasOwnProperty.call(PAGES, page)) return;
    event.preventDefault();
    open(page);
  });

  window.addEventListener("message", function (event) {
    if (event.origin !== origin || !event.data) return;
    var sender = frames.filter(function (frame) { return frame.element.contentWindow === event.source; })[0];
    if (!sender) return;
    if (sender.grows && typeof event.data.restaurantHeight === "number") {
      sender.element.style.height = Math.min(6000, Math.max(200, Math.ceil(event.data.restaurantHeight))) + "px";
    }
    // Card payment pages can't be shown inside another page, so the whole tab goes there.
    if (typeof event.data.restaurantPay === "string" && /^https:\/\//.test(event.data.restaurantPay)) {
      window.location.assign(event.data.restaurantPay);
    }
  });

  function start() {
    build();
    fillInline();
    fetch(base + "/widget-info")
      .then(function (response) {
        // Not found means ordering and booking are both switched off.
        if (response.status === 404) return { order: false, book: false };
        return response.ok ? response.json() : { order: true, book: true };
      })
      .catch(function () { return { order: true, book: true }; })
      .then(addButtons);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
