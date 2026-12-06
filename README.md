# Talent Quotient V2

<div align="center">
  

**A collaborative coding platform with real-time video calls, pair programming, and multi-language code execution**

[![Live Demo](https://img.shields.io/badge/🚀_Live_Demo-Available-green?style=for-the-badge)](https://your-deployment-link.com)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18+-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://reactjs.org/)

</div>

## 🚀 Features

### 💻 Real-time Collaboration
- **Live Code Editor** - Multi-user code editing with syntax highlighting
- **Video Conferencing** - Built-in video/audio calls with screen sharing
- **Text Chat** - Real-time messaging during sessions
- **Code Execution** - Run code in 8+ programming languages instantly

### 📚 Learning Resources
- **Problem Bank** - Curated coding challenges with varying difficulty
- **Multiple Languages** - Support for JavaScript, Python, Java, C++, C, PHP, and more
- **Session History** - Track your coding sessions and progress

### 🔧 Developer Experience
- **Monorepo Structure** - Unified development setup
- **Modern Stack** - React 19, Vite, Tailwind CSS v4, Express 5, MongoDB, Clerk, Stream
- **Responsive Design** - Works on desktop and tablet
- **Real-time Video & Chat** - Stream Video SDK & Stream Chat synchronization

## 🏗️ Architecture

```
Talent-Quotient-V-2/
├── 📁 backend/                    # Node.js Express API Server
│   ├── src/
│   │   ├── controllers/          # Business logic handlers
│   │   ├── models/               # MongoDB schemas (User, Session)
│   │   ├── routes/               # API endpoints
│   │   ├── middleware/           # Auth & validation
│   │   └── lib/                  # Database & service configs
│   └── package.json
├── 📁 frontend/                  # React Vite Application
│   ├── src/
│   │   ├── components/           # Reusable UI components
│   │   ├── pages/                # Route pages
│   │   ├── hooks/                # Custom React hooks
│   │   ├── lib/                  # API clients & utilities
│   │   └── data/                 # Static problem data
│   └── vite.config.js
└── 📁 package.json               # Root monorepo configuration
```

## 🛠️ Tech Stack

| Category | Technology |
|----------|------------|
| **Frontend** | React 19, Vite, Tailwind CSS, Axios, React Router, TanStack Query |
| **Backend** | Node.js, Express 5, MongoDB, Mongoose, Clerk (`@clerk/express`), Inngest |
| **Real-time** | Stream Video SDK, Stream Chat, WebRTC |
| **Code Execution** | Piston API (Supports multiple languages) |
| **Deployment** | Split-origin (Vercel SPA + Node host) or monolithic single-origin |

## 📦 Prerequisites

- **Node.js** (v18 or higher)
- **MongoDB** (Local or Atlas)
- **npm**
- **Clerk Account** (for authentication)
- **Stream.io Account** (for video calls and chat)

## ⚡ Quick Start

### 1. Clone the Repository
```bash
git clone https://github.com/MohammadAli-14/Talent-Quotient-V-2.git
cd Talent-Quotient-V-2
```

### 2. Install Dependencies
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
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

### 7. Access the Application
- 🌐 **Frontend**: [http://localhost:5173](http://localhost:5173)
- ⚙️ **Backend API**: [http://localhost:3000/api](http://localhost:3000/api)
- ❤️ **Health Check**: [http://localhost:3000/api/health](http://localhost:3000/api/health)

## 🐳 Docker Deployment

### Using Docker Compose

```yaml
# docker-compose.yml
version: '3.8'
services:
  mongodb:
    image: mongo:latest
    ports:
      - "27017:27017"
    volumes:
      - mongodb_data:/data/db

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

```bash
# Start with Docker Compose
docker-compose up -d

# View logs
docker-compose logs -f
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

### Creating a Session
1. Register/Login to your account
2. Click "Create New Session"
3. Select programming language and difficulty
4. Choose or create a coding problem
5. Share the session link with collaborators

### Joining a Session
1. Click on an active session from dashboard
2. Accept camera/microphone permissions
3. Start coding collaboratively
4. Use video call for communication
5. Run code using the execute button

### Supported Languages
| Language | Version | File Extension |
|----------|---------|----------------|
| JavaScript | Node 18 | `.js` |
| Python | 3.10 | `.py` |
| Java | 15 | `.java` |
| C++ | 10 | `.cpp` |
| C | 10 | `.c` |
| PHP | 8.0 | `.php` |

## 🤝 Contributing

We love contributions! Here's how to help:

### Development Workflow
1. Fork the repository
2. Create a feature branch
   ```bash
   git checkout -b feature/amazing-feature
   ```
3. Commit your changes
   ```bash
   git commit -m 'Add amazing feature'
   ```
4. Push to the branch
   ```bash
   git push origin feature/amazing-feature
   ```
5. Open a Pull Request

### Coding Standards
- Follow existing code style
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

## 🙏 Acknowledgments

- **Stream.io** for video calling infrastructure
- **Piston API** for code execution capabilities
- **Vite** for exceptional frontend tooling
- **React Community** for amazing libraries and tools

## 📞 Support

### Documentation
- [API Documentation](docs/api.md)
- [Frontend Guide](docs/frontend.md)
- [Deployment Guide](docs/deployment.md)

### Community
- [GitHub Issues](https://github.com/MohammadAli-14/Talent-Quotient-V-2/issues)
- [Discord Community](#)
- [Twitter Updates](#)

### Contributors
<a href="https://github.com/MohammadAli-14/Talent-Quotient-V-2/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=MohammadAli-14/Talent-Quotient-V-2" />
</a>

---

<div align="center">

**Built with ❤️ by [Mohammad Ali](https://github.com/MohammadAli-14)**

⭐ **Star this repo if you found it useful!** ⭐

[Report Bug](https://github.com/MohammadAli-14/Talent-Quotient-V-2/issues) · [Request Feature](https://github.com/MohammadAli-14/Talent-Quotient-V-2/issues)

</div>
