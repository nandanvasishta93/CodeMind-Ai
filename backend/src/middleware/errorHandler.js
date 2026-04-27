function errorHandler(err, req, res, next) {
    const isDev = process.env.NODE_ENV !== 'production';
    // Always log full stack in development, message-only in production
    console.error('[CodeMind Error]', isDev ? err.stack || err : err.message);
    if (res.headersSent) return next(err); // Avoid crash on already-streaming (SSE) responses
    res.status(err.status || 500).json({
        error: err.message || 'Internal server error',
        ...(isDev && { stack: err.stack }),
    });
}

module.exports = errorHandler;

