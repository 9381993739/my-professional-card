export default async function handler(req, res) {
  const projectId = "dr-sreekanth-dental-clinic";
  const collection = "cards";
  const rawId = req.query.id || "dr-sreekanth";
  const cardId = rawId.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "") || "dr-sreekanth";

  const origin = `https://${req.headers.host}`;
  let title = "Dr. S. K. Sreekanth — Dental Clinic";
  let description = "Senior Consultant Dental Surgeon | 31 Years of Dental Excellence (Since 1995) | Multidisciplinary & Cosmetic Dentistry | Reg No: 2908";
  let imageUrl = `${origin}/api/og-image?id=${encodeURIComponent(cardId)}`;

  try {
    // 1. Fetch this specific doctor's card from Firestore
    const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collection}/${encodeURIComponent(cardId)}`;
    const fsRes = await fetch(firestoreUrl, { cache: "no-store" });
    if (fsRes.ok) {
      const data = await fsRes.json();
      const f = data.fields || {};
      if (f.name && f.name.stringValue) title = f.name.stringValue;
      const lines = [f.line1?.stringValue, f.line2?.stringValue, f.line3?.stringValue].filter(Boolean);
      if (lines.length > 0) description = lines.join(" | ");
      // Add updatedAt timestamp so WhatsApp always fetches the newest image
      const ver = f.updatedAt?.stringValue ? encodeURIComponent(f.updatedAt.stringValue) : Date.now();
      imageUrl = `${origin}/api/og-image?id=${encodeURIComponent(cardId)}&v=${ver}`;
    }

    // 2. Fetch the normal index.html and replace the static meta tags
    const htmlRes = await fetch(`${origin}/index.html`, { cache: "no-store" });
    let html = await htmlRes.text();

    const safeTitle = title.replace(/"/g, "&quot;");
    const safeDesc = description.replace(/"/g, "&quot;");

    html = html.replace(/<title>.*?<\/title>/i, `<title>${safeTitle}</title>`);
    html = html.replace(/<meta property="og:title" content=".*?"\s*\/?>/i, `<meta property="og:title" content="${safeTitle}" />`);
    html = html.replace(/<meta property="og:description" content=".*?"\s*\/?>/i, `<meta property="og:description" content="${safeDesc}" />`);
    html = html.replace(/<meta property="og:image" content=".*?"\s*\/?>/i, `<meta property="og:image" content="${imageUrl}" />`);
    html = html.replace(/<meta property="og:url" content=".*?"\s*\/?>/i, `<meta property="og:url" content="${origin}/?id=${encodeURIComponent(cardId)}" />`);

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
    return res.status(200).send(html);
  } catch (err) {
    return res.redirect(302, `/index.html?id=${encodeURIComponent(cardId)}`);
  }
}
