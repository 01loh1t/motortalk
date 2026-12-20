// This file connects to MongoDB once on server startup
// It exports the connection and each collection so that every route file can use them without reconnecting
// The exported values start as undefined and only become usable once connectDB() has run -
// (this is awaited in server.js) before the server starts handling requests.

import { MongoClient, ServerApiVersion } from 'mongodb';
import dotenv from 'dotenv';

dotenv.config();

// MONGODB_URI can be set in .env (e.g. a MongoDB Atlas cluster); otherwise a local MongoDB is used
const connectionURI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/motortalk";

const client = new MongoClient(connectionURI, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: false,
        deprecationErrors: true,
    }
});

let database;
let usersCollection;
let contentsCollection;
let followsCollection;

// connects once on startup, every route file imports these same collections
async function connectDB(){
    await client.connect();
    database = client.db('motortalk');
    usersCollection = database.collection('users');
    contentsCollection = database.collection('contents');
    followsCollection = database.collection('follows');
}

export { connectDB, database, usersCollection, contentsCollection, followsCollection };