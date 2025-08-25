import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';

interface AdminAuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (token: string) => Promise<boolean>;
  logout: () => void;
}

// Simple admin token storage
const ADMIN_TOKEN_KEY = 'admin_token';
const ADMIN_SESSION_KEY = 'admin_session';

export function useAdminAuth(): AdminAuthState {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check if admin token exists and is valid
  const checkAdminAuth = async (): Promise<boolean> => {
    try {
      const token = localStorage.getItem(ADMIN_TOKEN_KEY);
      const session = localStorage.getItem(ADMIN_SESSION_KEY);
      
      if (!token || !session) {
        return false;
      }

      // Check if session is expired (24 hour expiry)
      const sessionData = JSON.parse(session);
      if (Date.now() > sessionData.expires) {
        localStorage.removeItem(ADMIN_TOKEN_KEY);
        localStorage.removeItem(ADMIN_SESSION_KEY);
        return false;
      }

      // Test token validity with a simple admin endpoint
      const response = await fetch('/api/admin/tasks', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      return response.status === 200;
    } catch (error) {
      console.error('Admin auth check failed:', error);
      return false;
    }
  };

  // Verify authentication on component mount
  useEffect(() => {
    checkAdminAuth()
      .then(isValid => {
        setIsAuthenticated(isValid);
        setIsLoading(false);
        if (!isValid) {
          setError('Authentication required');
        }
      })
      .catch(err => {
        setIsAuthenticated(false);
        setIsLoading(false);
        setError('Authentication check failed');
      });
  }, []);

  const login = async (token: string): Promise<boolean> => {
    try {
      setIsLoading(true);
      setError(null);

      // Test token validity
      const response = await fetch('/api/admin/tasks', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.status === 200) {
        // Store token and session
        localStorage.setItem(ADMIN_TOKEN_KEY, token);
        localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({
          loginTime: Date.now(),
          expires: Date.now() + (24 * 60 * 60 * 1000) // 24 hours
        }));
        
        setIsAuthenticated(true);
        setIsLoading(false);
        return true;
      } else {
        setError('Invalid admin token');
        setIsLoading(false);
        return false;
      }
    } catch (error) {
      setError('Login failed');
      setIsLoading(false);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem(ADMIN_SESSION_KEY);
    setIsAuthenticated(false);
    setError(null);
  };

  return {
    isAuthenticated,
    isLoading,
    error,
    login,
    logout
  };
}