// This file handles everything to do with posts that is creating, searching, editing, deleting and liking/disliking.
// It is mounted at /contents in server.js,
// so these routes are actually reached at http://localhost:8080/contents...

import express from 'express';
import { ObjectId } from 'mongodb';
import { contentsCollection, usersCollection } from '../db.js';
import { addLikeInfo, escapeRegex } from '../helpers.js';

const router = express.Router();

// Creates a new post.
// likedBy/dislikedBy start as empty arrays.
// The author's current profile picture is copied onto the post itself, 
// so posts do not need to look up the author separately every time they are displayed
router.post('/', async (request, response) => {
    if(!request.session.username){
        response.json({success: false, message: 'You must be logged in to post'});
        return;
    }
    try{
        // only the expected fields are copied from the request
        const { text, series, types, image } = request.body;
        if(typeof text !== 'string' || !text.trim()){
            response.json({success:false, message:'Post text cannot be empty'});
            return;
        }
        const newPost = {
            text: text,
            series: String(series ?? ''),
            types: Array.isArray(types) ? types.map(String) : []
        };
        // images must be ones uploaded through /upload/post
        if(typeof image === 'string' && image.startsWith('/uploads/posts/')){
            newPost.image = image;
        }
        newPost.username = request.session.username;
        newPost.createdAt = new Date();
        newPost.likedBy = [];
        newPost.dislikedBy = [];

        const author = await usersCollection.findOne({ username: request.session.username });
        newPost.authorProfilePicture = author.profilePicture || null;

        await contentsCollection.insertOne(newPost);
        response.json({success:true, message:'Post upload successful'});
    }catch(error){
        response.json({success:false, message:'Post upload unsuccessful'});
    }
});

// Searches posts by their text (case-insensitive, partial match)
// Newest posts are shown first with like/dislike info attached via addLikeInfo() (defined in helpers.js)
router.get('/', async (request, response) => {
    try{
        const searchTerm = request.query.q;
        const query = {text: {$regex: escapeRegex(searchTerm), $options:'i'}};
        let posts = await contentsCollection.find(query).sort({ createdAt: -1 }).toArray();
        posts = addLikeInfo(posts, request.session.username);
        response.json(posts);
    }catch(error){
        response.json({success: false, message:'Search failed'});
    }
});

// Edits a post - only the post's original author is allowed to edit it,
// checked server-side so this cannot be bypassed even if the frontend's Edit button were somehow tricked
router.put('/:id', async (request, response) => {
    if(!request.session.username){
        response.json({success: false, message: 'You must be logged in to edit a post'});
        return;
    }
    try{
        const postId = new ObjectId(request.params.id);
        const post = await contentsCollection.findOne({ _id: postId });

        if(!post){
            response.json({success: false, message: 'Post not found'});
            return;
        }
        if(post.username !== request.session.username){
            response.json({success: false, message: 'You can only edit your own posts'});
            return;
        }

        await contentsCollection.updateOne(
            { _id: postId },
            { $set: { text: String(request.body.text ?? '') } }
        );
        response.json({success: true, message: 'Post updated successfully'});
    } catch(error){
        response.json({success: false, message: 'Post update failed'});
    }
});

// Delete a post - same author-only restriction as editing
router.delete('/:id', async (request, response) => {
    if(!request.session.username){
        response.json({success: false, message: 'You must be logged in to delete a post'});
        return;
    }
    try{
        const postId = new ObjectId(request.params.id);
        const post = await contentsCollection.findOne({ _id: postId });

        if(!post){
            response.json({success: false, message: 'Post not found'});
            return;
        }
        if(post.username !== request.session.username){
            response.json({success: false, message: 'You can only delete your own posts'});
            return;
        }

        await contentsCollection.deleteOne({ _id: postId });
        response.json({success: true, message: 'Post deleted successfully'});
    } catch(error){
        response.json({success: false, message: 'Post deletion failed'});
    }
});

// Likes a post, or removes the like if it is already there (toggle).
// Liking also removes any existing dislikes from this same user at the same time,
// using $addToSet (adds only if not already present) and $pull (removes if present) together
router.post('/:id/like', async (request, response) => {
    if(!request.session.username){
        response.json({success: false, message: 'You must be logged in to like a post'});
        return;
    }
    try{
        const postId = new ObjectId(request.params.id);
        const username = request.session.username;
        const post = await contentsCollection.findOne({ _id: postId });

        if(!post){
            response.json({success: false, message: 'Post not found'});
            return;
        }

        const alreadyLiked = post.likedBy && post.likedBy.includes(username);

        if(alreadyLiked){
            await contentsCollection.updateOne({ _id: postId }, { $pull: { likedBy: username } });
        } else {
            await contentsCollection.updateOne(
                { _id: postId },
                { $addToSet: { likedBy: username }, $pull: { dislikedBy: username } }
            );
        }

        // the updated post is fetched fresh so that the response reflects the real, current counts
        const updatedPost = await contentsCollection.findOne({ _id: postId });
        response.json({
            success: true,
            likesCount: updatedPost.likedBy.length,
            dislikesCount: updatedPost.dislikedBy.length,
            userLiked: updatedPost.likedBy.includes(username),
            userDisliked: updatedPost.dislikedBy.includes(username)
        });
    }catch(error){
        response.json({success: false, message: 'Like action failed'});
    }
});

// Dislike a post - identical logic to liking, just mirrored (removes any existing like instead)
router.post('/:id/dislike', async (request, response) => {
    if(!request.session.username){
        response.json({success: false, message: 'You must be logged in to dislike a post'});
        return;
    }
    try{
        const postId = new ObjectId(request.params.id);
        const username = request.session.username;
        const post = await contentsCollection.findOne({ _id: postId });

        if(!post){
            response.json({success: false, message: 'Post not found'});
            return;
        }

        const alreadyDisliked = post.dislikedBy && post.dislikedBy.includes(username);

        if(alreadyDisliked){
            await contentsCollection.updateOne({ _id: postId }, { $pull: { dislikedBy: username } });
        } else {
            await contentsCollection.updateOne(
                { _id: postId },
                { $addToSet: { dislikedBy: username }, $pull: { likedBy: username } }
            );
        }

        const updatedPost = await contentsCollection.findOne({ _id: postId });
        response.json({
            success: true,
            likesCount: updatedPost.likedBy.length,
            dislikesCount: updatedPost.dislikedBy.length,
            userLiked: updatedPost.likedBy.includes(username),
            userDisliked: updatedPost.dislikedBy.includes(username)
        });
    }catch(error){
        response.json({success: false, message: 'Dislike action failed'});
    }
});

export default router;