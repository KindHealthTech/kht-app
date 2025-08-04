# Kind Health - AI Therapy Companion

## Overview

Kind Health is a compassionate AI-powered therapeutic companion that provides 24/7 mental health support through conversational interactions. The application offers a safe space for users to process emotions, receive supportive guidance, and access therapeutic conversations whenever needed. Built as a full-stack web application, it combines modern frontend technologies with a secure backend to deliver personalized mental health support.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The client-side is built with React and TypeScript, utilizing a component-based architecture with modern tooling:

- **Framework**: React with TypeScript for type safety and developer experience
- **Styling**: Tailwind CSS for utility-first styling with custom design system variables
- **UI Components**: Radix UI primitives with shadcn/ui component library for accessible, customizable components
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Routing**: Wouter for lightweight client-side routing with therapist-specific routes
- **Build Tool**: Vite for fast development and optimized production builds

The frontend follows a mobile-first responsive design approach with a focus on accessibility and user experience. The design system includes custom color variables for the Kind Health brand (primary blues, secondary greens, and neutral grays). The app now supports dual interfaces: one for patients and another for therapists joining sessions.

### Backend Architecture
The server-side implements a RESTful API using Express.js with TypeScript:

- **Framework**: Express.js with TypeScript for API development
- **Database**: PostgreSQL with Drizzle ORM for type-safe database interactions
- **Authentication**: Replit Auth integration with session management
- **Session Storage**: PostgreSQL-backed session store using connect-pg-simple
- **API Design**: RESTful endpoints for user management, chat sessions, and messaging

The backend architecture emphasizes type safety through shared schema definitions and validation using Zod schemas.

### Database Design
The database schema supports the core functionality with four main tables:

- **Users**: Stores user profile information (email, name, profile image) for Replit Auth integration
- **Sessions**: PostgreSQL session storage for authentication state
- **Chat Sessions**: Individual therapy conversation sessions linked to users, with therapist invitation features including invite tokens, join timestamps, and therapist status tracking
- **Messages**: Individual messages within chat sessions with role-based classification (user/assistant/therapist) and sender identification for therapist messages

The schema uses UUID primary keys and proper foreign key relationships with cascade deletion for data integrity. New therapist invitation system allows secure sharing of chat sessions via unique tokens.

### AI Integration
The application integrates with OpenAI's GPT-4o model for therapeutic conversations:

- **Model**: GPT-4o for generating compassionate, contextually-aware responses
- **Response Format**: Structured JSON responses including supportive content, emergency detection, and resource suggestions
- **Context Management**: Conversation history is maintained for contextual awareness while limiting to recent messages for performance
- **Safety Features**: Built-in crisis detection and emergency response protocols

### Authentication & Security
Security is implemented through Replit's OAuth integration:

- **Authentication Provider**: Replit Auth with OpenID Connect
- **Session Management**: Secure HTTP-only cookies with PostgreSQL session storage
- **Authorization**: Route-level authentication middleware protecting all API endpoints
- **CORS**: Configured for cross-origin requests in development environment

### Development & Deployment
The application is optimized for Replit deployment with development-friendly tooling:

- **Development Server**: Hot module replacement with Vite development server
- **Build Process**: Separate client and server builds with esbuild for server bundling
- **Environment Configuration**: Environment-based configuration for database connections and API keys
- **Error Handling**: Comprehensive error boundaries and logging for debugging

The architecture supports both development and production environments with appropriate optimizations for each.

## Key Features

### Core Therapeutic Support
- **AI-Powered Chat**: Compassionate therapeutic conversations using OpenAI GPT-4o
- **24/7 Availability**: Always-available AI therapy assistant for immediate support
- **Crisis Detection**: Automatic detection of emergency situations with appropriate responses
- **Session Management**: Persistent chat sessions with conversation history

### Therapist Invitation System
- **Secure Link Sharing**: Generate unique, secure invite links for therapist access
- **Token-Based Access**: Therapists join sessions using secure tokens without requiring accounts
- **Professional Interface**: Dedicated therapist chat interface with professional prompts
- **Real-Time Integration**: Seamless transition between AI and human therapist support
- **Privacy Protection**: Patient anonymity maintained while allowing professional support

### Comprehensive Admin Dashboard
- **Multi-Tab Interface**: Organized tabs for managing different system entities
- **User Management**: Create, edit, and delete user accounts with role-based permissions
- **Session Monitoring**: View and manage all chat sessions across the platform
- **Message Oversight**: Monitor and moderate chat messages for quality assurance
- **Billing Management**: Track therapist billing sessions and payment calculations
- **Analytics Dashboard**: View session analytics, outcomes, and performance metrics
- **Therapist Applications**: Review and approve/reject therapist applications with detailed profiles
- **Role-Based Access**: Secure admin-only access with permission verification
- **CRUD Operations**: Full create, read, update, delete capabilities for all data entities

## External Dependencies

### Core Infrastructure
- **Database**: Neon PostgreSQL serverless database for data persistence
- **Authentication**: Replit Auth service for user authentication and session management
- **AI Service**: OpenAI API (GPT-4o model) for generating therapeutic responses

### Frontend Libraries
- **UI Framework**: React with TypeScript for component development
- **Styling**: Tailwind CSS for utility-first styling approach
- **Component Library**: Radix UI primitives with shadcn/ui for accessible UI components
- **State Management**: TanStack Query for server state and caching
- **Routing**: Wouter for lightweight client-side navigation
- **Form Handling**: React Hook Form with Hookform Resolvers for form validation
- **Date Utilities**: date-fns for date formatting and manipulation

### Backend Dependencies
- **Web Framework**: Express.js for RESTful API development
- **Database ORM**: Drizzle ORM with Drizzle Kit for database operations and migrations
- **Session Management**: express-session with connect-pg-simple for PostgreSQL session storage
- **Authentication**: Passport.js with OpenID Client for OAuth integration
- **Validation**: Zod for runtime type checking and schema validation
- **Utilities**: Memoizee for function memoization and caching

### Development Tools
- **Build Tool**: Vite for frontend development and building
- **Bundler**: esbuild for server-side bundling
- **TypeScript**: Full TypeScript support across frontend and backend
- **Package Manager**: npm for dependency management
- **CSS Processing**: PostCSS with autoprefixer for CSS optimization