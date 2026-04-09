/**
 * Utility function to merge class names conditionally
 * @param {...any} classes - Class names to merge
 * @returns {string} Merged class names
 */
export function cn(...classes) {
  return classes
    .filter(Boolean)
    .map(cls => 
      typeof cls === 'string' ? cls.trim() : 
      typeof cls === 'object' && cls !== null ? 
        Object.entries(cls)
          .filter(([, condition]) => condition)
          .map(([className]) => className)
          .join(' ') 
        : ''
    )
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}