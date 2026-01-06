import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';



const app = express();
const server = createServer(app);
const io = new Server(server);
const allusers = {};

// /your/system/path
const __dirname = dirname(fileURLToPath(import.meta.url));


// exposing public directory to outside world
app.use(express.static("public"));

// handle incoming http request
app.get("/", (req, res) => {
    console.log("GET Request /");
    res.sendFile(join(__dirname + "/app/index.html"));
});

// handle socket connections
io.on("connection", (socket) => {
    console.log(`Someone connected to socket server and socket id is ${socket.id}`);
    
    socket.on("join-user", username => {
        console.log(`${username} joined socket connection`);
        allusers[username] = { username, id: socket.id };
        // inform everyone that someone joined
        io.emit("joined", allusers);
    });

    socket.on("disconnect", () => {
        // Remove user from allusers when they disconnect
        for(const user in allusers) {
            if(allusers[user].id === socket.id) {
                delete allusers[user];
                io.emit("user-left", allusers);
                break;
            }
        }
    });

    socket.on("offer", ({from, to, offer}) => {
        console.log({from , to, offer });
        if(allusers[to]) {
            io.to(allusers[to].id).emit("offer", {from, to, offer});
        }
    });

    socket.on("answer", ({from, to, answer}) => {
        if(allusers[from]) {
            io.to(allusers[from].id).emit("answer", {from, to, answer});
        }
    });

    socket.on("end-call", ({from, to}) => {
        if(allusers[to]) {
            io.to(allusers[to].id).emit("end-call", {from, to});
        }
    });

    socket.on("call-ended", caller => {
        const [from, to] = caller;
        if(allusers[from]) {
            io.to(allusers[from].id).emit("call-ended", caller);
        }
        if(allusers[to]) {
            io.to(allusers[to].id).emit("call-ended", caller);
        }
    });

    socket.on("icecandidate", ({candidate, to}) => {
        console.log({ candidate, to });
        if(allusers[to]) {
            io.to(allusers[to].id).emit("icecandidate", {candidate});
        }
    });

    // Chat functionality
    socket.on("chat-message", ({username, message, timestamp}) => {
        console.log(`Chat message from ${username}: ${message}`);
        // Broadcast message to all users
        io.emit("chat-message", {username, message, timestamp});
    });

    socket.on("typing", ({username, isTyping}) => {
        // Broadcast typing status to all other users
        socket.broadcast.emit("typing", {username, isTyping});
    });
})

server.listen(9000, () => {
    console.log(`Server listening on port 9000`);
});