/**
 * Map a crypto Result error object to a translated user-facing message.
 * @param {(key: string, params?: Record<string, unknown>) => string} t
 * @param {{ ok: false, errorKey: string, errorParams?: Record<string, unknown> } | string} resultOrKey
 * @returns {string}
 */
export function getErrorMessage(t, resultOrKey) {
  if (!resultOrKey) return t('errors.unexpected');
  if (typeof resultOrKey === 'string') return t(resultOrKey);
  if (resultOrKey.errorKey) {
    return t(resultOrKey.errorKey, resultOrKey.errorParams || {});
  }
  return t('errors.unexpected');
}
