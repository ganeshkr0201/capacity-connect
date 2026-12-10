# Capacity Connect

### Digital Capacity Building & Competency-Based Learning Management Portal

**SIH Problem Statement ID:** SIH26075

Capacity Connect is a MERN-stack monorepo designed to provide a digital platform for capacity building, competency-based learning, and structured learning management.

## 📁 Project Structure

```text
capacity-connect/
│
├── shared/                 # Shared resources
│   ├── contracts/          # Shared interfaces and API contracts
│   ├── constants/          # Application-wide constants
│   └── schemas/            # Shared validation schemas
│
├── server/                 # Backend application
│   └── Express + MongoDB   # REST API and database
│
├── client/                 # Frontend application
│   └── React + Vite        # User interface
│
├── docker-compose.yml      # MongoDB replica set and Redis
├── .env.example            # Environment configuration template
├── package.json            # Root package configuration
└── README.md               # Project documentation
```

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| Vite | Frontend build tool |
| Node.js | Backend runtime |
| Express.js | REST API development |
| MongoDB | Database |
| Redis | Caching and supporting services |
| Docker | Containerization |
| JavaScript | Application development |

![Uploading mermaid-diagram.png…]()


## ⚙️ Prerequisites

Make sure you have the following installed:

- Node.js and npm
- Docker and Docker Compose
- Git

## 🚀 Getting Started

Follow these steps to run the project locally.

### 1. Clone the Repository

```bash
git clone <repository-url>
cd capacity-connect
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Start Docker Services

```bash
docker compose up -d
```

This starts the required infrastructure:

- MongoDB replica set
- Redis

### 4. Configure Environment Variables

Copy the example environment file:

```bash
cp .env.example server/.env
```

Update `server/.env` with the required configuration values.

### 5. Start the Backend Server

```bash
npm run dev:server
```

## 🔍 API Health Check

Once the backend server is running, verify its availability using:

**Endpoint:**

```http
GET http://localhost:5001/api/v1/health
```

This endpoint checks whether the backend API is operational.

## 📦 Project Modules

| Module | Description |
|---|---|
| `shared/` | Contains shared contracts, constants, and schemas. |
| `server/` | Handles backend logic, REST APIs, and MongoDB integration. |
| `client/` | Contains the React-based frontend application. |

## 📝 Development Notes

- The project follows a monorepo architecture.
- Shared resources are maintained separately to promote code reusability.
- MongoDB and Redis run through Docker Compose.
- The frontend (`client/`) was introduced in a later development stage.

## 📄 License

This project is developed as part of **Smart India Hackathon (SIH)** under problem statement **SIH26075**..
