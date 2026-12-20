// Fills the motortalk database with demo users, posts and follows so the site has content straight away.
// Run it from the backend folder with:  npm run seed
// It clears the users, contents and follows collections first, so it can be run again at any time to reset the demo.
//
// Every demo account uses the password Demo1234 (stored as a hash, like real accounts).

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
import { hashPassword } from '../helpers.js';

dotenv.config();

const DEMO_PASSWORD = 'Demo1234';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed-data.json'), 'utf8'));

const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/motortalk');

try{
    await client.connect();
    const database = client.db('motortalk');

    for(const name of ['users', 'contents', 'follows']){
        await database.collection(name).deleteMany({});
    }

    const users = data.users.map(user => ({ ...user, password: hashPassword(DEMO_PASSWORD) }));
    const contents = data.contents.map(post => ({ ...post, createdAt: new Date(post.createdAt) }));

    await database.collection('users').insertMany(users);
    await database.collection('contents').insertMany(contents);
    await database.collection('follows').insertMany(data.follows);

    console.log(`Seeded ${users.length} users, ${contents.length} posts and ${data.follows.length} follows.`);
    console.log(`Log in as any of: ${users.map(user => user.username).join(', ')} (password: ${DEMO_PASSWORD})`);
}catch(error){
    console.error('Seeding failed. Is MongoDB running?', error.message);
    process.exitCode = 1;
}finally{
    await client.close();
}
