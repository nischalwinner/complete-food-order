import type { MetadataRoute } from "next";
import { APP_NAME } from "./kit/logo";

/** Lets a tablet or kiosk install the workspace and open it full screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME,
    short_name: APP_NAME,
    start_url: "/dashboard",
    display: "fullscreen",
    background_color: "#ffffff",
    theme_color: "#0e1530",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }]
  };
}
