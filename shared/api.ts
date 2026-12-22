/**
 * Shared code between client and server
 * Useful to share types between client and server
 * and/or small pure JS functions that can be used on both client and server
 */

/**
 * Example response type for /api/demo
 */
export interface DemoResponse {
  message: string;
}

/**
 * Response type for gesture control API
 */
export interface GestureControlResponse {
  success: boolean;
  message: string;
}

/**
 * Response type for keyboard control API
 */
export interface KeyboardControlResponse {
  success: boolean;
  message: string;
}

/**
 * Response type for voice control API
 */
export interface VoiceControlResponse {
  success: boolean;
  message: string;
}

/**
 * Response type for presentation control API
 */
export interface PresentationControlResponse {
  success: boolean;
  message: string;
}