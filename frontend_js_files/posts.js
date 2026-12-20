// This file loads the Following and Recommended feeds
// It also handles everything you can do to a post once it is on screen (edit, delete, like, dislike)
// Requests are sent to /feed, /recommended and /contents
// (handled in backend/routes/feed.js, backend/routes/contents.js).

// loadFeed() loads posts from users you follow, filtered by whichever series is currently selected
function loadFeed(){
    const feedContainer = document.getElementById('following-feed');

    if(!currentUser){
        feedContainer.innerHTML = '<p class="no-results">Please sign up or log in to see your feed.</p>'
        return;
    }

    const selectedSeries = document.getElementById('series-select').value;

    fetch('/feed?series=' + selectedSeries)
    .then(response => response.json())
    .then(data => {
        feedContainer.innerHTML = '';

        if(data.length === 0){
            feedContainer.innerHTML = '<p class="no-results">No ' + selectedSeries + ' posts yet — follow some users to fill your feed.</p>';
            return;
        }

        data.forEach(post =>{
            feedContainer.innerHTML += buildPostCard(post); // buildPostCard is defined in theme.js
        });
    })
    .catch(error => console.error('Error:', error));
};

// loadRecommended() loads posts from every user (except yourself), filtered by whichever series is currently selected
function loadRecommended(){
    const feedContainer = document.getElementById('recommended-feed');

    if(!currentUser){
        feedContainer.innerHTML = '<p class="no-results">Please sign up or log in to see your feed.</p>'
        return;
    }

    const selectedSeries = document.getElementById('series-select').value;

    fetch('/recommended?series=' + selectedSeries)
    .then(response => response.json())
    .then(data => {
        feedContainer.innerHTML = '';

        if(data.length === 0){
            feedContainer.innerHTML = '<p class="no-results">No ' + selectedSeries + ' posts found yet.</p>';
            return;
        }

        data.forEach(post =>{
            feedContainer.innerHTML += buildPostCard(post);
        });
    })
    .catch(error => console.error('Error:', error));
};

loadRecommended();
loadFeed();

// Both feeds are reloaded whenever the series dropdown changes so that Feed/Recommended always match the selected series
document.getElementById('series-select').addEventListener('change', function(){
    loadFeed();
    loadRecommended();
});

const editingOriginalText = {}; // temporarily stores a post's original text while it is being edited, keyed by post id

// The function below sends a like or dislike request for one post and updates that post's counts with the response.
// Used by both the like and dislike click branches further below, since they behave identically apart from the URL
function sendLikeOrDislike(postId, action, likeBtn, dislikeBtn){
    likeBtn.disabled = true;
    dislikeBtn.disabled = true;

    fetch('/contents/' + postId + '/' + action, {
        method: 'POST'
    })
    .then(response => response.json())
    .then(data => {
        if(data.success){
            likeBtn.querySelector('.like-count').textContent = data.likesCount;
            dislikeBtn.querySelector('.dislike-count').textContent = data.dislikesCount;
            likeBtn.classList.toggle('active', data.userLiked);
            dislikeBtn.classList.toggle('active', data.userDisliked);
        }
    })
    .catch(error => console.error('Error:', error))
    .finally(() => {
        likeBtn.disabled = false;
        dislikeBtn.disabled = false;
    });
}

// This single listener on feed-container catches clicks on Edit, Delete, Like and Dislike for every post card on the page (Feed, Recommended, Search results, Profile)
document.getElementById('feed-container').addEventListener('click', function(e){
    const card = e.target.closest('.post-card'); // finds the post card containing whatever element was clicked
    if(!card) return;
    const postId = card.dataset.id;

    if(e.target.classList.contains('edit-post-btn')){
        const textElement = card.querySelector('.post-text');
        editingOriginalText[postId] = textElement.textContent;

        textElement.outerHTML = `<textarea class="edit-post-textarea" rows="4">${textElement.textContent}</textarea>`;
        card.querySelector('.post-owner-actions').innerHTML = `
            <button class="save-edit-btn">Save</button>
            <button class="cancel-edit-btn">Cancel</button>
        `;
    }

    else if(e.target.classList.contains('cancel-edit-btn')){
        const textarea = card.querySelector('.edit-post-textarea');
        textarea.outerHTML = `<p class="post-text">${editingOriginalText[postId]}</p>`;
        delete editingOriginalText[postId];

        card.querySelector('.post-owner-actions').innerHTML = `
            <button class="edit-post-btn">Edit</button>
            <button class="delete-post-btn">Delete</button>
        `;
    }

    else if(e.target.classList.contains('save-edit-btn')){
        const textarea = card.querySelector('.edit-post-textarea');
        const newText = textarea.value.trim();
        if(!newText) return;

        fetch('/contents/' + postId, {
            method: 'PUT',
            headers: {'Content-Type':'application/json'},
            body: JSON.stringify({text: newText})
        })
        .then(response => response.json())
        .then(data => {            

            if(data.success){
                textarea.outerHTML = `<p class="post-text">${newText}</p>`;
                delete editingOriginalText[postId];
                card.querySelector('.post-owner-actions').innerHTML = `
                    <button class="edit-post-btn">Edit</button>
                    <button class="delete-post-btn">Delete</button>
                `;
            }

        })
        .catch(error => console.error('Error:', error));
    }

    else if(e.target.classList.contains('delete-post-btn')){
        // an inline "are you sure?" type confirmation replaces the buttons
        card.querySelector('.post-owner-actions').innerHTML = `
            <span class="delete-confirm-text">Delete this post?</span>
            <button class="confirm-delete-btn">Yes</button>
            <button class="cancel-delete-btn">No</button>
        `;
    }

    else if(e.target.classList.contains('confirm-delete-btn')){
        fetch('/contents/' + postId, {
            method: 'DELETE'
        })
        .then(response => response.json())
        .then(data => {
            if(data.success) card.remove();
        })
        .catch(error => console.error('Error:', error));
    }

    else if(e.target.classList.contains('cancel-delete-btn')){
        card.querySelector('.post-owner-actions').innerHTML = `
            <button class="edit-post-btn">Edit</button>
            <button class="delete-post-btn">Delete</button>
        `;
    }

    else if(e.target.closest('.like-btn')){
        const likeBtn = card.querySelector('.like-btn');
        const dislikeBtn = card.querySelector('.dislike-btn');
        sendLikeOrDislike(postId, 'like', likeBtn, dislikeBtn);
    }

    else if(e.target.closest('.dislike-btn')){
        const likeBtn = card.querySelector('.like-btn');
        const dislikeBtn = card.querySelector('.dislike-btn');
        sendLikeOrDislike(postId, 'dislike', likeBtn, dislikeBtn);
    }
});