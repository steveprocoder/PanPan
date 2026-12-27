# Branch previews on the Raspberry Pi

Publishes every branch that has the Flask backend at its own address, and `main` at the main one.

| Branch | Address |
|---|---|
| `main` | `panpanapp.co.uk` |
| `implementlogins` | `implementlogins.panpanapp.co.uk` |
| `feature/login-page` | `feature-login-page.panpanapp.co.uk` |

## For the team

- **Publish a branch:** push it to GitHub. It appears within a few minutes, and updates each time you push.
- **A branch needs `backend/app.py`.** Branches without it are ignored: merge `main` into yours to get it.
- **Address:** the branch name in lower case, with everything but letters and digits turned into hyphens. If two branches would share an address, one gets a short code added (`panpan status` shows it).
- **Which commit is it on?** The bottom left corner of a preview shows its commit and message. When it shows your last one, your push is live (reload a page that was already open). The main site shows nothing.
- **Python packages:** add them to `requirements.txt` and they are installed for you.
- **If a commit doesn't start,** the last working version stays up. `panpan status` on the Pi says why.
- **Each branch has its own database,** which stays when you push. The app must cope with the database the branch already has.
- **Each branch has its own accounts too:** one made on a preview doesn't exist on the main site.
- **Previews are public.** Search engines are asked not to list them.
- **Deleting the branch on GitHub** takes it offline. Its database is kept on the Pi in `removed/`.

Merging to `main` changes the live site in the same way, with no further step.

## How it works

`panpan-deploy.timer` runs `panpan_deploy.py` every 2 minutes. It fetches the branches, unpacks each new commit, starts it on a copy of the branch's database, and switches over only if it answers. Each branch is a Gunicorn server on a socket file. Caddy matches the address to the socket, and the Cloudflare tunnel brings visitors to Caddy.

| File | What it does |
|---|---|
| `setup-pi.sh` | Sets the Pi up. Run once with sudo, and again after changing anything in this folder |
| `setup-email.sh` | Lets the sites send email: asks for the Resend API key and sends a test. Run once with sudo, and again to change the key |
| `setup-ai.sh` | Lets the sites read recipe links: asks for the Gemini API key and tests it. Run once with sudo, and again to change the key |
| `backup/` | Backs up the main site's database every night (below) |
| `panpan_deploy.py` | One pass: publish, update, remove |
| `Caddyfile` | Address to branch. Port 8000 is `main`, port 8080 is every preview; both only reachable from the Pi |
| `systemd/` | The services and the timer |
| `tests/` | `python3 -m unittest discover -s deploy/tests` (the publishing tests need Linux) |

On the Pi everything is in `/srv/panpan`: `previews/branches/<name>/` has `current`, `releases/` and `instance/` (the database).

## Setting up a Pi

Needs Raspberry Pi OS Lite (Debian 13) and `cloudflared` connected to a tunnel.

```text
git clone https://github.com/steveprocoder/PanPan.git
sudo bash PanPan/deploy/setup-pi.sh
```

In Cloudflare, the tunnel needs these published application routes, in this order, and each needs a proxied CNAME record to `<tunnel id>.cfargotunnel.com`:

| Hostname | Service |
|---|---|
| `panpanapp.co.uk` | `http://localhost:8000` |
| `www.panpanapp.co.uk` | `http://localhost:8000` |
| `*.panpanapp.co.uk` | `http://localhost:8080` |

## Email

Forgot password sends its links through Resend, where `panpanapp.co.uk` is a verified domain. On the Pi, after `setup-pi.sh`:

```text
sudo bash PanPan/deploy/setup-email.sh
```

Use a key with sending access only: it is kept in `/srv/panpan/email.env`, which every branch's code can read.

## Reading recipe links

Needs a Gemini API key (`backend/README.md`). On the Pi, after `setup-pi.sh`:

```text
sudo bash PanPan/deploy/setup-ai.sh
```

The key is kept in `/srv/panpan/ai.env`, which every branch's code can read.

## Backups

Every night at 03:30 the main site's database is copied, checked and compressed into `/var/backups/panpan`. It keeps everything from the last 3 days, then one a day for 14 days and one a week for 8 weeks. Logins and password reset links are left out. Set it up once, after `setup-pi.sh`:

```text
sudo bash PanPan/deploy/backup/setup.sh
```

- `panpan-backup list`: the backups there are
- `panpan-backup now`: make one now
- `panpan-backup restore <file>`: put one back. It asks first, checks the backup, and sets the database it replaces aside. Everyone has to log in again

**Copy them off the Pi too,** or they go when its SD card does. On a Windows PC on the same network, whose SSH key logs in to the Pi:

```text
powershell -ExecutionPolicy Bypass -File deploy\backup\fetch-backups.ps1 -Daily
```

That copies the new ones to `PanPan backups` in your user folder, now and every day. They hold people's emails and hashed passwords: never share them or put them in Git.

If the Pi is lost: set up a new one with `setup-pi.sh`, `setup-email.sh`, `setup-ai.sh` and `backup/setup.sh`, copy a backup into its `/var/backups/panpan`, and restore it.

## Commands on the Pi

- `panpan status`: what is published, and why anything failed
- `panpan update`: check GitHub now
- `panpan logs`, `panpan logs <name>`: the publisher's log, or one branch's

## Limits

- Anyone who can push to the repository can run code on the Pi and reach the network it is on. The code runs as the user `panpan`, which has no password or sudo, but the branches share that user, so they are not protected from each other's code.
- Changes to this folder don't install themselves: run `setup-pi.sh` again.
- Only the main site's database is backed up (`/srv/panpan/previews/branches/main/instance/panpan.sqlite3`). Previews hold test data.
