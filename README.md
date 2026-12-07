# Professors International Science School — School Portal

A responsive full-stack starter project with a Node.js/Express server, SQLite database, session-based login, role-aware access, student records, attendance and announcements.

## Run locally
1. Install Node.js 18 or later.
2. Extract this folder.
3. Open a terminal in this folder and run `npm install`.
4. Run `npm start`.
5. Visit `http://localhost:3000`.

## Demo administrator login
- Email: `admin@piss.edu.ng`
- Password: `ChangeMe123!`

The database and demo account are created automatically on first start.

## Important before going live
- Change the demo password immediately and create individual accounts for every user.
- Set a long random `SESSION_SECRET` environment variable.
- Use HTTPS and a production session store; the default in-memory session store is for development only.
- Configure automated database backups and restrict database/file access.
- Add account creation, password reset, parent-to-student linking and full role-specific permissions.
- Exams/results, fees/payments, timetable, CBT and parent/student self-service are currently planned UI modules, not completed live workflows.
- Have the deployment reviewed for security and applicable Nigerian data-protection requirements before entering real student information.

## Suggested deployment
Deploy the Node app to a Node.js hosting provider with persistent disk storage for `school.db`, HTTPS, environment variables and regular backups. Do not deploy on a static-only hosting service.


## School setup
The included `school-config.json` records the confirmed school profile: Zaria, Kaduna State; Nursery, JSS 1–3, SSS 1–3; and First, Second and Third Terms. It is a configuration reference; term-based results, fee schedules and report-card workflows still require implementation before production use.
