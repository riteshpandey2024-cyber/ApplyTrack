import { createContext } from 'react';

// The context object lives in its own module so AuthContext.jsx exports only the provider component.
export const AuthContext = createContext(null);
