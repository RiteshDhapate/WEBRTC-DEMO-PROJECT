# 🎥 WebRTC Video Calling App

A modern, real-time video conferencing application built with WebRTC, Socket.IO, and Node.js. Features a beautiful glassmorphic UI with smooth animations, real-time chat, and full mobile responsiveness.

![WebRTC Architecture](./WebRTC.jpg)

## ✨ Features

### 🎬 Video Calling
- **Peer-to-Peer Video Calls**: Direct WebRTC connections for low-latency communication
- **Real-time Audio/Video**: High-quality media streaming with automatic codec negotiation
- **Camera Switching**: Switch between front and back cameras on mobile devices
- **Video Controls**: Toggle video on/off, mute/unmute audio
- **Screen Sharing**: Share your screen during calls (UI ready)
- **Multiple Participants**: Support for multiple users in the call

### 💬 Real-time Chat
- **Instant Messaging**: Send and receive messages in real-time
- **Typing Indicators**: See when someone is typing
- **Message History**: Scrollable chat with timestamps
- **Poll System**: Interactive polls with visual progress bars
- **Message Badges**: Notification badges for unread messages

### 🎨 Modern UI/UX
- **Glassmorphic Design**: Beautiful frosted glass effects with backdrop blur
- **Smooth Animations**: Fluid transitions and micro-interactions
- **Dark Theme**: Eye-friendly dark color scheme
- **Responsive Design**: Fully optimized for desktop, tablet, and mobile
- **Mobile-First**: Touch-optimized controls and gestures

### 📱 Mobile Features
- **Camera Switching**: Toggle between front/back cameras
- **Slide-up Chat Panel**: Easy-to-access chat on mobile
- **Touch Optimized**: Large touch targets and swipe gestures
- **Adaptive Layout**: Layout adjusts based on screen size
- **Offline Support**: Graceful handling of connection issues

### 🔒 Security & Performance
- **STUN Server**: NAT traversal for peer connections
- **Secure Signaling**: Socket.IO for secure signaling
- **Error Handling**: Comprehensive error handling and recovery
- **Optimized Streaming**: Efficient media stream management

## 🚀 Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Modern web browser with WebRTC support (Chrome, Firefox, Safari, Edge)
- Camera and microphone access

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/RiteshDhapate/WEBRTC-DEMO-PROJECT.git
   cd webrtc-video-calling-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the server**
   ```bash
   npm start
   ```
   
   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

4. **Open in browser**
   ```
   http://localhost:9000
   ```

## 📖 Usage

### Starting a Call

1. **Enter Username**: Enter your username and click "Join"
2. **View Participants**: See all online users in the Participants tab
3. **Start Call**: Click the phone icon next to a user to start a video call
4. **Accept Call**: Incoming calls are automatically accepted

### During a Call

- **Mute/Unmute**: Click the microphone button to toggle audio
- **Video Toggle**: Click the video button to turn camera on/off
- **Switch Camera**: Click the rotate icon to switch between cameras (mobile)
- **End Call**: Click the red phone button to end the call
- **Chat**: Use the chat panel to send messages during the call

### Mobile Usage

- **Open Chat**: Tap the chat button in the bottom-right corner
- **Switch Camera**: Tap the camera switch button in call controls
- **Close Chat**: Tap outside the chat panel or the button again

## 🏗️ Architecture

### Technology Stack

- **Frontend**:
  - HTML5, CSS3 (Glassmorphism, Animations)
  - Vanilla JavaScript (ES6+)
  - WebRTC API
  - Socket.IO Client

- **Backend**:
  - Node.js
  - Express.js
  - Socket.IO

- **Signaling**:
  - Socket.IO for WebSocket signaling
  - STUN server for NAT traversal

### Project Structure

```
webrtc-video-calling-app/
├── app/
│   └── index.html          # Main HTML file
├── public/
│   ├── css/
│   │   └── style.css       # Styles with glassmorphism
│   ├── js/
│   │   ├── main.js         # Main application logic
│   │   └── socket.io.js     # Socket.IO client
│   └── images/             # Image assets
├── server.js               # Express & Socket.IO server
├── package.json            # Dependencies
└── README.md               # Documentation
```

### WebRTC Flow

```
1. User A initiates call → Creates offer
2. Offer sent via Socket.IO to User B
3. User B receives offer → Creates answer
4. Answer sent back to User A
5. ICE candidates exchanged
6. Peer connection established
7. Media streams flow directly between peers
```

![WebRTC Connection Flow](./WebRTC.jpg)

## 🎯 Key Features Explained

### Media Stream Negotiation

