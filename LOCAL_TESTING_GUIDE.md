# 🚀 Local Testing Guide - Medicaid Analytics Agent

## 📁 **Project Structure**
```
/Users/haradeepsubhash/Client_Requirement_Dashboard/
├── backend/          # Python FastAPI backend
├── src/             # React frontend
├── sample_data/     # Demo CSV files
└── package.json     # Frontend dependencies
```

## 🔧 **Step 1: Start Backend Server**

### Terminal 1 (Backend):
```bash
# Navigate to project
cd /Users/haradeepsubhash/Client_Requirement_Dashboard

# Go to backend directory
cd backend

# Start the Python server
python main.py
```

**Expected output:**
```
INFO:     Started server process [XXXX]
INFO:     Waiting for application startup.
Sample data already loaded
INFO:     Application started successfully
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
```

**✅ Backend running on:** http://localhost:8000

---

## 🌐 **Step 2: Start Frontend Server**

### Terminal 2 (Frontend):
```bash
# Navigate to project root
cd /Users/haradeepsubhash/Client_Requirement_Dashboard

# Start the React development server
DANGEROUSLY_DISABLE_HOST_CHECK=true npm start
```

**Expected output:**
```
Compiled successfully!

You can now view medicaid-analytics-dashboard in the browser.

  Local:            http://localhost:3000
  On Your Network:  http://192.168.x.x:3000
```

**✅ Frontend running on:** http://localhost:3000

---

## 🧪 **Step 3: Test the APIs**

### Test Backend Health:
```bash
curl http://localhost:8000/
# Expected: {"message":"Medicaid Analytics Agent API","status":"healthy"}
```

### Test Dashboard API:
```bash
curl http://localhost:8000/api/dashboard
# Expected: JSON with expenditures, fmap, mco_performance, trends data
```

### Test FMAP API:
```bash
curl http://localhost:8000/api/analytics/fmap?year=2025
# Expected: JSON with FMAP breakdown for 2025
```

---

## 🎯 **Step 4: Demo Flow**

### **4.1 Open the Dashboard**
1. Go to http://localhost:3000
2. You should see the Medicaid Analytics Dashboard
3. Check that all sections load without errors

### **4.2 Test Natural Language Queries**
1. Click "AI Query" in the sidebar
2. Try these sample queries:
   - "Which MCO had the highest cost per member?"
   - "Show me FMAP trends for Q1 2025"
   - "Forecast next quarter's expenditures"

### **4.3 Test Data Upload**
1. Click "Data Upload"
2. Download sample files using the buttons
3. Upload one of the sample CSV files
4. Verify the upload success message

### **4.4 Test Analytics**
1. Click "Analytics" 
2. Try different filters (date range, region, MCO)
3. Switch between different tabs (Overview, Trends, MCO Performance, Forecast)

### **4.5 Generate Reports**
1. Click "CMS Reports"
2. Select a year and optionally a quarter
3. Click "Generate Report"
4. Download the report in different formats

---

## 🔧 **Troubleshooting**

### **Backend Issues:**
```bash
# Check if backend is running
lsof -i :8000

# View backend logs
cd backend && python main.py
# (Watch for error messages)

# Check database
ls -la medicaid_analytics.db
```

### **Frontend Issues:**
```bash
# Check if frontend is running
lsof -i :3000

# Restart with host check disabled
DANGEROUSLY_DISABLE_HOST_CHECK=true npm start

# Check for CORS errors in browser console
```

### **Common Fixes:**
```bash
# Kill existing processes
pkill -f "python main.py"
pkill -f "react-scripts"

# Restart dependencies
cd backend && pip install -r requirements.txt
cd .. && npm install
```

---

## 🌐 **Step 5: Make It Public (ngrok)**

### **Start ngrok tunnel:**
```bash
# In Terminal 3
ngrok http 3000
```

**You'll get a public URL like:** https://xxxx.ngrok-free.app

### **Share with friend:**
Send them the ngrok URL with this message:

---

### 🏥 **Medicaid Analytics Demo**
**Live Demo:** https://xxxx.ngrok-free.app

**Quick Demo Flow:**
1. **Dashboard**: View real-time analytics
2. **AI Query**: Ask "Which MCO had the highest cost per member?"
3. **Analytics**: Explore trends and forecasting
4. **Upload**: Try sample CSV files
5. **Reports**: Generate CMS reports

*(If you see a warning page, click "Visit Site")*

---

## 📊 **Expected Results**

### **Dashboard should show:**
- Total expenditure (~$XX.XM)
- Total members (~X,XXX)
- Cost per member (~$XXX)
- Federal funding breakdown
- Interactive charts and graphs

### **Sample data includes:**
- 500+ expenditure records
- 5 MCOs across 5 regions
- 6 service categories
- 24 months of historical data
- FMAP rates for 2023-2025

---

## 🚨 **Quick Commands**

### **Start Everything:**
```bash
# Terminal 1 (Backend)
cd /Users/haradeepsubhash/Client_Requirement_Dashboard/backend && python main.py

# Terminal 2 (Frontend) 
cd /Users/haradeepsubhash/Client_Requirement_Dashboard && DANGEROUSLY_DISABLE_HOST_CHECK=true npm start

# Terminal 3 (ngrok - optional)
ngrok http 3000
```

### **Test Everything:**
```bash
# Test backend
curl http://localhost:8000/

# Test dashboard API
curl http://localhost:8000/api/dashboard

# Open frontend
open http://localhost:3000
```

---

## ✅ **Success Indicators**

- ✅ Backend responds to http://localhost:8000/
- ✅ Frontend loads at http://localhost:3000  
- ✅ Dashboard shows data without errors
- ✅ AI queries return results
- ✅ File uploads work
- ✅ Reports generate successfully
- ✅ ngrok tunnel provides public access

**🎉 Your Medicaid Analytics Agent is ready for demo!** 