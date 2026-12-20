// This is the entry point for the whole backend.
// It sets up Express, session management, static file serving, mounts every route file under my student ID path,
// connects to MongoDB, and starts the server listening on port 8080.

import express from 'express';
import crypto from 'crypto';
import dotenv from 'dotenv';
import session from 'express-session';
import path from 'path';
import { fileURLToPath } from 'url';

import { connectDB, database, usersCollection } from './db.js';
import { seedDatabase } from './seed/seedDatabase.js';
import { fetchAndStoreRaceData } from './raceData.js';

import usersRouter from './routes/users.js';
import loginRouter from './routes/login.js';
import contentsRouter from './routes/contents.js';
import followRouter from './routes/follow.js';
import feedRouter from './routes/feed.js';
import profileRouter from './routes/profile.js';
import uploadsRouter from './routes/uploads.js';
import chatRouter from './routes/chat.js';
import raceweekendRouter from './routes/raceweekend.js';

// __dirname is not available by default in ES modules (only in CommonJS),
// so it is rebuilt manually here from the current file's URL - this is needed to serve static files correctly
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8080;

// hosting platforms like Render sit in front of the app as a proxy, so Express is told to trust it
app.set('trust proxy', 1);

// Parses incoming JSON request bodies, so request.body works in every route
app.use(express.json());

// Session middleware tracks login state across requests using a single cookie.
// maxAge is 1 hour, matching how long a session stays valid until the user needs to log in again
app.use(session({
    // the secret signs the session cookie, so it is read from .env instead of being written in the code.
    // If none is set, a random one is made on each start (everyone gets logged out when the server restarts)
    secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60, httpOnly: true, sameSite: 'lax' }
}));

// Serves the frontend (index.html, CSS, JavaScript files, assets) and uploaded images.
// Only these folders are made public, so the backend code and the .env file can never be downloaded
const frontendRoot = path.join(__dirname, '..');
app.get('/', (request, response) => response.sendFile(path.join(frontendRoot, 'index.html')));
app.use('/assets', express.static(path.join(frontendRoot, 'assets')));
app.use('/css_files', express.static(path.join(frontendRoot, 'css_files')));
app.use('/frontend_js_files', express.static(path.join(frontendRoot, 'frontend_js_files')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// feedRouter is mounted at the base since it defines /feed and /recommended itself.
app.use('/users', usersRouter);
app.use('/login', loginRouter);
app.use('/contents', contentsRouter);
app.use('/follow', followRouter);
app.use('/', feedRouter);
app.use('/profile', profileRouter);
app.use('/upload', uploadsRouter);
app.use('/chat', chatRouter);
app.use('/raceweekend', raceweekendRouter);

// Connects to MongoDB, starts fetching race data in the background (not awaited so that a slow API cannot block startup),
// then starts the server
async function startServer(){
    await connectDB();

    // a brand-new database (e.g. a fresh deployment) gets the demo users and posts automatically
    if(await usersCollection.countDocuments({}) === 0){
        console.log('Empty database found, loading demo data...');
        await seedDatabase(database);
    }

    fetchAndStoreRaceData();

    const server = app.listen(PORT, () => {
        console.log(`Express listening on port ${PORT}`);
        console.log(`MotorTalk running at http://localhost:${PORT}`);
    });

    server.on('error', (error) => {
        console.error('Server error:', error);
    });
}

startServer();