// This file handles the two feed types: Following and Recommended.
// It is mounted at / (not /feed) in server.js, since it defines two different paths itself
// So, these routes are actually mounted at
// GET http://localhost:8080/feed and GET http://localhost:8080/recommended

import express from 'express';
import { contentsCollection, followsCollection } from '../db.js';
import { addLikeInfo } from '../helpers.js';

const router = express.Router();

// Posts from users the logged-in user follows,
// filtered by whichever series is selected in the header dropdown (sent as a query parameter, for e.g. ?series=WEC)
router.get('/feed', async (request, response) => {
    try{
        const username = request.session.username;
        const selectedSeries = request.query.series;

        const followDocs = await followsCollection.find({follower: username}).toArray();
        const followingUsernames = followDocs.map(doc => doc.following);

        const query = { username: { $in: followingUsernames } };
        if(selectedSeries){
            query.series = selectedSeries;
        }

        let posts = await contentsCollection.find(query).sort({ createdAt: -1 }).toArray();
        posts = addLikeInfo(posts, username);
        response.json(posts);
    }catch(error){
        response.json({success: false, message:'Following feed failed'});
    }
});

// Posts from every user except yourself, filtered by the selected series.
// Unlike the following feed, this is not limited to people you already follow,
// so it works as a way to discover new posts and users in whichever series you are currently browsing
router.get('/recommended', async (request, response) => {
    try{
        const username = request.session.username;
        const selectedSeries = request.query.series;

        const query = { username: { $ne: username } };
        if(selectedSeries){
            query.series = selectedSeries;
        }

        let posts = await contentsCollection.find(query).sort({ createdAt: -1 }).toArray();
        posts = addLikeInfo(posts, username);
        response.json(posts);
    }catch(error){
        response.json({success: false, message:'Recommended feed failed'});
    }
});

export default router;