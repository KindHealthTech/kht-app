# Kind Health - AI Therapy Companion

A compassionate AI-powered therapeutic companion that provides 24/7 mental health support through conversational interactions. Kind Health offers a safe space for users to process emotions, receive supportive guidance, and access therapeutic conversations with both AI and human therapist support.

## Features

### Core Therapeutic Support
- **AI-Powered Chat**: Compassionate therapeutic conversations using OpenAI GPT-4o
- **24/7 Availability**: Always-available AI therapy assistant for immediate support
- **Crisis Detection**: Automatic detection of emergency situations with appropriate responses
- **Session Management**: Persistent chat sessions with conversation history

### Therapist Integration
- **Secure Link Sharing**: Generate unique, secure invite links for therapist access
- **Token-Based Access**: Therapists join sessions using secure tokens without requiring accounts
- **Professional Interface**: Dedicated therapist chat interface with professional prompts
- **Real-Time Integration**: Seamless transition between AI and human therapist support

### Comprehensive Admin Dashboard
- **Multi-Tab Interface**: Organized tabs for managing different system entities
- **User Management**: Create, edit, and delete user accounts with role-based permissions
- **Session Monitoring**: View and manage all chat sessions across the platform
- **Message Oversight**: Monitor and moderate chat messages for quality assurance
- **Billing Management**: Track therapist billing sessions and payment calculations
- **Analytics Dashboard**: View session analytics, outcomes, and performance metrics
- **Role-Based Access**: Secure admin-only access with permission verification

## Prerequisites

Before running this project locally, ensure you have the following installed:

- **Node.js** (v18 or higher)
- **npm** (comes with Node.js)
- **PostgreSQL** (v13 or higher)
- **Git**

## Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd kind-health
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Setup

Create a `.env` file in the root directory and configure the following environment variables:

```bash
# Database Configuration
DATABASE_URL=postgresql://username:password@localhost:5432/kind_health
PGDATABASE=kind_health
PGHOST=localhost
PGPORT=5432
PGUSER=your_username
PGPASSWORD=your_password

# OpenAI Configuration (Required for AI therapy features)
OPENAI_API_KEY=your_openai_api_key

# Authentication (Required for Replit Auth)
SESSION_SECRET=your_session_secret_key
REPLIT_DOMAINS=localhost:5000
ISSUER_URL=https://replit.com/oidc
REPL_ID=your_repl_id

# Optional: Email & Payment Integration
SENDGRID_API_KEY=your_sendgrid_api_key
STRIPE_SECRET_KEY=your_stripe_secret_key
VITE_STRIPE_PUBLIC_KEY=your_stripe_public_key
```

### 4. Database Setup

#### Create Database
```bash
createdb kind_health
```

#### Run Database Migrations
```bash
# Push schema to database
npm run db:push

# Optional: Run custom migrations if any exist
node scripts/run-migration.js
```

## Running the Application

### Development Mode

Start both frontend and backend servers:

```bash
npm run dev
```

This will start:
- **Frontend**: http://localhost:5000 (Vite dev server)
- **Backend**: Express server on the same port with API routes

### Production Build

```bash
# Build the application
npm run build

# Start production server
npm start
```

### TypeScript Type Checking

```bash
npm run check
```

## Project Structure

```
kind-health/
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── components/     # React components
│   │   │   ├── ui/        # shadcn/ui components
│   │   │   └── ...
│   │   ├── pages/         # Application pages
│   │   ├── hooks/         # Custom React hooks
│   │   ├── lib/           # Utility functions
│   │   └── App.tsx        # Main app component
│   └── index.html
├── server/                 # Backend Express application
│   ├── db.ts              # Database connection
│   ├── storage.ts         # Data access layer
│   ├── routes.ts          # API route definitions
│   ├── replitAuth.ts      # Authentication setup
│   └── index.ts           # Server entry point
├── shared/                 # Shared types and schemas
│   └── schema.ts          # Database schema & types
├── migrations/            # Database migration files
├── scripts/               # Utility scripts
└── package.json
```

## API Endpoints

### Authentication
- `GET /api/login` - Start login flow
- `GET /api/logout` - Logout user
- `GET /api/auth/user` - Get current user info

### Chat Sessions
- `GET /api/chat-sessions` - Get user's chat sessions
- `POST /api/chat-sessions` - Create new chat session
- `GET /api/chat-sessions/:id` - Get specific chat session
- `DELETE /api/chat-sessions/:id` - Delete chat session

### Messages
- `GET /api/chat-sessions/:id/messages` - Get session messages
- `POST /api/chat-sessions/:id/messages` - Send new message

### Therapist Features
- `POST /api/chat-sessions/:id/invite-therapist` - Generate therapist invite
- `POST /api/therapist/join/:token` - Join session as therapist

### Admin Features (Admin Role Required)
- `GET /api/admin/users` - Get all users
- `POST /api/admin/users` - Create new user
- `PUT /api/admin/users/:id` - Update user
- `DELETE /api/admin/users/:id` - Delete user
- `GET /api/admin/chat-sessions` - Get all chat sessions
- `GET /api/admin/messages` - Get all messages
- `GET /api/admin/billing` - Get billing data
- `GET /api/admin/analytics` - Get analytics data

## Database Schema

### Core Tables
- **users**: User profiles with authentication data
- **chat_sessions**: Individual therapy conversation sessions
- **messages**: Messages within chat sessions
- **sessions**: Authentication session storage

### Admin & Analytics Tables
- **billing_sessions**: Therapist billing tracking
- **session_analytics**: Session outcome analytics
- **therapist_profiles**: Professional therapist information

## Technologies Used

### Frontend
- **React 18** with TypeScript
- **Vite** for development and building
- **TailwindCSS** for styling
- **shadcn/ui** for UI components
- **TanStack Query** for server state management
- **Wouter** for client-side routing
- **React Hook Form** for form handling

### Backend
- **Express.js** with TypeScript
- **Drizzle ORM** for database operations
- **PostgreSQL** for data persistence
- **Passport.js** with OpenID Connect for authentication
- **OpenAI API** for AI therapy responses

### Development Tools
- **TypeScript** for type safety
- **ESBuild** for server bundling
- **PostCSS** for CSS processing
- **Drizzle Kit** for database migrations

## Development Workflow

### Making Database Changes

1. Update schema in `shared/schema.ts`
2. Push changes to database:
   ```bash
   npm run db:push
   ```

### Adding New Features

1. Add database models in `shared/schema.ts`
2. Update storage interface in `server/storage.ts`
3. Add API routes in `server/routes.ts`
4. Create frontend components in `client/src/components/`
5. Add pages in `client/src/pages/`

### Running Tests

```bash
npm test  # If tests are configured
```

## Deployment

The application is optimized for Replit deployment but can be deployed to any Node.js hosting service:

1. Set environment variables on your hosting platform
2. Ensure PostgreSQL database is accessible
3. Run `npm run build` to create production build
4. Start with `npm start`

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes
4. Run type checking: `npm run check`
5. Commit changes: `git commit -am 'Add new feature'`
6. Push to branch: `git push origin feature-name`
7. Create a Pull Request

## License

MIT License - see LICENSE file for details.

## Support

For issues and questions:
1. Check existing issues in the repository
2. Create a new issue with detailed description
3. Include steps to reproduce any bugs

---

**Kind Health** - Providing compassionate AI-powered mental health support with professional therapist integration.