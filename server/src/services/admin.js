export const isAdminUser = (user, adminUserIds = []) =>
  Boolean(user && user.judge !== true && user.emailVerified === true && adminUserIds.includes(String(user._id || '')));
