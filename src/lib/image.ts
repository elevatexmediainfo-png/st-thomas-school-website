// Responsive, compressed delivery for Cloudinary-hosted images (q_auto = automatic compression,
// f_auto = modern formats like WebP/AVIF). Other URLs are returned unchanged.
export function cdnImage(url: string, width: number, height?: number) {
  if (!url.includes("res.cloudinary.com") || !url.includes("/image/upload/")) return url;
  const transform = ["c_limit", `w_${Math.round(width)}`, ...(height ? [`h_${Math.round(height)}`] : []), "q_auto", "f_auto"].join(",");
  return url.replace("/image/upload/", `/image/upload/${transform}/`);
}
