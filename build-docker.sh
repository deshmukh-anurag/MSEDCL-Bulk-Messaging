#!/bin/bash

# Bulk Messaging App - Docker Build Script
# This script builds a production-ready Docker image

set -e  # Exit on any error

echo "========================================="
echo "Building Bulk Messaging Docker Image"
echo "========================================="

# Step 1: Clean previous builds
echo ""
echo "Step 1: Cleaning previous builds..."
wasp clean

# Step 2: Build the Wasp application
echo ""
echo "Step 2: Building Wasp application..."
wasp build

# Step 3: Navigate to the build output directory
echo ""
echo "Step 3: Modifying Dockerfile for Alpine Linux..."
cd .wasp/build

# Step 4: Modify the Dockerfile to install Chromium for Alpine Linux
# This is required for WhatsApp Web automation (Puppeteer)
cat >> Dockerfile << 'EOF'

# Install Chromium and dependencies for Alpine Linux
RUN apk update && apk add --no-cache \
    chromium \
    nss \
    freetype \
    harfbuzz \
    ca-certificates \
    ttf-freefont \
    nodejs \
    npm

# Set environment variable for Puppeteer to use system Chromium
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true \
    PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser

# Expose port 3000
EXPOSE 3000
EOF

echo "Dockerfile modified successfully!"

# Step 5: Build the Docker image
echo ""
echo "Step 5: Building Docker image..."
docker build -t bulk-messaging-app:latest .

# Step 6: Return to project root
cd ../..

echo ""
echo "========================================="
echo "✅ Docker Image Built Successfully!"
echo "========================================="
echo ""
echo "Image name: bulk-messaging-app:latest"
echo ""
echo "Next steps:"
echo "1. Make sure you have a .env file with your credentials"
echo "2. Run: docker-compose up -d"
echo "3. Access the app at http://localhost:3000"
echo ""
