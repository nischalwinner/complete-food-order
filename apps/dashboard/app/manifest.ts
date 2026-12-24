import type { MetadataRoute } from "next";

/** Lets a tablet or kiosk install the workspace and open it full screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RestaurantOS",
    short_name: "RestaurantOS",
    start_url: "/dashboard",
    display: "fullscreen",
    background_color: "#eef2ee",
    theme_color: "#14261e",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }]
  };
}
