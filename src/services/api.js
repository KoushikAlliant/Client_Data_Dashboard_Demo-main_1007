import axios from 'axios';

// Use direct backend URL if proxy isn't working
const baseURL = process.env.NODE_ENV === 'development' 
  ? 'http://localhost:8000' 
  : process.env.REACT_APP_API_URL || '';

const api = axios.create({
  baseURL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const uploadFile = async (file, dataType, analyze = false) => {
  try {
    console.log('Starting upload with analysis:', { file, dataType, analyze });
    
    const formData = new FormData();
    const actualFile = file.originFileObj || file;
    
    // Log file details
    console.log('File details:', {
      name: actualFile.name,
      type: actualFile.type,
      size: actualFile.size
    });

    formData.append('file', actualFile);
    formData.append('data_type', dataType);

    // Log FormData contents
    for (let [key, value] of formData.entries()) {
      console.log('FormData entry:', key, value instanceof File ? value.name : value);
    }

    // Use the analyze endpoint if requested
    const endpoint = analyze ? '/api/upload/analyze' : '/api/upload';
    console.log('Using endpoint:', endpoint);

    const response = await api.post(endpoint, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        console.log('Upload progress:', percentCompleted + '%');
      }
    });
    
    console.log('Upload response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Upload error details:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status
    });
    throw new Error(error.response?.data?.detail || error.message || 'Failed to upload file');
  }
};

export const fetchDashboardData = async () => {
  try {
    const response = await api.get('/api/dashboard');
    return response.data;
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    throw error;
  }
};

export const fetchAnalytics = async (params) => {
  try {
    const response = await api.get('/api/analytics/expenditures', { params });
    return response.data;
  } catch (error) {
    console.error('Error fetching analytics:', error);
    throw error;
  }
};

export const fetchMCOPerformance = async () => {
  try {
    const response = await api.get('/api/analytics/mco-performance');
    return response.data;
  } catch (error) {
    console.error('Error fetching MCO performance:', error);
    throw error;
  }
};

export const fetchCostTrends = async (params) => {
  try {
    const response = await api.get('/api/analytics/cost-trends', { params });
    return response.data;
  } catch (error) {
    console.error('Error fetching cost trends:', error);
    throw error;
  }
};

export const generateReport = async (reportType, parameters) => {
  try {
    const response = await api.post('/api/reports/generate', {
      report_type: reportType,
      parameters: parameters
    });
    return response.data;
  } catch (error) {
    console.error('Error generating report:', error);
    throw error;
  }
};

export const downloadReport = async (reportId) => {
  try {
    const response = await api.get(`/api/reports/download/${reportId}`, {
      responseType: 'blob'
    });
    return response.data;
  } catch (error) {
    console.error('Error downloading report:', error);
    throw error;
  }
};

// Natural Language Query API
export const submitNaturalQuery = async (question) => {
  try {
    const response = await api.post('/api/query', { question });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.detail || 'Failed to process query');
  }
};

// Health check
export const checkAPIHealth = async () => {
  try {
    const response = await api.get('/');
    return response.data;
  } catch (error) {
    throw new Error('API is not responding');
  }
};

export default api; 