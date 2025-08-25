import { Request, Response, NextFunction } from 'express';
import { storage } from './storage';

// Admin authentication middleware
export async function adminAuthMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    
    // Check for Authorization header
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        error: 'Unauthorized access. Admin token required.',
        code: 'NO_TOKEN'
      });
    }

    const token = authHeader.substring(7);
    
    // For now, use a simple admin token check
    // In production, this should use JWT tokens with expiration
    const adminToken = process.env.ADMIN_TOKEN || 'admin-secret-2024';
    
    if (token !== adminToken) {
      return res.status(401).json({ 
        error: 'Invalid admin token.',
        code: 'INVALID_TOKEN'
      });
    }

    // Optional: Add additional admin user validation here
    // const adminUserId = req.headers['x-admin-user-id'] as string;
    // if (adminUserId) {
    //   const user = await storage.getUser(adminUserId);
    //   if (!user || !user.isAdmin) {
    //     return res.status(403).json({ error: 'Access denied. Admin privileges required.' });
    //   }
    // }

    // Log admin access for security audit
    console.log(`🔐 Admin access granted - ${req.method} ${req.path} from IP: ${req.ip}`);
    
    next();
  } catch (error) {
    console.error('❌ Admin auth middleware error:', error);
    res.status(500).json({ 
      error: 'Authentication service error',
      code: 'AUTH_ERROR'
    });
  }
}

// Rate limiting for admin operations
export function adminRateLimitMiddleware(req: Request, res: Response, next: NextFunction) {
  // Simple in-memory rate limiting for admin operations
  const adminRateLimit = new Map<string, { count: number; resetTime: number }>();
  const clientId = req.ip || 'unknown';
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute window
  const maxRequests = 30; // 30 requests per minute for admin operations
  
  const clientData = adminRateLimit.get(clientId);
  
  if (!clientData || now > clientData.resetTime) {
    // Reset or create new entry
    adminRateLimit.set(clientId, { count: 1, resetTime: now + windowMs });
    next();
  } else if (clientData.count < maxRequests) {
    // Increment count
    clientData.count++;
    next();
  } else {
    // Rate limit exceeded
    res.status(429).json({ 
      error: 'Too many admin requests. Please try again later.',
      code: 'RATE_LIMITED'
    });
  }
}

// Audit logging middleware for admin actions
export function auditLogMiddleware(req: Request, res: Response, next: NextFunction) {
  const originalJson = res.json;
  
  res.json = function(body) {
    // Log all admin actions for security audit
    const logData = {
      timestamp: new Date().toISOString(),
      method: req.method,
      path: req.path,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      body: req.method === 'POST' || req.method === 'PUT' ? req.body : undefined,
      params: req.params,
      query: req.query,
      statusCode: res.statusCode
    };
    
    console.log(`📋 Admin audit log:`, JSON.stringify(logData, null, 2));
    
    return originalJson.call(this, body);
  };
  
  next();
}