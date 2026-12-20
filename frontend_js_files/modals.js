// This file handles the two modal popups, the Sign Up/Log In modal(tabs, open/close) 
// and the New Post modal (tag selection, image preview, form submission)
// Requests are sent to /login, /contents and /upload/post
// (handled in backend/routes/login.js, backend/routes/contents.js, backend/routes/uploads.js).

// Clicking the header button either logs the user out or opens the Sign Up/Log In modal
document.querySelector('.log-btn').addEventListener('click', function(e){

    // stops this click from also triggering the header's own click listener (defined in profile.js),
    // which would otherwise also try to open Garage
    e.stopPropagation(); 

    if(this.textContent === 'Log Out'){
        fetch('/login',{
            method: 'DELETE'
        })
        .then(response => response.json())
        .then(data =>{
            if(data.success){
                updateLogBtn(false, null); // defined in signup_login.js
            }
        })
        .catch(error => console.error('Error:', error));
    }else{
        document.getElementById('sign-modal').classList.remove('hidden');
    }
});

// Closes the sign up/log in modal via the X button
document.getElementById('close-modal-btn').addEventListener('click', function(){
    clearAllErrors();
    clearFields();
    document.getElementById('sign-modal').classList.add('hidden');
});

// Closes the sign up/log in modal when clicking outside of it
document.getElementById('sign-modal').addEventListener('click', function(e){
    if(e.target === this){
        clearAllErrors();
        clearFields();
        this.classList.add('hidden');
    }
});

// Switches between the Sign Up and Log In tabs inside the modal
document.getElementById('tab-signup').addEventListener('click', function(){
    document.getElementById('sign-up').classList.remove('hidden');
    document.getElementById('log-in').classList.add('hidden');
    this.classList.add('active');
    document.getElementById('tab-login').classList.remove('active');
});

document.getElementById('tab-login').addEventListener('click', function(){
    document.getElementById('log-in').classList.remove('hidden');
    document.getElementById('sign-up').classList.add('hidden');
    this.classList.add('active');
    document.getElementById('tab-signup').classList.remove('active');
});


//---------------------------------------------------------------------------------------------------------------------------------------------------
// the line above is a section divider for clear viewing

// resetNewPostForm() resets the new post modal back to a blank state when closing the modal or after a successful post
function resetNewPostForm(){
    document.getElementById('new-post-text').value = '';
    document.querySelectorAll('.tag-option-series, .tag-option').forEach(tag => tag.classList.remove('active'));
    document.querySelector('.new-post-image-preview').classList.add('hidden');
    document.getElementById('new-post-image-input').value = '';
    clearAllErrors(); // defined in theme.js
}

// Opens the new post modal, but only if the user is logged in
document.getElementById('new-post-btn').addEventListener('click', function(){
    if(!currentUser){
        const errorElement = document.getElementById('new-post-nav-error');
        errorElement.textContent = 'Please log in to create a post.';

        setTimeout(() => {errorElement.textContent = '';}, 3000);
        return;
    }
    document.getElementById('new-post-modal').classList.remove('hidden');
});

// Validates and submits the new post form
document.getElementById('new-post-submit-btn').addEventListener('click', function(e){
    e.preventDefault();

    document.getElementById('text-error').textContent = '';
    document.getElementById('new-post-series-error').textContent = '';
    document.getElementById('new-post-error').textContent = '';

    const text = document.getElementById('new-post-text').value;

    const seriesElement = document.querySelector('.tag-option-series.active');
    const series = seriesElement ? seriesElement.dataset.series: null; // dataset.series reads WEC, F1 or MotoGP

    // every active type tag (Hot Take, Prediction, etc) is collected into a plain array of strings

    const typeElements = document.querySelectorAll('.tag-option.active');
    const types = Array.from(typeElements).map(tagElement => tagElement.dataset.type);

    let valid = true;

    if(!text){
        document.getElementById('text-error').textContent = 'Post text cannot be empty';
        valid = false;
    }

    if(!series){
        document.getElementById('new-post-series-error').textContent = 'Please select a race series';
        valid = false;
    }

    if(!valid){
        return;
    }

    const imageFile = document.getElementById('new-post-image-input').files[0];

    if(imageFile){
        // when an image is attached, it is uploaded first, then the post is created with the returned image path
        const formData = new FormData();
        formData.append('postImage', imageFile);

        fetch('/upload/post', {
            method:'POST',
            body: formData
        })
        .then(response => response.json())
        .then(uploadData => {
            return fetch('/contents', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({text, series, types, image: uploadData.filename})
            });
        })
        .then(response => response.json())
        .then(data => {
            if(data.success){
                document.getElementById('new-post-modal').classList.add('hidden');
                resetNewPostForm();
            }else{
                document.getElementById('new-post-error').textContent = data.message;
            }
        })
        .catch(error => console.error('Error:', error));
    } else {
        // with no image, the post is created directly
        fetch('/contents', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({text, series, types})
        })
        .then(response => response.json())
        .then(data =>{
            if(data.success){
                document.getElementById('new-post-modal').classList.add('hidden');
                resetNewPostForm();
            }else{
                document.getElementById('new-post-error').textContent = data.message;
            }
        })
        .catch(error => console.error('Error:', error));
    }
});

// Closes the new post modal via the X button
document.getElementById('close-new-post-btn').addEventListener('click', function(){
    resetNewPostForm();
    document.getElementById('new-post-modal').classList.add('hidden');
});

// Closes the new post modal when clicking outside of it
document.getElementById('new-post-modal').addEventListener('click', function(e){
    if(e.target === this){
        resetNewPostForm();
        this.classList.add('hidden');
    }
});

//---------------------------------------------------------------------------------------------------------------------------------------------------

// Only one series tag can be selected at a time
document.querySelectorAll('.tag-option-series').forEach(tag =>{
    tag.addEventListener('click', function(){
        document.querySelectorAll('.tag-option-series').forEach(t => t.classList.remove('active'));
        this.classList.add('active');
    });
});

// Post type tags allow multiple selections at once
document.querySelectorAll('.tag-option').forEach(tag =>{
    tag.addEventListener('click', function(){
        this.classList.toggle('active');
    });
});

// The Attach Photo button just triggers the hidden file input
document.getElementById('new-post-photo-btn').addEventListener('click', function(){
    document.getElementById('new-post-image-input').click();
});

// Shows a live preview of the chosen image before the post is submitted
document.getElementById('new-post-image-input').addEventListener('change', function(){
    const file = this.files[0];
    if(file){
        const reader = new FileReader();
        reader.onload = function(e){
            const preview = document.querySelector('.new-post-image-preview');
            preview.src = e.target.result;
            preview.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    }
});

