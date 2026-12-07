# DailyTrack – Routine & Task Management System

DailyTrack is a Firebase-powered web application that helps students and professionals organize their day. Users build routines, import a whole timetable from a PDF or Excel file, track every task automatically as **Done**, **Undone** or **Pending**, and watch their progress grow with streaks and charts. Administrators manage people, announcements, feedback and the website itself.

## 🚀 Features

### 👤 User Features
- Register and log in with Firebase Authentication (show/hide password, forgot-password email, friendly error messages).
- Create, edit and delete personal tasks with a title, description, category, date, start time and deadline.
- **Recurring routines:** repeat a task daily or weekly until a chosen date.
- **Timetable import:** upload a weekly timetable (PDF or Excel grid) and DailyTrack repeats it on the matching weekdays for any date range.
- **Topic plan import:** upload a day-by-day syllabus plan (PDF or Excel) and each day's topic is added to the matching subject's task.
- **Review before you create:** rename subjects, change categories, adjust times or switch subjects off before anything is saved.
- **Bulk upload** from pasted text, CSV or Excel, with an editable preview table.
- Task views: **Today**, **Upcoming**, **Calendar**, **Progress**, **History** and **My Tasks**.
- **Automatic status** (see below) with colour cues: red for missed work, green for work happening right now (shown first).
- **Progress tracking:** daily, weekly and monthly completion, current and best streaks, 14-day / 8-week / 6-month charts and a per-category breakdown.
- **Notification centre (🔔):** admin announcements and work reminders in one place, with an unread badge and **Mark all read**. Optional browser alerts.
- Submit feedback and read the admin's replies.
- Light and dark themes (the theme icon switches between sun and moon).

### 🛡️ Admin Features
- Role-based admin access.
- **Overview dashboard:** totals, active and new users, completion rate, pending tasks, login chart, users needing attention, recent sign-ups, open feedback and latest announcements.
- **Users:** search, edit names, activate or deactivate accounts, delete profiles.
- **Progress:** every user's Done, Pending and Undone counts with a completion bar.
- **Activity:** recent login records.
- **Reports:** registrations per day and completion by user.
- **Announcements:** publish notices, optionally marked *important*.
- **Feedback:** reply to, resolve, reopen or delete messages.
- **Categories:** add or remove task categories for everyone.
- **Admins:** grant or revoke admin rights.
- **Settings:** website name, logo URL and maintenance mode.

> Task content stays private. Admins see summary counts only, never individual user tasks.

## ✅ Task Status Rules

| Situation | Status |
|---|---|
| Task created | **Undone** |
| User marks it complete | **Done** |
| User changes it back | **Undone** |
| Deadline passes and the task is not Done | **Pending** |
| User completes a Pending task | **Done** |

