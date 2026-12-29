export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1',
  appName: import.meta.env.VITE_APP_NAME || 'University Tender Management System',
  universityName: import.meta.env.VITE_UNIVERSITY_NAME || 'Meridian State University',
  // Production MUST never silently fall back to mock data
  useMockApi:
    import.meta.env.MODE !== 'production'
      ? import.meta.env.VITE_USE_MOCK_API !== 'false'
      : import.meta.env.VITE_USE_MOCK_API === 'true',
  defaultTimezone: import.meta.env.VITE_DEFAULT_TIMEZONE || 'UTC',
  maxUploadMb: Number(import.meta.env.VITE_MAX_UPLOAD_MB || 25),
} as const;
