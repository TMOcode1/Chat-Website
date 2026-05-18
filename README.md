# Real-Time Chat App

A production-ready real-time messaging web application with private room support, built with Node.js, Express, and Socket.IO.

## File structure

- `package.json` - project metadata and scripts
- `/server/server.js` - Express + Socket.IO backend
- `/client/index.html` - frontend markup
- `/client/style.css` - responsive UI styles
- `/client/app.js` - chat client logic

## Run locally

1. Open a terminal in the project folder.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the server:

   ```bash
   npm start
   ```

4. Open the app in your browser:

   ```text
   http://localhost:3000
   ```

## Deployment

### Deploy backend to Render

1. Create a Git repository for this project and push the code to GitHub.
2. Create a free account at https://render.com.
3. Create a new **Web Service**.
4. Connect your GitHub repository.
5. Set the root folder to the project root.
6. Use these settings:
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment: `Node 18+` or default
7. Deploy the service.
8. Copy the generated HTTPS URL, e.g. `https://your-chat-app.onrender.com`.

### Update frontend to use deployed backend URL

Open `client/app.js` and replace:

```js
const BACKEND_URL = 'https://YOUR_DEPLOYED_BACKEND_URL';
```

with your deployed URL, for example:

```js
const BACKEND_URL = 'https://your-chat-app.onrender.com';
```

If the app is served from the same backend host, it will work automatically with `io()` on page load.

### Access from phone

1. Open the deployed URL in any mobile browser, including iPhone Safari.
2. Share the same room code with another user.
3. Enter a username and join the room.

## How it works

- The backend uses Express to serve static frontend files and Socket.IO for real-time communication.
- Users join private rooms by entering a username and room code.
- Messages are broadcast instantly to everyone in the same room.
- Chat history is stored in memory per room and sent to new users when they join.
- The `Clear Chat` button removes messages for everyone in the room.
- Connection status and typing indicators keep the interface responsive.

## Notes

- Messages are stored temporarily in memory and are not persisted permanently.
- No email or password is required.
- The app is responsive and works on desktop and mobile browsers.
