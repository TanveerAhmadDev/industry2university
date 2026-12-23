const notFound = (req, res) =>
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err.status) return res.status(err.status).json({ message: err.message });

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'That is too large to send' });
  }

  // PostgreSQL errors
  if (err.code === '23505') {
    return res.status(409).json({ message: 'This record already exists' });
  }
  if (err.code === '23503') {
    return res.status(400).json({ message: 'Referenced record does not exist or is not allowed' });
  }
  if (err.code === '22P02' || err.code === '22007') {
    return res.status(400).json({ message: 'Invalid value in request' });
  }

  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
};

module.exports = { notFound, errorHandler };
