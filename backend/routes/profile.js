// This file handles fetching a user's profile page - their own or anyone else's
// It is mounted at /profile,
// so this route is actually reached at GET http://localhost:8080/profile/:username

import express from 'express';
import { usersCollection, contentsCollection, followsCollection } from '../db.js';
import { addLikeInfo, PRIVATE_USER_FIELDS } from '../helpers.js';

const router = express.Router();

// Returns everything needed to display a profile page in one response:
// the user's details, posts they have made, whether the current visitor follows them and their follower/following counts.
// This is the same route used for your own Garage(profile) and for viewing other user's profiles.
// The frontend decides which buttons to show based on whether :username matches the currently logged-in user. (loadProfile() in frontend_js_files/profile.js)
router.get('/:username', async (request, response) => {
    try{
        const targetUsername = request.params.username;
        const currentUser = request.session.username;

        // password and email are left out, since anyone can view a profile
        const userProfile = await usersCollection.findOne({username: targetUsername}, { projection: PRIVATE_USER_FIELDS });
        let userPosts = await contentsCollection.find({username: targetUsername}).sort({ createdAt: -1 }).toArray();
        userPosts = addLikeInfo(userPosts, currentUser);

        const existingFollow = await followsCollection.findOne({ follower: currentUser, following: targetUsername });
        const isFollowing = existingFollow ? true : false;

        const followersCount = await followsCollection.countDocuments({ following: targetUsername });
        const followingCount = await followsCollection.countDocuments({ follower: targetUsername });

        response.json({
            profile: userProfile,
            posts: userPosts,
            isFollowing: isFollowing,
            followersCount: followersCount,
            followingCount: followingCount
        });
    } catch(error){
        response.json({success: false, message: 'Profile fetch failed'});
    }
});

export default router;