// Converts an Axios error into one shape the UI can display, without exposing server internals.
// `fieldErrors` maps form field names to messages, using the `errors` array from the API.
export const toApiError = (error) => {
  const response = error?.response;
  const body = response?.data;
  const status = response?.status ?? null;
  const fieldErrors = {};

  for (const detail of body?.errors || []) {
    if (detail.field && !fieldErrors[detail.field]) {
      fieldErrors[detail.field] = detail.message;
    }
  }

  let message;
  if (!response) {
    // No response at all: either the request timed out or the server could not be reached.
    message =
      error?.code === 'ECONNABORTED'
        ? 'The server took too long to respond. Please try again.'
        : 'Cannot reach the server. Check your connection and try again.';
  } else if (status === 503) {
    message = 'The service is temporarily unavailable. Please try again shortly.';
  } else if (status >= 500) {
    message = 'Something went wrong on our side. Please try again.';
  } else if (body?.message) {
    message = body.message;
  } else {
    message = 'Something went wrong. Please try again.';
  }

  return {
    message,
    status,
    code: body?.code ?? null,
    fieldErrors,
  };
};
