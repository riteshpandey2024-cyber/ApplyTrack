import { describe, expect, it } from 'vitest';
import { toFormValues, toPayload } from './applicationPayload';

const form = {
  company: '  Acme  ',
  position: ' Engineer ',
  location: ' Remote ',
  jobType: 'Contract',
  salary: '',
  status: 'Interview',
  applicationDate: '2026-12-01',
  interviewDate: '',
  jobUrl: ' https://acme.example.com/jobs/1 ',
  description: ' Build APIs ',
  notes: '',
};

describe('toPayload', () => {
  it('trims text fields and converts salary to a number or null', () => {
    const payload = toPayload({ ...form, salary: '120000' });
    expect(payload.company).toBe('Acme');
    expect(payload.jobUrl).toBe('https://acme.example.com/jobs/1');
    expect(payload.salary).toBe(120000);
    expect(toPayload(form).salary).toBeNull();
  });

  it('sends the application date as an ISO timestamp at local midnight', () => {
    const payload = toPayload(form);
    expect(new Date(payload.applicationDate).getTime()).toBe(new Date('2026-12-01T00:00:00').getTime());
  });

  it('sends null for an empty interview date so clearing it works on update', () => {
    expect(toPayload(form).interviewDate).toBeNull();
  });

  it('converts a filled interview date to an ISO timestamp', () => {
    const payload = toPayload({ ...form, interviewDate: '2026-12-10T14:30' });
    expect(new Date(payload.interviewDate).getTime()).toBe(new Date('2026-12-10T14:30').getTime());
  });
});

describe('toFormValues', () => {
  it('turns a saved record into form strings, with empty strings for missing optional fields', () => {
    const values = toFormValues({
      company: 'Acme',
      position: 'Engineer',
      salary: null,
      applicationDate: '2026-12-01T00:00:00.000Z',
      interviewDate: null,
    });

    expect(values.salary).toBe('');
    expect(values.interviewDate).toBe('');
    expect(values.location).toBe('');
    expect(values.jobType).toBe('Full-time');
    expect(typeof values.applicationDate).toBe('string');
  });
});
