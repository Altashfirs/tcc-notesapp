# GCP Compute Engine Deployment Guide

Complete step-by-step guide to deploy the Notes Application on Google Cloud Platform using Compute Engine VM with MySQL database.

---

## Overview

This guide covers:
1. Creating a GCP Compute Engine VM instance
2. Installing MySQL on the VM
3. Migrating local database to VM MySQL
4. Deploying backend (Express.js) on VM
5. Deploying frontend (HTML/CSS/JS) with Nginx
6. Configuring firewall rules
7. Accessing via public IP

---

## Prerequisites

- Google Cloud Platform account with billing enabled
- GCP project created
- `gcloud` CLI installed (or use Cloud Shell)
- Local Notes application running and tested
- MySQL database exported as `.sql` file

---

## Step 1: Create GCP Compute Engine VM Instance

### 1.1 Using GCP Console (Web Interface)

1. **Navigate to Compute Engine**
   - Go to [GCP Console](https://console.cloud.google.com)
   - Click **Navigation Menu** (☰) → **Compute Engine** → **VM instances**
   - Click **CREATE INSTANCE**

2. **Configure VM Instance**
   ```
   Name: notes-app-vm
   Region: asia-southeast1 (Jakarta) or asia-southeast2 (Singapore)
   Zone: asia-southeast1-a (or any available zone)
   
   Machine configuration:
   - Series: E2
   - Machine type: e2-micro (2 vCPU, 1 GB memory) - Free tier eligible
   
   Boot disk:
   - Operating System: Ubuntu
   - Version: Ubuntu 22.04 LTS
   - Boot disk type: Balanced persistent disk
   - Size: 10 GB (default)
   
   Firewall:
   ☑ Allow HTTP traffic
   ☑ Allow HTTPS traffic
   ```

3. **Click CREATE** and wait for VM to start (30-60 seconds)

### 1.2 Using gcloud CLI (Alternative)

```bash
gcloud compute instances create notes-app-vm \
  --zone=asia-southeast1-a \
  --machine-type=e2-micro \
  --image-family=ubuntu-2204-lts \
  --image-project=ubuntu-os-cloud \
  --boot-disk-size=10GB \
  --boot-disk-type=pd-balanced \
  --tags=http-server,https-server
```

### 1.3 Note Your VM Details

After creation, note these details:
- **External IP**: (e.g., 34.101.xxx.xxx) - You'll use this to access your app
- **Internal IP**: (e.g., 10.148.0.x)
- **Zone**: (e.g., asia-southeast1-a)

---

## Step 2: Connect to Your VM

### 2.1 Using Browser SSH (Easiest)

1. In **VM instances** page, find your VM
2. Click **SSH** button in the Connect column
3. Wait for browser terminal to open

### 2.2 Using gcloud CLI (Alternative)

```bash
gcloud compute ssh notes-app-vm --zone=asia-southeast1-a
```

### 2.3 Using SSH Key (Alternative)

```bash
# Replace with your external IP
ssh -i ~/.ssh/google_compute_engine username@34.101.xxx.xxx
```

---

## Step 3: Install Required Software on VM

Once connected to your VM via SSH, run these commands:

### 3.1 Update System Packages

```bash
sudo apt update
sudo apt upgrade -y
```

### 3.2 Install Node.js 18 LTS

```bash
# Install Node.js 18 LTS using NodeSource repository
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Verify installation
node --version  # Should show v18.x.x
npm --version   # Should show 9.x.x or higher
```

### 3.3 Install MySQL Server

```bash
# Install MySQL
sudo apt install -y mysql-server

# Start MySQL service
sudo systemctl start mysql
sudo systemctl enable mysql

# Verify MySQL is running
sudo systemctl status mysql
```

### 3.4 Secure MySQL Installation

```bash
sudo mysql_secure_installation
```

Follow the prompts:
```
VALIDATE PASSWORD COMPONENT: N (or Y if you want strong password policy)
Set root password: [choose a strong password]
Remove anonymous users: Y
Disallow root login remotely: N (we need remote access for migration)
Remove test database: Y
Reload privilege tables: Y
```

### 3.5 Install Nginx (Web Server)

```bash
sudo apt install -y nginx

# Start Nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# Verify Nginx is running
sudo systemctl status nginx
```

### 3.6 Install Git

```bash
sudo apt install -y git
```

---

## Step 4: Configure MySQL for Remote Access

### 4.1 Create Database and User

```bash
# Login to MySQL as root
sudo mysql -u root -p
```

Inside MySQL prompt:

```sql
-- Create database
CREATE DATABASE notesapp;

-- Create user with password (replace 'your_password')
CREATE USER 'notesuser'@'localhost' IDENTIFIED BY 'your_password';

-- Grant privileges
GRANT ALL PRIVILEGES ON notesapp.* TO 'notesuser'@'localhost';
FLUSH PRIVILEGES;

-- Verify database was created
SHOW DATABASES;

-- Exit MySQL
EXIT;
```

### 4.2 Configure MySQL Bind Address (Optional - for external tools)

If you want to connect from your local machine (e.g., MySQL Workbench):

```bash
# Edit MySQL config
sudo nano /etc/mysql/mysql.conf.d/mysqld.cnf
```

Find and change:
```
bind-address = 127.0.0.1
```
To:
```
bind-address = 0.0.0.0
```

Save and restart MySQL:
```bash
sudo systemctl restart mysql
```

**Note**: For production, use Cloud SQL or restrict bind-address to specific IPs.

---

## Step 5: Migrate Local Database to VM

### 5.1 Export Local Database (Run on Your Local Machine)

```bash
# Navigate to your project directory
cd /path/to/NotesAPP

# Export database (replace credentials)
mysqldump -u root -p notesapp > backend/database/notesapp_export.sql

# This creates backend/database/notesapp_export.sql
```

### 5.2 Transfer SQL File to VM

**Option A: Using gcloud SCP (Recommended)**

```bash
# From your local machine, in project directory
gcloud compute scp backend/database/notesapp_export.sql notes-app-vm:~/ --zone=asia-southeast1-a
```

**Option B: Using Browser Upload**
1. In GCP Console SSH window, click **⚙ Upload file**
2. Select `database/notesapp_export.sql`
3. Wait for upload to complete

**Option C: Copy-Paste for Small Files**
1. Open `backend/database/notesapp_export.sql` locally
2. Copy contents
3. In VM SSH:
   ```bash
   nano ~/notesapp_export.sql
   # Paste content, Ctrl+O to save, Ctrl+X to exit
   ```

### 5.3 Import SQL File to VM MySQL

```bash
# SSH into your VM (if not already connected)
# Import the SQL file
mysql -u notesuser -p notesapp < ~/notesapp_export.sql

# Enter the password you set earlier
```

### 5.4 Verify Import

```bash
mysql -u notesuser -p notesapp

# Inside MySQL prompt:
SHOW TABLES;
SELECT * FROM notes;
EXIT;
```

You should see the `notes` table and any data you had locally.

---

## Step 6: Deploy Backend (Express.js) Application

### 6.1 Clone or Upload Project Files

**Option A: Using Git (Recommended if you have a repository)**

```bash
# Clone your repository
cd ~
git clone https://github.com/your-username/NotesAPP.git
cd NotesAPP
```

**Option B: Upload Entire Project via gcloud SCP**

```bash
# From your local machine (outside project directory)
gcloud compute scp --recurse NotesAPP notes-app-vm:~/ --zone=asia-southeast1-a
```

Then SSH into VM:
```bash
cd ~/NotesAPP
```
The backend code lives in `~/NotesAPP/backend` and the static frontend lives in `~/NotesAPP/frontend`.

### 6.2 Install Project Dependencies

```bash
# Inside backend directory on VM
cd ~/NotesAPP/backend
npm install
```

### 6.3 Configure Environment Variables

```bash
# Create .env file
cd ~/NotesAPP/backend
cp .env.example .env
nano .env
```

Add these contents (replace values):
```env
DB_HOST=localhost
DB_USER=notesuser
DB_PASSWORD=your_password
DB_NAME=notesapp
PORT=3000
```

Save: `Ctrl+O`, `Enter`, `Ctrl+X`

### 6.4 Test Backend Manually

```bash
# Start the server
cd ~/NotesAPP/backend
npm start
```

You should see:
```
Server running on port 3000
Database connected successfully
```

**Test API endpoint** (open new SSH terminal):
```bash
curl http://localhost:3000/api/notes
```

Should return JSON with your notes.

Press `Ctrl+C` to stop the test server.

### 6.5 Install PM2 for Process Management

PM2 keeps your Node.js app running permanently, even after SSH disconnects.

```bash
# Install PM2 globally
sudo npm install -g pm2

# Start your app with PM2
cd ~/NotesAPP/backend
pm2 start src/server.js --name notes-api

# Configure PM2 to start on system boot
pm2 startup systemd
# Copy and run the command PM2 outputs

# Save PM2 process list
pm2 save

# Check status
pm2 status
pm2 logs notes-api
```

### 6.6 Verify Backend is Running

```bash
curl http://localhost:3000/api/notes
```

---

## Step 7: Deploy Frontend with Nginx

### 7.1 Configure Nginx as Reverse Proxy

```bash
# Create Nginx configuration
sudo nano /etc/nginx/sites-available/notesapp
```

Add this configuration:

```nginx
server {
    listen 80;
    listen [::]:80;
    
    # Replace with your VM's external IP or domain
    server_name 34.101.xxx.xxx;
    
# Serve frontend static files
root /home/YOUR_USERNAME/NotesAPP/frontend;
    index index.html;
    
    # Frontend route
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # Proxy API requests to Node.js backend
    location /api/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

**Replace**:
- `34.101.xxx.xxx` with your VM's external IP
- `YOUR_USERNAME` with your VM username (run `whoami` to check)

Save: `Ctrl+O`, `Enter`, `Ctrl+X`

### 7.2 Enable Site Configuration

```bash
# Create symbolic link to enable site
sudo ln -s /etc/nginx/sites-available/notesapp /etc/nginx/sites-enabled/

# Remove default site
sudo rm /etc/nginx/sites-enabled/default

# Test configuration
sudo nginx -t

# If test is successful, reload Nginx
sudo systemctl reload nginx
```

### 7.3 Adjust Frontend API URL (if needed)

Check if `frontend/app.js` uses absolute URL:

```bash
nano ~/NotesAPP/frontend/app.js
```

Look for API URL. It should be:
```javascript
const API_URL = '/api/notes'; // Relative URL (recommended)
```

If it's `http://localhost:3000/api/notes`, change it to `/api/notes` for Nginx proxy to work.

After changing, restart PM2:
```bash
pm2 restart notes-api
```

---

## Step 8: Configure GCP Firewall Rules

### 8.1 Using GCP Console

1. Go to **Navigation Menu** → **VPC Network** → **Firewall**
2. Verify these rules exist:
   - **default-allow-http**: Allows tcp:80
   - **default-allow-https**: Allows tcp:443

If missing, create them:

3. Click **CREATE FIREWALL RULE**
   ```
   Name: allow-http
   Direction: Ingress
   Targets: Specified target tags
   Target tags: http-server
   Source filter: IPv4 ranges
   Source IPv4 ranges: 0.0.0.0/0
   Protocols and ports: tcp:80
   ```
   Click **CREATE**

4. Repeat for HTTPS (tcp:443) if needed

### 8.2 Using gcloud CLI (Alternative)

```bash
# Allow HTTP traffic
gcloud compute firewall-rules create allow-http \
  --allow tcp:80 \
  --source-ranges 0.0.0.0/0 \
  --target-tags http-server

# Allow HTTPS traffic
gcloud compute firewall-rules create allow-https \
  --allow tcp:443 \
  --source-ranges 0.0.0.0/0 \
  --target-tags https-server
```

### 8.3 Verify VM Tags

Make sure your VM has the correct network tags:

1. Go to **VM instances**
2. Click your VM name
3. Click **EDIT**
4. Scroll to **Network tags**
5. Ensure `http-server` and `https-server` are listed
6. If missing, add them and click **SAVE**

---

## Step 9: Access Your Application

### 9.1 Get Your VM's External IP

```bash
# In GCP Console: VM instances page shows External IP
# Or use gcloud:
gcloud compute instances describe notes-app-vm \
  --zone=asia-southeast1-a \
  --format='get(networkInterfaces[0].accessConfigs[0].natIP)'
```

Example output: `34.101.123.45`

### 9.2 Access Frontend

Open in browser:
```
http://34.101.123.45
```

You should see your Notes application frontend!

### 9.3 Test API Directly

```bash
# From your local machine
curl http://34.101.123.45/api/notes
```

### 9.4 Test CRUD Operations

1. **Create Note**: Use the frontend form
2. **View Notes**: Should display automatically
3. **Edit Note**: Click a note to edit
4. **Delete Note**: Click delete button

---

## Step 10: Optional - Set Up Domain Name & HTTPS

### 10.1 Point Domain to VM IP

If you have a domain (e.g., `notes.yourdomain.com`):

1. Go to your domain registrar (GoDaddy, Namecheap, etc.)
2. Add **A Record**:
   ```
   Type: A
   Name: notes (or @)
   Value: 34.101.123.45 (your VM IP)
   TTL: 3600
   ```

### 10.2 Install SSL Certificate with Let's Encrypt

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Obtain certificate (replace with your domain)
sudo certbot --nginx -d notes.yourdomain.com

# Follow prompts:
# - Enter email
# - Agree to terms
# - Redirect HTTP to HTTPS: Yes (recommended)

# Certbot will automatically configure Nginx for HTTPS
```

### 10.3 Update Nginx Config with Domain

```bash
sudo nano /etc/nginx/sites-available/notesapp
```

Change:
```nginx
server_name 34.101.xxx.xxx;
```
To:
```nginx
server_name notes.yourdomain.com;
```

Reload Nginx:
```bash
sudo nginx -t
sudo systemctl reload nginx
```

### 10.4 Auto-Renew Certificate

```bash
# Test renewal
sudo certbot renew --dry-run

# Certbot automatically sets up cron job for renewal
```

Now access via HTTPS:
```
https://notes.yourdomain.com
```

---

## Verification Checklist

- [ ] VM instance created and running
- [ ] MySQL installed and secured
- [ ] Database imported successfully
- [ ] Backend running with PM2
- [ ] Nginx configured as reverse proxy
- [ ] Firewall rules allow HTTP/HTTPS
- [ ] Frontend accessible via public IP
- [ ] API endpoints working (test all CRUD operations)
- [ ] PM2 starts on system reboot
- [ ] (Optional) Domain configured
- [ ] (Optional) HTTPS certificate installed

---

## Troubleshooting

### Frontend Not Loading

**Check Nginx status:**
```bash
sudo systemctl status nginx
sudo nginx -t
sudo journalctl -u nginx -n 50
```

**Check file permissions:**
```bash
ls -la ~/NotesAPP/frontend/
# Should be readable by www-data user
```

**Fix permissions:**
```bash
chmod -R 755 ~/NotesAPP/frontend/
```

### API Returns 502 Bad Gateway

**Check backend is running:**
```bash
pm2 status
pm2 logs notes-api
```

**Restart backend:**
```bash
pm2 restart notes-api
```

**Check backend responds locally:**
```bash
curl http://localhost:3000/api/notes
```

### Database Connection Failed

**Check MySQL is running:**
```bash
sudo systemctl status mysql
```

**Test database connection:**
```bash
mysql -u notesuser -p notesapp
```

**Check .env file:**
```bash
cat ~/NotesAPP/backend/.env
```

**Check logs:**
```bash
pm2 logs notes-api --lines 100
```

### Cannot Access via External IP

**Verify VM external IP:**
```bash
gcloud compute instances list
```

**Check firewall rules:**
```bash
gcloud compute firewall-rules list
```

**Verify network tags on VM:**
```bash
gcloud compute instances describe notes-app-vm --zone=asia-southeast1-a | grep tags -A 5
```

**Test from VM itself:**
```bash
curl http://localhost
curl http://localhost/api/notes
```

### PM2 Not Starting on Reboot

**Re-setup startup script:**
```bash
pm2 unstartup systemd
pm2 startup systemd
# Run the command it outputs
pm2 save
```

---

## Monitoring & Maintenance

### Check Application Status

```bash
# Check all services
pm2 status
sudo systemctl status nginx
sudo systemctl status mysql

# View logs
pm2 logs notes-api
sudo journalctl -u nginx -f
sudo tail -f /var/log/mysql/error.log
```

### Update Application Code

```bash
# SSH to VM
cd ~/NotesAPP

# Pull latest changes (if using git)
git pull

# Or upload new files via gcloud scp

# Restart backend
pm2 restart notes-api

# If frontend changed, no action needed (static files)
```

### Backup Database

```bash
# Create backup
mysqldump -u notesuser -p notesapp > ~/backup_$(date +%Y%m%d).sql

# Download backup to local machine
gcloud compute scp notes-app-vm:~/backup_20260325.sql . --zone=asia-southeast1-a
```

---

## Cost Optimization

### Using Free Tier

GCP offers free tier (always free):
- 1 **e2-micro** instance per month (US regions only)
- 30 GB standard persistent disk
- 1 GB network egress per month

**Notes:**
- Asia regions (Jakarta, Singapore) are **NOT** in free tier
- Using asia regions = charged for VM usage
- Consider US regions (us-central1, us-east1) for free tier

### Monitor Costs

1. Go to **Navigation Menu** → **Billing** → **Cost table**
2. View costs by service
3. Set up budget alerts

### Stop VM When Not in Use

```bash
# Stop VM (stops billing for VM, but not disk)
gcloud compute instances stop notes-app-vm --zone=asia-southeast1-a

# Start VM again
gcloud compute instances start notes-app-vm --zone=asia-southeast1-a
```

---

## Screenshots for Assignment Submission

Take these screenshots for your `NIM_Tugas2.pdf`:

1. **GCP VM Instance Created**
   - VM instances page showing your running VM with external IP

2. **SSH Terminal Connected to VM**
   - Terminal showing successful SSH connection

3. **MySQL Database on VM**
   ```bash
   mysql -u notesuser -p notesapp -e "SHOW TABLES; SELECT * FROM notes;"
   ```

4. **PM2 Status**
   ```bash
   pm2 status
   pm2 logs notes-api --lines 20
   ```

5. **Nginx Configuration**
   ```bash
   sudo nginx -t
   sudo cat /etc/nginx/sites-available/notesapp
   ```

6. **Firewall Rules**
   - GCP Console → VPC Network → Firewall page

7. **Frontend Accessed via Public IP**
   - Browser showing `http://YOUR_VM_IP` with notes application
   - URL bar clearly showing external IP

8. **API Testing via Public IP**
   - Postman or browser showing `http://YOUR_VM_IP/api/notes` response

9. **CRUD Operations Working**
   - Create note via frontend
   - Show list of notes
   - Edit note
   - Delete note

10. **Database Content After Testing**
    ```bash
    mysql -u notesuser -p notesapp -e "SELECT * FROM notes;"
    ```

---

## Summary

You now have:
- ✅ GCP Compute Engine VM running Ubuntu 22.04
- ✅ MySQL database on VM with migrated data
- ✅ Express.js backend running with PM2
- ✅ Nginx serving frontend and proxying API
- ✅ Application accessible via VM public IP
- ✅ All CRUD operations working remotely

**Your Notes application is fully deployed on Google Cloud Platform!**

For questions or issues, refer to the troubleshooting section or check application logs.
