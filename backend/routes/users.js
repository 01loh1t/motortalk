// This file handles user accounts: registration, searching for users, and editing your own profile.
// It is mounted at /users in server.js,
// so these routes are actually reached at POST/GET/PUT http://localhost:8080/users

import express from 'express';
import { usersCollection, followsCollection, contentsCollection } from '../db.js';
import { hashPassword, escapeRegex, PRIVATE_USER_FIELDS } from '../helpers.js';

const router = express.Router();

// Registers a new user 
// The username check is case-insensitive, so "Paul" and "paul" are treated as the same username to prevent impersonation-style duplicate accounts
router.post('/', async (request, response) => {
    try{
        const { name, age, series, team, username, email, password } = request.body;

        // the server checks the input itself instead of trusting the browser's validation
        if(typeof username !== 'string' || !/^[A-Za-z0-9_]{3,20}$/.test(username)){
            response.json({success:false, message: 'Username must be 3-20 letters, numbers or underscores'});
            return;
        }
        if(typeof password !== 'string' || !/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{8,}$/.test(password)){
            response.json({success:false, message: 'Password must be at least 8 characters and include uppercase, lowercase and a number.'});
            return;
        }

        const existingUser = await usersCollection.findOne({
            username: { $regex: `^${escapeRegex(username)}$`, $options: 'i' }
        });

        if(existingUser){
            response.json({success:false, message: 'Username already exists'});
            return;
        }

        // only the expected fields are saved, so nobody can add extra fields to their account,
        // and the password is stored as a hash (see hashPassword() in helpers.js)
        await usersCollection.insertOne({
            name: String(name ?? ''),
            age: String(age ?? ''),
            series: String(series ?? ''),
            team: String(team ?? ''),
            username,
            email: String(email ?? ''),
            password: hashPassword(password),
            profilePicture: null,
            bio: ''
        });
        response.json({success:true, message:'User registered successfully'});
    } catch(error){
        response.json({success:false, message:'User not registered'});
    }
});

// Searches for users by username (case-insensitive, partial match)
// Also marks whether the currently logged-in user already follows each result
router.get('/', async (request, response) => {
    try{
        const searchTerm = request.query.q;
        const query = {username: {$regex: escapeRegex(searchTerm), $options:'i'}};
        // passwords and emails are left out of the results (PRIVATE_USER_FIELDS in helpers.js)
        const results = await usersCollection.find(query, { projection: PRIVATE_USER_FIELDS }).toArray();

        const currentUser = request.session.username;

        for(const user of results){
            const existingFollow = await followsCollection.findOne({ follower: currentUser, following: user.username });
            user.isFollowing = existingFollow ? true : false;
        }

        response.json(results);
    }catch(error){
        response.json({success: false, message:'Search failed'});
    }
});

// Edits the logged-in user's own profile 
// team, series, and bio are updated individually so that a request only needs to send the fields it actually wants to change
router.put('/', async (request, response) => {
    if(!request.session.username){
        response.json({success: false, message: 'You must be logged in to edit your profile'});
        return;
    }
    try{
        const updateFields = {};
        if(request.body.team !== undefined) updateFields.team = String(request.body.team);
        if(request.body.series !== undefined) updateFields.series = String(request.body.series);
        if(request.body.bio !== undefined) updateFields.bio = String(request.body.bio);
        if(request.body.removeProfilePicture) updateFields.profilePicture = null;

        await usersCollection.updateOne(
            { username: request.session.username },
            { $set: updateFields }
        );

        // if the profile picture was removed, 
        // every post already made by this user needs to stop showing the old picture too, since each post store its own copy of it
        if(request.body.removeProfilePicture){
            await contentsCollection.updateMany(
                { username: request.session.username },
                { $set: { authorProfilePicture: null } }
            );
        }

        response.json({success: true, message: 'Profile updated successfully'});
    } catch(error){
        response.json({success: false, message: 'Profile update failed'});
    }
});

export default router;