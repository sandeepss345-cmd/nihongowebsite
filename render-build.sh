#!/usr/bin/env bash
# Build script for Render deployment
# Installs Node.js deps, builds React frontend, then installs Python deps

set -o errexit

# ── Frontend build ──
echo "📦 Installing Node.js dependencies..."
npm install

echo "🔨 Building React frontend..."
npm run build

# ── Backend setup ──
echo "🐍 Installing Python dependencies..."
pip install -r requirements.txt

echo "✅ Build complete!"
