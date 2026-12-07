const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const Database = require("better-sqlite3");
const path = require("path");

const app = express();
const db = new Database("school.db");
const PORT = process.env.PORT || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || "change-this-secret-before-deployment";

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin','teacher','student','parent')),
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admission_no TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  class_name TEXT NOT NULL,
  gender TEXT,
  guardian TEXT,
  guardian_phone TEXT,
  status TEXT DEFAULT 'Active',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS attendance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL,
  attendance_date TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('Present','Absent','Late')),
  FOREIGN KEY(student_id) REFERENCES students(id)
);
CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  author_id INTEGER,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
`);
const count = db.prepare("SELECT COUNT(*) AS n FROM users").get().n;
if (!count) {
  const hash = bcrypt.hashSync("ChangeMe123!", 12);
  db.prepare("INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,?)")
    .run("School Administrator", "admin@piss.edu.ng", hash, "admin");
  db.prepare("INSERT INTO students(admission_no,full_name,class_name,gender,guardian,guardian_phone) VALUES(?,?,?,?,?,?)")
    .run("PISS/001", "Amina Yusuf", "JSS 1", "Female", "Musa Yusuf", "08000000000");
  db.prepare("INSERT INTO students(admission_no,full_name,class_name,gender,guardian,guardian_phone) VALUES(?,?,?,?,?,?)")
    .run("PISS/002", "Daniel Okafor", "SS 2", "Male", "Grace Okafor", "08000000001");
}

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 8 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(__dirname, "public")));

function auth(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: "Please sign in." });
  next();
}
function admin(req, res, next) {
  if (!req.session.user || req.session.user.role !== "admin") return res.status(403).json({ error: "Administrator access required." });
  next();
}
app.post("/api/login", (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare("SELECT id,name,email,password_hash,role FROM users WHERE email=?").get(String(email || "").trim().toLowerCase());
  if (!user || !bcrypt.compareSync(String(password || ""), user.password_hash)) return res.status(401).json({ error: "Invalid email or password." });
  req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  res.json({ user: req.session.user });
});
app.post("/api/logout", (req, res) => req.session.destroy(() => res.json({ ok: true })));
app.get("/api/me", auth, (req, res) => res.json({ user: req.session.user }));
app.get("/api/dashboard", auth, (req, res) => {
  const students = db.prepare("SELECT COUNT(*) n FROM students WHERE status='Active'").get().n;
  const today = new Date().toISOString().slice(0,10);
  const present = db.prepare("SELECT COUNT(*) n FROM attendance WHERE attendance_date=? AND status='Present'").get(today).n;
  const absent = db.prepare("SELECT COUNT(*) n FROM attendance WHERE attendance_date=? AND status='Absent'").get(today).n;
  const announcements = db.prepare("SELECT a.title,a.body,a.created_at,u.name author FROM announcements a LEFT JOIN users u ON u.id=a.author_id ORDER BY a.id DESC LIMIT 5").all();
  res.json({ students, present, absent, announcements, role: req.session.user.role });
});
app.get("/api/students", auth, (req, res) => {
  res.json(db.prepare("SELECT * FROM students ORDER BY id DESC").all());
});
app.post("/api/students", admin, (req, res) => {
  const { admission_no, full_name, class_name, gender, guardian, guardian_phone } = req.body;
  if (!admission_no || !full_name || !class_name) return res.status(400).json({ error: "Admission number, full name and class are required." });
  try {
    const result = db.prepare("INSERT INTO students(admission_no,full_name,class_name,gender,guardian,guardian_phone) VALUES(?,?,?,?,?,?)")
      .run(admission_no.trim(), full_name.trim(), class_name.trim(), gender || "", guardian || "", guardian_phone || "");
    res.json({ id: result.lastInsertRowid });
  } catch { res.status(409).json({ error: "That admission number already exists." }); }
});
app.post("/api/attendance", auth, (req, res) => {
  const { student_id, attendance_date, status } = req.body;
  if (!student_id || !attendance_date || !["Present","Absent","Late"].includes(status)) return res.status(400).json({ error: "Invalid attendance details." });
  db.prepare("INSERT INTO attendance(student_id,attendance_date,status) VALUES(?,?,?)").run(student_id, attendance_date, status);
  res.json({ ok: true });
});
app.post("/api/announcements", (req, res) => {
  if (!req.session.user || !["admin","teacher"].includes(req.session.user.role)) return res.status(403).json({ error: "Only staff can post announcements." });
  const { title, body } = req.body;
  if (!title || !body) return res.status(400).json({ error: "Title and message are required." });
  db.prepare("INSERT INTO announcements(title,body,author_id) VALUES(?,?,?)").run(title, body, req.session.user.id);
  res.json({ ok: true });
});
app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.listen(PORT, () => console.log(`School portal running at http://localhost:${PORT}`));
