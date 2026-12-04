export default async function handler(req, res) {
  const jobId = String(req.query.jobId || '').toLowerCase();
  if (!/^[a-z0-9-]{3,120}$/.test(jobId)) return res.status(400).json({ error: 'Bad job id' });
  try {
    const r = await fetch(`${process.env.N8N_STATUS_URL}?jobId=${encodeURIComponent(jobId)}`, {
      headers: { [process.env.N8N_AUTH_HEADER]: process.env.N8N_AUTH_VALUE },
    });
    const text = await r.text();
    res.setHeader('Cache-Control', 'no-store');
    try { return res.status(200).json(JSON.parse(text)); }
    catch { return res.status(200).json({ status: 'waiting', message: 'Waiting for the job to start', progress: 0 }); }
  } catch (e) {
    return res.status(200).json({ status: 'waiting', message: 'Cannot reach n8n right now', progress: 0 });
  }
}
