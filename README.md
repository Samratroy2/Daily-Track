# DailyTrack – Routine & Task Management System

DailyTrack is a Firebase-powered web application designed to help users organize their daily activities, manage academic and personal tasks, and maintain productive routines. It provides a centralized platform for tracking tasks, setting deadlines, managing recurring routines, and monitoring daily progress.

## 🚀 Features

### 👤 User Features
- User registration and login using Firebase Authentication.
- Create, edit, and delete personal tasks.
- Organize study, coding, assignments, and personal activities.
- Set task dates, start times, and deadlines.
- Create daily and weekly routines.
- Manage recurring tasks.
- Bulk upload tasks using CSV or Excel files.
- Track task completion and productivity statistics.
- View announcements and submit feedback.
- Manage personal task information.

### 🛡️ Admin Features
- Secure admin access with role-based authorization.
- View and manage registered users.
- Manage user account status.
- Create, update, and delete task categories.
- Publish and manage announcements.
- Review and respond to user feedback.
- Manage website settings.
- Monitor user activity logs.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Website structure |
| CSS3 | Styling and responsive design |
| JavaScript | Application functionality |
| Firebase Authentication | User authentication |
| Cloud Firestore | Database management |
| Firebase Security Rules | Database access control |
| CSV / Excel | Bulk task import |

## 🏗️ Project Architecture

```text
DailyTrack/
│
├── index.html
├── login.html
├── register.html
├── dashboard.html
├── admin.html
│
├── css/
│   └── styles.css
│
├── js/
│   ├── firebase.js
│   ├── auth.js
│   ├── tasks.js
│   ├── dashboard.js
│   └── admin.js
│
├── functions/
│
├── assets/
│
├── .gitignore
└── README.md
```

*The directory structure above is illustrative; adjust filenames to match your actual project.*

## 🔥 Firebase Configuration

DailyTrack uses Firebase services for authentication and data storage.

### 1. Create a Firebase Project

1. Visit [Firebase Console](https://console.firebase.google.com/).
2. Create a new Firebase project.
3. Register your web application.
4. Copy your Firebase configuration.

### 2. Enable Authentication

- Open Authentication in Firebase Console.
- Enable Email/Password authentication.

### 3. Configure Cloud Firestore

Create a Firestore database and deploy the appropriate security rules.

### 4. Configure Admin Access

DailyTrack uses the `role` field in the user's Firestore profile to identify administrators.

Example user document:

```json
{
  "name": "Admin",
  "email": "admin@example.com",
  "role": "admin",
  "accountStatus": "active"
}
```

Normal users should have:

```json
{
  "role": "user",
  "accountStatus": "active"
}
```

**Security:** Only trusted administrators should be able to assign or modify administrative roles. Never allow users to promote themselves.

## 🗄️ Firestore Database Structure

The application uses the following main collections:

| Collection | Description |
|---|---|
| `users` | User profiles and account information |
| `users/{uid}/tasks` | Individual user tasks |
| `categories` | Task categories |
| `announcements` | Website announcements |
| `feedback` | User feedback and responses |
| `activityLogs` | User activity records |
| `settings` | Website configuration |

## ▶️ Run Locally

1. Clone the repository:

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

2. Navigate to the project directory:

```bash
cd DailyTrack
```

3. Configure your Firebase credentials in the appropriate configuration file.

4. Run the application using VS Code Live Server or another local static web server.

5. Open the website in your browser.

## 🔐 Security

- Firebase Authentication handles user identity.
- Firestore Security Rules restrict database access.
- Users can access and manage their own tasks.
- Administrators have additional management permissions.
- User roles and account statuses are protected from unauthorized changes.
- Administrative operations are restricted by Firestore authorization rules.

## 🎯 Project Objective

The main objective of DailyTrack is to improve productivity and time management by providing an easy-to-use platform for organizing academic, professional, and personal activities.

It helps users maintain consistent routines, track their responsibilities, and monitor their progress from one place.

## 👨‍💻 Developer

**Samrat Roy**

- GitHub: [@Samratroy2](https://github.com/Samratroy2)

---

⭐ If you find this project useful, consider giving it a star on GitHub.