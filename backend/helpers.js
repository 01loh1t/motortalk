import crypto from 'crypto';

// This file holds small helper functions shared across multiple route files.
// addLikeInfo is used by feed.js, contents.js and profile.js in the folder backend/routes/
// addLikeInfo is used to attach like/dislike counts and the user's own like/dislike status to every post before sending it to the frontend.


// takes a list of posts and adds like/dislike counts + this user's own status to each one(if the user already liked, disliked or did not react)
function addLikeInfo(posts, username){
    return posts.map(post => {
        const likedBy = post.likedBy || [];
        const dislikedBy = post.dislikedBy || [];

        post.likesCount = likedBy.length;
        post.dislikesCount = dislikedBy.length;
        post.userLiked = username ? likedBy.includes(username) : false;
        post.userDisliked = username ? dislikedBy.includes(username) : false;

        return post;
    });
}


// ---------- Security helpers ----------

// Passwords are never stored as plain text. scrypt (built into Node) turns each password into a hash,
// with a random salt so that two users with the same password still get different hashes.
// The result is stored as "salt:hash".
function hashPassword(password){
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${hash}`;
}

// Checks a login attempt against a stored "salt:hash" value.
// timingSafeEqual compares in constant time, so the response time does not leak how close a guess was
function verifyPassword(password, stored){
    if(typeof stored !== 'string' || !stored.includes(':')) return false;
    const [salt, hash] = stored.split(':');
    const attempt = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hash, 'hex');
    return expected.length === attempt.length && crypto.timingSafeEqual(attempt, expected);
}

// User input is used inside MongoDB $regex searches, so special characters like .* or ( are escaped first.
// Otherwise a search could match everything or crash the query
function escapeRegex(text){
    return String(text ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Fields that must never be sent to the browser
const PRIVATE_USER_FIELDS = { password: 0, email: 0 };

export { addLikeInfo, hashPassword, verifyPassword, escapeRegex, PRIVATE_USER_FIELDS };
