// Loads the demo users, posts and follows from seed-data.json into the database.
// Used by `npm run seed` (seed.js) and automatically by server.js the first time it starts on an empty database,
// so a fresh deployment has content straight away.
//
// Every demo account uses the password Demo1234 (stored as a hash, like real accounts).

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { hashPassword } from '../helpers.js';

const DEMO_PASSWORD = 'Demo1234';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function seedDatabase(database){
    const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed-data.json'), 'utf8'));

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
}

export { seedDatabase };
