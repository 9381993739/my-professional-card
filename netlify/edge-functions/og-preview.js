export default async (request, context) => {
  const url = new URL(request.url);
  const cardId = url.searchParams.get("id");
  const response = await context.next();

  if (!cardId) return response;

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/html")) return response;

  const projectId = "dr-sreekanth-dental-clinic";
  const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/cards/${encodeURIComponent(cardId)}`;

  const toWhatsAppBanner = (rawUrl) => {
    if (!rawUrl || typeof rawUrl !== "string") {
      return "https://my-professional-card.netlify.app/preview.jpg";
    }
    if (rawUrl.includes("res.cloudinary.com") && rawUrl.includes("/upload/")) {
      if (rawUrl.includes("f_jpg") || rawUrl.includes("c_fill")) return rawUrl;
      return rawUrl.replace("/upload/", "/upload/f_jpg,q_auto,w_1200,h_630,c_fill/");
    }
    return rawUrl;
  };

  try {
    const res = await fetch(firestoreUrl);
    if (!res.ok) return response;
    const data = await res.json();
    const fields = data.fields || {};

    const name = fields.name?.stringValue || "Digital Business Card";
    const title = fields.title?.stringValue || "";
    const clinic = fields.clinic?.stringValue || "";
    const rawPreviewUrl = fields.previewUrl?.stringValue || "https://my-professional-card.netlify.app/preview.jpg";
    const previewUrl = toWhatsAppBanner(rawPreviewUrl);

    const ogTitle = [name, title, clinic].filter(Boolean).join(" - ");
    const ogDesc = `Digital Business Card of ${name}${clinic ? " - " + clinic : ""}`;

    let html = await response.text();
    const escapeHtml = (s) =>
      String(s || "")
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    const replaceMeta = (attr, key, value) => {
      const re = new RegExp(`<meta\\s+${attr}=["']${key}["']\\s+content=["'][^"']*["']\\s*\\/?>`, "i");
      if (re.test(html)) {
        html = html.replace(re, `<meta ${attr}="${key}" content="${escapeHtml(value)}" />`);
      }
    };

    replaceMeta("property", "og:title", ogTitle);
    replaceMeta("property", "og:description", ogDesc);
    replaceMeta("property", "og:image", previewUrl);
    replaceMeta("property", "og:url", request.url);
    replaceMeta("name", "twitter:title", ogTitle);
    replaceMeta("name", "twitter:description", ogDesc);
    replaceMeta("name", "twitter:image", previewUrl);

    const newHeaders = new Headers(response.headers);
    newHeaders.delete("content-length");
    newHeaders.delete("content-encoding");
    newHeaders.set("cache-control", "no-store, no-cache, must-revalidate");

    return new Response(html, {
      status: response.status,
      headers: newHeaders
    });
  } catch (e) {
    return response;
  }
};

export const config = {
  path: "/"
};
