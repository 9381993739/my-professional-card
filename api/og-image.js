export default async function handler(req, res) {
  const projectId = "dr-sreekanth-dental-clinic";
  const collection = "cards";
  const cardId = (req.query.id || "dr-sreekanth")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "") || "dr-sreekanth";

  const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collection}/${encodeURIComponent(cardId)}`;

  try {
    const response = await fetch(firestoreUrl, { cache: "no-store" });
    if (!response.ok) {
      return res.redirect(302, "https://my-professional-card.vercel.app/icon.png");
    }

    const data = await response.json();
    const fields = data.fields || {};
    const ogBanner = fields.ogBannerData && fields.ogBannerData.stringValue;

    if (!ogBanner || !ogBanner.startsWith("data:image/")) {
      return res.redirect(302, "https://my-professional-card.vercel.app/icon.png");
    }

    const match = ogBanner.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (!match) {
      return res.redirect(302, "https://my-professional-card.vercel.app/icon.png");
    }

    const contentType = match[1];
    const base64Data = match[2];
    const imageBuffer = Buffer.from(base64Data, "base64");

    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
    return res.status(200).send(imageBuffer);
  } catch (err) {
    return res.redirect(302, "https://my-professional-card.vercel.app/icon.png");
  }
}
