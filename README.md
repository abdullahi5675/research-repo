# University Research Repository System

A complete web application for managing and sharing final year research projects in Nigerian universities.

## Features
- User registration and authentication (students and lecturers)
- Project upload with metadata (title, abstract, keywords, etc.)
- PDF file upload with validation
- Review workflow (pending → approved/rejected)
- Advanced search functionality
- Admin dashboard for managing reviews
- View tracking for projects

## Technology Stack
- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Node.js with Express
- **Database:** PostgreSQL
- **Authentication:** JWT
- **File Upload:** Multer

## Installation

1. **Clone the repository**
```bash
git clone <your-repo-url>
cd research-repo
```

2. **Install Backend Dependencies**
```bash
cd backend
npm install
```

3. **Database Setup**
- Ensure PostgreSQL is installed and running.
- Create a database user or use the default `postgres`.
- Run the schema script in `database/schema.sql` to create the database and tables.
- Update `backend/.env` with your database credentials.

4. **Run the Application**
```bash
cd backend
npm start
```
The server will start on `http://localhost:3000`.

## Usage
- Open `http://localhost:3000` in your browser.
- register a new account (Student or Lecturer).
- Login and start uploading projects or searching.
- To access Admin features, use the account credentials provided in `database/schema.sql` (after setting up the database).

## Project Structure
- `backend/` - Node.js server and API routes
- `frontend/` - Static HTML/CSS/JS files served by the backend
- `database/` - SQL schema scripts
"# research-repo" 
