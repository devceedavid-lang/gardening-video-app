import { useState, useEffect } from 'react';

export default function Home() {
  const [f, setF] = useState({ title: '', folderUrl: '', mediaFolderUrl: '', ambient: true });
  const [jobId, setJobId] = useState(null);
  const [st, setSt] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    const r = await fetch('/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
    const j = await r.json(); setBusy(false);
    if (!r.ok) return setErr(j.error || 'Something went wrong');
    setJobId(j.jobId); setSt({ status: 'received', message: 'Job sent', progress: 0 });
  }

  useEffect(() => {
    if (!jobId || st?.status === 'done' || st?.status === 'failed') return;
    const t = setInterval(async () => {
      const r = await fetch(`/api/status?jobId=${jobId}`);
      if (r.ok) setSt(await r.json());
    }, 5000);
    return () => clearInterval(t);
  }, [jobId, st?.status]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const box = { width: '100%', padding: 10, margin: '6px 0 16px', borderRadius: 6, border: '1px solid #ccc', boxSizing: 'border-box' };

  return (
    <main style={{ maxWidth: 560, margin: '40px auto', padding: 16, fontFamily: 'system-ui, sans-serif' }}>
      <h1>Gardening Video Maker</h1>
      {!jobId ? (
        <form onSubmit={submit}>
          <label>Video title<input required style={box} value={f.title} onChange={set('title')} /></label>
          <label>Drive folder link (storyboard, voiceover, captions)<input required style={box} value={f.folderUrl} onChange={set('folderUrl')} /></label>
          <label>Media folder link (optional)<input style={box} value={f.mediaFolderUrl} onChange={set('mediaFolderUrl')} /></label>
          <label style={{ display: 'block', marginBottom: 16 }}><input type="checkbox" checked={f.ambient} onChange={set('ambient')} /> Add ambient sound</label>
          <button disabled={busy} style={{ padding: '10px 20px' }}>{busy ? 'Sending...' : 'Make video'}</button>
          {err && <p style={{ color: 'crimson' }}>{err}</p>}
        </form>
      ) : (
        <section>
          <p><b>{st?.message}</b></p>
          <div style={{ background: '#eee', borderRadius: 6, height: 14 }}>
            <div style={{ width: `${st?.progress || 0}%`, background: st?.status === 'failed' ? 'crimson' : '#2e9d4f', height: 14, borderRadius: 6, transition: 'width .5s' }} />
          </div>
          <p>{st?.progress || 0}%{st?.status === 'done' && ' - finished! Your video is in the Drive folder.'}</p>
          {st?.status === 'failed' && <p style={{ color: 'crimson' }}>The job failed. Check the n8n execution log.</p>}
          {(st?.status === 'done' || st?.status === 'failed') && <button onClick={() => { setJobId(null); setSt(null); }}>Start another</button>}
        </section>
      )}
    </main>
  );
}
