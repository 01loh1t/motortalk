// This file handles viewing profiles (own profile and other users'), editing your own profile,
// following/unfollowing from a profile page, and uploading/removing your profile picture.

// Requests are sent to /profile, /users, /follow, and /upload/profile
// (handled in backend/routes/profile.js, backend/routes/users.js, backend/routes/follow.js, backend/routes/uploads.js).

// updateFollowerCount() bumps the follower count shown on the currently loaded profile without refetching the whole page
function updateFollowerCount(num){
    const statsElement = document.getElementById('profile-stats');
    const match = statsElement.textContent.match(/(\d+) Followers \| (\d+) Followings/);
    if(!match) return;

    const followers = parseInt(match[1]) + num;
    const following = match[2];
    statsElement.textContent = `${followers} Followers | ${following} Followings`;
}

//---------------------------------------------------------------------------------------------------------------------------------------------------
// the line above is a section divider for clear viewing

// loadProfile() fetches and displays a user's profile page. 
// Used for both own profile (Garage) and other users' profiles reached through search or clicking a username on a post
function loadProfile(username){
    document.getElementById('profile-follow-error').textContent = '';
    fetch('/profile/' + username)
    .then(response => response.json())
    .then(data => {
        const profile = data.profile;
        const posts = data.posts;

        document.getElementById('profile-avatar').src = data.profile.profilePicture || 'assets/profile.png';
        document.getElementById('profile-username').textContent = profile.username;
        document.getElementById('profile-team').textContent = `Team: ${profile.team}`;
        document.getElementById('profile-series').textContent = `Series: ${profile.series}`;
        document.getElementById('profile-bio').textContent = profile.bio || 'No bio yet.';
        document.getElementById('profile-stats').textContent = `${data.followersCount} Followers | ${data.followingCount} Followings`;

        const followBtn = document.getElementById('follow-unfollow-btn');
        const changePictureBtn = document.getElementById('change-picture-btn');

        // the picture buttons are only shown once Edit Profile is clicked on your own profile (see the click listener further down)
        changePictureBtn.classList.add('hidden');
        document.getElementById('remove-picture-btn').classList.add('hidden');

        if(username === currentUser){
            followBtn.textContent = 'Edit Profile';
        }else{
            followBtn.textContent = data.isFollowing ? 'Unfollow' : 'Follow';
        }

        followBtn.dataset.username = profile.username;

        const postsContainer = document.getElementById('profile-posts');
        postsContainer.innerHTML = '';

        posts.forEach(post => {
            postsContainer.innerHTML += buildPostCard(post); // buildPostCard() is defined in theme.js
        });

        hideAllFeedViews(); //hideALLFeedViews() is defined in navigation.js
        document.getElementById('user-profile-view').classList.remove('hidden');
    })
    .catch(error => console.error('Error:', error));
};

//---------------------------------------------------------------------------------------------------------------------------------------------------
// Clicking the small avatar/username in the header opens your own Garage(profile) by simulating a click on the GARAGE nav link
document.querySelector('.small-user-detail').addEventListener('click', function(){
    if(!currentUser) return;
    document.getElementById('nav-garage').click();
});

// Clicking a user card in the search results opens that user's profile
// profileOrigin is declared in navigation.js and tells the Back button where to return to
document.getElementById('search-results-list').addEventListener('click', function(e){
    if(e.target.closest('.user-card-info')){
        profileOrigin = 'search';
        const username = e.target.closest('.user-card-info').dataset.username;
        loadProfile(username);
    }
});

// Clicking a username on a post inside either feed opens that user's profile
document.getElementById('following-feed').addEventListener('click', function(e){
    if(e.target.classList.contains('post-username')){
        profileOrigin = 'following';
        loadProfile(e.target.textContent);
    }
});

document.getElementById('recommended-feed').addEventListener('click', function(e){
    if(e.target.classList.contains('post-username')){
        profileOrigin = 'recommended';
        loadProfile(e.target.textContent);
    }
});


