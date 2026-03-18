# Windows Signing Guide

This project is now packaging-ready for Windows code signing.

## Why Signing Matters

Unsigned Electron installers are much more likely to trigger:
- Microsoft Defender false positives
- SmartScreen warnings
- Third-party antivirus quarantine after install or reboot

Signing is the most effective long-term mitigation.

## Supported Paths

### 1. Traditional code signing certificate

Electron Builder can automatically sign when the standard certificate environment variables are present.

Typical environment variables:
- `CSC_LINK`
- `CSC_KEY_PASSWORD`

Then run:

```bash
npm run dist:win
```

### 2. Azure Trusted Signing / Microsoft Artifact Signing

This project supports Azure signing when:

```bash
WIN_SIGN_PROVIDER=azure
```

Required environment variables:
- `AZURE_TRUSTED_SIGNING_ENDPOINT`
- `AZURE_TRUSTED_SIGNING_ACCOUNT_NAME`
- `AZURE_TRUSTED_SIGNING_CERT_PROFILE_NAME`
- `AZURE_TRUSTED_SIGNING_PUBLISHER_NAME`
- `AZURE_TRUSTED_SIGNING_TIMESTAMP_URL`

Then run:

```bash
npm run dist:win
```

## Current Packaging Behavior

- If no signing credentials are present, packaging still works
- In that case, Windows signing is explicitly disabled so Electron Builder will not download `winCodeSign`
- If certificate credentials are present, Electron Builder can sign automatically
- If `WIN_SIGN_PROVIDER=azure` is set, the Windows build enables Azure signing configuration

## After Packaging

If Microsoft Defender or another antivirus still flags the file:

1. Submit the signed installer for false positive review:
   https://www.microsoft.com/en-us/wdsi/filesubmission

2. Keep publisher name and package identity stable across releases

3. Avoid changing installer behavior too frequently

## Official References

- Electron Builder Windows code signing:
  https://www.electron.build/code-signing-win.html

- Electron Builder code signing overview:
  https://www.electron.build/code-signing.html

- Microsoft Artifact Signing:
  https://azure.microsoft.com/en-us/products/artifact-signing

- Microsoft Defender file submission:
  https://www.microsoft.com/en-us/wdsi/filesubmission
