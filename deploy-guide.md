# 🚀 Deployment Guide - Medicaid Analytics Agent

## Quick Deployment Options

### 🌐 **Option 1: Railway (Recommended - Free)**

1. **Push to GitHub** (if not already):
   ```bash
   git init
   git add .
   git commit -m "Initial commit - Medicaid Analytics Agent"
   git branch -M main
   git remote add origin https://github.com/yourusername/medicaid-analytics.git
   git push -u origin main
   ```

2. **Deploy on Railway**:
   - Go to [railway.app](https://railway.app)
   - Sign up with GitHub
   - Click "Deploy from GitHub repo"
   - Select your repository
   - Railway will auto-deploy both frontend and backend!
   - **Live URL**: `https://your-app-name.railway.app`

### ☁️ **Option 2: Vercel (Frontend) + Railway (Backend)**

**Frontend on Vercel:**
```bash
npm install -g vercel
vercel login
vercel --prod
```

**Backend on Railway:**
- Deploy `backend/` folder separately
- Set environment variables in Railway dashboard

### 🐳 **Option 3: Docker + Cloud Platform**

**Build and deploy:**
```bash
docker-compose up --build
# Then push to any cloud platform supporting Docker
```

## 🌟 **Quick Share Options (5 minutes)**

### **Option A: ngrok (Instant sharing)**
```bash
# Install ngrok: https://ngrok.com/
# Start your local servers
./start.sh

# In new terminal, expose frontend
ngrok http 3000
# Share the https://xxx.ngrok.io URL with your friend!
```

### **Option B: GitHub Codespaces**
1. Push your code to GitHub
2. Click "Code" → "Codespaces" → "Create codespace"
3. Run `./start.sh` in the codespace terminal
4. GitHub will provide a public URL automatically!

## 🎯 **Production Deployment**

### **Heroku Deployment**

1. **Create Heroku apps:**
   ```bash
   # Install Heroku CLI
   heroku create medicaid-analytics-frontend
   heroku create medicaid-analytics-backend
   ```

2. **Deploy Backend:**
   ```bash
   cd backend
   git init
   git add .
   git commit -m "Backend deployment"
   heroku git:remote -a medicaid-analytics-backend
   git push heroku main
   ```

3. **Deploy Frontend:**
   ```bash
   # Update API URL in src/services/api.js
   const API_BASE_URL = 'https://medicaid-analytics-backend.herokuapp.com'
   
   git add .
   git commit -m "Frontend deployment"
   heroku git:remote -a medicaid-analytics-frontend
   git push heroku main
   ```

### **AWS/Azure/GCP Deployment**

**Docker Compose for Cloud:**
```yaml
# Use the existing docker-compose.yml
# Deploy to:
# - AWS ECS
# - Azure Container Instances  
# - Google Cloud Run
```

## 🔧 **Environment Configuration**

### **Frontend Environment Variables**
Create `.env` file:
```env
REACT_APP_API_URL=https://your-backend-url.com
REACT_APP_ENVIRONMENT=production
```

### **Backend Environment Variables**
```env
DATABASE_URL=sqlite:///./medicaid_analytics.db
ENVIRONMENT=production
CORS_ORIGINS=https://your-frontend-url.com
```

## 🌐 **Domain Setup (Optional)**

### **Custom Domain:**
1. **Buy domain** (e.g., medicaid-analytics.com)
2. **Point to deployment:**
   - Railway: Add custom domain in dashboard
   - Vercel: Add domain in project settings
   - Heroku: `heroku domains:add medicaid-analytics.com`

## 📱 **Mobile-Responsive**

The app is already mobile-responsive! Your friend can use it on:
- 📱 Mobile phones
- 📟 Tablets  
- 💻 Desktop computers

## 🔒 **Security for Public Deployment**

### **Environment-Specific Security:**
```python
# backend/main.py - Update CORS for production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://your-frontend-domain.com"],  # Specific domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

## 🎪 **Demo Instructions for Your Friend**

Send this to your friend:

---

### 🏥 **Welcome to the Medicaid Analytics Agent Demo!**

**📍 Live Demo:** [Your deployed URL here]

**🎯 Quick Demo Flow:**
1. **Dashboard**: View real-time Medicaid analytics
2. **AI Query**: Ask "Which MCO had the highest cost per member?"
3. **Upload Data**: Try the sample CSV files
4. **Analytics**: Explore cost trends and forecasting
5. **Reports**: Generate CMS compliance reports

**💡 Sample Queries to Try:**
- "Show me FMAP trends for Q1 2025"
- "Forecast next quarter's expenditures"
- "Compare MCO performance across regions"

**🔍 Features to Explore:**
- Interactive dashboards with real-time data
- Natural language query interface
- FMAP calculations and federal funding analysis
- MCO performance benchmarking
- Predictive cost forecasting
- CMS-compliant report generation

---

## 🚨 **Quick Deploy Commands**

**Fastest deployment (ngrok):**
```bash
./start.sh
# New terminal:
ngrok http 3000
# Share the ngrok URL!
```

**Railway deployment:**
```bash
git add . && git commit -m "Deploy to Railway"
git push origin main
# Connect repo to Railway dashboard
```

## 📞 **Support & Troubleshooting**

### **Common Issues:**
1. **Port conflicts**: Change ports in package.json and main.py
2. **CORS errors**: Update allowed origins in backend
3. **Build failures**: Check Node.js version (requires 18+)
4. **Database issues**: SQLite will auto-create on first run

### **Logs & Debugging:**
```bash
# Backend logs
cd backend && python main.py

# Frontend logs  
npm start

# Docker logs
docker-compose logs -f
```

## 🎉 **Ready to Share!**

Choose your deployment method and share the live URL with your friend. The demo includes sample data and interactive tutorials to showcase all features! 