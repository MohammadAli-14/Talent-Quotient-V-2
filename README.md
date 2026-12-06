# Talent Quotient - The Full Stack Coding Interview Platform

<div align="center">

**A collaborative coding platform with real-time video calls, pair programming, and multi-language code execution**

[![Live Demo](https://img.shields.io/badge/🚀_Live_Demo-Available-green?style=for-the-badge)](https://talent-quotient-frontend.vercel.app/)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18+-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://reactjs.org/)

</div>

## 🎯 Overview

Talent Quotient is a complete full-stack platform for conducting realistic, collaborative technical interviews. It provides interviewers and candidates with a seamless environment that combines real-time code collaboration, video conferencing, a curated problem database, and live code execution.

The platform is designed to reflect real-world pair programming scenarios, allowing interviewers to observe not just the final code, but the candidate's thought process, problem-solving approach, and ability to communicate while coding.

### 🔧 Developer Experience
- **Monorepo Structure** - Unified development setup
- **Modern Stack** - React 19, Vite, Tailwind CSS v4, Express 5, MongoDB, Clerk, Stream
- **Responsive Design** - Works on desktop and tablet
- **Real-time Video & Chat** - Stream Video SDK & Stream Chat synchronization

### **Core Platform Capabilities**
- **Interactive Code Editor**: Monaco Editor with syntax highlighting for 5+ languages (JavaScript, Python, Java, C++, etc.)
- **Real-time Video Calls**: Integrated WebRTC video conferencing with screen sharing
- **Live Code Execution**: Execute code in multiple languages using Piston API
- **Real-time Collaboration**: Multiple users can edit code simultaneously with cursor visibility
- **Problem Database**: Curated coding problems with descriptions, test cases, and difficulty levels
- **Session Management**: Create, join, and manage interview sessions
- **Responsive Design**: Mobile-friendly interface with dark/light mode support

### **Interview-Specific Features**
- **Shared Editing**: Both interviewer and candidate can type and see changes in real-time, enabling true pair programming
- **Live Test Runner**: Execute code against test cases during the interview to instantly validate solutions
- **Multiple Language Support**: Candidates can choose their preferred programming language for the assessment
- **Interview Recordings**: Session playback for post-interview review and team calibration

## 📂 Repository Structure

| Category | Technology |
|----------|------------|
| **Frontend** | React 19, Vite, Tailwind CSS, Axios, React Router, TanStack Query |
| **Backend** | Node.js, Express 5, MongoDB, Mongoose, Clerk (`@clerk/express`), Inngest |
| **Real-time** | Stream Video SDK, Stream Chat, WebRTC |
| **Code Execution** | Piston API (Supports multiple languages) |
| **Deployment** | Split-origin (Vercel SPA + Node host) or monolithic single-origin |

| Repository | Purpose | Technology Stack |
|------------|---------|------------------|
| **[Talent-Quotient-V-2](https://github.com/MohammadAli-14/Talent-Quotient-V-2)** | **Main Full-Stack Repository** | React + Node.js + Express + MongoDB |
| **[Talent-Quotient-Frontend](https://github.com/MohammadAli-14/Talent-Quotient-Frontend)** | Dedicated Frontend Application | React + Vite + Tailwind CSS |
| **[Talent-Qutotient-Backend](https://github.com/MohammadAli-14/Talent-Qutotient-Backend)** | Dedicated Backend API | Node.js + Express + MongoDB  |

- **Node.js** (v18 or higher)
- **MongoDB** (Local or Atlas)
- **npm**
- **Clerk Account** (for authentication)
- **Stream.io Account** (for video calls and chat)

### **Prerequisites**
- Node.js (v16 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

### **1. Clone the Main Repository**
```bash
git clone https://github.com/MohammadAli-14/Talent-Quotient-V-2.git
cd Talent-Quotient-V-2
```

### **2. Backend Setup**
```bash
# Install root dependencies
npm install

# Install backend and frontend dependencies
cd backend && npm install
cd ../frontend && npm install
```

### 3. Environment Setup

**Backend Environment** (`backend/.env`):
```env
PORT=3000
NODE_ENV=development
SERVE_FRONTEND=false
DB_URL=mongodb://localhost:27017/talent-quotient
CLIENT_URL=http://localhost:5173
CLERK_PUBLISHABLE_KEY=pk_test_your_clerk_publishable_key
CLERK_SECRET_KEY=sk_test_your_clerk_secret_key
STREAM_API_KEY=your-stream-api-key
STREAM_API_SECRET=your-stream-api-secret
# Optional in local dev (needed in production if serving /api/inngest webhooks)
INNGEST_EVENT_KEY=your-inngest-event-key
INNGEST_SIGNING_KEY=your-inngest-signing-key
```

**Frontend Environment** (`frontend/.env`):
```env
VITE_CLERK_PUBLISHABLE_KEY=pk_test_your_clerk_publishable_key
VITE_API_URL=http://localhost:3000/api
VITE_STREAM_API_KEY=your-stream-api-key
```

> **Important:**
> - The backend reads `DB_URL` (not `MONGODB_URI`).
> - `VITE_API_URL` **must end with `/api`** (e.g., `http://localhost:3000/api` or `https://api.example.com/api`).
> - Do **not** set `NODE_ENV=production` inside `frontend/.env`; Vite manages `import.meta.env.MODE` automatically.

#### Environment Variable Matrix

| Platform | Variable | Required | Format & Notes |
|----------|----------|----------|----------------|
| **Frontend (Vercel)** | `VITE_CLERK_PUBLISHABLE_KEY` | Yes | `pk_test_...` / `pk_live_...` (must match backend Clerk app) |
| **Frontend (Vercel)** | `VITE_API_URL` | Yes | `https://<backend-host>/api` (or `/api` proxy) — **must end in `/api`** |
| **Frontend (Vercel)** | `VITE_STREAM_API_KEY` | Yes | Stream public API key (must match backend `STREAM_API_KEY`) |
| **Backend (Node Host)** | `DB_URL` | Yes | MongoDB connection URI (`mongodb+srv://...`) |
| **Backend (Node Host)** | `CLERK_PUBLISHABLE_KEY` | Yes | `pk_test_...` / `pk_live_...` |
| **Backend (Node Host)** | `CLERK_SECRET_KEY` | Yes | `sk_test_...` / `sk_live_...` |
| **Backend (Node Host)** | `STREAM_API_KEY` | Yes | Stream API key |
| **Backend (Node Host)** | `STREAM_API_SECRET` | Yes | Stream API secret |
| **Backend (Node Host)** | `CLIENT_URL` | Yes (prod) | Comma-separated frontend origin(s), e.g., `https://your-app.vercel.app` |
| **Backend (Node Host)** | `SERVE_FRONTEND` | Optional | `false` (default) for split-origin; `true` only if backend serves `frontend/dist` |
| **Backend (Node Host)** | `NODE_ENV` | Yes (prod) | `production` on backend host |
| **Backend (Node Host)** | `INNGEST_EVENT_KEY` / `INNGEST_SIGNING_KEY` | Optional | Required in prod only if serving `/api/inngest` |

### 4. Get Clerk & Stream.io Credentials
1. Create an application in [Clerk](https://clerk.com/) and copy `CLERK_PUBLISHABLE_KEY` (`VITE_CLERK_PUBLISHABLE_KEY`) and `CLERK_SECRET_KEY`.
2. Sign up at [Stream.io](https://getstream.io/), create an app, and copy your API Key (`STREAM_API_KEY` / `VITE_STREAM_API_KEY`) and Secret (`STREAM_API_SECRET`).

### 5. Start MongoDB
```bash
# If using MongoDB locally
mongod

# Or using Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

### 6. Run the Application

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env with your configuration
# Start development server
npm run dev
```

### 7. Access the Application
- 🌐 **Frontend**: [http://localhost:5173](http://localhost:5173)
- ⚙️ **Backend API**: [http://localhost:3000/api](http://localhost:3000/api)
- ❤️ **Health Check**: [http://localhost:3000/api/health](http://localhost:3000/api/health)

### **Backend Environment Variables (.env)**
```env
# Server Configuration
PORT=3000
NODE_ENV=development

# MongoDB
MONGODB_URI=mongodb://localhost:27017/talent-quotient

# JWT
JWT_SECRET=your_jwt_secret_key_here

  backend:
    build: ./backend
    ports:
      - "3000:3000"
    environment:
      - PORT=3000
      - NODE_ENV=production
      - SERVE_FRONTEND=false
      - DB_URL=mongodb://mongodb:27017/talent-quotient
      - CLIENT_URL=http://localhost:5173
      - CLERK_PUBLISHABLE_KEY=${CLERK_PUBLISHABLE_KEY}
      - CLERK_SECRET_KEY=${CLERK_SECRET_KEY}
      - STREAM_API_KEY=${STREAM_API_KEY}
      - STREAM_API_SECRET=${STREAM_API_SECRET}
    depends_on:
      - mongodb

  frontend:
    build: ./frontend
    ports:
      - "5173:80"
    environment:
      - VITE_CLERK_PUBLISHABLE_KEY=${VITE_CLERK_PUBLISHABLE_KEY}
      - VITE_API_URL=http://localhost:3000/api
      - VITE_STREAM_API_KEY=${VITE_STREAM_API_KEY}
    depends_on:
      - backend

volumes:
  mongodb_data:
```

### **Frontend Environment Variables (.env)**
```env
# API Configuration
VITE_API_URL=http://localhost:3000/api
VITE_WS_URL=ws://localhost:3000

# Piston API for Code Execution
VITE_PISTON_API_URL=https://emkc.org/api/v2/piston

# Feature Flags
VITE_ENABLE_VIDEO_CALL=true
VITE_ENABLE_CODE_EXECUTION=true
```

## 🛠️ Available Scripts

### **Backend Scripts**
```bash
npm run dev        # Start development server with nodemon
npm start          # Start production server
npm test           # Run tests
```

## 📚 API Documentation

### Health & Webhooks
```http
GET  /api/health
POST /api/inngest
```

### Session Endpoints (Clerk Bearer Auth Required)
```http
POST /api/sessions
GET  /api/sessions/active
GET  /api/sessions/my-recent
GET  /api/sessions/:id
POST /api/sessions/:id/join
POST /api/sessions/:id/end
```

### Chat Endpoints (Clerk Bearer Auth Required)
```http
GET  /api/chat/token
```

## 🎯 Usage Guide

### **Starting a Complete Interview Session**
1. **Interviewer creates session**: Navigate to Dashboard → "Create New Session"
2. **Configure session**: Select problem, language, and duration
3. **Invite candidate**: Share unique session link
4. **Start interview**: Begin video call and coding assessment
5. **Real-time collaboration**: Both parties can edit code and chat simultaneously
6. **Code execution**: Test solutions against predefined test cases
7. **Session review**: Save and review session performance metrics

### **For Candidates**
1. **Join session**: Use provided session link or visit [Live Demo](https://talent-quotient-frontend.vercel.app/)
2. **Understand problem**: Read problem description and constraints
3. **Write solution**: Use code editor to implement solution
4. **Test code**: Run code against sample test cases
5. **Submit solution**: Final submission for evaluation

## 🚀 Deployment

### **Option 1: Deploy with Vercel (Frontend) + Render (Backend)**
1. **Frontend to Vercel**:
   - Connect your GitHub repository to Vercel
   - Configure environment variables
   - Deploy automatically on push

2. **Backend to Render**:
   - Create new Web Service on Render
   - Connect backend repository
   - Set environment variables (especially `MONGODB_URI`)
   - Specify start command: `npm start`

### **Option 2: Docker Deployment**
```dockerfile
# Backend Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]

# Frontend Dockerfile
FROM node:18-alpine as build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

## 📱 Features in Detail

### **1. Real-time Code Collaboration**
- Multiple users can edit code simultaneously with cursor position visibility
- Change highlighting and language-specific syntax validation
- Designed to facilitate natural pair programming conversations

### **2. Video Conferencing**
- WebRTC-based peer-to-peer connection for low latency
- Screen sharing capabilities for system design interviews
- Audio/video controls and participant management

### **3. Problem Management**
- Curated problem sets categorized by difficulty (Easy, Medium, Hard)
- Multiple test cases per problem with time and memory constraints
- Solution validation and auto-grading system

### **4. Code Execution Environment**
- Support for multiple programming languages via Piston API
- Safe code execution in isolated sandboxes
- Real-time output streaming and error reporting

## 🏗️ Project Architecture

### **Frontend Structure**
```
├── public/                 # Static assets
├── src/
│   ├── api/               # API integration services
│   ├── components/        # Reusable React components
│   │   ├── ActiveSessions.jsx
│   │   ├── CodeEditorPanel.jsx
│   │   ├── CreateSessionModal.jsx
│   │   ├── Navbar.jsx
│   │   ├── OutputPanel.jsx
│   │   ├── ProblemDescription.jsx
│   │   ├── VideoCallUI.jsx
│   │   └── WelcomeSection.jsx
│   ├── data/              # Problem sets and static data
│   ├── hooks/             # Custom React hooks
│   ├── lib/               # Utility libraries
│   ├── pages/             # Page components
│   │   ├── DashboardPage.jsx
│   │   ├── HomePage.jsx
│   │   ├── ProblemPage.jsx
│   │   ├── ProblemsPage.jsx
│   │   └── SessionPage.jsx
│   ├── App.jsx            # Main application
│   ├── main.jsx          # Application entry
│   └── index.css         # Global styles
```

### **Backend Structure**
```
├── src/
│   ├── controllers/       # Request handlers
│   │   ├── chatController.js
│   │   └── sessionController.js
│   ├── lib/              # Core utilities
│   │   ├── db.js         # Database connection
│   │   ├── env.js        # Environment config
│   │   ├── stream.js     # Stream utilities
│   ├── middleware/       # Express middleware
│   │   └── protectRoute.js
│   ├── models/           # MongoDB models
│   │   ├── Session.js
│   │   └── User.js
│   ├── routes/           # API routes
│   │   ├── chatRoutes.js
│   │   └── sessionRoute.js
│   └── server.js         # Application entry
```

## 📦 Dependencies

### **Backend Dependencies**
- **express**: Web framework
- **mongoose**: MongoDB ODM
- **jsonwebtoken**: JWT authentication
- **socket.io**: Real-time communication
- **cors**: Cross-origin resource sharing
- **dotenv**: Environment variable management
- **bcryptjs**: Password hashing

### **Frontend Dependencies**
- **React 18**: UI library
- **Vite**: Build tool and development server
- **React Router DOM**: Client-side routing
- **axios**: HTTP client for API requests
- **vs code-editor/react**: Code editor component
- **Tailwind CSS**: Utility-first CSS framework
- **react-icons**: Icon library

## 🤝 Contributing

We welcome contributions to Talent Quotient! Please follow these steps:

1. **Fork the repository**
2. **Create a feature branch**
   ```bash
   git checkout -b feature/AmazingFeature
   ```
3. **Commit your changes**
   ```bash
   git commit -m 'Add some AmazingFeature'
   ```
4. **Push to the branch**
   ```bash
   git push origin feature/AmazingFeature
   ```
5. **Open a Pull Request**

### **Development Guidelines**
- Follow existing code style and conventions
- Add comments for complex logic
- Update documentation accordingly
- Write meaningful commit messages

### Testing
```bash
# Run backend tests
cd backend
npm test

# Run frontend tests
cd frontend
npm test
```

## 🐛 Troubleshooting

### Common Issues

**1. MongoDB Connection Failed**
```bash
# Check if MongoDB is running
sudo systemctl status mongod
# or
mongod --version

# Test connection
mongo --eval "db.adminCommand('ping')"
```

**2. Stream Video Not Working**
- Verify API keys in both `.env` files
- Check browser console for errors
- Ensure camera/microphone permissions are granted

**3. Code Execution Fails**
- Check Piston API status
- Verify language and syntax
- Look at server logs for errors

### Logs
```bash
# Backend logs
cd backend && npm run dev

# Frontend logs
cd frontend && npm run dev
# Check browser console (F12)
```

## 📊 Performance Metrics

- **Initial Load**: < 2s
- **Code Sync Latency**: < 100ms
- **Video Call Latency**: < 200ms
- **Code Execution**: < 3s
- **Concurrent Users**: 50+ per session

## 🔒 Security

### Implemented Measures
- Clerk authentication (`@clerk/clerk-react` + `@clerk/express`) with Bearer token verification
- Strict CORS origin allowlist (`CLIENT_URL`)
- Input validation and atomic session state transitions
- Environment variable validation at startup

## 📈 Monitoring

### Health Check Endpoint
```http
GET /api/health          # API & MongoDB readiness (200 connected / 503 degraded)
```

## 🌐 Deployment

### Vercel (Frontend)
`frontend/vercel.json` configures SPA rewrites so direct links and refreshes on `/session/:id` resolve to `/index.html`.

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy frontend
cd frontend
vercel --prod
```

Set these environment variables in Vercel:
```env
VITE_CLERK_PUBLISHABLE_KEY=pk_live_or_test_...
VITE_API_URL=https://your-backend-domain.com/api
VITE_STREAM_API_KEY=your-stream-api-key
```

### Railway/Render (Backend)
```bash
# Connect your GitHub repository
# Add environment variables
# Deploy automatically on push
```

### Environment Variables for Production (Backend)
```env
# Production .env example
PORT=3000
NODE_ENV=production
SERVE_FRONTEND=false
DB_URL=your-mongodb-atlas-uri
CLIENT_URL=https://your-frontend-domain.vercel.app
CLERK_PUBLISHABLE_KEY=pk_live_or_test_...
CLERK_SECRET_KEY=sk_live_or_test_...
STREAM_API_KEY=your-stream-api-key
STREAM_API_SECRET=your-stream-api-secret
```

## 📱 Mobile Responsiveness

The platform is optimized for:
- **Desktop**: Full feature set
- **Tablet**: Most features available
- **Mobile**: Limited features (viewing, basic editing)

## 🔗 Related Projects

- [Piston API](https://github.com/engineer-man/piston) - Code execution engine
- [Stream Video SDK](https://getstream.io/video/) - Video calling service
- [Monaco Editor](https://microsoft.github.io/monaco-editor/) - Code editor component

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Authors

- **Mohammad Ali** - *Full Stack Developer* - [MohammadAli-14](https://github.com/MohammadAli-14)

## 🙏 Acknowledgments

- **Vite Team** for the excellent build tool
- **Monaco Editor** for the powerful code editor
- **Socket.io** for real-time communication
- **Piston API** for code execution service

## 🔗 Important Links

- **Live Demo**: [https://talent-quotient-frontend.vercel.app/](https://talent-quotient-frontend.vercel.app/)
- **Main Repository**: [Talent-Quotient-V-2](https://github.com/MohammadAli-14/Talent-Quotient-V-2)
- **Frontend Repository**: [Talent-Quotient-Frontend](https://github.com/MohammadAli-14/Talent-Quotient-Frontend)
- **Backend Repository**: [Talent-Qutotient-Backend](https://github.com/MohammadAli-14/Talent-Qutotient-Backend)

---
<div align="center">

**Built with ❤️ by [Mohammad Ali](https://github.com/MohammadAli-14)**

⭐ **Star this repo if you found it useful!** ⭐

</div>

**Note**: This is a full-stack application. For development, you need to run both the backend and frontend servers. Make sure MongoDB is running and all environment variables are properly configured. For production deployment, consider using a process manager like PM2 and setting up proper SSL certificates.
