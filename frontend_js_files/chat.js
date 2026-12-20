// PitWall chat widget that sends user messages to the /chat route (Gemini LLM, handled in backend/routes/chat.js)
// it also renders the conversation as a list of message bubbles

// opens and closes the chat widget
document.getElementById('chat-toggle').addEventListener('click', function(){
    document.getElementById('chat-box').classList.remove('hidden');
    this.classList.add('hidden');
});

document.getElementById('chat-close').addEventListener('click', function(){
    document.getElementById('chat-box').classList.add('hidden');
    document.getElementById('chat-toggle').classList.remove('hidden');
});

// User message is sent when the button is clicked or when Enter is pressed inside the chat input
document.getElementById('chat-send').addEventListener('click', sendMessage);

document.getElementById('chat-input').addEventListener('keypress', function(e){
    if(e.key === 'Enter') sendMessage();
});

// sendMessage() sends the typed message to the server and displays PitWall's reply
function sendMessage(){

    const input = document.getElementById('chat-input');
    const message = input.value.trim();
    if(!message) return; // empty submissions are ignored

    // user's own message is displayed immediately
    addMessage(message, 'user');
    input.value = '';

    // a temporary "thinking" bubble is shown while waiting for the reply
    addMessage('PitWall is thinking...', 'typing');

    // message is sent to the server (my student ID prefixed route) and waits for PitWall's reply in JSON
    fetch('/chat', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({message:message})
    })
    .then(response => response.json())
    .then(data => {
        // the "thinking" bubble is removed now that a real reply has arrived
        document.getElementById("typing-indicator").remove();

        if(data.success){
            addMessage(data.reply, 'bot');
        }else{
            addMessage('Sorry, something went wrong. Please try again.', 'bot');
        }
    })
    .catch(error => {
        document.getElementById('typing-indicator').remove();
        addMessage('Connection error. Please try again.', 'bot');
    });
}

// addMessage() creates and appends one chat bubble (user, bot, or the temporary typing indicator)
function addMessage(text, type){
    const messagesContainer = document.getElementById('chat-messages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message chat-message-${type}`;
    if(type === 'typing') messageDiv.id = 'typing-indicator'; // so it can be found and removed once the reply arrives

    // Gemini sometimes replies using **markdown bold**, so it is converted to real HTML bold before displaying
    // the text is escaped first so that only the <strong> tags added here are treated as HTML
    const formattedText = escapeHTML(text).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    messageDiv.innerHTML = formattedText;

    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight; // auto-scroll to the newest message
}

