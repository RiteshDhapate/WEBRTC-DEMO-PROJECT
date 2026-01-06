const createUserBtn = document.getElementById("create-user");
const username = document.getElementById("username");
const localVideo = document.getElementById("localVideo");
const remoteVideo = document.getElementById("remoteVideo");
const endCallBtn = document.getElementById("end-call-btn");
const muteBtn = document.getElementById("mute-btn");
const videoToggleBtn = document.getElementById("video-toggle-btn");
const remotePlaceholder = document.getElementById("remotePlaceholder");
const remoteLabel = document.getElementById("remoteLabel");
const socket = io();
let localStream;
let caller = [];
let isMuted = false;
let isVideoEnabled = true;
let currentUsername = "";
let recordingStartTime = null;
let recordingInterval = null;
let availableCameras = [];
let currentCameraIndex = 0;
let currentCamera = 'user'; // 'user' for front camera, 'environment' for back camera

// Chat elements
const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const messagesContainer = document.getElementById("messagesContainer");
const typingIndicator = document.getElementById("typingIndicator");
const typingUser = document.getElementById("typingUser");
const messageCount = document.getElementById("messageCount");
const participantsList = document.getElementById("participantsList");
const participantsVideos = document.getElementById("participantsVideos");
const participantsTab = document.getElementById("participantsTab");
const messagesTab = document.getElementById("messagesTab");
const chatTabs = document.querySelectorAll(".chat-tab");
const participantCount = document.getElementById("participantCount");
const meetingTitle = document.getElementById("meetingTitle");
const bottomBar = document.getElementById("bottomBar");
const speakerText = document.getElementById("speakerText");
const audioIndicator = document.getElementById("audioIndicator");
const chatPanel = document.getElementById("chatPanel");
const chatToggleMobile = document.getElementById("chatToggleMobile");
const chatToggleBadge = document.getElementById("chatToggleBadge");
const switchCameraBtn = document.getElementById("switch-camera-btn");

// Single Method for peer connection
const PeerConnection = (function(){
    let peerConnection;

    const createPeerConnection = () => {
        const config = {
            iceServers: [
                {
                    urls: 'stun:stun.l.google.com:19302'
                }
            ]
        };
        peerConnection = new RTCPeerConnection(config);

        // add local stream to peer connection
        if(localStream) {
            localStream.getTracks().forEach(track => {
                peerConnection.addTrack(track, localStream);
            });
        }
        
        // listen to remote stream and add to peer connection
        peerConnection.ontrack = function(event) {
            remoteVideo.srcObject = event.streams[0];
            remoteVideo.classList.add("active");
            if(remotePlaceholder) {
                remotePlaceholder.style.display = "none";
            }
            const remoteUser = caller[0] === currentUsername ? caller[1] : caller[0];
            updateBottomBar(remoteUser);
            if(audioIndicator) {
                audioIndicator.style.display = "flex";
            }
        }
        
        // listen for ice candidate
        peerConnection.onicecandidate = function(event) {
            if(event.candidate && caller.length === 2) {
                const targetUser = caller[0] === currentUsername ? caller[1] : caller[0];
                socket.emit("icecandidate", { candidate: event.candidate, to: targetUser });
            }
        }

        return peerConnection;
    }

    return {
        getInstance: () => {
            if(!peerConnection){
                peerConnection = createPeerConnection();
            }
            return peerConnection;
        },
        reset: () => {
            if(peerConnection) {
                peerConnection.close();
                peerConnection = null;
            }
        }
    }
})();

// Handle browser events
createUserBtn.addEventListener("click", (e) => {
    if(username.value.trim() !== "") {
        const usernameContainer = document.querySelector(".username-input-wrapper");
        currentUsername = username.value.trim();
        socket.emit("join-user", currentUsername);
        if(usernameContainer) {
            usernameContainer.style.display = 'none';
        }
        startRecordingTimer();
    }
});

username.addEventListener("keypress", (e) => {
    if(e.key === "Enter") {
        createUserBtn.click();
    }
});

endCallBtn.addEventListener("click", (e) => {
    socket.emit("call-ended", caller);
});