//---------------------------------------------------------------------------------------------------------------------------------------------------
// The single Follow/Unfollow/Edit Profile/Save button changes behaviour depending on its current label
document.getElementById('follow-unfollow-btn').addEventListener('click', function(){
    const username = this.dataset.username;
    const button = this;

    if(button.textContent === 'Edit Profile'){

        // the current values are read from the screen before replacing them with editable fields
        const currentTeam = document.getElementById('profile-team').textContent.replace('Team: ', '');
        const currentSeries = document.getElementById('profile-series').textContent.replace('Series: ', '');
        const currentBio = document.getElementById('profile-bio').textContent === 'No bio yet.' ? '' : document.getElementById('profile-bio').textContent;
        document.getElementById('change-picture-btn').classList.remove('hidden');
        document.getElementById('remove-picture-btn').classList.remove('hidden');

        // the static text is replaced with editable input fields
        document.getElementById('profile-team').innerHTML = `<input id="edit-team" type="text" value="${escapeHTML(currentTeam)}">`;
        document.getElementById('profile-series').innerHTML = `<select id="edit-series">
            <option value="WEC" ${currentSeries === 'WEC' ? 'selected' : ''}>WEC</option>
            <option value="F1" ${currentSeries === 'F1' ? 'selected' : ''}>F1</option>
            <option value="MotoGP" ${currentSeries === 'MotoGP' ? 'selected' : ''}>MotoGP</option>
        </select>`;

        document.getElementById('profile-bio').innerHTML = `<textarea id="edit-bio" rows="3" placeholder="Write something about yourself...">${escapeHTML(currentBio)}</textarea>`;
        button.textContent = 'Save';

    }else if(button.textContent === 'Save'){
        const team = document.getElementById('edit-team').value;
        const series = document.getElementById('edit-series').value;
        const bio = document.getElementById('edit-bio').value;
        document.getElementById('change-picture-btn').classList.add('hidden');
        document.getElementById('remove-picture-btn').classList.add('hidden');

        fetch('/users',{
            method: 'PUT',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({team, series, bio})
        })

        .then(response => response.json())
        .then(data =>{
            if(data.success){
                // the editable fields are replaced back with static text showing the saved values
                document.getElementById('profile-team').textContent = `Team: ${team}`;
                document.getElementById('profile-series').textContent = `Series: ${series}`;
                document.getElementById('profile-bio').textContent = bio || 'No bio yet.';
                button.textContent = 'Edit Profile';
            }
        })
        .catch(error => console.error('Error:', error));
    } else if(button.textContent === 'Follow'){
        fetch('/follow/' + username, {
            method: 'POST'
        })
        .then(response => response.json())
        .then(data => {
            if(data.success){
                document.getElementById('profile-follow-error').textContent = '';
                syncFollowButtons(username, true); // syncFollowButtons() is defined in follow.js
                updateFollowerCount(1);
            }else{
                document.getElementById('profile-follow-error').textContent = data.message;
            }
        })
        .catch(error => console.error('Error:', error));
    } else{
        // Unfollow
        fetch('/follow/' + username, {
            method: 'DELETE'
        })
        .then(response => response.json())
        .then(data => {
            if(data.success){
                document.getElementById('profile-follow-error').textContent = '';
                syncFollowButtons(username, false);
                updateFollowerCount(-1);
            }else{
                document.getElementById('profile-follow-error').textContent = data.message;
            }
        })
        .catch(error => console.error('Error:', error))
    }
});


//---------------------------------------------------------------------------------------------------------------------------------------------------
// the Change Picture button just triggers the hidden file input
document.getElementById('change-picture-btn').addEventListener('click', function(){
    document.getElementById('change-picture-input').click();
});

// Once a file is chosen, it is uploaded straight away, without needing a separate confirm step
document.getElementById('change-picture-input').addEventListener('change', function(){
    const file = this.files[0];
    if(!file) return;

    const formData = new FormData();
    formData.append('profilePicture', file);

    fetch('/upload/profile', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if(data.success){
            document.getElementById('profile-avatar').src = data.filename;
            document.getElementById('small-profile-pic').src = data.filename;
            document.getElementById('new-post-avatar').src = data.filename;
        }
    })
    .catch(error => console.error('Error:', error));
});

// Removes the profile picture and reverts every avatar shown on the page back to the default image
document.getElementById('remove-picture-btn').addEventListener('click', function(){
    fetch('/users', {
        method: 'PUT',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({removeProfilePicture: true})
    })
    .then(response => response.json())
    .then(data => {
        if(data.success){
            document.getElementById('profile-avatar').src = 'assets/profile.png';
            document.getElementById('small-profile-pic').src = 'assets/profile.png';
            document.getElementById('new-post-avatar').src = 'assets/profile.png';
        }
    })
    .catch(error => console.error('Error:', error));
});