# Firebase Setup Guide

1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a new project (e.g. `preppilot-prod`).
2. **Enable Authentication**:
   - Open **Build -> Authentication -> Get Started**.
   - Enable **Email/Password**.
   - Enable **Google** sign-in and select a support email.
3. **Frontend Web App Config**:
   - In **Project Settings -> Your Apps -> Web**, register a web app.
   - Copy `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId` into `frontend/.env.local` as `NEXT_PUBLIC_FIREBASE_*`.
4. **Backend Admin SDK**:
   - Go to **Project Settings -> Service Accounts -> Generate New Private Key**.
   - Save the JSON file securely (never commit it) and set `FIREBASE_CREDENTIALS_PATH=/absolute/path/to/serviceAccount.json` in `backend/.env` (or paste its minified JSON into `FIREBASE_CREDENTIALS_JSON` for Render/Railway).