// Mute/Unmute functionality
if(muteBtn) {
    muteBtn.addEventListener("click", () => {
        if(localStream) {
            const audioTracks = localStream.getAudioTracks();
            if(audioTracks.length > 0) {
                isMuted = !isMuted;
                audioTracks[0].enabled = !isMuted;
                muteBtn.classList.toggle("muted", isMuted);
                const icon = muteBtn.querySelector("i");
                if(icon) {
                    icon.classList.toggle("fa-microphone", !isMuted);
                    icon.classList.toggle("fa-microphone-slash", isMuted);
                }
            }
        }
    });
}

// Video Toggle functionality
if(videoToggleBtn) {
    videoToggleBtn.addEventListener("click", () => {
        if(localStream) {
            const videoTracks = localStream.getVideoTracks();
            if(videoTracks.length > 0) {
                isVideoEnabled = !isVideoEnabled;
                videoTracks[0].enabled = isVideoEnabled;
                videoToggleBtn.classList.toggle("active", isVideoEnabled);
                const icon = videoToggleBtn.querySelector("i");
                if(icon) {
                    icon.classList.toggle("fa-video", isVideoEnabled);
                    icon.classList.toggle("fa-video-slash", !isVideoEnabled);
                }
            }
        }
    });
}

// Switch Camera functionality
if(switchCameraBtn) {
    switchCameraBtn.addEventListener("click", async () => {
        await switchCamera();
    });
}

// Function to get available cameras
async function getAvailableCameras() {
    try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        return devices.filter(device => device.kind === 'videoinput');
    } catch(error) {
        console.error("Error getting cameras:", error);
        return [];
    }
}

// Function to switch camera
async function switchCamera() {
    if(!localStream) return;
    
    try {
        // Get available cameras
        availableCameras = await getAvailableCameras();
        
        if(availableCameras.length < 2) {
            alert("Only one camera is available on this device.");
            return;
        }
        
        // Stop current video track
        const videoTrack = localStream.getVideoTracks()[0];
        if(videoTrack) {
            videoTrack.stop();
            localStream.removeTrack(videoTrack);
        }
        
        // Switch to next camera
        currentCameraIndex = (currentCameraIndex + 1) % availableCameras.length;
        const selectedCamera = availableCameras[currentCameraIndex];
        
        // Get new video stream with selected camera
        const newStream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
                deviceId: { exact: selectedCamera.deviceId }
            }
        });
        
        // Get new video track
        const newVideoTrack = newStream.getVideoTracks()[0];
        
        // Add new video track to local stream
        localStream.addTrack(newVideoTrack);
        
        // Update local video element
        if(localVideo) {
            localVideo.srcObject = localStream;
        }
        
        // Update peer connection if in a call
        const pc = PeerConnection.getInstance();
        if(pc && pc.getSenders) {
            const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
            if(sender && newVideoTrack) {
                await sender.replaceTrack(newVideoTrack);
            }
        }
        
        // Stop the audio track from new stream (we already have audio)
        newStream.getAudioTracks().forEach(track => track.stop());
        
        // Animate button
        if(switchCameraBtn) {
            switchCameraBtn.style.transition = 'transform 0.5s ease';
            switchCameraBtn.style.transform = 'rotate(360deg)';
            setTimeout(() => {
                switchCameraBtn.style.transform = 'rotate(0deg)';
            }, 500);
        }
        
        console.log("Camera switched to:", selectedCamera.label || `Camera ${currentCameraIndex + 1}`);
    } catch(error) {
        console.error("Error switching camera:", error);
        alert("Failed to switch camera. Please check your camera permissions.");
    }
}

// Chat functionality
sendBtn.addEventListener("click", sendMessage);
messageInput.addEventListener("keypress", (e) => {
    if(e.key === "Enter") {
        sendMessage();
    }
});

messageInput.addEventListener("input", () => {
    socket.emit("typing", { username: currentUsername, isTyping: true });
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => {
        socket.emit("typing", { username: currentUsername, isTyping: false });
    }, 1000);
});

let typingTimeout;

