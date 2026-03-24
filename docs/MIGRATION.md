# MySQL Migration Guide

Move the Notes App database from a local MySQL server to either Google Cloud SQL or a self-managed VM instance. Follow every step to avoid data loss.

## Prerequisites

- Local MySQL dump access (`mysqldump` installed)
- Google Cloud SDK (`gcloud`) if migrating to Cloud SQL
- SSH access to the destination VM (if using VM MySQL)
- `.env` file ready to be updated with new credentials

## Step 1 – Export Local Database

Run the following command from your development machine (inside the project root):

```bash
mysqldump -u <LOCAL_USER> -p --databases notesapp > backend/database/notesapp_backup.sql
```

- Replace `<LOCAL_USER>` with your MySQL user (e.g., `root`).
- Enter the password when prompted.
- The dump file `backend/database/notesapp_backup.sql` will contain schema and data.

## Step 2a – Import into Google Cloud SQL

1. **Authenticate and select project**
   ```bash
   gcloud auth login
   gcloud config set project <YOUR_PROJECT_ID>
   ```
2. **Create target database (if not yet created)**
   ```bash
   gcloud sql databases create notesapp --instance=<INSTANCE_NAME>
   ```
3. **Upload dump to Cloud Storage**
   ```bash
   gsutil mb gs://<YOUR_BUCKET_NAME>
   gsutil cp notesapp_backup.sql gs://<YOUR_BUCKET_NAME>/notesapp_backup.sql
   ```
4. **Import dump into Cloud SQL**
   ```bash
   gcloud sql import sql <INSTANCE_NAME> gs://<YOUR_BUCKET_NAME>/notesapp_backup.sql --database=notesapp
   ```
5. **Allow application IPs**
   - In Google Cloud Console → SQL → Connections → add authorized networks for your VM, Cloud Run, or local IP.

## Step 2b – Import into VM MySQL

1. **Copy dump file to VM**
```bash
scp backend/database/notesapp_backup.sql <VM_USER>@<VM_IP>:/tmp/notesapp_backup.sql
```
2. **SSH into VM**
   ```bash
   ssh <VM_USER>@<VM_IP>
   ```
3. **Create database (if needed)**
   ```bash
   mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS notesapp;"
   ```
4. **Import dump**
   ```bash
   mysql -u <REMOTE_USER> -p notesapp < /tmp/notesapp_backup.sql
   ```
5. **Enable remote access (optional)**
   - Edit `/etc/mysql/mysql.conf.d/mysqld.cnf` → comment `bind-address = 127.0.0.1`.
   - Restart MySQL: `sudo systemctl restart mysql`.
   - Create remote user and grant privileges:
     ```sql
     CREATE USER 'notesapp'@'%' IDENTIFIED BY 'StrongPassword123';
     GRANT ALL PRIVILEGES ON notesapp.* TO 'notesapp'@'%';
     FLUSH PRIVILEGES;
     ```

## Step 3 – Update Environment Variables

Edit `backend/.env` (or VM environment) with the new database location:

```
DB_HOST=<CLOUD_SQL_PRIVATE_IP or VM_IP>
DB_USER=<REMOTE_USER>
DB_PASSWORD=<REMOTE_PASSWORD>
DB_NAME=notesapp
PORT=3000
```

If using Cloud SQL over SSL, configure `DB_SSL=true` and update `src/config/database.js` accordingly.

## Step 4 – Test Connection

1. Install dependencies (`npm install`) inside the `backend/` directory on the environment that connects to the new DB.
2. Start the server:
   ```bash
   cd backend
   npm start
   ```
3. Visit `http://<HOST>:3000/api/notes`. Successful response confirms the migration.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `Access denied for user` | User not granted or wrong password | Re-create user and grant privileges on target DB |
| Import stuck on Cloud SQL | Large file or insufficient permissions | Compress dump before upload or ensure bucket IAM allows Cloud SQL to read |
| Timeout connecting from VM | Firewall closed | Open port 3306 on Cloud SQL authorized networks or VM firewall |
| Different timezone data | Server defaults differ | Set `default_time_zone='+07:00'` on both MySQL instances |
| Character encoding issues | Dump/import missing UTF-8 flag | Add `--default-character-set=utf8mb4` to mysqldump and mysql commands |

After resolving issues, re-run Step 4 to confirm connectivity.
