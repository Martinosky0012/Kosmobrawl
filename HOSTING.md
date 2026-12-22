# Hosting Kosmobrawl on a Separate Home Server PC

Kosmobrawl serves **both the web client (`public/`) and multiplayer backend (`server/`)** from one Node.js app—so you never have to copy files manually between PCs. Use GitHub as the bridge!

---

## 1. Free `.org` Domain Setup (DuckDNS)
A top-level `kosmobrawl.org` costs ~$10/yr, but **DuckDNS** gives you a **100% free permanent `.org` subdomain**:

* Recommended name: **`kosmobrawl.duckdns.org`**
* Optional future subdomains (DuckDNS supports sub-subdomains automatically):
  * `play.kosmobrawl.duckdns.org`
  * `eu.kosmobrawl.duckdns.org`

### Steps for DuckDNS (Works Across 2 Houses Automatically!)
1. Go to **https://www.duckdns.org** and sign in (GitHub login works great).
2. Create the subdomain **`kosmobrawl`** → your address becomes **`kosmobrawl.duckdns.org`**.
3. Copy your **DuckDNS Token** from the top of the DuckDNS page.
4. On your **Server PC**, create a file named `duckdns.local.json` inside the `Kosmobrawl` folder *(this file is in `.gitignore`, so your secret token will NEVER be uploaded to GitHub)*:
   ```json
   {
     "domain": "kosmobrawl",
     "token": "PASTE-YOUR-DUCKDNS-TOKEN-HERE"
   }
   ```
5. In each house's router settings (once at House A, once at House B), forward **TCP Port `3000`** (or external `80` → internal `3000`) to your Server PC's local IP, and allow TCP Port `3000` in Windows Firewall on the Server PC.
6. Run `scripts/run-server.ps1` — it **automatically updates `kosmobrawl.duckdns.org`** to whichever house's IP you're plugged into every 5 minutes AND auto-pulls your GitHub pushes!

### Safer Alternative (Hides Your Home IP + Works Behind CGNAT)
If you don't want to expose your home IP or your ISP blocks port forwarding:
* **playit.gg** (free tunnel for home game servers) — run the playit agent on your Server PC and point a TCP tunnel to `localhost:3000`.
* **Cloudflare Tunnel (`cloudflared`)** — gives free HTTPS/WSS automatically:
  * Instant free test URL: `cloudflared tunnel --url http://localhost:3000`
  * Permanent custom domain later: buy `kosmobrawl.org` (~$10/yr) or `kosmobrawl.space` (~$3/yr) and attach it to Cloudflare Tunnel for **$0/month** hosting.

---

## 2. First-Time Setup on Your Server PC
Install **Node.js (LTS)** and **Git** on the Server PC, then open PowerShell and run:

```powershell
git clone https://github.com/Martinosky0012/Kosmobrawl.git
cd Kosmobrawl
npm.cmd install
```

---

## 3. Auto-Updating Server (Zero Manual Copying!)
Start the server on your **Server PC** using the included auto-updater script:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\run-server.ps1
```

*(Note: if your GitHub default branch is `master` instead of `main`, add `-Branch master`.)*

### Your New Workflow
1. Edit code in **IntelliJ** on your main PC.
2. **Commit & Push** to GitHub (`Ctrl + K`).
3. Within **60 seconds**, your Server PC automatically detects the new GitHub commit, runs `git pull`, runs `npm install` if dependencies changed, and restarts Kosmobrawl—updating both the server and the web client for players!
