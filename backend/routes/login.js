// This file handles checking login status, logging in, and logging out
// It is mounted at /login in server.js,
// so these routes are actually reached at GET/POST/DELETE http://localhost:8080/login

import express from 'express';
import { usersCollection } from '../db.js';
import { verifyPassword } from '../helpers.js';

const router = express.Router();

// Checks whether the current browser session is logged in
// request.session.username only exists if a successful login has already set it, so its presence is enough to confirm login state
router.get('/', (request, response) => {
    if(!request.session.username){
        response.json({loggedIn:false, username:null});
    }else{
        response.json({loggedIn:true, username:request.session.username});
    }
});

// Logs a user in by checking their username and password against the database.
// If login is successful, the username is stored on the session so that later requests (follow, post, etc) know who is making them -
// without needing to send the username every time
router.post('/', async (request, response) => {
    try{
        const {username, password} = request.body;

        // the user is found by username only, then the password is checked against the stored hash
        const user = typeof username === 'string' ? await usersCollection.findOne({ username: username }) : null;

        if(user && typeof password === 'string' && verifyPassword(password, user.password)){
            request.session.username = username;
            response.json({success: true, message:'Login successful'});
        }else{
            response.json({success:false, message:'Invalid username or password'});
        }
    }catch(error){
        response.json({success:false, message:'Something went wrong'});
    }
});

// Logs a user out by destroying their session entirely
router.delete('/', (request, response) => {
    if(!request.session.username){
        response.json({success:false, message:'No user is logged in'});
        return;
    }

    request.session.destroy((error) => {
        if(error){
            response.json({success:false, message:'Logout failed'});
        } else {
            response.json({success:true, message:'Logged out successfully'});
        }
    });
});

export default router;