function sendMessage() {
    const message = messageInput.value.trim();
    if(message && currentUsername) {
        socket.emit("chat-message", {
            username: currentUsername,
            message: message,
            timestamp: new Date()
        });
        messageInput.value = "";
        socket.emit("typing", { username: currentUsername, isTyping: false });
    }
}

// Chat tab switching
chatTabs.forEach(tab => {
    tab.addEventListener("click", () => {
        const tabName = tab.dataset.tab;
        chatTabs.forEach(t => t.classList.remove("active"));
        tab.classList.add("active");
        
        if(tabName === "messages") {
            messagesTab.classList.remove("d-none");
            participantsTab.classList.add("d-none");
        } else {
            messagesTab.classList.add("d-none");
            participantsTab.classList.remove("d-none");
        }
    });
});

// Mobile chat toggle
if(chatToggleMobile) {
    chatToggleMobile.addEventListener("click", (e) => {
        e.stopPropagation();
        if(chatPanel) {
            const isActive = chatPanel.classList.contains("active");
            chatPanel.classList.toggle("active");
            chatToggleMobile.classList.toggle("active", !isActive);
            
            // Create overlay if it doesn't exist
            let overlay = document.getElementById("chatOverlay");
            if(!overlay) {
                overlay = document.createElement("div");
                overlay.id = "chatOverlay";
                overlay.className = "chat-overlay";
                document.body.appendChild(overlay);
            }
            
            if(!isActive) {
                overlay.classList.add("active");
                overlay.addEventListener("click", closeChat);
            } else {
                overlay.classList.remove("active");
                overlay.removeEventListener("click", closeChat);
            }
        }
    });
}

// Close chat function
function closeChat() {
    if(chatPanel) {
        chatPanel.classList.remove("active");
    }
    if(chatToggleMobile) {
        chatToggleMobile.classList.remove("active");
    }
    const overlay = document.getElementById("chatOverlay");
    if(overlay) {
        overlay.classList.remove("active");
    }
}

// Close chat panel when clicking outside on mobile
if(chatPanel) {
    document.addEventListener("click", (e) => {
        if(window.innerWidth <= 480) {
            if(chatPanel.classList.contains("active") && 
               !chatPanel.contains(e.target) && 
               !chatToggleMobile.contains(e.target)) {
                closeChat();
            }
        }
    });
}

// Handle window resize
window.addEventListener("resize", () => {
    if(window.innerWidth > 480 && chatPanel) {
        chatPanel.classList.remove("active");
        if(chatToggleMobile) {
            chatToggleMobile.classList.remove("active");
        }
        const overlay = document.getElementById("chatOverlay");
        if(overlay) {
            overlay.classList.remove("active");
        }
    }
});

// Recording timer
function startRecordingTimer() {
    recordingStartTime = Date.now();
    if(recordingInterval) clearInterval(recordingInterval);
    recordingInterval = setInterval(() => {
        const elapsed = Date.now() - recordingStartTime;
        const hours = Math.floor(elapsed / 3600000);
        const minutes = Math.floor((elapsed % 3600000) / 60000);
        const seconds = Math.floor((elapsed % 60000) / 1000);
        const timeString = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        const recordingTimeEl = document.getElementById("recordingTime");
        if(recordingTimeEl) {
            recordingTimeEl.textContent = `REC ${timeString}`;
        }
    }, 1000);
}

function updateBottomBar(speakerName) {
    if(bottomBar && speakerName) {
        bottomBar.classList.remove("d-none");
        if(speakerText) {
            speakerText.textContent = `Now ${speakerName} is speaking...`;
        }
    }
}

// Handle socket events
socket.on("joined", (allusers) => {
    console.log({ allusers });
    updateParticipantsList(allusers);
    updateParticipantCount(Object.keys(allusers).length);
});

socket.on("user-left", (allusers) => {
    updateParticipantsList(allusers);
    updateParticipantCount(Object.keys(allusers).length);
});

