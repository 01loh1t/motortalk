// This file handles registration, login, logout, and keeping the header UI in sync with the login state.
// Requests are sent to /users and /login (handled in backend/routes/users.js and backend/routes/login.js).

const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
const passwordRegex = new RegExp("^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.{8,})");
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
let currentUser = null; //shared across every frontend file (tracks who is currently logged in or null if nobody is logged in)

// updateLogBtn keeps the header (avatar, username, log in/out button) and the New Post modal's username in sync with the current login state.
// It is called on page load, after login and after logout.
function updateLogBtn(loggedIn, username){

    const button = document.getElementById('log-btn');
    const userText = document.querySelector('.small-user-detail p');
    const newPostUsername = document.getElementById('new-post-username');

    currentUser = loggedIn ? username : null;

    if(loggedIn){
        button.textContent = 'Log Out';
        userText.textContent = `${username}`;
        newPostUsername.textContent = username;

        // the user's profile picture is fetched and set in the header and new post avatar
        fetch('/profile/' + username)
        .then(response => response.json())
        .then(data => {
            document.getElementById('small-profile-pic').src = data.profile.profilePicture || 'assets/profile.png';
            document.getElementById('new-post-avatar').src = data.profile.profilePicture || 'assets/profile.png';
        })
        .catch(error => console.error('Error:', error));

        // if Search or Garage was open when logging in, the view is returned to the feed
        const profileView = document.getElementById('user-profile-view');
        const searchView = document.getElementById('search-results-view');

        if(!profileView.classList.contains('hidden') || !searchView.classList.contains('hidden')){
            hideAllFeedViews();
            document.getElementById('feed-tabs').classList.remove('hidden');
            document.getElementById('recommended-feed').classList.remove('hidden');
        }
        
        loadFeed();
        loadRecommended();
    }else{
        button.textContent = 'Sign Up/ Log In';
        userText.textContent = 'No user';
        newPostUsername.textContent = 'Username';
        document.getElementById('small-profile-pic').src = 'assets/profile.png';
        document.getElementById('new-post-avatar').src = 'assets/profile.png';
        loadFeed();
        loadRecommended();

        // if Garage(your own profile) was open when logging out, the view is returned to the feed
        const profileView = document.getElementById('user-profile-view');
        const searchView = document.getElementById('search-results-view');

        if(!profileView.classList.contains('hidden') || !searchView.classList.contains('hidden')){
            hideAllFeedViews();
            document.getElementById('feed-tabs').classList.remove('hidden');
            document.getElementById('recommended-feed').classList.remove('hidden');
        }

        // stale garage content is cleared so that it does not flash old data if re opened
        document.getElementById('profile-posts').innerHTML = '';
        document.getElementById('profile-stats').textContent = '';
        document.querySelector('.profile-header').classList.remove('hidden');
        document.getElementById('profile-login-required').classList.add('hidden');

        // stale search content and any leftover follow error are cleared too
        document.getElementById('search-results-list').innerHTML = '';
        document.getElementById('follow-error').textContent = '';
    }
}

//---------------------------------------------------------------------------------------------------------------------------------------------------
// the line above is a section divider for clear viewing

// on every page load, the server is asked whether this browser still has a valid session and the header is updated to match (logged in or not)
fetch('/login')
.then(response => response.json())
.then(data =>{
    updateLogBtn(data.loggedIn, data.username);
})
.catch(error => console.error('Error:', error));

// clearFields() resets every input field in both the sign up and login forms
function clearFields(){
    document.getElementById('signup-fullname').value = '';
    document.getElementById('signup-age').value = '';
    document.getElementById('signup-series').value = '';
    document.getElementById('signup-team').value = '';
    document.getElementById('signup-username').value = '';
    document.getElementById('signup-email').value = '';
    document.getElementById('signup-password').value = '';
    document.getElementById('signup-re-enter-password').value = '';
    document.getElementById('login-username').value = '';
    document.getElementById('login-password').value = '';
}

//---------------------------------------------------------------------------------------------------------------------------------------------------
// The following blur listeners provide live validation feedback as the user leaves each signup field before they even attempt to submit the form

// full name is checked after leaving its field
document.getElementById('signup-fullname').addEventListener('blur', function(){

    const name = this.value;

    if(!name){
        document.getElementById('fullname-error').textContent = 'Full name required';
    }else{
        document.getElementById('fullname-error').textContent = '';
    };

});

// age is checked after leaving its field
document.getElementById('signup-age').addEventListener('blur', function(){
    
    const age = this.value;

    if(!age || age < 16 || age > 120){
        document.getElementById('age-error').textContent = 'Age should be between 16 and 120';
    }else{
        document.getElementById('age-error').textContent = '';
    };

});

// username is checked against usernameRegex after leaving its field
document.getElementById('signup-username').addEventListener('blur', function(){
    
    const username = this.value;

    if(!usernameRegex.test(username)){
        document.getElementById('signup-username-error').textContent = 'Username must be 3-20 characters, letters, numbers and underscore only.';
    }else{
        document.getElementById('signup-username-error').textContent = '';
    };

});

// email is checked against emailRegex after leaving its field
document.getElementById('signup-email').addEventListener('blur', function(){
    
    const email = this.value;

    if(!emailRegex.test(email)){
        document.getElementById('email-error').textContent = 'Email address not valid.';
    }else{
        document.getElementById('email-error').textContent = '';
    };

});

