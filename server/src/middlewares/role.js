export const requireRole = (allowedRoles = []) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Akses ditolak. Peran Anda tidak memiliki izin untuk aksi ini.',
      });
    }
    next();
  };
};
