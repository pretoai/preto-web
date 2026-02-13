// API Service Layer for Preto.ai
// This layer provides a clean interface to swap between mock data and real backend API

import { MockDataService } from './mockData';

// Profile operations
export const getProfile = MockDataService.getProfile.bind(MockDataService);
export const getWorkspaceProfiles = MockDataService.getWorkspaceProfiles.bind(MockDataService);
export const updateProfileRole = MockDataService.updateProfileRole.bind(MockDataService);

// Workspace operations
export const getWorkspace = MockDataService.getWorkspace.bind(MockDataService);
export const updateWorkspace = MockDataService.updateWorkspace.bind(MockDataService);

// API Keys operations
export const getApiKeys = MockDataService.getApiKeys.bind(MockDataService);
export const createApiKey = MockDataService.createApiKey.bind(MockDataService);
export const revokeApiKey = MockDataService.revokeApiKey.bind(MockDataService);

// Request operations
export const getRequests = MockDataService.getRequests.bind(MockDataService);
export const getRequest = MockDataService.getRequest.bind(MockDataService);
export const getRequestCount = MockDataService.getRequestCount.bind(MockDataService);

// KPI operations
export const getKPIData = MockDataService.getKPIData.bind(MockDataService);

// Usage breakdown operations
export const getUsageByModel = MockDataService.getUsageByModel.bind(MockDataService);
export const getUsageByFeature = MockDataService.getUsageByFeature.bind(MockDataService);
export const getDailySpend = MockDataService.getDailySpend.bind(MockDataService);

// Recommendation operations
export const getRecommendations = MockDataService.getRecommendations.bind(MockDataService);
export const getRecommendation = MockDataService.getRecommendation.bind(MockDataService);
export const updateRecommendationStatus = MockDataService.updateRecommendationStatus.bind(MockDataService);

// Alert operations
export const getAlerts = MockDataService.getAlerts.bind(MockDataService);
export const getAlert = MockDataService.getAlert.bind(MockDataService);
export const createAlert = MockDataService.createAlert.bind(MockDataService);
export const updateAlert = MockDataService.updateAlert.bind(MockDataService);
export const deleteAlert = MockDataService.deleteAlert.bind(MockDataService);
export const getAlertHistory = MockDataService.getAlertHistory.bind(MockDataService);

// Team invitation operations
export const getTeamInvitations = MockDataService.getTeamInvitations.bind(MockDataService);
export const createTeamInvitation = MockDataService.createTeamInvitation.bind(MockDataService);
export const deleteTeamInvitation = MockDataService.deleteTeamInvitation.bind(MockDataService);

/**
 * Future: To connect to a real backend API, replace MockDataService with real HTTP client:
 *
 * Example:
 * import { httpClient } from './httpClient';
 *
 * export const getProfile = (userId: string) =>
 *   httpClient.get(`/api/profiles/${userId}`);
 *
 * Or use environment toggle:
 * const USE_MOCK = import.meta.env.VITE_USE_MOCK_DATA === 'true';
 * export const getProfile = USE_MOCK
 *   ? MockDataService.getProfile
 *   : APIService.getProfile;
 */
