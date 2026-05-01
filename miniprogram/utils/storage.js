const KEYS = {
  privacyAgreed: 'privacyAgreed',
  recentInput: 'recentInput',
  latestAnalysisInput: 'latestAnalysisInput',
  latestRecommendations: 'latestRecommendations',
  volunteerSchemeItems: 'volunteerSchemeItems',
  userPreferences: 'userPreferences'
};

const LEGACY_KEYS = {
  recentInput: ['lastInput'],
  latestAnalysisInput: ['lastInput'],
  latestRecommendations: ['lastRecommendation'],
  volunteerSchemeItems: ['tempScheme'],
  userPreferences: ['lastPreferences']
};

function safeRead(key) {
  try {
    return wx.getStorageSync(key);
  } catch (e) {
    return undefined;
  }
}

function get(key, defaultValue) {
  const value = safeRead(key);
  if (value !== '' && value !== undefined && value !== null) return value;
  const aliases = LEGACY_KEYS[key] || [];
  for (const alias of aliases) {
    const aliasValue = safeRead(alias);
    if (aliasValue !== '' && aliasValue !== undefined && aliasValue !== null) return aliasValue;
  }
  return defaultValue;
}

function set(key, value) {
  try {
    wx.setStorageSync(key, value);
    return true;
  } catch (e) {
    return false;
  }
}

function remove(key) {
  try {
    wx.removeStorageSync(key);
  } catch (e) {}
}

function clearProjectData() {
  [
    KEYS.recentInput,
    KEYS.latestAnalysisInput,
    KEYS.latestRecommendations,
    KEYS.volunteerSchemeItems,
    KEYS.userPreferences,
    KEYS.privacyAgreed,
    'lastInput',
    'lastRecommendation',
    'lastPreferences',
    'tempScheme',
    'localSavedScheme'
  ].forEach(remove);
}

function clear() {
  clearProjectData();
}

module.exports = { KEYS, get, set, remove, clear, clearProjectData };

