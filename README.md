# StudyMatch

[My Notes](notes.md)

StudyMatch is a web application that helps students find other students who are taking the same course or want to study together.

> [!NOTE]
> This is a template for your startup application. You must modify this `README.md` file for each phase of your development. You only need to fill in the section for each deliverable when that deliverable is submitted in Canvas. Without completing the section for a deliverable, the TA will not know what to look for when grading your submission. Feel free to add additional information to each deliverable description, but make sure you at least have the list of rubric items and a description of what you did for each item.

> [!NOTE]
> If you are not familiar with Markdown then you should review the [documentation](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax) before continuing.

### Elevator pitch

Finding people to study with shouldn't be harder than studying itself. StudyMatch helps students connect with classmates that are studying the same subjects. Through StudyMatch, students can create sessions, find sessions for any courses they are struggling with, and communicate with their study groups to have accountability that helps them stay focused on their academic goals. Whether preparing for exams or going through difficult homework, StudyMatch will provide a service that makes finding a study buddy easier.

### Design

The following images show the main pages planned for StudyMatch.

#### Login Page

Users can log in to their StudyMatch account or create a new account.
![StudyMatch Login](login.png)

#### Dashboard

The dashboard shows available study sessions and lets users create or join sessions.
![StudyMatch Dashboard](dashboard.png)

#### Study Session

The study session shows the course information, members, and a chat box where members can communicate in real-time.
![StudyMatch Study Session](study-session.png)


### Key features

- Users can create an account and log in.
- Users can add the courses they are currently taking.
- Users can open study sessions for specific courses.
- Users can browse study sessions they are looking for.
- Users can join available study sessions.
- Users can communicate with other users of their study group.
- Users can view study sessions created by other students.

### Technologies

I am going to use the required technologies in the following ways.

- **HTML** - I will use HTML to build a structure of the website, such as the login page, study sessions, and chats.
- **CSS** - I will use CSS to make my web application look more stylish and easy to understand how to use 
- **React** - I will use React to build reusable components for login, course lists, study sessions, and study groups. React will also handle page routing and update UI when users interact with the application.
- **Service** - I will use a Node.js/Express backend service for handling users' accounts, logging in/out, creating/joining study sessions. Also I will call a third-party API to show motivational quotes.
- **DB/Login** - I will store user accounts, courses, study sessions, and study group information in a database. Users will be able to safely register and log in/out.
- **WebSocket** - I use WebSocket to send and receive real-time chat messages between members of a study group.

Third-party API: https://dummyjson.com/quotes/random

## 🚀 Specification Deliverable

> [!NOTE]
> Fill in this sections as the submission artifact for this deliverable. You can refer to this [example](https://github.com/webprogramming260/startup-example/blob/main/README.md) for inspiration.

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Git commit requirement)
- [x] Proper use of Markdown
- [x] A concise and compelling elevator pitch
- [x] Description of key features
- [x] Description of how you will use each technology including your 3rd party API and use of WebSocket
- [x] One or more rough sketches of your application. Images must be embedded in this file using Markdown image references.

