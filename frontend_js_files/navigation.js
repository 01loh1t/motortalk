// This file controls navigation between the four main views (Feed, Search results, Profile/Garage)
// It also controls switching between the Following/Recommended tabs within the feed.

let profileOrigin = 'feed'; // tracks where the currently open profile was opened from so that the back button knows where to return to
let activeFeedTab = 'recommended'; // tracks which feed tab (following/recommended) is currently selected

// The function below hides all four main views (each navigation action further below hides everything first, then shows only what it needs)
function hideAllFeedViews(){
    document.getElementById('following-feed').classList.add('hidden');
    document.getElementById('recommended-feed').classList.add('hidden');
    document.getElementById('search-results-view').classList.add('hidden');
    document.getElementById('user-profile-view').classList.add('hidden');
}

//---------------------------------------------------------------------------------------------------------------------------------------------------
// the line above is a section divider for clear viewing

// showFeedTab() shows either the Following or Recommended feed with the matching tab highlighted.
// It is used by the tab buttons themselves and by the two Back buttons which restore whichever tab was active before the user navigated away
function showFeedTab(tabName){
    hideAllFeedViews();
    document.getElementById('feed-tabs').classList.remove('hidden');

    window.scrollTo(0, 0); // return to the top whenever switching feed tabs

    if(tabName === 'following'){
        document.getElementById('following-feed').classList.remove('hidden');
        document.getElementById('tab-following').classList.add('active');
        document.getElementById('tab-recommended').classList.remove('active');
    }else{
        document.getElementById('recommended-feed').classList.remove('hidden');
        document.getElementById('tab-recommended').classList.add('active');
        document.getElementById('tab-following').classList.remove('active');
    }

    activeFeedTab = tabName;
}

//---------------------------------------------------------------------------------------------------------------------------------------------------
// FEED nav link (always returns to the Recommended tab and reloads it)
document.getElementById('nav-feed').addEventListener('click', function(){
    showFeedTab('recommended');
    loadRecommended();
});

// GARAGE nav link (opens the logged-in user's own profile)
document.getElementById('nav-garage').addEventListener('click', function(){
    profileOrigin = 'garage';
    hideAllFeedViews();
    document.getElementById('feed-tabs').classList.add('hidden');
    document.getElementById('user-profile-view').classList.remove('hidden');

    if(!currentUser){
        document.querySelector('.profile-header').classList.add('hidden');
        document.getElementById('profile-posts').innerHTML = '';
        document.getElementById('profile-login-required').classList.remove('hidden');
        return;
    }

    document.getElementById('profile-login-required').classList.add('hidden');
    document.querySelector('.profile-header').classList.remove('hidden');
    loadProfile(currentUser);
});

// SEARCH button searches either usernames or post content depending on the dropdown
document.querySelector('.search-btn').addEventListener('click', function(){
    hideAllFeedViews();
    document.getElementById('feed-tabs').classList.add('hidden');
    document.getElementById('search-results-view').classList.remove('hidden');

    const resultsContainer = document.getElementById('search-results-list');

    if(!currentUser){
        resultsContainer.innerHTML = '<p class="no-results">Please sign up or log in to search.</p>';
        return;
    }

    const searchType = document.querySelector('.search-by').value;
    const searchInput = document.querySelector('.filter-bar input');
    const searchTerm = searchInput.value;

    // once the term has already been read above, the search box is cleared after searching
    setTimeout(() => { searchInput.value = '';}, 1500);

    // an empty search term is only blocked for content search
    // an empty username search is allowed on purpose so as to show every user. It is a way to browse/discover people
    if(!searchTerm && searchType === 'by-content'){
        resultsContainer.innerHTML = '<p class="no-results">Please enter a search term.</p>';
        return;
    }

    if(searchType === 'by-username'){
        fetch('/users?q=' + searchTerm)
        .then(response => response.json())
        .then(data => {
            resultsContainer.innerHTML = ''; // old results are cleared first

            if(data.length === 0){
                resultsContainer.innerHTML = '<p class="no-results">No users found matching your search.</p>';
                return;
            }

            data.forEach(user => {
                resultsContainer.innerHTML +=`
                        <div class="user-card">
                            <img class="user-card-avatar" src="${escapeHTML(user.profilePicture || 'assets/profile.png')}" alt="avatar">
                            <div class="user-card-info" data-username="${escapeHTML(user.username)}">
                                <span class="user-card-username">${escapeHTML(user.username)}</span>
                                <span class="user-card-meta">${escapeHTML(user.series)} · ${escapeHTML(user.team)}</span>
                            </div>
                            <button class="user-card-follow-btn" data-username="${escapeHTML(user.username)}">${user.isFollowing ? 'Unfollow' : 'Follow'}</button>
                        </div>`
            });
        })
        .catch(error => console.error('Error:', error));

    }else if(searchType === 'by-content'){
        fetch('/contents?q=' + searchTerm)
        .then(response => response.json())
        .then(data => {
            resultsContainer.innerHTML = ''; // old results are cleared first

            if(data.length === 0){
                resultsContainer.innerHTML = '<p class="no-results">No posts found matching your search.</p>';
                return;
            }

            data.forEach(post => {
                resultsContainer.innerHTML += buildPostCard(post); // buildPostCard() is defined in theme.js
            });
        })
        .catch(error => console.error('Error:', error));
    };
});

//---------------------------------------------------------------------------------------------------------------------------------------------------
// back button from search results - returns to whichever feed tab was active before searching
document.getElementById('back-from-search').addEventListener('click', function(){
    showFeedTab(activeFeedTab);
    if(activeFeedTab === 'following'){
        loadFeed();
    } else {
        loadRecommended();
    }
});

// back button from a profile/garage page - returns to wherever that profile was opened from
document.getElementById('back-from-profile').addEventListener('click', function(){
    hideAllFeedViews();

    if(profileOrigin === 'garage'){
        showFeedTab('recommended');
        loadRecommended();
    }else if(profileOrigin === 'following'){
        showFeedTab('following');
        loadFeed();
    }else if(profileOrigin === 'recommended'){
        showFeedTab('recommended');
        loadRecommended();
    }else{
        // profileOrigin === 'search', the profile was opened from a search result
        document.getElementById('search-results-view').classList.remove('hidden');
    }
});
//---------------------------------------------------------------------------------------------------------------------------------------------------
// Tab switching between Following and Recommended
document.getElementById('tab-following').addEventListener('click', function(){
    showFeedTab('following');
    loadFeed();
});

document.getElementById('tab-recommended').addEventListener('click', function(){
    showFeedTab('recommended');
    loadRecommended();
});
