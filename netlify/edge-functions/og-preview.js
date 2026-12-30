export default async (request, context) => {
  const response = await context.next();
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/html")) return response;

  const url = new URL(request.url);
  const cardId = url.searchParams.get("id") || "drsks";

  // Hardcoded new banner so it works reliably even if Firestore is slow or blocked
  let ogImage = "https://res.cloudinary.com/ngl2vgwn/image/upload/v1798388336/gozznmmu2vqdwpsogx8s.jpg";
  let ogTitle = "Dr. S. K. Sreekanth Dental Clinic";
  let ogDesc = "Senior Consultant Dental Surgeon | Multidisciplinary & Cosmetic Dentistry, Chennai";

  try {
    const projectId = "dr-sreekanth-dental-clinic";
    const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/cards/${cardId}`;
    const fsRes = await fetch(firestoreUrl);
    if (fsRes.ok) {
      const data = await fsRes.json();
      const fields = data.fields || {};
      if (fields.previewUrl?.stringValue) ogImage = fields.previewUrl.stringValue;
      if (fields.name?.stringValue) ogTitle = fields.name.stringValue;
      if (fields.clinic?.stringValue) ogDesc = fields.clinic.stringValue;
    }
  } catch (e) {
    // Falls back to the new hardcoded banner above
  }

  const html = await response.text();
  const metaTags = `
    <meta property="og:title" content="${ogTitle}" />
    <meta property="og:description" content="${ogDesc}" />
    <meta property="og:image" content="${ogImage}" />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:image" content="${ogImage}" />
  `;

  // Strip any old og:image / twitter:image tags so WhatsApp only sees the new one
  const cleanedHtml = html
    .replace(/<meta[^>]*property=["']og:(title|description|image|type)["'][^>]*>/gi, "")
    .replace(/<meta[^>]*name=["']twitter:(card|image)["'][^>]*>/gi, "");

  return new Response(cleanedHtml.replace("</head>", `${metaTags}</head>`), {
    status: response.status,
    headers: response.headers,
  });
};

export const config = { path: "/*" };