A task marked **Done** stays Done forever, even after its deadline.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Website structure |
| CSS3 | Styling, responsive layout, light/dark themes |
| JavaScript (ES modules) | Application logic |
| Firebase Authentication | User sign-in |
| Cloud Firestore | Database |
| Firebase Security Rules | Database access control |
| Firebase Hosting | Deployment |
| [pdf.js](https://mozilla.github.io/pdf.js/) | Reading timetable and topic-plan PDFs in the browser |
| [SheetJS](https://sheetjs.com/) | Reading Excel and CSV files in the browser |

## 🏗️ Project Architecture

```text
DailyTrack/
│
├── index.html                 # Login page and app shell
├── css/
│   └── style.css              # All styling (light + dark themes)
├── js/
│   ├── app.js                 # Application logic (user + admin)
│   └── firebase-config.js     # Your Firebase web config (not committed with real keys if you prefer)
│
├── firestore.rules            # Security rules
├── firestore.indexes.json     # Index settings
├── firebase.json              # Hosting / Firestore deployment config
├── .firebaserc                # Firebase project alias
│
├── functions/                 # Email notifications (coming soon, see Roadmap)
│   ├── index.js
│   └── package.json
│
└── README.md
```

## 🔥 Firebase Configuration

### 1. Create a Firebase project
1. Open the [Firebase Console](https://console.firebase.google.com/) and create a project.
2. Register a **Web app** and copy its configuration.
3. Paste it into `js/firebase-config.js`:

```js
export const firebaseConfig = {
  apiKey: "...",
  authDomain: "...",
  projectId: "...",
  storageBucket: "...",
  messagingSenderId: "...",
  appId: "..."
};
```

### 2. Enable Authentication
Authentication → Get started → enable **Email/Password**.

### 3. Create Cloud Firestore
Create the database, then publish the rules and indexes:

```bash
firebase deploy --only firestore
```

### 4. Configure admin access
DailyTrack uses the `role` field of a user's Firestore profile to identify administrators.

1. Register an account in the app.
2. In Firestore, open `users/{that user's UID}` and set `role` to `"admin"`.
3. Further admins can be added from **Admin → Admins**.

Admin profile:

```json
{ "name": "Admin", "email": "admin@example.com", "role": "admin", "accountStatus": "active" }
```

Normal user profile:

```json
{ "name": "Student", "email": "student@example.com", "role": "user", "accountStatus": "active" }
```

**Security:** only admins may change anyone's `role` or `accountStatus`. Make sure your published rules enforce this so users can never promote themselves.

## 🗄️ Firestore Database Structure

| Collection | Description |
|---|---|
| `users` | Profiles: `name`, `email`, `role`, `accountStatus`, `createdAt`, `lastLogin`, `stats` |
| `users/{uid}/tasks` | Each user's private tasks |
| `categories` | Extra task categories added by admins |
| `announcements` | Notices shown in every user's 🔔 panel |
| `feedback` | User feedback, status and admin replies |
| `activityLogs` | Login records |
| `settings/site` | Website name, logo and maintenance mode |

Task document:

```json
{
  "title": "Machine Learning",
  "description": "U1: Supervised learning basics",
  "category": "Study",
  "date": "2026-12-07",
  "startTime": "16:30",
  "deadline": "18:30",
  "status": "undone",
  "recurring": "weekly",
  "createdAt": "timestamp",
  "updatedAt": "timestamp"
}
```

`status` is stored as `done` or `undone`. **Pending** is worked out automatically from the deadline.

## 📥 Importing Tasks

Open **Import** in the user dashboard.

### Weekly timetable (PDF or Excel)
A grid with periods down the side and Monday–Sunday across the top:

| Period | Monday | Tuesday | … |
|---|---|---|---|
| 8 - 10 AM | Cyber Security | Entrepreneurship | … |
| 10:30 AM – 12:30 PM | Entrepreneurship | Cyber Security | … |

Periods that wrap onto two lines (for example `10:30 AM –` / `12:30 PM`) are read correctly. The PDF must contain real text, not a scanned image.

### Topic plan (PDF or Excel)
Either dates down the side with subjects across (Excel), or one table per subject such as `Machine Learning (PEC-CS701E)` with one topic per day. Topics are matched to timetable subjects by name and added as each task's description. When only one table lists dates, the others follow the same date order.

### Bulk text / CSV / Excel

```text
title,date,start,deadline,category,description
Python Practice,2026-12-07,08:00,09:00,Coding,Loops and functions
```

Dates use `YYYY-MM-DD`. Importing again never creates duplicates: tasks with the same date, title and start time are skipped, and empty descriptions are filled in.

## ▶️ Run Locally

1. Clone the repository:

```bash
git clone https://github.com/Samratroy2/Daily-Track.git
```

2. Go to the project folder:

```bash
cd Daily-Track
```

3. Add your Firebase configuration to `js/firebase-config.js`.

4. Start a local web server (the app uses ES modules, so opening the file directly will not work):

```bash
python -m http.server 5500
```

   or use VS Code **Live Server**.

5. Open `http://localhost:5500`.

## 🌐 Deploy

```bash
firebase deploy --only firestore
firebase deploy --only hosting
```

## 🔐 Security

- Firebase Authentication handles identity.
- Firestore Security Rules restrict all data access.
- A user can read and write only their own tasks; admins cannot read them.
- Roles and account status are protected from changes by normal users.
- Deactivated users are blocked, and maintenance mode keeps non-admins out.
- Administrative actions are limited to admin accounts by the rules, not just by the interface.

## 🗺️ Roadmap

- 📧 **Email notifications** when a task goes live (Cloud Function in `functions/`, needs the Firebase Blaze plan): coming soon.
- Push notifications when the site is closed.
- Automatic cleanup of a deleted user's data and sign-in account.
- Editing or deleting a whole recurring series at once.
- Notifications that sync across devices.

## 🎯 Project Objective

DailyTrack aims to improve productivity and time management by giving people one simple place to plan study, work and personal activities, keep consistent routines, and see their progress at a glance.

## 👨‍💻 Developer

**Samrat Roy**

- GitHub: [@Samratroy2](https://github.com/Samratroy2/Daily-Track)

---

⭐ If you find this project useful, consider giving it a star on GitHub.