/**
 * Fallback product image, served from `frontend/public`.
 *
 * It is a portrait poster (854×1280, 2:3), not a square product shot, so the
 * components that show it add the `is-placeholder` class and let it shrink to
 * fit (`object-fit: contain`) instead of cropping it to the card's 4:5 / 1:1
 * box, which would cut off the wordmark and the model's head.
 *
 * The file name contains a space; browsers percent-encode attribute URLs for
 * us, so the plain path is fine to write in JSX.
 */
export const PRODUCT_PLACEHOLDER = '/original logo.jpg';