// password strength is checked against passwordRegex after leaving its field
document.getElementById('signup-password').addEventListener('blur', function(){
    
    const password = this.value;

    if(!passwordRegex.test(password)){
        document.getElementById('signup-password-error').textContent = 'Password must be at least 8 characters and include uppercase, lowercase and a number.';
    }else{
        document.getElementById('signup-password-error').textContent = '';
    };

});

// re-entered password is compared against the original password after leaving its field
document.getElementById('signup-re-enter-password').addEventListener('blur', function(){
    
    const rePassword = this.value;

    if(!rePassword || rePassword !== document.getElementById('signup-password').value){
        document.getElementById('signup-passwordreentered-error').textContent = 'Passwords do not match';
    }else{
        document.getElementById('signup-passwordreentered-error').textContent = '';
    };

});

// favourite race series is checked after leaving its field
document.getElementById('signup-series').addEventListener('blur', function(){
    
    const series = this.value;

    if(!series){
        document.getElementById('series-error').textContent = 'Please select a race series';
    }else{
        document.getElementById('series-error').textContent = '';
    };
    
});

// favourite team is checked after leaving its field
document.getElementById('signup-team').addEventListener('blur', function(){
    
    const team = this.value;

    if(!team){
        document.getElementById('team-error').textContent = 'Please enter your favourite team';
    }else{
        document.getElementById('team-error').textContent = '';
    };
    
});

//---------------------------------------------------------------------------------------------------------------------------------------------------
// full sign up form validation and submission
// this repeats the same checks as the blur listeners above since the submit button could be pressed without clicking on the fields
document.querySelector('#sign-up input[type="submit"]').addEventListener('click', function(e){
    e.preventDefault();
    document.querySelectorAll('#sign-up .field-error').forEach(span => span.textContent = '');

    const name = document.getElementById('signup-fullname').value;
    const age = document.getElementById('signup-age').value;
    const series = document.getElementById('signup-series').value;
    const team = document.getElementById('signup-team').value;
    const username = document.getElementById('signup-username').value;
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const rePassword = document.getElementById('signup-re-enter-password').value;

    let valid = true;

    // every field is validated the same way as its blur listener above
    if(!name){
        document.getElementById('fullname-error').textContent = 'Full name required';
        valid = false;
    };

    if(!age || age < 16 || age > 120){
        document.getElementById('age-error').textContent = 'Age should be between 16 and 120';
        valid = false;
    };

    if(!usernameRegex.test(username)){
        document.getElementById('signup-username-error').textContent = 'Username must be 3-20 characters, letters, numbers and underscore only.';
        valid = false;
    };

    if(!emailRegex.test(email)){
        document.getElementById('email-error').textContent = 'Email address not valid.';
        valid = false;
    };

    if(!series){
        document.getElementById('series-error').textContent = 'Please select a race series';
        valid = false;
    }


    if(!team){
        document.getElementById('team-error').textContent = 'Please enter your favourite team'
        valid = false;
    }

    if(!passwordRegex.test(password)){
        document.getElementById('signup-password-error').textContent = 'Password must be at least 8 characters and include uppercase, lowercase and a number.';
        valid = false;
    };

    if(!rePassword || rePassword !== password){
        document.getElementById('signup-passwordreentered-error').textContent = 'Passwords do not match';
        valid = false;
    };

    // submission is stopped here if any field failed verification
    if(!valid){
        return;
    }

    // registration data is sent to the server
    fetch('/users', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({name, age, series, team, username, email, password})
    })
    .then(response => response.json())
    .then(data =>{
        
        if(data.success){
            document.getElementById('signup-success').textContent = `Registration successful, Welcome ${username}. 
            Please sign in!`;

            // the modal is closed and the form is reset shortly after, giving the user time to read the success message
            setTimeout(() => {
                document.getElementById('sign-modal').classList.add('hidden');
                document.getElementById('signup-success').textContent = '';
                clearFields();
            }, 2000);            
        }else{

            // a duplicate username gets its own field-specific error, anything else is shown as a general error
            if(data.message === 'Username already exists'){
                document.getElementById('signup-username-error').textContent = data.message;
            }else{
                document.getElementById('signup-error').textContent = data.message;
            }

        }
    })

    .catch(error => console.error('Error:', error));

});

//---------------------------------------------------------------------------------------------------------------------------------------------------
// log in form validation and submission
document.querySelector('#log-in input[type="submit"]').addEventListener('click', function(e){
    e.preventDefault();
    document.querySelectorAll('#log-in .field-error').forEach(span => span.textContent = '');

    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;

    let valid = true;

    if(!username){
        document.getElementById('login-username-error').textContent = 'Username does not exist';
        valid = false;
    };

    if(!password){
        document.getElementById('login-password-error').textContent = 'Invalid password';
        valid = false;
    };

    if(!valid){
        return;
    }

    // login credentials are sent to the server to be checked against the database
    fetch('/login',{
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({username, password})
    })
    .then(response => response.json())
    .then(data =>{

        if(data.success){

            // updateLogBtn refreshes the header and reloads the feeds
            updateLogBtn(true, username);
            document.getElementById('login-success').textContent = `Login successful, Welcome ${username}.`;

            setTimeout(() => {
                document.getElementById('sign-modal').classList.add('hidden');
                document.getElementById('login-success').textContent = '';
                clearFields();
            }, 2000);    

        }else{
            document.getElementById('login-error').textContent = data.message;
        }
    })
    .catch(error => console.error('Error:', error));

});
