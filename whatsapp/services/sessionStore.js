const sessions = new Map();
const activeUsers = new Map();

const DEFAULT_SESSION = {
  mode: "safe",
  lastQuery: null,
  lastLocation: null,
  updatedAt: null
};

function getSession(userId) {
  if (!sessions.has(userId)) {
    sessions.set(userId, { ...DEFAULT_SESSION, updatedAt: new Date().toISOString() });
  }
  return sessions.get(userId);
}

function updateSession(userId, patch) {
  const current = getSession(userId);
  const updated = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString()
  };
  sessions.set(userId, updated);
  return updated;
}

function registerActiveUser(userId, contact) {
  activeUsers.set(userId, {
    contact,
    lastSeenAt: new Date().toISOString()
  });
}

function getActiveUsers() {
  return Array.from(activeUsers.entries()).map(([userId, value]) => ({
    userId,
    ...value
  }));
}

module.exports = {
  getSession,
  updateSession,
  registerActiveUser,
  getActiveUsers
};
