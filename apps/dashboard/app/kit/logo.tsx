/** The product's name as customers see it. */
export const APP_NAME = "RestaurantOS";
export const BRAND_BLUE = "#223e92";

/** The company mark. It takes the text colour, so it works in blue, black or reversed in white. */
export function Logo({ size }: { size: number }): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="70 90 362 350" fill="currentColor" aria-hidden="true">
      <path d="M355 150A163.3 163.3 0 0 0 239.5 101.4 163.3 163.3 0 0 0 76.2 264.7 163.3 163.3 0 0 0 114 368L102 430 159 406A163 163 0 0 0 355 380L308 333A97 97 0 1 1 308 196Z" />
      <path fillRule="evenodd" d="M240 265 308 196A97 97 0 0 1 308 333ZM279 234 259 254H281V297L303 319V254H330L326 234Z" />
      <path d="M349 172A142 142 0 0 1 382 264.7 142 142 0 0 1 349 357L330 339A117 117 0 0 0 330 190ZM379 141A186 186 0 0 1 379 388L362 371A162 162 0 0 0 362 158Z" />
    </svg>
  );
}
