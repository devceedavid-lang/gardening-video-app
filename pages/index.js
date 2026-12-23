import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';

// One codebase, several channels: the look and name follow the web address the site is opened from.
const BRANDS = {
  andy:  { name: "Andy's Garden Studio", tag: 'Turn a Drive folder into a finished video.', accent: '#E8A33D', accent2: '#F6C76B', ink: '#2B1A05', bg1: '#1E1A12', bg2: '#3A2A12' },
  damola: { name: "Damola's Garden Studio", tag: 'Turn a Drive folder into a finished video.', accent: '#FF7A59', accent2: '#FFA98F', ink: '#2E0E05', bg1: '#1C1412', bg2: '#3A1E17' },
  prime: { name: 'Prime Garden Studio',  tag: 'Turn a Drive folder into a finished video.', accent: '#1BA9BD', accent2: '#5FD6E4', ink: '#03252A', bg1: '#0C1A1E', bg2: '#0F3138' },
  default: { name: 'Garden Video Studio', tag: 'Turn a Drive folder into a finished video.', accent: '#4CAF6A', accent2: '#8FD9A4', ink: '#06210F', bg1: '#0F1A13', bg2: '#16331F' },
};
const pickBrand = (host) => (/prime/i.test(host) ? BRANDS.prime : /andy/i.test(host) ? BRANDS.andy : /damola/i.test(host) ? BRANDS.damola : BRANDS.default);

const STAGES = [
  { at: 0,  label: 'Job received' },
  { at: 10, label: 'Reading your Drive folder' },
  { at: 35, label: 'Finding footage' },
  { at: 65, label: 'Building the video' },
  { at: 90, label: 'Uploading to Drive' },
];
const isDriveFolder = (u) => /drive\.google\.com\/(drive\/(u\/\d+\/)?folders\/|open\?id=)/.test(u || '');
const SAVED = 'gvs-current-job';

function fmt(sec) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return m ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
}

