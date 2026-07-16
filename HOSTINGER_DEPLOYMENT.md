# SolarScope AI — Hostinger Deployment Guide

## Prerequisites
- Hostinger account with **VPS or Cloud Hosting plan** (Node.js 20+ required)
- Git access or FTP/SSH access to your server
- Mireye API key

## Option 1: VPS Deployment with PM2 (Recommended for Hostinger)

### 1. Connect to your server via SSH
```bash
ssh root@your-server-ip
```

### 2. Install Node.js 20
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs npm git
```

### 3. Clone the repository
```bash
cd /home/your-user
git clone https://github.com/your-username/solarscope.git
cd solarscope
```

### 4. Install dependencies and build
```bash
npm ci
npm run build
```

### 5. Create `.env.local` with your credentials
```bash
cat > .env.local << EOF
MIREYE_API_KEY=your_mireye_key_here
NODE_ENV=production
PORT=4500
EOF
```

### 6. Install PM2 globally
```bash
sudo npm install -g pm2
```

### 7. Start the app with PM2
```bash
pm2 start npm --name "solarscope" -- run start
pm2 save
pm2 startup
```

### 8. Set up reverse proxy (Nginx)
```bash
sudo apt-get install -y nginx
```

Create `/etc/nginx/sites-available/solarscope`:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:4500;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable the site:
```bash
sudo ln -s /etc/nginx/sites-available/solarscope /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 9. Set up SSL with Let's Encrypt
```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

## Option 2: Docker Deployment (if VPS supports Docker)

### 1. SSH into server and install Docker
```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
```

### 2. Clone and build Docker image
```bash
git clone https://github.com/your-username/solarscope.git
cd solarscope
docker build -t solarscope:latest .
```

### 3. Run container with Nginx reverse proxy
```bash
docker run -d \
  --name solarscope-app \
  -p 4500:4500 \
  -e MIREYE_API_KEY=your_mireye_key_here \
  -e NODE_ENV=production \
  solarscope:latest
```

Then set up Nginx as in Option 1, step 8.

## Troubleshooting

### App not starting
```bash
pm2 logs solarscope
```

### Port 4500 already in use
```bash
sudo lsof -i :4500
# Kill process: sudo kill -9 <PID>
```

### Nginx errors
```bash
sudo systemctl status nginx
sudo nginx -t
```

### Database/API issues
```bash
curl -X POST http://localhost:4500/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"lat": 40, "lng": -74, "address": "New York"}'
```

## Important Notes

1. **MIREYE_API_KEY** — Set this as an environment variable on the server. Never commit it to git.
2. **Backups** — Configure Hostinger backups to include `/home/your-user/solarscope/.next/` and pinned sites data.
3. **Monitoring** — Use `pm2 logs` to watch for errors in production.
4. **Updates** — To pull latest changes: `git pull && npm ci && npm run build && pm2 restart solarscope`

## Port Binding
By default, the app runs on port **4500**. Nginx acts as a reverse proxy on port 80/443.

## Support
For Hostinger-specific issues, contact Hostinger support. For app issues, check logs with `pm2 logs solarscope`.
