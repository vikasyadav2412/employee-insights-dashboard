# Employee Insights Dashboard

This repository contains a React application built to meet the requirements of the Employee Insights Dashboard assignment.

## ✅ Features

- Secure authentication with persistent session storage (Context + localStorage)
- Custom virtualization for large lists (no react-window / react-virtualized)
- Camera capture + signature overlay via HTML5 Canvas
- Merged audit image (photo + signature) saved and displayed
- Custom SVG charting (salary distribution) and lightweight geospatial mapping

## 🔐 Login Credentials

- **Username:** `testuser`
- **Password:** `Test123`

## 🐞 Intentional Vulnerability (Required)

To satisfy the assignment requirement, this repo contains exactly **one intentional performance/logic bug**:

- The **List page** registers a `window.resize` listener but does **not** remove it when the component unmounts, causing a memory leak.

You can locate this in: `src/pages/ListPage.tsx`.

## 🚀 Running Locally

```bash
npm install
npm start
```

Open http://localhost:3000 in your browser.

## 🧭 App Pages

- `/login` – Login screen
- `/list` – Employee list with virtualization (only visible rows are rendered)
- `/details/:id` – Identity verification (camera capture + signature overlay)
- `/analytics` – SVG charts & merged audit image
