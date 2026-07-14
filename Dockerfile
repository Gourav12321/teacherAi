# Stage 1: Build the React frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

# Stage 2: Set up the Express backend and runner
FROM node:20-alpine
WORKDIR /app

# Copy backend dependencies and install them
COPY backend/package*.json ./backend/
WORKDIR /app/backend
RUN npm install --omit=dev

# Copy backend source code
COPY backend/ ./

# Copy built frontend assets from Stage 1 into the served location
COPY --from=frontend-builder /app/frontend/dist /app/frontend/dist

# Expose port 7860 (Hugging Face default)
ENV PORT=7860
EXPOSE 7860

# Run the backend server
CMD ["node", "server.js"]
