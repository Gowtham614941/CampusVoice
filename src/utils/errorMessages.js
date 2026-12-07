/**
 * Centralized human-readable error message mapper.
 * Prevents raw technical/network/database exceptions from reaching the UI.
 */

export function getFriendlyErrorMessage(error, context = 'general') {
  const raw =
    typeof error === 'string'
      ? error
      : error?.message || error?.error_description || '';
  const msg = raw.toLowerCase();

  // 1. Network & Connectivity
  if (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('load failed') ||
    msg.includes('err_internet_disconnected') ||
    msg.includes('network request failed')
  ) {
    return 'Unable to connect right now. Please check your internet connection and try again.';
  }

  // 2. Authentication — Invalid Credentials
  if (msg.includes('invalid login credentials')) {
    return 'The email address or password you entered is incorrect. Please try again.';
  }

  // 3. Authentication — Unverified Email
  if (msg.includes('email not confirmed')) {
    return 'Please verify your college email address using the link sent to your inbox before logging in.';
  }

  // 4. Registration — Duplicate Email
  if (msg.includes('user already registered') || msg.includes('already exists')) {
    return 'An account with this college email already exists. Please sign in instead.';
  }

  // 5. Registration — Weak Password
  if (msg.includes('password should be at least')) {
    return 'Please choose a stronger password with at least 8 characters.';
  }

  // 6. Session Expired
  if (
    msg.includes('jwt expired') ||
    msg.includes('session_not_found') ||
    msg.includes('refresh_token_not_found')
  ) {
    return 'Your session has expired for security. Please sign in again to continue.';
  }

  // 7. Rate Limiting
  if (
    msg.includes('rate limit') ||
    msg.includes('too many requests') ||
    msg.includes('429')
  ) {
    return 'Too many attempts in a short time. Please wait a moment and try again.';
  }

  // 8. Access & Permissions
  if (
    msg.includes('row-level security') ||
    msg.includes('permission denied') ||
    msg.includes('401') ||
    msg.includes('403')
  ) {
    return 'You do not have permission to perform this action.';
  }

  // 9. File Upload Errors
  if (
    msg.includes('2 mb') ||
    msg.includes('jpg, png, and webp') ||
    msg.includes('file size') ||
    msg.includes('mime')
  ) {
    return 'Unable to upload image. Please select a JPG, PNG, or WebP file under 2 MB.';
  }

  // 10. Context-Specific Fallbacks
  switch (context) {
    case 'submit_complaint':
      return "We couldn't submit your complaint right now. Your details are still on screen—please try again.";
    case 'load_data':
      return 'Unable to load records at the moment. Please refresh or try again.';
    case 'update_status':
      return 'Changes could not be saved. Please try updating the ticket again.';
    case 'feedback':
      return 'Unable to submit your feedback right now. Please try again shortly.';
    case 'profile':
      return 'Unable to update your account details. Please try again.';
    default:
      return 'Something went wrong while processing your request. Please try again shortly.';
  }
}
