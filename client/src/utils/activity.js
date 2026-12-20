const weekLabelFormatter = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', timeZone: 'UTC' });

// Converts the API's weekly counts (ISO week-start timestamps, Sunday UTC) into chart rows.
// The label is formatted in UTC so it matches the week the server counted, whatever the viewer's timezone.
export const toActivityBuckets = (weeklyActivity = []) =>
  weeklyActivity.map(({ weekStart, count }) => ({
    label: weekLabelFormatter.format(new Date(weekStart)),
    count,
  }));
