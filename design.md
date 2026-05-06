# Daily Tech Activity Logger - Design Document

## Overall Architecture
The application will be a Single Page Application (SPA) built with React and Vite. It will use a premium dark-mode aesthetic with vanilla CSS for styling to ensure maximum flexibility and performance. 

## Pages and Views

Given the simplicity of the requirements, the application will consist of a **single dynamic dashboard page**. 

### 1. Dashboard Page (`/`)
This is the primary interface where all interactions occur.

#### Header Section
- **App Title**: "Tech Activity Logger" (stylized with a glowing/gradient text effect).
- **User Toggle**: A sleek segmented control or toggle switch to switch the context between **Person 1** and **Person 2**. 
  - *When toggled, the data in the columns will refresh to show the selected person's logs.*
- **Calendar Navigation**: 
  - A date display (e.g., "Monday, May 6, 2026").
  - Left (`<`) and Right (`>`) arrow buttons to navigate backward and forward through days.
  - Optional: A "Today" button to quickly jump back to the current date.

#### Main Content Section (Three-Column Layout)
The core logging interface, split into three distinct, glassmorphic cards (columns) representing the required time slots:
- **Column 1: 12 PM (Noon)**
- **Column 2: 6 PM (Evening)**
- **Column 3: 11 PM (Night)**

*Inside each column:*
- A large, styled `textarea` for the user to input their activities.
- A visual indicator (like a small green dot or subtle text) showing if the data is "Saved", "Saving...", or "Unsaved".
- A "Save" button (or reliance on an auto-save mechanism that triggers when the user stops typing).

## Component Structure

To build this cleanly in React, we will divide the UI into the following components:

1. `App.jsx`: The main container that holds the state (`currentDate`, `currentUser`) and the Firebase connection logic.
2. `Header.jsx`: Contains the title and the User Toggle (`Person 1` / `Person 2`).
3. `CalendarNav.jsx`: Contains the date display and the left/right navigation arrows.
4. `LogBoard.jsx`: The container for the three columns.
5. `LogColumn.jsx`: A reusable component for the individual time columns (receives the time, current log text, and save handlers as props).

## Database Schema (Firestore)

We will use a simple, flat NoSQL structure to store logs without authentication.

**Collection**: `daily_logs`
- **Document ID**: Format `YYYY-MM-DD` (e.g., `2026-05-06`)
  - `person1_12pm`: string
  - `person1_6pm`: string
  - `person1_11pm`: string
  - `person2_12pm`: string
  - `person2_6pm`: string
  - `person2_11pm`: string

This schema allows us to easily fetch both users' data for a specific day in a single database read, making the application fast and efficient.
