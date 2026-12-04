/** Public HLS used to prove the camera wall can play a live-style feed. */
export const DEMO_HLS_URL =
  "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8";

export function isHlsUrl(url: string) {
  return /\.m3u8(\?|$)/i.test(url) || url.includes("application/vnd.apple.mpegurl");
}
