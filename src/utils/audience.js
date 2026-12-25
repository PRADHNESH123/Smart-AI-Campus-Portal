export const STUDENT_YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

export function sortYears(years = []) {
  const unique = Array.from(new Set((years || []).filter((y) => STUDENT_YEARS.includes(y))));
  return STUDENT_YEARS.filter((y) => unique.includes(y));
}

export function formatAudienceLabel(audienceType = 'all', targetYears = []) {
  if (audienceType === 'faculty') return 'Faculty Only';
  if (audienceType !== 'students') return 'All (Students & Faculty)';

  const sorted = sortYears(targetYears);
  if (sorted.length === 0 || sorted.length === STUDENT_YEARS.length) {
    return 'All Students';
  }
  if (sorted.length === 1) {
    return `${sorted[0]} Students`;
  }
  const shortNames = sorted.map((y) => y.replace(' Year', ''));
  if (shortNames.length === 2) {
    return `${shortNames[0]} & ${shortNames[1]} Year Students`;
  }
  return `${shortNames.slice(0, -1).join(', ')} & ${shortNames[shortNames.length - 1]} Year Students`;
}

export function resolveAudience(item = {}) {
  if (item.audienceType === 'faculty') {
    return {
      audienceType: 'faculty',
      targetYears: [],
      label: item.audience || 'Faculty Only'
    };
  }

  if (item.audienceType === 'students') {
    const sorted = sortYears(item.targetYears);
    return {
      audienceType: 'students',
      targetYears: sorted,
      label: item.audience || formatAudienceLabel('students', sorted)
    };
  }

  if (item.audienceType === 'all') {
    return {
      audienceType: 'all',
      targetYears: [],
      label: item.audience || 'All (Students & Faculty)'
    };
  }

  // Backward compatibility for legacy announcements/notifications with string labels only
  const raw = (item.audience || item.target || '').trim();
  const lower = raw.toLowerCase();

  if (!raw || (lower.includes('student') && lower.includes('faculty')) || lower === 'all') {
    return {
      audienceType: 'all',
      targetYears: [],
      label: raw || 'All (Students & Faculty)'
    };
  }

  if (lower.includes('faculty') && !lower.includes('student')) {
    return {
      audienceType: 'faculty',
      targetYears: [],
      label: raw || 'Faculty Only'
    };
  }

  const matchedYears = STUDENT_YEARS.filter((y) => {
    const num = y.split(' ')[0].toLowerCase(); // "1st", "2nd", "3rd", "4th"
    return lower.includes(num);
  });

  if (matchedYears.length > 0 || lower.includes('student')) {
    return {
      audienceType: 'students',
      targetYears: matchedYears,
      label: raw || formatAudienceLabel('students', matchedYears)
    };
  }

  return {
    audienceType: 'all',
    targetYears: [],
    label: raw || 'All (Students & Faculty)'
  };
}

export function isVisibleToStudent(item, studentYear) {
  const { audienceType, targetYears } = resolveAudience(item);
  if (audienceType === 'faculty') return false;
  if (audienceType === 'all') return true;
  if (!targetYears || targetYears.length === 0 || targetYears.length === STUDENT_YEARS.length) {
    return true;
  }
  const normalized = (studentYear || '').trim().toLowerCase();
  return targetYears.some((y) => y.toLowerCase() === normalized);
}

export function isVisibleToFaculty(item) {
  const { audienceType } = resolveAudience(item);
  return audienceType === 'all' || audienceType === 'faculty';
}

export function getAudienceBadgeColors(item) {
  const { audienceType, targetYears } = resolveAudience(item);
  if (audienceType === 'faculty') {
    return { bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' };
  }
  if (audienceType === 'students' && targetYears.length > 0 && targetYears.length < STUDENT_YEARS.length) {
    return { bg: '#fef3c7', color: '#b45309', border: '#fde68a' };
  }
  if (audienceType === 'students') {
    return { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' };
  }
  return { bg: '#e0e7ff', color: '#4338ca', border: '#c7d2fe' };
}
