Capacity Connect
Digital Capacity Building & Competency-Based Learning Management Portal

SIH26075
 MERN Stack


Capacity Connect is a digital learning and capacity-building platform designed to support competency-based learning, skill development, and structured learning management.
Project Structure
A MERN-based monorepo organized into three main directories:
capacity-connect/
│
├── shared/                  # Shared resources
│   ├── contracts/           # API contracts and interfaces
│   ├── constants/           # Shared constants
│   └── schemas/             # Validation schemas
│
├── server/                  # Backend application
│   ├── Express.js            # REST API
│   └── MongoDB               # Database integration
│
├── client/                  # Frontend application
│   └── React + Vite          # User interface
│
├── docker-compose.yml        # MongoDB replica set + Redis
├── .env.example              # Environment variables template
├── package.json              # Root package configuration
└── README.md                 # Project documentation
Technology Stack
Component	Technology
Frontend	React.js, Vite
Backend	Node.js, Express.js
Database	MongoDB
Cache	Redis
Shared Layer	Contracts, Constants, Schemas
Containerization	Docker
Getting Started
1. Install dependencies
npm install
2. Start Docker services
docker compose up -d
This starts:
- MongoDB replica set
- Redis
3. Configure environment variables
Copy the environment template:
cp .env.example server/.env
Update server/.env with the required configuration values.
4. Start the backend server
npm run dev:server
Health Check
Verify that the backend is running by opening:
GET http://localhost:5001/api/v1/health
Expected result: A successful health-check response indicating that the API is operational.
Application Modules
Directory	Responsibility
shared/	Common contracts, constants, and validation schemas
server/	Backend APIs, business logic, and database operations
client/	Frontend interface and user interactions
Note: The frontend client was introduced in a later development stage.
