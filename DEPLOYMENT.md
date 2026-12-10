# Capacity Connect — Deployment Guide

Frontend → **Vercel** | Backend → **AWS EC2** | Database → **MongoDB Atlas**

---

## Prerequisites

| Requirement | Notes |
|---|---|
| GitHub repo pushed | `github.com/ganeshkr0201/capacity-connect` on `main` |
| MongoDB Atlas account | Free M0 cluster works fine |
| Vercel account | Link it to your GitHub at vercel.com |
| AWS account | IAM user with EC2 permissions |
| Node.js ≥ 20 | On your local machine for key generation |

---

## Step 1 — MongoDB Atlas

1. Go to [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas) → create a free **M0** cluster.
2. **Database Access → Add Database User** — create a username and strong password.
3. **Network Access → Add IP Address** — add `0.0.0.0/0` temporarily while setting up (tighten to EC2's IP later).
4. **Connect → Connect your application** — copy the **SRV connection string**:
   ```
   mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/capacity-connect?retryWrites=true&w=majority
   ```
   Save it — you need it in Step 3.

---

## Step 2 — Backend on AWS EC2

### 2.1 Launch the instance

1. AWS Console → **EC2 → Launch Instance**
2. Settings:

| Setting | Value |
|---|---|
| AMI | Ubuntu 24.04 LTS |
| Instance type | t3.small (minimum) |
| Key pair | Create or select a `.pem` file |

3. Security group — allow these inbound rules:

| Port | Source | Purpose |
|---|---|---|
| 22 | Your IP | SSH |
| 80 | 0.0.0.0/0 | HTTP (Nginx) |
| 443 | 0.0.0.0/0 | HTTPS (Nginx + TLS) |

> **Do not** open port 5001 publicly — Node listens only on `127.0.0.1:5001` and Nginx proxies to it.

4. Click **Launch**. Note the public IP.

### 2.2 Connect and install dependencies

```bash
chmod 400 your-key.pem
ssh -i your-key.pem ubuntu@<EC2-PUBLIC-IP>

# Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Nginx + PM2
sudo apt install -y nginx
sudo npm install -g pm2
```

### 2.3 Clone the repo and install packages

```bash
git clone https://github.com/ganeshkr0201/capacity-connect.git
cd capacity-connect
npm install
```

### 2.4 Create the server environment file

```bash
nano server/.env
```

Paste the following and fill in every value:

```env
NODE_ENV=production
PORT=5001

# MongoDB Atlas SRV URI from Step 1
MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/capacity-connect?retryWrites=true&w=majority

# Generate each with: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_ACCESS_SECRET=<64-char random hex string>
JWT_REFRESH_SECRET=<64-char different random hex string>
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# Must exactly match your Vercel URL — no trailing slash
CORS_ORIGIN=https://your-project.vercel.app

# Resend email (https://resend.com — free tier works)
RESEND_API_KEY=re_your_actual_key
OTP_FROM_EMAIL=CapacityConnect <noreply@mail.yourdomain.com>
EMAIL_FROM=noreply@capacityconnect.in

UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760

RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### 2.5 Start the server with PM2

```bash
cd server
pm2 start --name capacity-connect npm -- run start
pm2 save

# Auto-start on reboot — copy and run the command it prints:
pm2 startup
```

Verify it is running:

```bash
pm2 logs capacity-connect --lines 20
curl http://localhost:5001/api/v1/health
# Expected: {"success":true,"data":{"status":"healthy",...}}
```

### 2.6 Configure Nginx

```bash
sudo nano /etc/nginx/sites-available/capacity-connect
```

Paste:

```nginx
server {
    listen 80;
    server_name <EC2-PUBLIC-IP-OR-YOUR-DOMAIN>;

    # REST API
    location /api/ {
        proxy_pass         http://127.0.0.1:5001/api/;
        proxy_http_version 1.1;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Real-IP         $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header   Upgrade           $http_upgrade;
        proxy_set_header   Connection        'upgrade';
        proxy_cache_bypass $http_upgrade;
    }

    # Socket.IO (live chat)
    location /socket.io/ {
        proxy_pass         http://127.0.0.1:5001/socket.io/;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade           $http_upgrade;
        proxy_set_header   Connection        "upgrade";
        proxy_set_header   Host              $host;
    }
}
```

Enable and reload:

```bash
sudo ln -s /etc/nginx/sites-available/capacity-connect /etc/nginx/sites-enabled/
sudo nginx -t                    # must print: test is successful
sudo systemctl restart nginx
```

Public health check:

```bash
curl http://<EC2-PUBLIC-IP>/api/v1/health
# Expected: {"success":true,...}
```

### 2.7 (Recommended) Add HTTPS with Let's Encrypt

Point a domain A-record to your EC2 IP, then:

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
# Certbot rewrites the Nginx config and handles auto-renewal
```

---

## Step 3 — Frontend on Vercel

### 3.1 Import the project

1. [vercel.com](https://vercel.com) → **Add New Project → Import Git Repository**
2. Select `ganeshkr0201/capacity-connect`
3. Configure the project:

| Setting | Value |
|---|---|
| **Root Directory** | `client` |
| **Framework Preset** | Vite |
| **Build Command** | `node scripts/generate-seo.mjs && vite build` |
| **Output Directory** | `dist` |
| **Install Command** | `npm install` |

### 3.2 Environment variables

In the Vercel project → **Settings → Environment Variables**:

| Variable | Value |
|---|---|
| `VITE_API_URL` | `/api/v1` |
| `VITE_APP_NAME` | `Capacity Connect` |
| `VITE_SITE_URL` | `https://your-project.vercel.app` (your actual Vercel URL) |
| `VITE_SUPPORT_EMAIL` | `support@capacityconnect.in` |
| `VITE_ADMIN_EMAIL` | `admin@capacityconnect.in` |
| `VITE_GOOGLE_SITE_VERIFICATION` | *(your GSC token — optional)* |

### 3.3 Create the Vercel rewrite config

In the repo, create `client/vercel.json`:

```json
{
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://your-ec2-or-domain.com/api/:path*"
    },
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

Replace `https://your-ec2-or-domain.com` with your EC2 public IP or domain (must be `http://` if no TLS yet).

Commit and push — Vercel deploys automatically.

```bash
git add client/vercel.json
git commit -m "chore: add Vercel rewrite config for API proxy"
git push origin main
```

---

## Step 4 — Seed the admin account

Run this **once** on the EC2 instance after the server is live:

```bash
cd ~/capacity-connect
ADMIN_EMAIL=admin@yourorg.com \
ADMIN_PASSWORD=YourStrongPassword123! \
ADMIN_FIRST_NAME=Admin \
ADMIN_LAST_NAME=User \
npm run seed:admin --workspace=server
```

The admin can then log in at `https://your-project.vercel.app/login` and approve trainer registrations.

---

## Step 5 — Auto-deploy on push (GitHub Actions)

The repo already has `.github/workflows/ci.yml` running tests on every push.
To also deploy to EC2 automatically, add this job to the bottom of `ci.yml`:

```yaml
  deploy:
    name: Deploy to AWS EC2
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - name: SSH deploy
        uses: appleboy/ssh-action@v1.0.0
        with:
          host: ${{ secrets.EC2_HOST }}
          username: ubuntu
          key: ${{ secrets.EC2_SSH_KEY }}
          script: |
            cd ~/capacity-connect
            git pull origin main
            npm install
            pm2 restart capacity-connect
```

Add two **GitHub repository secrets** (Settings → Secrets and variables → Actions):

| Secret | Value |
|---|---|
| `EC2_HOST` | Your EC2 public IP or domain |
| `EC2_SSH_KEY` | Contents of your `.pem` private key file |

After this, every push to `main` runs tests then deploys to EC2 and triggers a Vercel redeploy — zero manual steps.

---

## Final URLs

| Resource | URL |
|---|---|
| Frontend | `https://your-project.vercel.app` |
| API health | `https://your-ec2-or-domain.com/api/v1/health` |
| Admin login | `https://your-project.vercel.app/login` |

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| CORS errors in the browser | `CORS_ORIGIN` mismatch | Set `CORS_ORIGIN` in `server/.env` to exactly your Vercel URL — no trailing slash, `https://` required |
| `/api` returns 404 on Vercel | Missing rewrite | Add or fix `client/vercel.json`, commit, and push |
| Socket.IO live chat not connecting | Nginx missing WebSocket headers | Ensure the `/socket.io/` Nginx block has `Upgrade` and `Connection` headers |
| Server shows "Invalid environment configuration" | Missing `.env` variable | Check `server/.env` — every variable listed in Step 2.4 must be present |
| PM2 not running after EC2 reboot | `pm2 startup` not done | Run `pm2 startup`, execute the printed command, then `pm2 save` |
| MongoDB Atlas connection refused | IP not whitelisted | Add EC2's public IP to Atlas → Network Access → IP Access List |
| OTP emails not arriving | Resend key not set | Set `RESEND_API_KEY` in `server/.env` and restart PM2 |
