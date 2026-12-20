import { toDateInputValue, toDateTimeInputValue } from './formatters';

// Form state is stored as strings, which is what inputs produce. These helpers convert it to and from API shapes.

export const emptyFormValues = () => ({
  company: '',
  position: '',
  location: '',
  jobType: 'Full-time',
  salary: '',
  status: 'Applied',
  applicationDate: toDateInputValue(new Date()),
  interviewDate: '',
  jobUrl: '',
  description: '',
  notes: '',
});

export const toFormValues = (application) => ({
  company: application.company || '',
  position: application.position || '',
  location: application.location || '',
  jobType: application.jobType || 'Full-time',
  salary: application.salary ?? '',
  status: application.status || 'Applied',
  applicationDate: toDateInputValue(application.applicationDate),
  interviewDate: toDateTimeInputValue(application.interviewDate),
  jobUrl: application.jobUrl || '',
  description: application.description || '',
  notes: application.notes || '',
});

const toIsoOrNull = (value) => (value ? new Date(value).toISOString() : null);

const toIsoStartOfDay = (value) => new Date(`${value}T00:00:00`).toISOString();

// Clearing an optional field sends null, which clears it on the server.
export const toPayload = (values) => ({
  company: values.company.trim(),
  position: values.position.trim(),
  location: values.location.trim(),
  jobType: values.jobType,
  salary: values.salary === '' ? null : Number(values.salary),
  status: values.status,
  applicationDate: toIsoStartOfDay(values.applicationDate),
  interviewDate: toIsoOrNull(values.interviewDate),
  jobUrl: values.jobUrl.trim(),
  description: values.description.trim(),
  notes: values.notes.trim(),
});
