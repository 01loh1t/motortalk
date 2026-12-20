// This file handles the Follow and Unfollow buttons that appear on user cards in search results.
// Requests are sent to the /follow route (handled in backend/routes/follow.js)

// The buttons are created later by search by username's results, so we listen on the parent container instead of the buttons themselves.
// Clicks on those buttons are relayed to the parent, so we can catch them even though the buttons did not exist on page load.
document.getElementById('search-results-list').addEventListener('click', function(e){

    // only react if the click was actually on a follow/unfollow button
    if(e.target.classList.contains('user-card-follow-btn')){
        const username = e.target.dataset.username; // which user this button belongs to
        const button = e.target;

        if(button.textContent === 'Follow'){
            // a request is sent to follow this user
            fetch('/follow/'+ username, {
                method: 'POST'
            })
            .then(response => response.json())
            .then(data => {
                if(data.success){
                    syncFollowButtons(username, true); // button text is updated everywhere
                    loadFeed(); // refresh the feed so their posts show up now that we follow them
                }else{
                    document.getElementById('follow-error').textContent = data.message;

                    setTimeout(() => {
                        document.getElementById('follow-error').textContent = '';
                    }, 3000);

                };
            })
            .catch(error => console.error('Error:', error));
        }else{
            // a request is sent to unfollow this user
            fetch('/follow/'+ username, {
                method: 'DELETE'
            })
            .then(response => response.json())
            .then(data => {
                if(data.success){
                    syncFollowButtons(username, false);
                    loadFeed(); // refresh the feed so their posts disappear
                }else{
                    document.getElementById('follow-error').textContent = data.message;
                };
            })
            .catch(error => console.error('Error:', error));
        }
    }
});

// syncFollowButtons() updates the Follow/Unfollow button text everywhere it shows up on the page in both search list and the user's own profile
function syncFollowButtons(username, isFollowing){

    // the button in search results is updated if it is currently on screen
    const searchBtn = document.querySelector(`.user-card-follow-btn[data-username="${username}"]`);
    if(searchBtn){
        searchBtn.textContent = isFollowing ? 'Unfollow' : 'Follow';
    }

    // the button is updated on the profile page too only if it belongs to this same user
    // if the button is showing "Edit Profile" or "Save", the button is not updated as it is your own profile
    const profileBtn = document.getElementById('follow-unfollow-btn');
    if(profileBtn && profileBtn.dataset.username === username && profileBtn.textContent !== 'Edit Profile' && profileBtn.textContent!== 'Save'){
        profileBtn.textContent = isFollowing ? 'Unfollow' : 'Follow';
    }
};