socket.on("offer", async ({from, to, offer}) => {
    const pc = PeerConnection.getInstance();
    await pc.setRemoteDescription(offer);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    socket.emit("answer", {from, to, answer: pc.localDescription});
    caller = [from, to];
    if(remoteLabel) {
        remoteLabel.textContent = from;
    }
    updateBottomBar(from);
    if(audioIndicator) {
        audioIndicator.style.display = "flex";
    }
    endCallBtn.classList.remove("d-none");
    startRecordingTimer();
});

socket.on("answer", async ({from, to, answer}) => {
    const pc = PeerConnection.getInstance();
    await pc.setRemoteDescription(answer);
    endCallBtn.classList.remove("d-none");
    socket.emit("end-call", {from, to});
    caller = [from, to];
    if(remoteLabel) {
        remoteLabel.textContent = to;
    }
    updateBottomBar(to);
    if(audioIndicator) {
        audioIndicator.style.display = "flex";
    }
    startRecordingTimer();
});

socket.on("icecandidate", async ({candidate}) => {
    const pc = PeerConnection.getInstance();
    if(candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
    }
});

socket.on("end-call", ({from, to}) => {
    endCallBtn.classList.remove("d-none");
});

socket.on("call-ended", (caller) => {
    endCall();
});

// Chat socket events
socket.on("chat-message", ({username, message, timestamp}) => {
    addMessageToChat(username, message, timestamp);
    updateMessageCount();
});

socket.on("typing", ({username, isTyping}) => {
    if(username !== currentUsername) {
        if(isTyping) {
            typingIndicator.classList.remove("d-none");
            typingUser.textContent = username;
        } else {
            typingIndicator.classList.add("d-none");
        }
    }
});

