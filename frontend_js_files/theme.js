// This file contains shared helper functions used across multiple other JavaScript files (formatTimestamp, clearAllErrors, buildPostCard)
// It also has the dark/light mode toggle and the series dropdown logic that changes the site's accent colour, logo, scene image and race data.

// formatTimestamp() formats a MongoDB date string into a readable timestamp, e.g. "5 Jul, 14:32"
function formatTimestamp(dateString){
    if(!dateString) return '';
    const date = new Date(dateString);
    const options = { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'};
    return date.toLocaleString('en-GB', options);
}

// Clears every visible field-error message on the page 
// Used when closing modals or retrying an action
function clearAllErrors(){
    document.querySelectorAll('.field-error').forEach(span => span.textContent = '');
}

// escapeHTML() makes user-written text safe to put inside innerHTML.
// Without it, a post containing something like <img src=x onerror=...> would run as code for everyone who sees it (stored XSS)
function escapeHTML(value){
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// buildPostCard() builds the HTML for a single post card used across the Feed, Recommended, Search results and Profile views
// This ensures every post looks and behaves the same everywhere it appears
function buildPostCard(post){
    const isOwnPost = post.username === currentUser;
    const likeActive = post.userLiked ? 'active' : '';
    const dislikeActive = post.userDisliked ? 'active' : '';
    const likesCount = post.likesCount || 0;
    const dislikesCount = post.dislikesCount || 0;

    return `<div class="post-card" data-id="${escapeHTML(post._id)}" data-series="${escapeHTML(post.series)}">
        <div class="post-header">
            <img class="post-avatar" src="${escapeHTML(post.authorProfilePicture || 'assets/profile.png')}" alt="avatar">
            <span class="post-username">${escapeHTML(post.username)}</span>
            <span class="post-timestamp">${formatTimestamp(post.createdAt)}</span>
        </div>
        <p class="post-text">${escapeHTML(post.text)}</p>
        <div class="post-tags">
            <span class="post-tag">#${escapeHTML(post.series)}</span>
            ${post.types && post.types.length > 0 ? post.types.map(type => `<span class="post-tag">#${escapeHTML(type)}</span>`).join('') : ''}
        </div>
        ${post.image ? `<img class="post-image" src="${escapeHTML(post.image)}" alt="post image">` : ''}
        <div class="post-actions">
            <button class="like-btn ${likeActive}">👍 <span class="like-count">${likesCount}</span></button>
            <button class="dislike-btn ${dislikeActive}">👎 <span class="dislike-count">${dislikesCount}</span></button>
        </div>
        ${isOwnPost ? `<div class="post-owner-actions">
            <button class="edit-post-btn">Edit</button>
            <button class="delete-post-btn">Delete</button>
        </div>` : ''}
    </div>`;
}

// Dark mode is the default; light mode only applies if the user has explicitly chosen it before
if(localStorage.getItem('theme')!== 'light'){
    document.body.classList.add('dark-mode');
    document.getElementById('toggle-theme').textContent = '☀️ Light Mode';
}

// Toggles between dark and light mode, and remembers the choice for next time
document.getElementById('toggle-theme').addEventListener('click', function(){
    document.body.classList.toggle('dark-mode');
    if(document.body.classList.contains('dark-mode')){
        this.textContent = '☀️ Light Mode';
        localStorage.setItem('theme', 'dark');
    }else{
        this.textContent = '🌙 Dark Mode';
        localStorage.setItem('theme', 'light');
    }
});

// Changes the accent colour, logo, scene image, and race data whenever the series dropdown is changed
document.getElementById('series-select').addEventListener('change', function(){
    const root = document.documentElement;
    const seriesLogo = document.querySelector('.race-series-logo');
    const sceneImage = document.getElementById('sidebar-scene');

    if(this.value === 'WEC'){
        root.style.setProperty('--accent', '#00B4D8');
        seriesLogo.src = 'assets/wec.png';
        sceneImage.src = 'assets/wecscene.gif';

    }else if(this.value === 'F1'){
        root.style.setProperty('--accent', '#E8002D');
        seriesLogo.src = 'assets/f1.png';
        sceneImage.src = 'assets/f1scene.gif';

    }else if(this.value === 'MotoGP'){
        root.style.setProperty('--accent', '#FF6B00');
        seriesLogo.src = 'assets/motogp.png';
        sceneImage.src = 'assets/motogpscene.gif';

    }

    loadRaceWeekend(this.value); // loadRaceWeekend() is defined in raceweekend.js
    localStorage.setItem('series', this.value);

});

// on page load, if a series was saved from a previous visit, the dropdown is set to match it
// its change event is also triggered so that the colours, logo etc update right away
const savedSeries = localStorage.getItem('series');
if(savedSeries){
    document.getElementById('series-select').value = savedSeries;
    document.getElementById('series-select').dispatchEvent(new Event('change'));
}