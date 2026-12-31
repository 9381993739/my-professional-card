export default async function handler(req, res) {
  const projectId = "dr-sreekanth-dental-clinic";
  const collection = "cards";
  const rawId = req.query.id || "dr-sreekanth";
  const cardId = rawId.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "") || "dr-sreekanth";

  const origin = `https://${req.headers.host}`;
  let title = "Digital Business Card";
  let description = "";
  let imageUrl = `${origin}/api/og-image?id=${encodeURIComponent(cardId)}&v=${Date.now()}`;

  try {
    const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collection}/${encodeURIComponent(cardId)}`;
    const fsRes = await fetch(firestoreUrl, { cache: "no-store" });
    if (fsRes.ok) {
      const data = await fsRes.json();
      const f = data.fields || {};
      if (f.name && f.name.stringValue) title = f.name.stringValue;
      const lines = [f.line1?.stringValue, f.line2?.stringValue, f.line3?.stringValue].filter(Boolean);
      if (lines.length > 0) description = lines.join(" | ");
      const ver = f.updatedAt?.stringValue ? encodeURIComponent(f.updatedAt.stringValue) : Date.now();
      imageUrl = `${origin}/api/og-image?id=${encodeURIComponent(cardId)}&v=${ver}`;
    }

    const htmlRes = await fetch(`${origin}/index.html`, { cache: "no-store" });
    let html = await htmlRes.text();

    const safeTitle = title.replace(/"/g, "&quot;");
    const safeDesc = description.replace(/"/g, "&quot;");
    const pageUrl = `${origin}/?id=${encodeURIComponent(cardId)}`;

    html = html.replace(/<title>[\s\S]*?<\/title>/gi, "");
    html = html.replace(/<meta[^>]+(?:property=["']og:|name=["']twitter:)[^>]*>/gi, "");

    const freshMeta = `
  <title>${safeTitle}</title>
  <meta property="og:title" content="${safeTitle}" />
  <meta property="og:description" content="${safeDesc}" />
  <meta property="og:image" content="${imageUrl}" />
  <meta property="og:image:secure_url" content="${imageUrl}" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:url" content="${pageUrl}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${safeTitle}" />
  <meta name="twitter:description" content="${safeDesc}" />
  <meta name="twitter:image" content="${imageUrl}" />
</head>`;

    html = html.replace(/<\/head>/i, freshMeta);

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
    return res.status(200).send(html);
  } catch (err) {
    return res.redirect(302, `/index.html?id=${encodeURIComponent(cardId)}`);
  }
}
