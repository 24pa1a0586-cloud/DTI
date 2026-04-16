# CampusTruth – Student Powered College Discussion Platform

CampusTruth is a modern, responsive web application prototype designed to help prospective students make informed decisions about colleges by interacting with current students. It features a clean, Reddit-style discussion interface built with HTML, Tailwind CSS, JavaScript, and Firebase.

## Features

- **College Directory**: Browse a list of colleges with ratings and discussion counts.
- **Discussion Pages**: Read and ask questions about specific colleges.
- **Student Reviews**: View honest pros, cons, and tips from current students.
- **Upvoting System**: Upvote helpful questions and answers.
- **Authentication**: Sign up and log in as either a prospective or current student.

## Technology Stack

- **Frontend**: HTML5, Vanilla JavaScript
- **Styling**: Tailwind CSS (loaded via CDN), Custom CSS
- **Backend/Database**: Firebase Firestore
- **Authentication**: Firebase Auth
- **Hosting**: Firebase Hosting

## Folder Structure

```
campustruth/
├── index.html            // Home Page
├── colleges.html         // College Directory Page
├── college.html          // Individual College Discussion Page
├── login.html            // Login / Register Page
├── README.md             // Documentation
├── css/
│   └── styles.css        // Custom animations and styles
├── js/
│   └── app.js            // Main JavaScript logic handling UI and data fetching
└── firebase/
    └── firebase-config.js // Firebase initialization and setup
```

## Setup Instructions

### 1. Create a Firebase Project
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Click **Add project** and name it "CampusTruth".
3. Disable Google Analytics (optional, for simplicity).
4. Click **Create project**.

### 2. Enable Firebase Services
**Firestore Database:**
1. In the left menu, click **Firestore Database** -> **Create database**.
2. Choose **Start in test mode** (Important: For production, you must update security rules).
3. Choose a location and click **Enable**.

**Authentication:**
1. In the left menu, click **Authentication** -> **Get started**.
2. Go to the **Sign-in method** tab.
3. Enable **Email/Password** provider and click **Save**.

### 3. Get Your Firebase Config
1. Go to **Project Overview** (gear icon) -> **Project settings**.
2. Scroll to the "Your apps" section and click the `</>` (Web) icon to add a web app.
3. Register the app with the name "CampusTruth App".
4. Copy the `firebaseConfig` object (the `apiKey`, `authDomain`, `projectId`, etc.).
5. Paste this config object into `firebase/firebase-config.js` replacing the placeholder values.

### 4. Running the Project Locally
Since this project uses ES Modules (`type="module"` in script tags), you cannot simply open the HTML files by double-clicking them in your file explorer (due to CORS restrictions for local files).

**Option A (VS Code Live Server - Recommended):**
1. Open the `campustruth` folder in Visual Studio Code.
2. Install the **Live Server** extension by Ritwick Dey.
3. Right-click on `index.html` and select **Open with Live Server**.

**Option B (Python HTTP Server):**
If you have Python installed, open your terminal in the `campustruth` directory and run:
`python -m http.server 8000`
Then open your browser to `http://localhost:8000`.

**Option C (Node.js serve):**
If you have Node.js installed:
`npx serve .`

### 5. Deploying to Firebase Hosting
To share your prototype with the world:

1. Install Firebase CLI globally (requires Node.js):
   ```bash
   npm install -g firebase-tools
   ```
2. Log in to your Firebase account:
   ```bash
   firebase login
   ```
3. Initialize Firebase Hosting in the `campustruth` directory:
   ```bash
   firebase init hosting
   ```
   - Select "Use an existing project" and choose your "CampusTruth" project.
   - For "What do you want to use as your public directory?", type `.` (just a dot, which means the current directory).
   - Answer "Yes" to "Configure as a single-page app?"
   - Answer "No" to "Set up automatic builds and deploys with GitHub?"
   - **Important**: If it asks to overwrite `index.html`, type `No` (`N`).
4. Deploy the site:
   ```bash
   firebase deploy
   ```
5. Firebase will provide you with a hosting URL where your app is live!

---
*Created for a Design Thinking & Innovation academic project.*
