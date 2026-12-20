// Runs before each test file. Values are forced so tests never use real secrets or databases.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-secret-that-is-at-least-32-characters-long';
process.env.JWT_EXPIRES_IN = '1h';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/applytrack_unused_in_tests';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.BCRYPT_SALT_ROUNDS = '10';
