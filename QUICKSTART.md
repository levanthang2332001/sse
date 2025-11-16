# 🚀 Quick Start - Deploy trong 5 phút

## Railway (Easiest - Recommended)

### 1. Install Railway CLI

```bash
npm i -g @railway/cli
```

### 2. Deploy

```bash
cd sse

# Login
railway login

# Deploy (một command!)
railway up

# Get URL
railway domain
```

### 3. Test

```bash
# Thay YOUR-URL bằng URL từ railway domain
curl https://YOUR-URL.railway.app/health
```

✅ **DONE!** Server đã deploy!

---

## Render (No CLI needed)

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Deploy MCP server"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/mcp-sse-server.git
git push -u origin main
```

### 2. Deploy trên Web

1. Truy cập https://render.com
2. Click **"New"** → **"Web Service"**
3. Connect GitHub repository
4. Render tự động detect config từ `render.yaml`
5. Click **"Create Web Service"**

### 3. Wait & Test

Đợi 2-3 phút, sau đó:

```bash
curl https://your-app.onrender.com/health
```

✅ **DONE!**

---

## Docker (Local or VPS)

### 1. Build

```bash
cd sse
docker build -t mcp-sse-server .
```

### 2. Run

```bash
docker run -d -p 3001:3001 --name mcp-sse mcp-sse-server
```

### 3. Test

```bash
curl http://localhost:3001/health
```

✅ **DONE!**

---

## Test Deployed Server

### Update test client:

```typescript
// test-client.ts
const serverUrl = "https://YOUR-DEPLOYED-URL";
```

### Run test:

```bash
pnpm test
```

Expected output:
```
🚀 Starting MCP Client test...
📡 Connecting to MCP server...
✅ Connected successfully!
➕ Testing 'add' tool with a=5, b=3...
Result: { "content": [{ "type": "text", "text": "8" }] }
✅ Test completed successfully!
```

---

## Troubleshooting

### "Connection refused"

Server chưa start hoặc sai URL:
```bash
# Check railway logs
railway logs

# Check render logs (trong dashboard)
```

### "CORS error"

Đã có CORS headers trong code, nên không có vấn đề.

### "Timeout"

SSE connection cần giữ lâu:
- Railway: Support SSE ✅
- Render: Support SSE ✅
- Vercel: Có thể timeout sau 60s ⚠️

---

## Next Steps

1. ✅ Deploy server
2. ✅ Test với client
3. 📝 Add thêm tools
4. 🔐 Add authentication (optional)
5. 📊 Add monitoring (optional)

Full documentation: `DEPLOY.md`

