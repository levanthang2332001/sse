# 🚀 Deploy MCP SSE Server

Hướng dẫn deploy MCP SSE server lên các platform khác nhau.

## 📋 Prerequisites

- Git repository (GitHub, GitLab, etc.)
- Code đã push lên remote
- Account trên platform bạn chọn

## 🎯 Deployment Options

### 1. Railway (Recommended - Free tier) ✅

**Ưu điểm:**

- Free $5/month credit
- Tự động deploy từ Git
- Hỗ trợ SSE/WebSocket tốt
- Setup đơn giản

**Steps:**

1. **Push code lên GitHub:**

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/yourusername/mcp-sse-server.git
git push -u origin main
```

2. **Deploy lên Railway:**

```bash
# Cài Railway CLI
npm i -g @railway/cli

# Login
railway login

# Link project
railway link

# Deploy
railway up
```

Hoặc qua Web UI:

- Truy cập https://railway.app
- Click "New Project" → "Deploy from GitHub repo"
- Chọn repository
- Railway tự động detect và deploy

3. **Configure:**

- Railway sẽ tự set `PORT` environment variable
- Add custom domain (optional)
- Copy URL: `https://your-app.railway.app`

4. **Test deployment:**

```bash
curl https://your-app.railway.app/health
```

---

### 2. Render (Free tier available)

**Steps:**

1. **Push code lên GitHub**

2. **Deploy:**

- Truy cập https://render.com
- Click "New" → "Web Service"
- Connect GitHub repo
- Render sẽ detect `render.yaml`
- Click "Create Web Service"

3. **Environment Variables:**

```
PORT=3001
NODE_ENV=production
```

4. **URL:** `https://your-app.onrender.com`

---

### 3. Fly.io (Free tier)

**Steps:**

1. **Install Fly CLI:**

```bash
# Windows
powershell -Command "iwr https://fly.io/install.ps1 -useb | iex"

# Mac/Linux
curl -L https://fly.io/install.sh | sh
```

2. **Login và Launch:**

```bash
fly auth login
cd sse
fly launch
```

3. **Configure `fly.toml`:**

```toml
app = "mcp-sse-server"
primary_region = "sin"

[build]
  dockerfile = "Dockerfile"

[env]
  PORT = "3001"

[[services]]
  http_checks = []
  internal_port = 3001
  processes = ["app"]
  protocol = "tcp"

  [[services.ports]]
    force_https = true
    handlers = ["http"]
    port = 80

  [[services.ports]]
    handlers = ["tls", "http"]
    port = 443
```

4. **Deploy:**

```bash
fly deploy
```

5. **URL:** `https://mcp-sse-server.fly.dev`

---

### 4. Docker (Self-hosted)

**Build and Run:**

```bash
# Build image
docker build -t mcp-sse-server .

# Run container
docker run -d \
  -p 3001:3001 \
  --name mcp-sse-server \
  mcp-sse-server

# Check logs
docker logs -f mcp-sse-server

# Stop
docker stop mcp-sse-server
```

**Docker Compose:**

Create `docker-compose.yml`:

```yaml
version: "3.8"

services:
  mcp-server:
    build: .
    ports:
      - "3001:3001"
    environment:
      - PORT=3001
      - NODE_ENV=production
    restart: unless-stopped
```

Run:

```bash
docker-compose up -d
```

---

### 5. VPS (DigitalOcean, Linode, AWS EC2)

**Setup on Ubuntu 22.04:**

```bash
# 1. Update system
sudo apt update && sudo apt upgrade -y

# 2. Install Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

# 3. Install pnpm
npm install -g pnpm

# 4. Clone repository
git clone https://github.com/yourusername/mcp-sse-server.git
cd mcp-sse-server/sse

# 5. Install dependencies
pnpm install

# 6. Setup PM2 (process manager)
npm install -g pm2

# 7. Start server
pm2 start pnpm --name mcp-sse -- start

# 8. Save PM2 config
pm2 save
pm2 startup

# 9. Setup Nginx reverse proxy
sudo apt install -y nginx

# 10. Configure Nginx
sudo nano /etc/nginx/sites-available/mcp-sse
```

Nginx config:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;

        # SSE specific
        proxy_buffering off;
        proxy_cache off;
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/mcp-sse /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

# Setup SSL with Let's Encrypt
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

---

## 🔧 Configuration

### Environment Variables

Tạo file `.env` (không commit):

```bash
PORT=3001
NODE_ENV=production
ALLOWED_ORIGINS=https://your-frontend.com
```

### Update `sse.ts` để dùng env vars:

```typescript
const port = parseInt(process.env.PORT || "3001");
const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(",") || ["*"];
```

---

## ✅ Post-Deployment Checklist

### 1. Test Endpoints

```bash
# Replace with your deployed URL
DEPLOYED_URL="https://your-app.railway.app"

# Health check
curl $DEPLOYED_URL/health

# Server info
curl $DEPLOYED_URL/

# SSE endpoint (should hang - that's correct)
curl -N $DEPLOYED_URL/sse
```

### 2. Test with Client

Update `test-client.ts`:

```typescript
const serverUrl = "https://your-app.railway.app";
```

Run test:

```bash
pnpm test
```

### 3. Monitor Logs

**Railway:**

```bash
railway logs
```

**Render:**

- Check logs in dashboard

**Fly.io:**

```bash
fly logs
```

**PM2:**

```bash
pm2 logs mcp-sse
```

---

## 🐛 Troubleshooting

### SSE Connection Issues

1. **Check CORS headers:**

```typescript
res.setHeader("Access-Control-Allow-Origin", "*");
```

2. **Ensure no buffering:**

- Railway/Render: Usually works out of box
- Nginx: Add `proxy_buffering off;`

3. **Timeout settings:**

- Increase timeout on reverse proxy
- Keep-alive connections

### Port Issues

- Railway/Render auto-assign `PORT` env var
- Always use `process.env.PORT`
- Don't hardcode port 3001 in production

### Memory Issues

Add to `package.json`:

```json
"scripts": {
  "start": "NODE_OPTIONS='--max-old-space-size=512' tsx sse.ts"
}
```

---

## 💰 Cost Comparison

| Platform    | Free Tier       | Pros              | Cons              |
| ----------- | --------------- | ----------------- | ----------------- |
| **Railway** | $5/month credit | Easy, SSE support | Limited free tier |
| **Render**  | 750hrs/month    | Simple, reliable  | Cold starts       |
| **Fly.io**  | 3 VMs free      | Good performance  | Complex pricing   |
| **Vercel**  | Generous        | Great DX          | SSE might timeout |
| **VPS**     | From $5/month   | Full control      | Manual setup      |

---

## 🎯 Recommended: Railway

```bash
# Quick deploy to Railway
railway login
railway init
railway up
railway open
```

✅ Done! Your MCP SSE server is now deployed!
