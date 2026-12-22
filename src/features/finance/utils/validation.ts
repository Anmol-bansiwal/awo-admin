/** The backend refuses a reason or a note shorter than 3 characters. */
export const requireText = (text = '', message = 'Write at least 3 characters.'): string | null =>
  text.trim().length < 3 ? message : null;
