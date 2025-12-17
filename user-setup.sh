#!/bin/bash
echo "=========================================="
echo "      Expense Splitter Setup Script       "
echo "=========================================="

# Check for node
if ! command -v node &> /dev/null; then
    echo "Error: Node.js is not installed."
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

echo "[1/4] Installing dependencies..."
npm install

echo "[2/4] Logging in to Google (Clasp)..."
echo "A browser window will open. Please log in with your Google account."
npx clasp login

echo "[3/4] Creating new Apps Script project..."
# Ask if user wants to create new or clone existing
echo "Do you want to (c)reate a new sheet/script or (l)ink to an existing script ID?"
read -p "Enter 'c' or 'l': " choice

if [ "$choice" == "l" ]; then
  read -p "Enter the Script ID (found in Project Settings): " scriptId
  npx clasp clone "$scriptId"
else
  npx clasp create --title "Expense Splitter" --type sheets --rootDir ./
fi

echo "[4/4] Pushing code to Google..."
npm run push

echo "=========================================="
echo "             Setup Complete!              "
echo "=========================================="
echo "To update code in future, run: npm run push"
