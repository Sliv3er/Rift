# Code Signing Guide for RiftChanger

To prevent Windows from showing security warnings about "unknown publisher" when users run your `.exe` file, you need to digitally sign your executable with a code signing certificate.

## Option 1: Purchase a Code Signing Certificate (Recommended for Production)

### 1. Get a Code Signing Certificate
- **Sectigo (formerly Comodo)**: ~$75-120/year
- **DigiCert**: ~$300-400/year  
- **SSL.com**: ~$80-150/year
- **GlobalSign**: ~$200-300/year

### 2. Certificate Types
- **EV Code Signing**: More expensive (~$300-600/year) but provides immediate reputation
- **Standard Code Signing**: Cheaper but requires building reputation over time

### 3. Signing Process with SignTool
Once you have the certificate:

```bash
# Install Windows SDK for SignTool
# Download from: https://developer.microsoft.com/en-us/windows/downloads/windows-sdk/

# Sign your executable
signtool sign /f "path\to\your\certificate.pfx" /p "certificate_password" /t http://timestamp.sectigo.com "RiftChanger.exe"

# Or with SHA256 timestamp (recommended)
signtool sign /f "path\to\your\certificate.pfx" /p "certificate_password" /tr http://timestamp.sectigo.com /td sha256 /fd sha256 "RiftChanger.exe"
```

## Option 2: Self-Signed Certificate (Development/Testing)

For development or if you can't afford a certificate, you can create a self-signed certificate:

### 1. Create Self-Signed Certificate
```powershell
# Run as Administrator
New-SelfSignedCertificate -DnsName "YourCompanyName" -Type CodeSigning -CertStoreLocation Cert:\CurrentUser\My
```

### 2. Export Certificate
```powershell
# Find your certificate thumbprint
Get-ChildItem -Path Cert:\CurrentUser\My -CodeSigningCert

# Export to PFX
$cert = Get-ChildItem -Path Cert:\CurrentUser\My\[THUMBPRINT]
Export-PfxCertificate -Cert $cert -FilePath "selfcert.pfx" -Password (ConvertTo-SecureString -String "yourpassword" -Force -AsPlainText)
```

### 3. Sign with Self-Signed Certificate
```bash
signtool sign /f "selfcert.pfx" /p "yourpassword" /tr http://timestamp.sectigo.com /td sha256 /fd sha256 "RiftChanger.exe"
```

**Note**: Self-signed certificates will still show warnings initially, but users can choose to trust them.

## Option 3: Automating Code Signing in Your Build Process

### For Electron Builder
Add to your `package.json`:

```json
{
  "build": {
    "win": {
      "certificateFile": "path/to/certificate.pfx",
      "certificatePassword": "your_password",
      "signingHashAlgorithms": ["sha256"],
      "timeStampServer": "http://timestamp.sectigo.com"
    }
  }
}
```

### Environment Variables (Safer)
```bash
# Set environment variables instead of hardcoding passwords
set CSC_LINK=path\to\certificate.pfx
set CSC_KEY_PASSWORD=your_password
```

## Option 4: GitHub Actions Automation

For CI/CD signing:

```yaml
name: Build and Sign
on: [push]
jobs:
  build:
    runs-on: windows-latest
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
    
    - name: Install dependencies
      run: npm install
    
    - name: Build app
      run: npm run build
    
    - name: Sign executable
      run: |
        echo "${{ secrets.CERTIFICATE_BASE64 }}" | base64 --decode > certificate.pfx
        signtool sign /f certificate.pfx /p "${{ secrets.CERTIFICATE_PASSWORD }}" /tr http://timestamp.sectigo.com /td sha256 /fd sha256 "dist/RiftChanger.exe"
      env:
        CERTIFICATE_PASSWORD: ${{ secrets.CERTIFICATE_PASSWORD }}
```

## Building User Trust

### With Official Certificate:
- **Day 1**: Windows may still show some warnings initially
- **After ~1000 downloads**: Windows Defender SmartScreen starts trusting your app
- **After ~3-6 months**: Minimal or no warnings for most users

### Best Practices:
1. **Consistent Signing**: Always sign with the same certificate
2. **Regular Updates**: Keep your certificate renewed
3. **Clean Reputation**: Avoid false positive detections
4. **User Education**: Provide installation instructions for nervous users

## Temporary User Workarounds

Until you get code signing, provide users with these instructions:

### For Windows Security Warning:
1. When Windows shows "Windows protected your PC":
   - Click "More info"
   - Click "Run anyway"

### For Windows Defender SmartScreen:
1. Click "More info" 
2. Click "Run anyway"

### For Antivirus False Positives:
1. Add RiftChanger.exe to antivirus whitelist
2. Download from official sources only

## Cost-Benefit Analysis

| Solution | Cost/Year | Trust Level | Setup Difficulty |
|----------|-----------|-------------|------------------|
| EV Code Signing | $300-600 | Immediate | Medium |
| Standard Code Signing | $75-300 | Gradual | Easy |
| Self-Signed | Free | Minimal | Easy |
| No Signing | Free | None | None |

## Recommendation

For RiftChanger:
1. **Start**: Use self-signed certificate for development
2. **Early Release**: Get a standard code signing certificate (~$80-120/year)
3. **Growing User Base**: Consider EV certificate for instant trust

The investment in code signing pays off through:
- Reduced user friction
- Professional appearance  
- Better download/install rates
- Protection against malware impersonation 