## 🚀 AWS deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] **Rented EC2 server** - I created and configured an AWS EC2 server.
- [x] **Leased domain name** - I leased kyungju.click and configured it using AWS Route 53.
- [x] **Server accessible** from my domain: [https://startup.kyungju.click] - My startup server is accessible through my domain using HTTPS.

## 🚀 HTML deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **HTML pages** - I created four pages for StudyMatch: `index.html`, `dashboard.html`, `sessions.html`, and `chat.html`.
- [x] **Proper HTML element usage** - I used HTML elements including header, nav, main, footer, section, form, input, select, option, table, and button.
- [x] **Links** - I added navigation links between the Home, Dashboard, Sessions, and Chat pages.
- [x] **Text** - I added text describing StudyMatch, courses, study sessions, and study group chats.
- [x] **3rd party API placeholder** - I added a placeholder on the dashboard for motivational quotes that will eventually come from a third-party API.
- [x] **Images** - I added a StudyMatch image to the home page.
- [x] **Login placeholder** - I added email and password inputs, login and account creation buttons, and a username display placeholder.
- [x] **DB data placeholder** - I added example study session data that will eventually be stored and retrieved from the database.
- [x] **WebSocket placeholder** - I added a study group chat with example realtime messages and online users.

## 🚀 CSS deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **Visually appealing colors and layout. No overflowing elements.** - Styled all StudyMatch pages and fixed table overflow on smaller screens.
- [x] **Use of a CSS framework** - Used Bootstrap for buttons and UI styling.
- [x] **All visual elements styled using CSS** - Added shared styling for the login, dashboard, sessions, and chat pages.
- [x] **Responsive to window resizing using flexbox and/or grid display** - Used Flexbox and media queries to make the layout responsive.
- [x] **Use of a imported font** - Imported and used the Inter font from Google Fonts.
- [x] **Use of different types of selectors including element, class, ID, and pseudo selectors** - Used element, class, ID, and `:hover` selectors.

## 🚀 React part 1: Routing deliverable

For this deliverable I did the following.

- [x] I completed the prerequisites (Simon React deployed, GitHub link, Git commits).
- [x] **Bundled using Vite** - I converted StudyMatch into a React application using Vite, built it, and deployed it to AWS.
- [x] **Components** - I created Login, Dashboard, Sessions, and Chat React components while preserving my original CSS and Bootstrap styling.
- [x] **Router** - I implemented React Router to navigate between all four pages without full page reloads.

### Links
- [StudyMatch](https://startup.kyungju.click)
- [Simon React](https://simon.kyungju.click)
- [GitHub](https://github.com/moda0528/startup)

## 🚀 React part 2: Reactivity deliverable

For this deliverable I implemented interactive frontend behavior using React state, effects, and mocked services.

- [x] I completed the prerequisites for this deliverable (Simon React deployed, GitHub link, README and Git commits).
- [x] **All functionality implemented or mocked out** - Users can create demo accounts, log in and log out; add and remove courses; filter, create, join, leave, and delete study sessions; and send messages in their joined study-group chats. Created sessions and messages persist in the browser's `localStorage`. Dashboard motivational quotes rotate from a mock API response list. Incoming chat replies are simulated with a timer as a WebSocket placeholder.
- [x] **Hooks** - `useState` updates login forms, course filters, session creation, chat messages, quote rotation, and application data. `useEffect` saves browser data, dismisses status notifications, rotates quotes, and simulates chat replies; effects clean up their timers when components unmount. State and callback props connect the components.

### Reactivity notes

The application uses **demo-only authentication**: passwords are not saved or verified. User data, sessions, and chat messages exist only in the current browser, not in a shared backend. This functionality will be replaced during the Service, Database, and WebSocket deliverables.

- [Live StudyMatch](https://startup.kyungju.click)
- [GitHub repository](https://github.com/moda0528/startup)

## 🚀 Service deliverable

For this deliverable, I added a Node.js and Express backend to StudyMatch. I connected the React frontend to backend API endpoints and implemented user registration, login, logout, and password hashing with BCrypt.

I successfully deployed the application to AWS and tested the frontend and backend in production.

- [x] **Prerequisites** - Deployed Simon Service, included the GitHub repository link on the StudyMatch home page, and maintained Git commits throughout development.
- [x] **Node.js/Express HTTP service** - Added `service/index.js` and a separate `service/package.json`. The backend listens on port 4000 by default and accepts a command-line port argument.
- [x] **Static middleware for frontend** - Express serves the production Vite build using `express.static('public')` and returns `index.html` for React Router URLs.
- [x] **Calls to third-party endpoints** - The Dashboard uses browser `fetch` to request a real motivational quote from the DummyJSON `/quotes/random` API, with error handling and a New Quote button.
- [x] **Backend service endpoints** - Added JSON endpoints for authentication, courses, study sessions, membership, and group chat messages. The server also exposes `/api/health`.
- [x] **Frontend calls service endpoints** - React uses `fetch('/api/...')` to retrieve and change data through Express. `vite.config.js` proxies `/api` to `localhost:4000` during local development.
- [x] **Registration, login, logout, restricted endpoint** - Users can register and log in with a password; Express issues an HTTP-only authentication cookie, verifies it for protected endpoints, and invalidates it on logout. For example, `/api/auth/me`, `/api/courses`, and session-chat endpoints require login.
- [x] **BCrypt hashing** - The backend calls `bcrypt.hash(password, 10)` when creating an account and `bcrypt.compare` at login; plaintext passwords aren't saved as account records.

### Testing and limitations
- Backend automated tests passed.
- React production build completed successfully.
- Verified the live API health endpoint returns HTTP 200.
- Verified protected endpoints reject unauthenticated requests with HTTP 401.
- Tested registration, login, logout, study sessions, and chat on the deployed website.
- Verified Simon Service is deployed and its protected API responds correctly.

- Use `cd service && npm install && npm test` to run endpoint tests, and `npm run build` in the repository root to build React.
- For local development, run `node service/index.js` in one terminal and `npm run dev` in another.
- At the Service deliverable stage, the app stored accounts, sessions, and messages **in server memory**, as in the course's Simon Service example. MongoDB persistence was added in the DB deliverable.
- The live quote depends on the external API being reachable. At the Service deliverable stage, chat updates were fetched periodically. Real-time WebSocket delivery was added in the WebSocket deliverable.
- To deploy both applications and the backend, use the new `deployService.sh` instead of the previous React-only deployment script. Test all endpoints on the deployed site after deployment.

[StudyMatch](https://startup.kyungju.click) | [GitHub repository](https://github.com/moda0528/startup)

## 🚀 DB deliverable

For this deliverable, I connected StudyMatch to MongoDB Atlas to store user accounts and application data permanently.

- [x] **Prerequisites** - Deployed Simon DB, added my GitHub link, and committed my development progress.
- [x] **Stores data in MongoDB** - Study sessions, student memberships, courses, and chat messages are stored and retrieved using MongoDB.
- [x] **Stores credentials in MongoDB** - User accounts and BCrypt password hashes are stored in MongoDB. Users can register, log in, and access protected endpoints.

### Testing

- Successfully connected StudyMatch to MongoDB Atlas.
- Passed all 6 backend tests.
- Deployed StudyMatch DB to AWS.
- Verified that study sessions and chat messages remain available after restarting the production backend.
- Verified Simon DB stores user accounts in MongoDB.

## 🚀 WebSocket deliverable

For this deliverable, I added real-time study-group chat using WebSocket while keeping MongoDB Atlas as the permanent storage for messages. I deployed the finished application to AWS and tested live messaging between two separate user accounts.

- [x] **Prerequisites** - Deployed Simon WebSocket at [simon.kyungju.click](https://simon.kyungju.click), kept a link to my [GitHub repository](https://github.com/moda0528/startup) on the StudyMatch site, made meaningful Git commits throughout development, and updated my development notes.
- [x] **Backend listens for WebSocket connection** - Used the Node.js `ws` package to accept authenticated connections at `/ws/chat` through the existing Express HTTP server. The backend checks the login cookie, validates the browser origin, and verifies study-session membership before subscribing a client or accepting a chat message.
- [x] **Frontend makes WebSocket connection** - The React `Chat` component opens a `ws://` connection locally or `wss://` on HTTPS, subscribes to the selected study session, and cleans up the connection when the component changes or unmounts. Vite proxies `/ws` to the local backend during development.
- [x] **Data sent over WebSocket connection** - When connected, the chat form sends JSON messages to the server over WebSocket. The backend validates and stores each message in MongoDB, then broadcasts it to connected members of that study session. An existing HTTP endpoint remains available as a fallback when the live connection is unavailable.
- [x] **WebSocket data displayed** - React handles incoming chat events and displays new messages immediately without refreshing the page. The chat also loads prior messages from MongoDB and shows whether the live connection is active.
- [x] **Application is fully functional** - StudyMatch uses real registration/login, course and study-session APIs, MongoDB persistence, and study-group messaging rather than simulated chat replies. I deployed it to [startup.kyungju.click](https://startup.kyungju.click) and verified real-time two-way chat between two accounts in the same study session.

### WebSocket testing and deployment

- The React production build succeeded and all **9 backend tests passed**, including WebSocket authentication, same-origin checks, room membership, broadcasting, and persistence-adapter behavior.
- Tested chat locally in two browser windows with different accounts; messages appeared without reloading.
- Deployed Simon WebSocket and StudyMatch to AWS. The `simon` and `startup` services were both reported online by PM2 after deployment.
- Repeated the two-account chat test on the live StudyMatch site. Both accounts received messages, and chat history **remained saved after refreshing both windows**.
- Run `npm --prefix service test` to check the backend and `npm run build` to build the frontend.

[Live StudyMatch](https://startup.kyungju.click) | [Simon WebSocket](https://simon.kyungju.click) | [GitHub repository](https://github.com/moda0528/startup)
