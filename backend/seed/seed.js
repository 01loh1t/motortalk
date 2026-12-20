// Resets the motortalk database to the demo data.
// Run it from the backend folder with:  npm run seed
// It clears the users, contents and follows collections first, so it can be run again at any time.

import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
import { seedDatabase } from './seedDatabase.js';

dotenv.config();

const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/motortalk');

try{
    await client.connect();
    await seedDatabase(client.db('motortalk'));
}catch(error){
    console.error('Seeding failed. Is MongoDB running?', error.message);
    process.exitCode = 1;
}finally{
    await client.close();
}