WebRTC involves negotiating media streams between peers. The `addTrack()` method is used to add audio and video tracks from the local stream to the peer connection. These tracks are then negotiated between peers during the offer/answer exchange to establish a common media format for communication.

### Signaling Server

The Socket.IO server handles:
- User registration and presence
- Call initiation (offer/answer exchange)
- ICE candidate exchange
- Chat messaging
- Typing indicators
- Call termination

### Peer Connection Management

- **Singleton Pattern**: Single peer connection instance per call
- **Track Management**: Automatic track addition/removal
- **ICE Handling**: Automatic ICE candidate collection and exchange
- **Connection Reset**: Proper cleanup on call end

## 📱 Mobile Responsiveness

The app is fully responsive with breakpoints for:
- **Desktop** (1200px+): Full layout with sidebar and chat panel
- **Tablet** (768px - 1200px): Adjusted spacing and sizes
- **Mobile Landscape** (480px - 768px): Optimized horizontal layout
- **Mobile Portrait** (< 480px): Stacked layout with slide-up chat

## 🎨 UI Components

### Navigation Sidebar
- Video (active)
- Calendar
- Statistics
- Notifications
- Home

### Main Video Area
- Large remote video display
- Circular participant videos
- Local video preview
- Call controls bar
- Volume slider

### Chat Panel
- Messages tab with chat history
- Participants tab with user list
- Poll section
- Typing indicators
- Message input

## 🔧 Configuration

### STUN Server

The app uses Google's public STUN server. For production, consider:
- Using your own STUN/TURN server
- Adding TURN server for better NAT traversal
- Configuring credentials for TURN server

### Port Configuration

Default port is `9000`. Change in `server.js`:
```javascript
server.listen(9000, () => {
    console.log(`Server listening on port 9000`);
});
```

## 🐛 Troubleshooting

### Camera/Microphone Not Working
- Check browser permissions
- Ensure HTTPS (required for WebRTC in production)
- Check device camera/microphone availability

### Connection Issues
- Check firewall settings
- Verify STUN server accessibility
- Check network connectivity

### Mobile Issues
- Ensure camera permissions granted
- Use HTTPS for production
- Test on actual device (not just emulator)

## 🚀 Deployment

### Production Considerations

1. **HTTPS Required**: WebRTC requires HTTPS in production
2. **TURN Server**: Add TURN server for better connectivity
3. **Environment Variables**: Use env variables for configuration
4. **Error Logging**: Implement proper error logging
5. **Rate Limiting**: Add rate limiting for Socket.IO

### Example Deployment

```bash
# Build for production
npm install --production

# Start with PM2
pm2 start server.js --name webrtc-app

# Or with Docker
docker build -t webrtc-app .
docker run -p 9000:9000 webrtc-app
```

## 📝 API Reference

### Socket.IO Events

#### Client → Server

- `join-user`: Join with username
- `offer`: Send WebRTC offer
- `answer`: Send WebRTC answer
- `icecandidate`: Send ICE candidate
- `call-ended`: End the call
- `chat-message`: Send chat message
- `typing`: Send typing indicator

#### Server → Client

- `joined`: User joined notification
- `user-left`: User left notification
- `offer`: Receive WebRTC offer
- `answer`: Receive WebRTC answer
- `icecandidate`: Receive ICE candidate
- `end-call`: Call ended notification
- `call-ended`: Call termination
- `chat-message`: Receive chat message
- `typing`: Receive typing indicator

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the ISC License.

## 👨‍💻 Author

**Ritesh Dhapate**
- GitHub: [@riteshdhapate966](https://github.com/riteshdhapate966)

## 🙏 Acknowledgments

- WebRTC for peer-to-peer communication
- Socket.IO for real-time signaling
- Font Awesome for icons
- Inter font family for typography

## 📸 Screenshots

### Desktop View
![Desktop Interface](./WebRTC.jpg)

### Mobile View
The app features a fully responsive design that adapts to mobile devices with:
- Slide-up chat panel
- Touch-optimized controls
- Camera switching
- Adaptive layouts

## 🔮 Future Enhancements

- [ ] Screen sharing implementation
- [ ] Recording functionality
- [ ] File sharing in chat
- [ ] Group video calls (multiple peers)
- [ ] Video filters and effects
- [ ] Background blur
- [ ] TURN server integration
- [ ] User authentication
- [ ] Call history
- [ ] Push notifications

## 📞 Support

For issues and questions:
- Open an issue on GitHub
- Check existing issues for solutions
- Review the documentation

---

**Built with ❤️ using WebRTC**

