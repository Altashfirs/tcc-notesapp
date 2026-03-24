# VM Deployment Guide

Deploy the Notes App frontend and backend onto a Linux virtual machine. Instructions assume Ubuntu 22.04 LTS, but apply to most Debian-based distributions.

## VM Requirements

- **OS**: Ubuntu 22.04 LTS (or Debian 11+)
- **CPU/RAM**: 1 vCPU, 1 GB RAM minimum
- **Disk**: 10 GB
- **Open Ports**: 22 (SSH), 80 (HTTP), 443 (HTTPS)
- **Software**: Node.js 18, npm, Git, nginx (or Apache), MySQL client (optional)

## 1. Prepare the VM

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git ufw nginx
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs
node -v && npm -v
```

## 2. Clone Project & Install Dependencies

```bash
cd /var/www
sudo git clone https://github.com/your-username/NotesAPP.git
sudo chown -R $USER:$USER NotesAPP
cd NotesAPP/backend
npm install
cp .env.example .env
```

Fill `backend/.env` with production database credentials (Cloud SQL Private IP or remote MySQL server).

## 3. Build/Prepare Frontend

The static frontend lives in `/frontend`. If you edit the HTML/CSS, sync changes:

```bash
scp -r frontend/* <VM_USER>@<VM_IP>:/var/www/NotesAPP/frontend/
```

## 4. Configure nginx (recommended)

Create `/etc/nginx/sites-available/notesapp`:

```
server {
    listen 80;
    server_name _;

    root /var/www/NotesAPP/frontend;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:3000/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable configuration:

```bash
sudo ln -s /etc/nginx/sites-available/notesapp /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Apache Alternative

Install Apache and enable proxy modules:

```bash
sudo apt install apache2
sudo a2enmod proxy proxy_http
```

Create a virtual host pointing DocumentRoot to `/var/www/NotesAPP/frontend` and add ProxyPass for `/api/` to `http://127.0.0.1:3000/api/`.

## 5. Start Backend Service

Use PM2 to keep the Node server running from the backend directory:

```bash
sudo npm install -g pm2
cd /var/www/NotesAPP/backend
pm2 start src/server.js --name notesapp
pm2 startup systemd
pm2 save
```

Verify: `curl http://127.0.0.1:3000/api/health`

## 6. Firewall Rules

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
sudo ufw status
```

Cloud providers may require opening ports 80/443 in the console as well.

## 7. Access the App

Visit `http://<VM_PUBLIC_IP>` to load the frontend. API requests proxy through nginx to the Node server. You can also deploy `frontend/` on separate static hosting if desired, just point API calls to the backend URL.

## 8. SSL Certificate (Recommended)

Install Certbot for nginx:

```bash
sudo snap install core; sudo snap refresh core
sudo snap install --classic certbot
sudo ln -s /snap/bin/certbot /usr/bin/certbot
sudo certbot --nginx -d notes.yourdomain.com
```

Certbot automatically updates nginx config and sets up renewals.

## 9. Troubleshooting

| Issue | Cause | Solution |
| --- | --- | --- |
| `502 Bad Gateway` | Node server not running or proxy misconfigured | Check `pm2 status`, restart service, verify proxy_pass URL |
| Cannot reach port 80 | Firewall blocking traffic | Ensure `ufw allow 80` and cloud firewall rules open |
| Static files not updating | Browser cache or deployment path wrong | Clear cache, confirm files exist in `/var/www/NotesAPP/frontend` |
| API still points to localhost | Frontend fetch base URL hardcoded | Update frontend JS to use relative `/api` path |
| Certbot challenge fails | Domain DNS not pointing to VM IP | Update DNS A record and retry certbot |

Keep logs handy:

- `sudo journalctl -u nginx -f`
- `pm2 logs notesapp`

Once stable, capture screenshots for your course report.
