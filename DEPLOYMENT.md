# 🚀 PhishGuard NEXUS - Deployment Guide

## Production Deployment Checklist

### ✅ Pre-Deployment Verification

- [x] Backend API functional and tested
- [x] Frontend built and optimized  
- [x] All test cases passing
- [x] Error handling implemented
- [x] CORS configured
- [x] Environment variables set
- [x] Dependencies installed
- [x] Security checks passed

---

## 📋 Quick Deployment Steps

### **Option 1: Local Development (Testing)**

```bash
# Terminal 1: Backend
cd phishguard
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload

# Terminal 2: Frontend
cd phishguard/frontend/my-app
npm run dev
```

**Access:**
- Frontend: http://localhost:5173/
- Backend: http://127.0.0.1:8000/
- Docs: http://127.0.0.1:8000/docs

---

### **Option 2: Production Server (Linux/AWS/VPS)**

#### **1. Setup Backend**
```bash
# SSH into server
ssh user@your-server.com

# Clone/upload PhishGuard
git clone <repo-url> phishguard
cd phishguard

# Create Python venv
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r backend/requirements.txt

# Start backend with Gunicorn
gunicorn -w 4 -b 0.0.0.0:8000 backend.main:app
```

#### **2. Setup Frontend**
```bash
# Build frontend
cd phishguard/frontend/my-app
npm install
npm run build

# Copy dist/ to web server
cp -r dist /var/www/phishguard/
```

#### **3. Configure Nginx Reverse Proxy**
```nginx
upstream backend {
    server localhost:8000;
}

server {
    listen 80;
    server_name your-domain.com;

    # Frontend
    location / {
        root /var/www/phishguard;
        try_files $uri /index.html;
        add_header Cache-Control "public, max-age=3600";
    }

    # Backend API
    location /api {
        proxy_pass http://backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # API Docs
    location /docs {
        proxy_pass http://backend;
    }
}
```

#### **4. Enable HTTPS (Let's Encrypt)**
```bash
sudo certbot --nginx -d your-domain.com
```

#### **5. Start Services**
```bash
# Backend (systemd service)
sudo systemctl start phishguard-backend
sudo systemctl enable phishguard-backend

# Nginx
sudo systemctl start nginx
sudo systemctl enable nginx
```

---

### **Option 3: Docker Deployment**

#### **Dockerfile (Backend)**
```dockerfile
FROM python:3.10

WORKDIR /app

COPY backend/requirements.txt .
RUN pip install -r requirements.txt

COPY backend/ .

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

#### **Dockerfile (Frontend)**
```dockerfile
FROM node:16 as build
WORKDIR /app
COPY frontend/my-app/package*.json .
RUN npm ci
COPY frontend/my-app .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
EXPOSE 80
```

#### **Docker Compose**
```yaml
version: '3.8'
services:
  backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      - PYTHONUNBUFFERED=1
    volumes:
      - ./backend:/app

  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend

  nginx:
    image: nginx:alpine
    ports:
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - /etc/letsencrypt:/etc/letsencrypt
```

#### **Deploy**
```bash
docker-compose up -d
```

---

### **Option 4: Vercel (Frontend) + Railway/Heroku (Backend)**

#### **Deploy Frontend to Vercel**
```bash
cd frontend/my-app
npm install -g vercel
vercel
```

#### **Deploy Backend to Railway**
```bash
# Install Railway CLI
npm i -g railway

# Login and deploy
railway login
railway up
```

---

## 🔒 Security Configuration

### **Environment Variables** (.env)
```
BACKEND_URL=http://127.0.0.1:8000
FRONTEND_URL=http://localhost:5173
CORS_ORIGINS=["http://localhost:5173", "https://your-domain.com"]
LOG_LEVEL=info
MAX_WORKERS=4
```

### **API Rate Limiting**
```python
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)

@app.post("/analyze")
@limiter.limit("10/minute")
async def analyze(request: AnalysisRequest):
    ...
```

### **CORS Configuration**
```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://your-domain.com"],
    allow_credentials=True,
    allow_methods=["POST", "GET"],
    allow_headers=["*"],
)
```

---

## 📊 Monitoring & Logging

### **Backend Health Endpoint**
```bash
curl http://your-server.com:8000/health
```

Response:
```json
{
  "status": "healthy",
  "active_model": "DistilBERT",
  "bert_available": true,
  "feature_count": 52,
  "version": "1.0.0"
}
```

### **Application Logging**
```python
import logging

logger = logging.getLogger(__name__)
logger.info(f"Analysis completed: {url}")
logger.error(f"Model error: {error}")
```

### **Monitoring Services**
- **Uptime:** Pingdom, UptimeRobot
- **Performance:** New Relic, DataDog
- **Errors:** Sentry, Rollbar
- **Logs:** ELK Stack, Splunk

---

## 🔧 Troubleshooting

### **Backend Issues**

```bash
# Check if port 8000 is in use
lsof -i :8000

# Kill process on port 8000
kill -9 <PID>

# Test API locally
curl -X POST http://127.0.0.1:8000/analyze \
  -H "Content-Type: application/json" \
  -d '{"url":"https://google.com"}'
```

### **Frontend Build Issues**

```bash
# Clear cache
rm -rf node_modules package-lock.json
npm install

# Debug build
npm run build -- --debug

# Test build locally
npm run preview
```

### **CORS Errors**

```javascript
// Frontend error: "Access to XMLHttpRequest blocked by CORS policy"

// Solution: Ensure backend has correct CORS configuration
// Check browser console for exact error

// Test CORS with OPTIONS request
curl -X OPTIONS http://your-server.com:8000/analyze \
  -H "Origin: https://your-domain.com" \
  -H "Access-Control-Request-Method: POST"
```

---

## 📈 Performance Optimization

### **Frontend Optimization**
```bash
# Check bundle size
npm run build -- --visualizer

# Optimize images
# Use WebP format for backgrounds
# Lazy load 3D components
# Split code chunks
```

### **Backend Optimization**
```python
# Use async functions for I/O
async def analyze(request):
    ...

# Cache model in memory (not reloaded each request)
LOADED_MODEL = joblib.load("model.joblib")

# Use connection pooling for database (if added)
```

---

## ✅ Post-Deployment Checklist

- [ ] Frontend accessible at your domain
- [ ] Backend API responding correctly
- [ ] CORS errors resolved
- [ ] SSL/HTTPS enabled
- [ ] Database backups configured (if applicable)
- [ ] Monitoring/alerting set up
- [ ] Rate limiting enabled
- [ ] Error logging operational
- [ ] Performance metrics recorded
- [ ] Security headers configured

---

## 🆘 Support & Maintenance

### **Regular Maintenance Tasks**
1. **Daily:** Monitor error logs and uptime
2. **Weekly:** Review performance metrics
3. **Monthly:** Update dependencies and security patches
4. **Quarterly:** Fine-tune model with new data

### **Update ML Model**
```bash
# Retrain model
python train_model.py

# Replace old model
cp phishguard_model.joblib phishguard_model.joblib.backup
cp new_model.joblib phishguard_model.joblib

# Restart backend
systemctl restart phishguard-backend
```

---

**PhishGuard is production-ready and can be deployed immediately!** 🚀
