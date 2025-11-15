#!/bin/bash

# Script to push Mafia Game to GitHub
# Usage: ./push-to-github.sh <your-github-username> <repo-name>

set -e

GITHUB_USER=${1:-"your-username"}
REPO_NAME=${2:-"Mafia_Game"}

echo "🚀 Setting up GitHub repository..."
echo "Repository will be: https://github.com/${GITHUB_USER}/${REPO_NAME}"

# Check if remote already exists
if git remote get-url origin &>/dev/null; then
    echo "⚠️  Remote 'origin' already exists. Removing it..."
    git remote remove origin
fi

# Add remote
echo "📡 Adding remote repository..."
git remote add origin "https://github.com/${GITHUB_USER}/${REPO_NAME}.git"

# Show current branch
CURRENT_BRANCH=$(git branch --show-current)
echo "📍 Current branch: ${CURRENT_BRANCH}"

# Push to GitHub
echo "⬆️  Pushing to GitHub..."
git push -u origin ${CURRENT_BRANCH}

echo ""
echo "✅ Successfully pushed to GitHub!"
echo "🌐 View your repository at: https://github.com/${GITHUB_USER}/${REPO_NAME}"
echo ""
echo "To make it public, go to:"
echo "https://github.com/${GITHUB_USER}/${REPO_NAME}/settings"
echo "and change the repository visibility to Public"

