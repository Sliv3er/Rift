# 🚀 RiftChanger Auto-Updater Setup Guide

This guide will help you set up the complete auto-updating system for RiftChanger using your DigitalOcean server.

## 📋 Prerequisites

- DigitalOcean VPS: `138.68.104.218`
- Domain: `riftchanger.com`
- NGINX web server
- SSH access to your server

## 🔧 1. Install Dependencies

First, make sure you have the electron-updater package installed:

```bash
npm install electron-updater@^6.1.7
```

## 📦 2. Build Commands

### For Testing (No Auto-Update)
```bash
npm run build-portable
```

### For Auto-Updater (NSIS Installer + Update Files)
```bash
npm run build-updater
```

This will create:
- `RiftChanger Setup 1.0.0.exe` - NSIS installer
- `latest.yml` - Update metadata
- `RiftChanger Setup 1.0.0.exe.blockmap` - Download optimization

### For Publishing Updates
```bash
npm run publish-update
```

## 🌐 3. Server Setup

### SSH into Your DigitalOcean Server
```bash
ssh root@138.68.104.218
```

### Install and Configure NGINX
```bash
# Install NGINX if not already installed
sudo apt update
sudo apt install nginx

# Create updates directory
sudo mkdir -p /var/www/html/updates

# Set proper permissions
sudo chown -R www-data:www-data /var/www/html/updates
sudo chmod -R 755 /var/www/html/updates
```

### Configure NGINX for Updates
Create or edit the NGINX configuration:

```bash
sudo nano /etc/nginx/sites-available/riftchanger.com
```

Add this configuration:
```nginx
server {
    listen 80;
    listen [::]:80;
    server_name riftchanger.com www.riftchanger.com;
    
    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name riftchanger.com www.riftchanger.com;
    
    # SSL Configuration (add your SSL certificates)
    ssl_certificate /path/to/your/ssl/certificate.crt;
    ssl_certificate_key /path/to/your/ssl/private.key;
    
    # Root directory
    root /var/www/html;
    index index.html index.htm;
    
    # Updates directory for auto-updater
    location /updates/ {
        alias /var/www/html/updates/;
        autoindex on;
        
        # CORS headers for electron-updater
        add_header 'Access-Control-Allow-Origin' '*';
        add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS';
        add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range';
        
        # Set proper MIME types
        location ~* \.(yml|yaml)$ {
            add_header Content-Type text/yaml;
        }
        
        location ~* \.(exe)$ {
            add_header Content-Type application/octet-stream;
        }
        
        location ~* \.(blockmap)$ {
            add_header Content-Type application/json;
        }
    }
    
    # Main site content
    location / {
        try_files $uri $uri/ =404;
    }
}
```

### Enable the Site
```bash
sudo ln -s /etc/nginx/sites-available/riftchanger.com /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

## 📤 4. Upload Update Files

### Using SCP
```bash
# From your local machine where you built the app
scp release/*.exe release/*.yml release/*.blockmap root@138.68.104.218:/var/www/html/updates/
```

### Using SFTP
```bash
sftp root@138.68.104.218
put release/*.exe /var/www/html/updates/
put release/*.yml /var/www/html/updates/
put release/*.blockmap /var/www/html/updates/
```

## 🔄 5. Update Process Workflow

### Initial Release (v1.0.0)
1. Build the installer: `npm run build-updater`
2. Upload files to server: `scp release/* root@138.68.104.218:/var/www/html/updates/`
3. Verify accessibility: Visit `https://riftchanger.com/updates/latest.yml`

### Subsequent Updates (v1.0.1, v1.0.2, etc.)
1. Update version in `package.json`:
   ```json
   {
     "version": "1.0.1"
   }
   ```

2. Build the update: `npm run build-updater`

3. Upload new files (this replaces the old ones):
   ```bash
   scp release/*.exe release/*.yml release/*.blockmap root@138.68.104.218:/var/www/html/updates/
   ```

4. The app will automatically detect and offer the update to users!

## ✅ 6. Verify Setup

### Test Update URLs
These URLs should be accessible:
- `https://riftchanger.com/updates/latest.yml`
- `https://riftchanger.com/updates/RiftChanger Setup 1.0.0.exe`

### Test in App
1. Build and run the app
2. The app will automatically check for updates 5 seconds after startup
3. Check the DevTools console for update logs
4. Use the update indicator in the title bar

## 🎨 7. User Experience

### Update Indicator
- **Gold Badge**: Update available
- **Blue Badge**: Downloading update
- **Purple Badge**: Update ready to install
- **Progress Ring**: Shows download progress

### Update Notifications
- **Checking**: Spinning icon with "Checking for updates..."
- **Available**: Download button with version info
- **Downloading**: Progress bar with percentage
- **Ready**: Install now or later options
- **Error**: Retry button with error message

## 🔧 8. Configuration Options

### Auto-Update Settings (in main.js)
```javascript
// Configure update check interval
autoUpdater.checkForUpdatesAndNotify();

// Manual update check
autoUpdater.checkForUpdates();

// Silent downloads
autoUpdater.autoDownload = true;

// Auto-install updates
autoUpdater.autoInstallOnAppQuit = true;
```

### Update Server URL
The update URL is configured in `package.json`:
```json
{
  "build": {
    "publish": [
      {
        "provider": "generic",
        "url": "https://riftchanger.com/updates/"
      }
    ]
  }
}
```

## 🛠️ 9. Troubleshooting

### Common Issues

1. **Updates not detected**
   - Check if `latest.yml` is accessible
   - Verify CORS headers are set
   - Check app version in package.json

2. **Download fails**
   - Ensure `.exe` files are properly uploaded
   - Check file permissions (755)
   - Verify NGINX MIME types

3. **SSL/HTTPS issues**
   - Use valid SSL certificates
   - Check certificate paths in NGINX config
   - Ensure domain points to correct IP

### Debug Commands
```bash
# Check NGINX status
sudo systemctl status nginx

# Check NGINX logs
sudo tail -f /var/log/nginx/error.log

# Test file accessibility
curl -I https://riftchanger.com/updates/latest.yml

# Check file permissions
ls -la /var/www/html/updates/
```

## 🚀 10. Production Deployment Checklist

- [ ] SSL certificate installed and configured
- [ ] Domain DNS pointing to server IP
- [ ] NGINX configuration updated and tested
- [ ] Updates directory created with proper permissions
- [ ] Initial app version built and uploaded
- [ ] latest.yml file accessible via HTTPS
- [ ] Update URLs tested in browser
- [ ] App update functionality tested
- [ ] Backup strategy for updates directory

## 📝 11. File Structure on Server

```
/var/www/html/updates/
├── latest.yml                           # Update metadata
├── RiftChanger Setup 1.0.0.exe          # Installer/Update file
└── RiftChanger Setup 1.0.0.exe.blockmap # Download optimization
```

## 🎯 12. Quick Commands Reference

```bash
# Build for updates
npm run build-updater

# Upload to server
scp release/*.exe release/*.yml release/*.blockmap root@138.68.104.218:/var/www/html/updates/

# Test update endpoint
curl https://riftchanger.com/updates/latest.yml

# Check app logs (in DevTools)
# Look for: "🔄 Checking for updates..." and related messages
```

---

✨ **Congratulations!** Your RiftChanger app now has a complete auto-updating system that will keep users on the latest version automatically! 