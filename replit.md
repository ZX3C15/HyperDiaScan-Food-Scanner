# HyperDiaScan - Nutrition Analysis Application

## Overview

HyperDiaScan is a responsive, cross-platform web application designed to help users manage hypertension and diabetes through intelligent nutrition analysis. The application combines OCR technology with rule-based health analysis to provide personalized insights about food products based on their nutritional labels.

The system allows users to scan nutritional labels, extract key nutrition data, and receive health recommendations specifically tailored for individuals managing hypertension (high sodium concerns) and diabetes (sugar/carbohydrate monitoring). The application features a mobile-first design with authentication, scan history, and AI-powered nutritional summaries.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript for type safety and modern component architecture
- **Styling**: TailwindCSS with shadcn/ui component library for consistent, responsive design
- **Routing**: Wouter for lightweight client-side navigation
- **State Management**: TanStack Query for server state management and caching
- **Build Tool**: Vite for fast development and optimized production builds
- **Mobile-First Design**: Responsive layouts optimized for all screen sizes with bottom navigation for mobile UX

### Backend Architecture
- **Server**: Express.js with TypeScript for RESTful API endpoints
- **Database Schema**: Drizzle ORM with PostgreSQL for type-safe database operations
- **Authentication**: Firebase Authentication for secure user management
- **Storage**: Firebase Firestore for nutrition scan data persistence
- **API Design**: RESTful endpoints for nutrition analysis and health assessment

### Data Processing Pipeline
- **OCR Engine**: Tesseract.js for client-side text extraction from nutritional labels
- **Rule-Based Analysis**: Custom algorithms for evaluating sodium, sugar, and carbohydrate content against health thresholds
- **Health Risk Assessment**: Multi-factor analysis determining overall ratings (good/caution/warning) based on hypertension and diabetes risk factors

### Authentication and Authorization
- **Firebase Auth**: Email/password authentication with secure session management
- **User Profiles**: Firestore integration for user data persistence and scan history
- **Protected Routes**: Route guards ensuring authenticated access to scanning and history features

## External Dependencies

### Core Services
- **Firebase Platform**: Authentication, Firestore database, and hosting infrastructure
- **OpenAI API**: GPT-4o model integration for generating natural language nutrition summaries and health insights
- **Tesseract.js**: Client-side OCR library for text extraction from uploaded images

### UI/UX Libraries
- **Radix UI**: Accessible component primitives for dialog, navigation, form controls, and interactive elements
- **shadcn/ui**: Pre-built component library built on Radix UI with TailwindCSS styling
- **Lucide React**: Icon library providing consistent iconography throughout the application

### Development Tools
- **Drizzle Kit**: Database migration and schema management tools
- **ESBuild**: Fast JavaScript bundler for production builds
- **PostCSS**: CSS processing with Autoprefixer for browser compatibility

### Health Analysis Integration
- **Custom Thresholds**: Predefined health limits for sodium (140mg low, 480mg moderate), sugar (6g low, 12g moderate), and carbohydrates (15g low, 30g moderate)
- **AI Summary Generation**: OpenAI API integration for generating contextual health advice based on nutritional analysis
- **Risk Categorization**: Automated classification system for ingredient-level health impact assessment