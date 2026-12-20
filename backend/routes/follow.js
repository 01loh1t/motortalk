// This file handles following and unfollowing other users.
// It is mounted at /follow in server.js,
// so these routes are actually reached at POST/DELETE http://localhost:8080/follow/:userid
import express from 'express';
import { followsCollection } from '../db.js';

const router = express.Router();

// Follows another user
// Self follow is explicitly blocked and a duplicate follow (already following this person) is rejected rather than creating a second record
router.post('/:userid', async (request, response) => {
    if(!request.session.username){
        response.json({success:false, message:'You must be logged in to follow users'});
        return;
    }

    const follower = request.session.username;
    const following = request.params.userid;

    if(follower === following){
        response.json({success: false, message: 'You cannot follow yourself'});
        return;
    }

    try{
        const existingFollow = await followsCollection.findOne({follower, following});

        if(existingFollow){
            response.json({success: false, message: 'You are already following this user'});
            return;
        }

        await followsCollection.insertOne({ follower, following });
        response.json({success: true, message:`Now following ${following}`});
    }catch(error){
        response.json({success: false, message:'Follow failed'});
    }
});

// Unfollows a user by removing the matching follow document
router.delete('/:userid', async (request, response) => {
    if(!request.session.username){
        response.json({success:false, message:'You must be logged in to follow users'});
        return;
    }

    try{
        const follower = request.session.username;
        const following = request.params.userid;

        await followsCollection.deleteOne({ follower, following });
        response.json({success:true, message:`Unfollowed ${following}`});
    }catch(error){
        response.json({success: false, message:'Unfollow failed'});
    }
});

export default router;