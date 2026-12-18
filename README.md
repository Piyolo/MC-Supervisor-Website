# MC-Supervisor — Companion Website

Static landing page for **MC-Supervisor**, ready to deploy to **Cloudflare Pages**
(`mc-supervisor.pages.dev`) with zero build steps and zero server costs.

## Files

```
website/
├── index.html      # Landing page (hero, preview, features, comparison, editions, FAQ)
├── styles.css      # Design system (dark-oak library theme, responsive)
├── script.js       # INSTALLER_URL constant + shared UI behavior
├── assets/
│   └── logo.svg    # Brand mark
└── README.md       # This file
```

No external CSS/JS frameworks, no CDN dependencies. Everything is local, so the
page loads instantly and works offline.

## Deploy in 3 steps

### 1. Upload the installer to Cloudflare R2

1. In the [Cloudflare dashboard](https://dash.cloudflare.com), open **R2 → Create bucket**
   (e.g. `mc-supervisor-releases`).
2. Upload `MC-Supervisor-v1.1.0-beta-setup.exe` to the bucket.
3. Enable public access for the bucket (R2 → Settings → **Public Development URL**,
   or a custom domain) and copy the object's public URL, e.g.
   `https://pub-<hash>.r2.dev/MC-Supervisor-v1.1.0-beta-setup.exe`.
4. Also compute the real checksum and keep it handy:
   `certutil -hashfile MC-Supervisor-v1.1.0-beta-setup.exe SHA256`

### 2. Paste the R2 public URL into `website/script.js`

Open `website/script.js` and replace the placeholder in `INSTALLER_URL` at the top:

```js
const INSTALLER_URL = "https://pub-<hash>.r2.dev/MC-Supervisor-v1.1.0-beta-setup.exe";
```

Also replace the placeholder hash shown on the page (in `index.html`, search for
`<placeholder-hash>`) and `INSTALLER_SHA256` in `script.js` with the real SHA-256.

### 3. Deploy `website/` to Cloudflare Pages

1. Cloudflare dashboard → **Workers & Pages → Create → Pages → Upload assets**.
2. Project name: `mc-supervisor` (gives you `mc-supervisor.pages.dev`).
3. Upload the contents of this `website/` folder as the site root — no build
   command, no output directory (it is a plain static site).
4. Deploy. Done — the site is live at `https://mc-supervisor.pages.dev`.

## Local preview

Open `index.html` directly in a browser (double-click works — no server needed),
or run any static server in this folder, e.g. `npx serve .`.