export default function Home() {
  const [brand, setBrand] = useState(BRANDS.default);
  const [f, setF] = useState({ title: '', folderUrl: '', mediaFolderUrl: '' });
  const [touched, setTouched] = useState({});
  const [job, setJob] = useState(null);          // { id, title, startedAt }
  const [st, setSt] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const timer = useRef(null);

  useEffect(() => {
    setBrand(pickBrand(window.location.hostname));
    try {   // pick up a job that was still running when the page was closed
      const saved = JSON.parse(localStorage.getItem(SAVED) || 'null');
      if (saved && saved.id && Date.now() - saved.startedAt < 6 * 3600 * 1000) {
        setJob(saved); setSt({ status: 'waiting', message: 'Checking on your video…', progress: 0 });
      }
    } catch {}
  }, []);

  const finished = st?.status === 'done' || st?.status === 'failed';

  useEffect(() => {
    if (!job || finished) return;
    const poll = async () => {
      try {
        const r = await fetch(`/api/status?jobId=${encodeURIComponent(job.id)}`);
        if (r.ok) setSt(await r.json());
      } catch {}
    };
    poll();
    const t = setInterval(poll, 5000);
    return () => clearInterval(t);
  }, [job, finished]);

  useEffect(() => {
    if (!job || finished) return;
    timer.current = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer.current);
  }, [job, finished]);

  useEffect(() => { if (finished) { try { localStorage.removeItem(SAVED); } catch {} } }, [finished]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const blur = (k) => () => setTouched({ ...touched, [k]: true });

  async function paste(k) {
    try { const t = (await navigator.clipboard.readText()).trim(); if (t) { setF((p) => ({ ...p, [k]: t })); setTouched((p) => ({ ...p, [k]: true })); } } catch {}
  }

  const folderBad = f.folderUrl && !isDriveFolder(f.folderUrl);
  const mediaBad = f.mediaFolderUrl && !isDriveFolder(f.mediaFolderUrl);

  async function submit(e) {
    e.preventDefault();
    setTouched({ title: true, folderUrl: true, mediaFolderUrl: true });
    if (!f.title.trim() || !isDriveFolder(f.folderUrl) || mediaBad) return;
    setErr(''); setBusy(true);
    try {
      const r = await fetch('/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, title: f.title.trim() }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Something went wrong. Please try again.');
      const newJob = { id: j.jobId, title: f.title.trim(), startedAt: Date.now() };
      try { localStorage.setItem(SAVED, JSON.stringify(newJob)); } catch {}
      setJob(newJob); setSt({ status: 'received', message: 'Job sent', progress: 0 }); setNow(Date.now());
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    try { localStorage.removeItem(SAVED); } catch {}
    setJob(null); setSt(null); setF({ title: '', folderUrl: '', mediaFolderUrl: '' }); setTouched({});
  }

  const progress = Math.max(0, Math.min(100, Number(st?.progress) || 0));
  const failed = st?.status === 'failed';
  const done = st?.status === 'done';
  const elapsed = job ? Math.max(0, Math.round(((finished ? now : now) - job.startedAt) / 1000)) : 0;

  return (
    <>
      <Head>
        <title>{brand.name}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content={brand.bg1} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🌱</text></svg>" />
      </Head>

      <div className="page">
        <div className="glow" aria-hidden="true" />
        <header className="top">
          <div className="mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 21V11m0 0C12 6 8 4 4 4c0 5 3 7 8 7Zm0 0c0-4 3-7 8-7 0 5-3 8-8 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
          <div>
            <h1>{brand.name}</h1>
            <p className="tag">{brand.tag}</p>
          </div>
        </header>

        <main className="card">
          {!job ? (
            <form onSubmit={submit} noValidate>
              <div className="field">
                <label htmlFor="title">Video title</label>
                <input id="title" autoComplete="off" enterKeyHint="next" placeholder="e.g. Tomato Watering Tips"
                  value={f.title} onChange={set('title')} onBlur={blur('title')} className={touched.title && !f.title.trim() ? 'bad' : ''} />
                {touched.title && !f.title.trim() && <p className="msg">Give the video a title.</p>}
              </div>

              <div className="field">
                <label htmlFor="folder">Script folder <span className="hint">storyboard, voiceover &amp; captions</span></label>
                <div className="row">
                  <input id="folder" inputMode="url" autoComplete="off" autoCapitalize="off" spellCheck="false" placeholder="Google Drive folder link"
                    value={f.folderUrl} onChange={set('folderUrl')} onBlur={blur('folderUrl')} className={touched.folderUrl && (!f.folderUrl || folderBad) ? 'bad' : ''} />
                  <button type="button" className="paste" onClick={() => paste('folderUrl')}>Paste</button>
                </div>
                {touched.folderUrl && !f.folderUrl && <p className="msg">Paste the link to the Drive folder.</p>}
                {folderBad && <p className="msg">That doesn't look like a Google Drive folder link.</p>}
              </div>

              <div className="field">
                <label htmlFor="media">Media folder <span className="hint">optional · your own clips &amp; photos</span></label>
                <div className="row">
                  <input id="media" inputMode="url" autoComplete="off" autoCapitalize="off" spellCheck="false" placeholder="Google Drive folder link"
                    value={f.mediaFolderUrl} onChange={set('mediaFolderUrl')} onBlur={blur('mediaFolderUrl')} className={mediaBad ? 'bad' : ''} />
                  <button type="button" className="paste" onClick={() => paste('mediaFolderUrl')}>Paste</button>
                </div>
                {mediaBad && <p className="msg">That doesn't look like a Google Drive folder link.</p>}
              </div>

              <button className="go" disabled={busy}>
                {busy ? <><span className="spin" aria-hidden="true" /> Sending…</> : 'Make my video'}
              </button>
              {err && <p className="alert" role="alert">{err}</p>}
              <p className="foot">Make sure the folders are shared with the channel's Google account.</p>
            </form>
          ) : (
            <section aria-live="polite">
              <p className="eyebrow">{done ? 'Finished' : failed ? 'Stopped' : 'In progress'}</p>
              <h2 className="jobtitle">{job.title}</h2>

              <div className={`bar ${failed ? 'fail' : ''} ${done ? 'ok' : ''}`}>
                <div style={{ width: `${done ? 100 : progress}%` }} />
              </div>
              <div className="meta">
                <span>{done ? 100 : progress}%</span>
                <span>{finished ? `took ${fmt(elapsed)}` : `${fmt(elapsed)} elapsed`}</span>
              </div>

              <p className={`status ${failed ? 'red' : ''}`}>{st?.message || 'Waiting for the job to start'}</p>

              {!failed && (
                <ol className="steps">
                  {STAGES.map((s, i) => {
                    const next = STAGES[i + 1];
                    const state = done || (next && progress >= next.at) ? 'done' : progress >= s.at ? 'now' : '';
                    return <li key={s.label} className={state}><span className="dot" aria-hidden="true" />{s.label}</li>;
                  })}
                </ol>
              )}

              {done && <p className="good">Your video is in the channel's Drive folder. 🎉</p>}
              {failed && <p className="alert">The video couldn't be finished. Send the message above to whoever runs the workflow.</p>}
              {!finished && <p className="foot">You can close this page. Open it again later on this device to see the progress.</p>}

              {finished ? (
                <button className="go" onClick={reset}>Make another video</button>
              ) : (
                <button className="ghost" onClick={reset}>Start a new video instead</button>
              )}
            </section>
          )}
        </main>
      </div>

      <style jsx global>{`
        :root { --accent: ${brand.accent}; --accent2: ${brand.accent2}; --ink: ${brand.ink}; --bg1: ${brand.bg1}; --bg2: ${brand.bg2}; }
        * { box-sizing: border-box; }
        html, body { margin: 0; padding: 0; }
        body {
          font-family: Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
          color: #F3F1EA; background: var(--bg1);
          -webkit-font-smoothing: antialiased; -webkit-tap-highlight-color: transparent;
        }
        .page {
          min-height: 100dvh; position: relative; overflow: hidden;
          padding: max(28px, env(safe-area-inset-top)) 18px max(32px, env(safe-area-inset-bottom));
          background: radial-gradient(120% 80% at 100% 0%, var(--bg2) 0%, var(--bg1) 60%);
          display: flex; flex-direction: column; align-items: center;
        }
        .glow {
          position: absolute; width: 520px; height: 520px; border-radius: 50%; top: -260px; left: -180px;
          background: radial-gradient(circle, color-mix(in srgb, var(--accent) 35%, transparent) 0%, transparent 70%);
          filter: blur(10px); pointer-events: none;
        }
        .top { position: relative; width: 100%; max-width: 560px; display: flex; gap: 14px; align-items: center; margin: 8px 0 22px; }
        .mark {
          flex: none; width: 46px; height: 46px; border-radius: 14px; display: grid; place-items: center;
          color: var(--ink); background: linear-gradient(140deg, var(--accent2), var(--accent));
          box-shadow: 0 8px 24px color-mix(in srgb, var(--accent) 40%, transparent);
        }
        h1 { font-family: Fraunces, Georgia, serif; font-weight: 700; font-size: clamp(24px, 6vw, 32px); line-height: 1.1; margin: 0; letter-spacing: -0.01em; }
        .tag { margin: 4px 0 0; color: #B9B6AA; font-size: 15px; }
        .card {
          position: relative; width: 100%; max-width: 560px;
          background: rgba(255,255,255,0.055); border: 1px solid rgba(255,255,255,0.10);
          border-radius: 22px; padding: 22px 18px;
          box-shadow: 0 20px 60px rgba(0,0,0,0.35); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
        }
        @media (min-width: 600px) { .card { padding: 30px 30px 26px; } .page { padding-top: 64px; } }
        .field { margin-bottom: 20px; }
        label { display: block; font-weight: 600; font-size: 15px; margin-bottom: 8px; }
        .hint { font-weight: 400; color: #A9A699; font-size: 13px; margin-left: 4px; }
        .row { display: flex; gap: 8px; }
        input {
          width: 100%; min-width: 0; font: inherit; font-size: 16px; color: #F7F5EE;
          padding: 14px 14px; border-radius: 12px; border: 1.5px solid rgba(255,255,255,0.14);
          background: rgba(0,0,0,0.28); outline: none; transition: border-color .15s, box-shadow .15s;
        }
        input::placeholder { color: #7F7C71; }
        input:focus { border-color: var(--accent); box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 22%, transparent); }
        input.bad { border-color: #E5655B; }
        .paste {
          flex: none; font: inherit; font-size: 14px; font-weight: 600; color: #EDEAE0; cursor: pointer;
          padding: 0 14px; border-radius: 12px; border: 1.5px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.06);
        }
        .paste:active { transform: scale(.97); }
        .msg { color: #F08A80; font-size: 13.5px; margin: 7px 2px 0; }
        .go {
          width: 100%; min-height: 54px; margin-top: 6px; border: 0; border-radius: 14px; cursor: pointer;
          font: inherit; font-size: 17px; font-weight: 700; color: var(--ink);
          background: linear-gradient(135deg, var(--accent2), var(--accent));
          box-shadow: 0 10px 28px color-mix(in srgb, var(--accent) 35%, transparent);
          display: flex; align-items: center; justify-content: center; gap: 10px; transition: transform .1s, opacity .2s;
        }
        .go:active { transform: scale(.985); }
        .go:disabled { opacity: .7; cursor: default; }
        .ghost {
          width: 100%; min-height: 48px; margin-top: 18px; border-radius: 14px; cursor: pointer;
          font: inherit; font-size: 15px; font-weight: 600; color: #CFCBBE; background: transparent; border: 1.5px solid rgba(255,255,255,0.16);
        }
        .spin { width: 18px; height: 18px; border-radius: 50%; border: 2.5px solid color-mix(in srgb, var(--ink) 30%, transparent); border-top-color: var(--ink); animation: r .8s linear infinite; }
        @keyframes r { to { transform: rotate(360deg); } }
        .alert { background: rgba(229,101,91,0.12); border: 1px solid rgba(229,101,91,0.35); color: #F6B1AA; padding: 12px 14px; border-radius: 12px; font-size: 14.5px; margin: 14px 0 0; }
        .good { background: color-mix(in srgb, var(--accent) 14%, transparent); border: 1px solid color-mix(in srgb, var(--accent) 40%, transparent); padding: 12px 14px; border-radius: 12px; font-size: 15px; margin: 18px 0 0; }
        .foot { color: #8F8C80; font-size: 13px; text-align: center; margin: 16px 0 0; line-height: 1.45; }
        .eyebrow { text-transform: uppercase; letter-spacing: .12em; font-size: 12px; font-weight: 700; color: var(--accent2); margin: 0 0 6px; }
        .jobtitle { font-family: Fraunces, Georgia, serif; font-size: 22px; margin: 0 0 18px; line-height: 1.25; word-break: break-word; }
        .bar { height: 12px; border-radius: 99px; background: rgba(255,255,255,0.09); overflow: hidden; }
        .bar > div { height: 100%; border-radius: 99px; background: linear-gradient(90deg, var(--accent), var(--accent2)); transition: width .6s ease; min-width: 12px; }
        .bar.fail > div { background: #E5655B; }
        .meta { display: flex; justify-content: space-between; font-size: 13.5px; color: #A9A699; margin: 8px 2px 0; font-variant-numeric: tabular-nums; }
        .status { font-size: 16px; font-weight: 500; margin: 16px 0 4px; }
        .status.red { color: #F6B1AA; }
        .steps { list-style: none; padding: 0; margin: 14px 0 0; }
        .steps li { display: flex; align-items: center; gap: 12px; padding: 9px 0; color: #7F7C71; font-size: 15px; }
        .steps li.done { color: #CFCBBE; }
        .steps li.now { color: #F7F5EE; font-weight: 600; }
        .dot { width: 12px; height: 12px; border-radius: 50%; border: 2px solid currentColor; flex: none; }
        .steps li.done .dot { background: var(--accent); border-color: var(--accent); }
        .steps li.now .dot { border-color: var(--accent2); box-shadow: 0 0 0 5px color-mix(in srgb, var(--accent2) 22%, transparent); animation: p 1.4s ease-in-out infinite; }
        @keyframes p { 50% { box-shadow: 0 0 0 9px color-mix(in srgb, var(--accent2) 6%, transparent); } }
        @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
      `}</style>
    </>
  );
}
