/** Use the request origin, never a caller-provided forwarded host. */
export function sharePreviewImage(requestUrl: string) {
  const url = new URL(requestUrl);
  return url.protocol === "https:" ? `${url.origin}/atfun-share.jpg` : null;
}
