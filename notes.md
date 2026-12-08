# CS 260 Notes

This file represents what I have learned about web programming.

- [My startup](https://startup.kyungju.click)
- [My simon](https://simon.kyungju.click)
## StudyMatch

StudyMatch is a web application that helps students find other students
who are studying the same course.

Users can create study sessions for a specific class, see available study
sessions, and join sessions created by other students.

### Features

- Create an account
- Add courses you are taking
- Create a study session
- Find study sessions for your courses
- Join other students' study sessions
- Communicate with other students

## Helpful links

- [Course instruction](https://github.com/webprogramming260)
- [Canvas](https://byu.instructure.com)
- [MDN](https://developer.mozilla.org)

## AWS

Interesting things I have learned about AWS

## HTML

- `index.html` is usually the default page of a website.
- HTML elements are used to structure a webpage.
- `<header>` is used for content at the top of a page.
- `<main>` contains the main content.
- `<section>` groups related content.
- `<footer>` contains content at the bottom.
- `<div>` is used to group content.
- `<span>` is used for inline content.
- Block elements usually take their own line or area.
- Inline elements stay within the current line.
- `<a>` is used to create hyperlinks.
- `<img>` is used to display images.
- `<ul>` and `<li>` are used to create unordered lists.
- `<table>`, `<tr>`, `<th>`, and `<td>` are used to create tables.

## CSS

- CSS is used to style HTML elements.
- Padding is space inside an element, while margin is space outside.
- Flexbox is useful for responsive layouts.
- `justify-content` controls alignment along the main axis.
- `align-items` controls alignment across the other axis.
- `flex-wrap: wrap` lets elements move to another line when there is not enough space.
- Media queries such as `@media (max-width: 600px)` can change styling for smaller screens.
- Bootstrap is a CSS framework that provides prewritten styles and components.
- CSS selectors can target elements, classes, IDs, and states such as `:hover`.
- Browser DevTools can be used to inspect and temporarily change CSS.
- `overflow-x: auto` can prevent wide elements such as tables from overflowing on small screens.

## React

- React is a JavaScript library for building user interfaces using reusable components.
- JSX allows us to write HTML-like code inside JavaScript.
- `App.jsx` connects components, while `main.jsx` renders the application.
- React Router allows navigation between pages without reloading the website.
- Vite provides a development server (`npm run dev`) and creates production builds (`npm run build`).
- Bootstrap and CSS can be used to style React components.
- I converted StudyMatch and Simon from HTML/CSS into React applications and deployed them to AWS.

### Reactivity (Part 2)

- `useState` makes forms, filters, sessions, and chat update when the user interacts with the page.
- `useEffect` can save changes to `localStorage` and set up timers with cleanup.
- Component props pass data and callback functions between StudyMatch pages.
- `localStorage` keeps demo accounts, study sessions, and messages after a page refresh.
- In the Reactivity deliverable, `setInterval` simulated chat replies; real WebSocket chat was implemented later.
- I mocked login, account creation, session membership, group messages, and rotating study quotes without a server.

## Service (Node.js and Express)

- Express lets Node.js respond to HTTP requests through endpoints such as `/api/sessions`.
- `express.json()` reads JSON sent in requests, while `express.static()` serves the built frontend.
- The React frontend calls the backend using `fetch`, and Vite's proxy sends local `/api` calls to port 4000.
- `cookie-parser` reads a login token from an HTTP-only cookie; protected routes check the token.
- `bcryptjs` hashes passwords before storage and checks them at login without saving plaintext passwords.
- The Dashboard fetches a motivational quote from a third-party API.
- During the Service deliverable, data was held in memory; MongoDB now preserves accounts, sessions, and messages across restarts.
- The service has its own `package.json` and requires a different deployment script from the React-only deliverable.

## Database (MongoDB)

- MongoDB stores data permanently instead of using temporary server memory.
- The MongoDB Node.js driver connects the backend to Atlas.
- MongoClient connects to the database and ping checks the connection.
- Database credentials belong in an ignored configuration file.
- MongoDB Atlas stores data even after the backend restarts.
- MongoDB collections store users, sessions, and chat messages.
- Express uses the MongoDB driver to read and write data.
- BCrypt hashes passwords before storing them in the database.
- MongoDB Atlas requires the server's IP address to be allowed.

## WebSocket (real-time chat)

- HTTP requests such as `fetch('/api/...')` are useful for loading pages and existing chat history, but WebSocket keeps a connection open so the server can push new messages immediately.
- A WebSocket URL uses `ws://` during local development and `wss://` on the HTTPS production website.
- I used the `ws` package on the Node.js backend and a browser `WebSocket` in the React `Chat` component. Both communicate through `/ws/chat`.
- My Vite development proxy forwards `/api` HTTP requests and `/ws` WebSocket connections to the backend on port 4000 (`ws: true` enables the WebSocket proxy).
- The backend uses the existing login cookie to authenticate WebSocket connections, checks the browser origin, and confirms that a student belongs to a study session before allowing that student to subscribe or send messages.
- The client sends a JSON `subscribe` event for its selected session, then sends JSON `chat` events when the user submits a message.
- The backend saves the message to MongoDB **before** broadcasting it to connected members of that study session; chat from one group should not be broadcast to unrelated groups.
- React updates the visible chat when it receives a WebSocket `chat` event, without needing to reload. Existing history still loads from the database through HTTP.
- A React `useEffect` creates the socket and cleans it up when the session changes or the component unmounts. The client attempts reconnection if the connection closes, and the HTTP endpoint is a fallback.
- Automated tests check authentication, origin validation, membership and broadcast behavior. All 9 backend tests passed, and the frontend production build succeeded.
- I tested two different accounts in separate browser windows, first locally and then at [startup.kyungju.click](https://startup.kyungju.click). Messages appeared live and remained saved after refreshing both windows.
- I deployed [Simon WebSocket](https://simon.kyungju.click) and StudyMatch to AWS. When SSH timed out, I diagnosed an EC2 instance-status failure, rebooted the instance, confirmed that all three status checks passed, and then deployed successfully.

### Useful commands

```bash
# In the startup project root
npm --prefix service test
npm run build

# Local development: run in separate terminals
cd service && npm start
npm run dev

# Deploy to AWS from the project root
./deployService.sh -k ~/Downloads/kyungju-aws-key.pem -h kyungju.click -s startup
```
