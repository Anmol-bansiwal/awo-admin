/** The backend refuses a reason or a note shorter than 3 characters. */
export const requireText = (text = ''): string | null =>
  text.trim().length < 3 ? 'Write at least 3 characters.' : null;
