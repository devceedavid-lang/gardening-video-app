// Runs on Vercel's server, so your secret key never reaches the browser.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { title, folderUrl, mediaFolderUrl } = req.body || {};
  if (!title || !folderUrl) return res.status(400).json({ error: 'Title and Drive folder link are required' });
  const slug = String(title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'video';
  const jobId = `${slug}-${Date.now()}`;
  try {
    const r = await fetch(process.env.N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [process.env.N8N_AUTH_HEADER]: process.env.N8N_AUTH_VALUE },
      body: JSON.stringify({
        jobId,
        'Video Title': title,
        'Drive Folder Link': folderUrl,
        'Media Folder Link': mediaFolderUrl || '',
        'Ambient Sound': 'off',   // ambient sound is no longer offered
      }),
    });
    if (!r.ok) return res.status(502).json({ error: `n8n answered ${r.status}` });
    return res.status(200).json({ jobId });
  } catch (e) {
    return res.status(502).json({ error: 'Could not reach n8n' });
  }
}
