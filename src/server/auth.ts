import type { User } from 'wasp/entities';

/**
 * Check if user is approved
 */
export const checkUserApproval = (user: User): void => {
  if (!user.isApproved) {
    throw new Error('Your account is pending approval. Please contact the administrator.');
  }
};

/**
 * Check if user is admin
 */
export const checkIsAdmin = (user: User): void => {
  if (user.role !== 'ADMIN') {
    throw new Error('Access denied. Admin privileges required.');
  }
};

/**
 * Check if user is admin and approved
 */
export const checkAdminAccess = (user: User): void => {
  checkUserApproval(user);
  checkIsAdmin(user);
};
