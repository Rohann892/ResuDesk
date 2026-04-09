import React, { useEffect, useState, createContext, useContext } from "react";
import axiosInstance from "../utils/axiosInstance";
import { API_PATHS } from "../utils/apiPaths";

export const UserContext = createContext();

// Custom hook to use the UserContext
export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resumeCount, setResumeCount] = useState(0);

  useEffect(() => {
    const accessToken = localStorage.getItem("accessToken");
    if (!accessToken) {
      setLoading(false);
      return;
    }

    const fetchUser = async () => {
      try {
        const response = await axiosInstance.get(API_PATHS.AUTH.GET_PROFILE);
        const userData = response.data;
        // Add token to user data for components that need it
        userData.token = accessToken;
        setUser(userData);
      } catch (error) {
        // Only clear user data if it's a real auth error, not a network error
        if (error.response?.status === 401) {
          clearUserData();
        } else {
          // Try to get user from localStorage as fallback
          const storedUser = localStorage.getItem("user");
          if (storedUser) {
            try {
              const parsedUser = JSON.parse(storedUser);
              parsedUser.token = accessToken;
              setUser(parsedUser);
            } catch (parseError) {
              clearUserData();
            }
          }
        }
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  const updateUser = (userData) => {
    setUser(userData);
    if (userData.token) {
      localStorage.setItem("accessToken", userData.token);
      // Store user data with token for billing components
      const userWithToken = { ...userData, token: userData.token };
      setUser(userWithToken);
    }
    setLoading(false);
  };

  const clearUserData = () => {
    setUser(null);
    setResumeCount(0);
    localStorage.removeItem("accessToken");
    // localStorage.removeItem("user"); // remove if unused
  };

  const fetchResumeCount = async () => {
    if (!user) return;
    try {
      const response = await axiosInstance.get(API_PATHS.RESUMES.GET_ALL);
      setResumeCount(response.data.length || 0);
    } catch (error) {
      console.error("Error fetching resume count:", error);
      if (error.response) {
        console.error("Resume fetch error details:", error.response.status, error.response.data);
      } else if (error.request) {
        console.error("Network error fetching resumes - backend not responding");
      }
      // Set resume count to 0 on error to avoid blocking user actions
      setResumeCount(0);
    }
  };

  const canCreateResume = () => {
    if (!user) return false;
    if (user.plan === 'lifetime' || user.isPremium || user.isTrialActive) {
      return true;
    }
    return resumeCount < 3;
  };

  const needsBillingUpgrade = () => {
    if (!user) return false;
    if (user.plan === 'lifetime' || user.isPremium || user.isTrialActive) {
      return false;
    }
    return resumeCount >= 3;
  };

  return (
    <UserContext.Provider value={{ 
      user, 
      loading, 
      resumeCount,
      updateUser, 
      clearUserData, 
      fetchResumeCount, 
      canCreateResume, 
      needsBillingUpgrade 
    }}>
      {children}
    </UserContext.Provider>
  );
};
