import { APPLICATION_STATUSES, JOB_TYPES } from './constants';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// bcrypt uses only the first 72 bytes of a password, so the limit is measured in UTF-8 bytes.
const PASSWORD_MAX_BYTES = 72;
const utf8Length = (value) => new TextEncoder().encode(value).length;

export const isValidEmail = (value) => EMAIL_PATTERN.test(value.trim());

export const isHttpUrl = (value) => {
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
};

export const validateLogin = ({ email, password }) => {
  const errors = {};
  if (!email.trim()) errors.email = 'Email is required';
  else if (!isValidEmail(email)) errors.email = 'Enter a valid email address';
  if (!password) errors.password = 'Password is required';
  return errors;
};

export const validateRegister = ({ name, email, password, confirmPassword }) => {
  const errors = {};
  const trimmedName = name.trim();

  if (!trimmedName) errors.name = 'Full name is required';
  else if (trimmedName.length < 2) errors.name = 'Name must be at least 2 characters';
  else if (trimmedName.length > 80) errors.name = 'Name must be 80 characters or fewer';

  if (!email.trim()) errors.email = 'Email is required';
  else if (!isValidEmail(email)) errors.email = 'Enter a valid email address';

  if (!password) errors.password = 'Password is required';
  else if (password.length < 8) errors.password = 'Password must be at least 8 characters';
  else if (utf8Length(password) > PASSWORD_MAX_BYTES) {
    errors.password = 'Password is too long. Accented or non-Latin characters use more than one byte';
  }
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.password = 'Use at least one letter and one number';
  }

  if (!confirmPassword) errors.confirmPassword = 'Please confirm your password';
  else if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match';

  return errors;
};

export const validateApplication = (values) => {
  const errors = {};

  const company = values.company.trim();
  if (!company) errors.company = 'Company name is required';
  else if (company.length > 120) errors.company = 'Company name must be 120 characters or fewer';

  const position = values.position.trim();
  if (!position) errors.position = 'Job position is required';
  else if (position.length > 120) errors.position = 'Job position must be 120 characters or fewer';

  if (values.location.trim().length > 120) errors.location = 'Location must be 120 characters or fewer';

  if (!JOB_TYPES.includes(values.jobType)) errors.jobType = 'Choose a valid job type';
  if (!APPLICATION_STATUSES.includes(values.status)) errors.status = 'Choose a valid status';

  if (values.salary !== '') {
    const salary = Number(values.salary);
    if (!Number.isFinite(salary) || salary < 0) errors.salary = 'Salary must be a positive number';
  }

  if (!values.applicationDate) {
    errors.applicationDate = 'Application date is required';
  }

  if (values.interviewDate) {
    const interview = new Date(values.interviewDate);
    if (Number.isNaN(interview.getTime())) {
      errors.interviewDate = 'Enter a valid interview date and time';
    } else if (values.applicationDate) {
      const applied = new Date(`${values.applicationDate}T00:00:00`);
      if (interview < applied) errors.interviewDate = 'Interview cannot be before the application date';
    }
  }

  const jobUrl = values.jobUrl.trim();
  if (jobUrl && !isHttpUrl(jobUrl)) errors.jobUrl = 'Enter a full link starting with http:// or https://';

  if (values.description.trim().length > 5000) errors.description = 'Description must be 5000 characters or fewer';
  if (values.notes.trim().length > 2000) errors.notes = 'Notes must be 2000 characters or fewer';

  return errors;
};
