#!/bin/bash

echo "🚀 Deploying MCP SSE Server to Railway..."

# Check if railway CLI is installed
if ! command -v railway &> /dev/null; then
    echo "❌ Railway CLI not found. Installing..."
    npm i -g @railway/cli
fi

# Login to Railway
echo "📝 Logging in to Railway..."
railway login

# Initialize project if needed
if [ ! -f "railway.toml" ]; then
    echo "🔧 Initializing Railway project..."
    railway init
fi

# Deploy
echo "📤 Deploying..."
railway up

# Get URL
echo "✅ Deployment complete!"
echo "🔗 Your server URL:"
railway domain

echo ""
echo "📊 Check logs:"
echo "railway logs"
echo ""
echo "🧪 Test your deployment:"
echo "curl \$(railway domain)/health"

