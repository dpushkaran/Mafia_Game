# Setting Up GitHub Repository

## Option 1: Using GitHub Web Interface (Recommended)

1. **Create a new repository on GitHub:**
   - Go to https://github.com/new
   - Repository name: `Mafia_Game` (or your preferred name)
   - Description: "A comprehensive multiplayer Mafia game with AI-driven storytelling"
   - Choose **Public** (or Private if you prefer)
   - **DO NOT** initialize with README, .gitignore, or license (we already have these)
   - Click "Create repository"

2. **Push your code:**
   ```bash
   # Replace YOUR_USERNAME with your GitHub username
   git remote add origin https://github.com/YOUR_USERNAME/Mafia_Game.git
   git branch -M main
   git push -u origin main
   ```

## Option 2: Using the Provided Script

1. **Make the script executable:**
   ```bash
   chmod +x push-to-github.sh
   ```

2. **Run the script:**
   ```bash
   # First, create the repository on GitHub.com (see Option 1, step 1)
   ./push-to-github.sh YOUR_USERNAME Mafia_Game
   ```

## Option 3: Using GitHub CLI (if installed)

```bash
# Install GitHub CLI first: brew install gh
gh auth login
gh repo create Mafia_Game --public --source=. --remote=origin --push
```

## After Pushing

Your repository will be available at:
```
https://github.com/YOUR_USERNAME/Mafia_Game
```

### Making it Public

If you created it as private, you can make it public:
1. Go to your repository settings
2. Scroll down to "Danger Zone"
3. Click "Change visibility"
4. Select "Make public"

## Repository Features to Enable

After pushing, consider:
- ✅ Adding topics/tags: `mafia-game`, `multiplayer`, `websocket`, `nextjs`, `typescript`
- ✅ Adding a description
- ✅ Setting up GitHub Actions for CI/CD (optional)
- ✅ Adding issue templates (optional)
- ✅ Enabling Discussions (optional)

## Viewing Your Commit History

Once pushed, your beautiful commit history will be visible at:
```
https://github.com/YOUR_USERNAME/Mafia_Game/commits/main
```

You'll see all 25 commits organized logically, showing the incremental development process!

