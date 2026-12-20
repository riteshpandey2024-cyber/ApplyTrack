import { describe, expect, it } from 'vitest';
import { isHttpUrl, validateApplication, validateLogin, validateRegister } from './validators';

const validApplication = {
  company: 'Acme',
  position: 'Engineer',
  location: '',
  jobType: 'Full-time',
  salary: '',
  status: 'Applied',
  applicationDate: '2026-12-01',
  interviewDate: '',
  jobUrl: '',
  description: '',
  notes: '',
};

describe('validateLogin', () => {
  it('requires an email and a password', () => {
    expect(validateLogin({ email: '', password: '' })).toEqual({
      email: 'Email is required',
      password: 'Password is required',
    });
  });

  it('rejects a malformed email', () => {
    expect(validateLogin({ email: 'not-an-email', password: 'x' })).toEqual({ email: 'Enter a valid email address' });
  });

  it('accepts a valid email and password', () => {
    expect(validateLogin({ email: ' jane@example.com ', password: 'x' })).toEqual({});
  });
});

describe('validateRegister', () => {
  const base = { name: 'Jane Doe', email: 'jane@example.com', password: 'Password123', confirmPassword: 'Password123' };

  it('accepts a complete valid form', () => {
    expect(validateRegister(base)).toEqual({});
  });

  it('enforces the password rules the server also enforces', () => {
    expect(validateRegister({ ...base, password: 'short1', confirmPassword: 'short1' }).password).toMatch(/at least 8/);
    expect(validateRegister({ ...base, password: 'allletters', confirmPassword: 'allletters' }).password).toMatch(/letter and one number/);
    expect(validateRegister({ ...base, password: `Aa1${'x'.repeat(80)}`, confirmPassword: `Aa1${'x'.repeat(80)}` }).password).toMatch(/too long/);
  });

  it('flags a confirmation that does not match', () => {
    expect(validateRegister({ ...base, confirmPassword: 'Different1' }).confirmPassword).toBe('Passwords do not match');
  });

  it('limits passwords to 72 bytes, not characters', () => {
    const accented = 'ñ'.repeat(40) + 'a1'; // 42 characters, 82 bytes
    expect(validateRegister({ ...base, password: accented, confirmPassword: accented }).password).toMatch(/too long/);
  });

  it('enforces the name length range', () => {
    expect(validateRegister({ ...base, name: 'J' }).name).toMatch(/at least 2/);
    expect(validateRegister({ ...base, name: 'x'.repeat(81) }).name).toMatch(/80/);
  });
});

describe('validateApplication', () => {
  it('accepts a minimal valid application', () => {
    expect(validateApplication(validApplication)).toEqual({});
  });

  it('requires company and position, ignoring whitespace-only input', () => {
    const errors = validateApplication({ ...validApplication, company: '   ', position: '' });
    expect(errors.company).toBe('Company name is required');
    expect(errors.position).toBe('Job position is required');
  });

  it('rejects a negative or non-numeric salary', () => {
    expect(validateApplication({ ...validApplication, salary: '-5' }).salary).toMatch(/positive/);
    expect(validateApplication({ ...validApplication, salary: 'abc' }).salary).toMatch(/positive/);
  });

  it('rejects an interview date before the application date', () => {
    const errors = validateApplication({ ...validApplication, interviewDate: '2026-11-30T10:00' });
    expect(errors.interviewDate).toBe('Interview cannot be before the application date');
  });

  it('accepts an interview on the same day as the application', () => {
    expect(validateApplication({ ...validApplication, interviewDate: '2026-12-01T09:00' })).toEqual({});
  });

  it('rejects unknown job types and statuses that the server would reject', () => {
    const errors = validateApplication({ ...validApplication, jobType: 'Sabbatical', status: 'Ghosted' });
    expect(errors.jobType).toBeDefined();
    expect(errors.status).toBeDefined();
  });

  it('only accepts http and https job links', () => {
    expect(validateApplication({ ...validApplication, jobUrl: 'javascript:alert(1)' }).jobUrl).toMatch(/http/);
    expect(validateApplication({ ...validApplication, jobUrl: 'https://jobs.example.com/1' })).toEqual({});
  });
});

describe('isHttpUrl', () => {
  it.each([
    ['https://example.com', true],
    ['http://example.com/path?q=1', true],
    ['ftp://example.com', false],
    ['example.com', false],
    ['', false],
  ])('returns the right answer for %s', (value, expected) => {
    expect(isHttpUrl(value)).toBe(expected);
  });
});