function addMessageToChat(username, message, timestamp) {
    const messageItem = document.createElement("div");
    messageItem.classList.add("message-item");
    
    // Avatar
    const avatar = document.createElement("div");
    avatar.classList.add("message-avatar");
    const avatarColors = ['pink', 'blue', 'yellow', 'green'];
    const colorIndex = username.charCodeAt(0) % avatarColors.length;
    avatar.classList.add(avatarColors[colorIndex]);
    avatar.textContent = username.charAt(0).toUpperCase();
    messageItem.appendChild(avatar);
    
    // Content wrapper
    const contentWrapper = document.createElement("div");
    contentWrapper.classList.add("message-content-wrapper");
    
    const messageHeader = document.createElement("div");
    messageHeader.classList.add("message-header");
    
    const sender = document.createElement("span");
    sender.classList.add("message-sender");
    if(username === currentUsername) {
        sender.classList.add("you");
        sender.textContent = "You";
    } else {
        sender.textContent = username;
    }
    
    const time = document.createElement("span");
    time.classList.add("message-time");
    const date = new Date(timestamp);
    const timeString = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    time.textContent = timeString;
    
    messageHeader.appendChild(sender);
    messageHeader.appendChild(time);
    
    const messageContent = document.createElement("div");
    messageContent.classList.add("message-content");
    messageContent.textContent = message;
    
    if(username === currentUsername) {
        const sentIcon = document.createElement("span");
        sentIcon.classList.add("message-sent");
        sentIcon.innerHTML = "✓";
        messageContent.appendChild(sentIcon);
    }
    
    contentWrapper.appendChild(messageHeader);
    contentWrapper.appendChild(messageContent);
    messageItem.appendChild(contentWrapper);
    
    messagesContainer.appendChild(messageItem);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function updateMessageCount() {
    const count = messagesContainer.children.length;
    if(messageCount) {
        messageCount.textContent = count;
        messageCount.style.display = count > 0 ? 'inline-flex' : 'none';
    }
    if(chatToggleBadge) {
        chatToggleBadge.textContent = count;
        chatToggleBadge.style.display = count > 0 ? 'flex' : 'none';
    }
}

function updateParticipantsList(allusers) {
    participantsList.innerHTML = "";
    
    for(const user in allusers) {
        const participantItem = document.createElement("div");
        participantItem.classList.add("participant-item");
        
        const avatar = document.createElement("div");
        avatar.classList.add("participant-avatar");
        avatar.textContent = user.charAt(0).toUpperCase();
        
        const name = document.createElement("div");
        name.classList.add("participant-name");
        name.textContent = user + (user === currentUsername ? " (You)" : "");
        
        const status = document.createElement("div");
        status.classList.add("participant-status");
        status.textContent = user === currentUsername ? "You" : "Online";
        
        participantItem.appendChild(avatar);
        participantItem.appendChild(name);
        participantItem.appendChild(status);
        
        // Add call button for other users
        if(user !== currentUsername) {
            const callButton = document.createElement("button");
            callButton.classList.add("chat-input-btn");
            callButton.innerHTML = '<i class="fas fa-phone"></i>';
            callButton.title = `Call ${user}`;
            callButton.addEventListener("click", () => {
                startCall(user);
            });
            participantItem.appendChild(callButton);
        }
        
        participantsList.appendChild(participantItem);
    }
}

function updateParticipantCount(count) {
    if(participantCount) {
        participantCount.textContent = count;
    }
}

// Start call method
const startCall = async (user) => {
    console.log({ user });
    // Reset any existing connection
    PeerConnection.reset();
    // Create new peer connection
    const pc = PeerConnection.getInstance();
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    socket.emit("offer", {from: currentUsername, to: user, offer: pc.localDescription});
    caller = [currentUsername, user];
    if(remoteLabel) {
        remoteLabel.textContent = user;
    }
    updateBottomBar(user);
    if(audioIndicator) {
        audioIndicator.style.display = "flex";
    }
    endCallBtn.classList.remove("d-none");
    startRecordingTimer();
}

const endCall = () => {
    const pc = PeerConnection.getInstance();
    if(pc) {
        pc.close();
        PeerConnection.reset();
        endCallBtn.classList.add("d-none");
        remoteVideo.srcObject = null;
        remoteVideo.classList.remove("active");
        if(remotePlaceholder) {
            remotePlaceholder.style.display = "flex";
        }
        if(remoteLabel) {
            remoteLabel.textContent = "";
        }
        if(bottomBar) {
            bottomBar.classList.add("d-none");
        }
        if(audioIndicator) {
            audioIndicator.style.display = "none";
        }
        if(recordingInterval) {
            clearInterval(recordingInterval);
            recordingInterval = null;
        }
        caller = [];
    }
}

// Initialize app
const startMyVideo = async () => {
    try {
        // Use front camera by default (facingMode: 'user')
        const stream = await navigator.mediaDevices.getUserMedia({ 
            audio: true, 
            video: {
                facingMode: 'user',
                width: { ideal: 1280 },
                height: { ideal: 720 }
            }
        });
        
        console.log({ stream });
        localStream = stream;
        
        // After getting media, enumerate devices to get camera list
        // This requires permissions first
        availableCameras = await getAvailableCameras();
        
        // Store current camera info
        const videoTrack = stream.getVideoTracks()[0];
        if(videoTrack && availableCameras.length > 0) {
            const settings = videoTrack.getSettings();
            const camera = availableCameras.find(cam => cam.deviceId === settings.deviceId);
            if(camera) {
                currentCameraIndex = availableCameras.indexOf(camera);
            } else if(availableCameras.length > 0) {
                // If exact match not found, use first camera
                currentCameraIndex = 0;
            }
        }
        
        if(localVideo) {
            localVideo.srcObject = stream;
        }
        
        // Show/hide switch camera button based on available cameras
        if(switchCameraBtn) {
            if(availableCameras.length >= 2) {
                switchCameraBtn.style.display = 'flex';
            } else {
                switchCameraBtn.style.display = 'none';
            }
        }
        
        if(muteBtn) {
            muteBtn.classList.remove("muted");
            const icon = muteBtn.querySelector("i");
            if(icon) {
                icon.classList.remove("fa-microphone-slash");
                icon.classList.add("fa-microphone");
            }
        }
        if(videoToggleBtn) {
            videoToggleBtn.classList.add("active");
        }
    } catch(error) {
        console.error("Error accessing media devices:", error);
        alert("Unable to access camera/microphone. Please check your permissions.");
    }
}

// Expose startCall globally for contact list
window.startCall = startCall;

// Wait for DOM to be ready
if(document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startMyVideo);
} else {
    startMyVideo();
}
