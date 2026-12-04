// Earlier editions stored department labels and several phones in a single field.
export function normalizeContacts(fest) {
  const groups = { publicity: [], sponsorship: [], general: [] };
  let team = 'general';
  for (const field of [fest.contactPhone, ...(fest.additionalPhones || [])]) {
    const parts = String(field || '').split(/#?\s*(?:for\s+)?(publicity|sponsorship)\s*:/ig);
    parts.forEach((part, i) => {
      if (i % 2) { team = part.toLowerCase(); return; }
      for (const raw of part.split(/\|+|[,;\n]/)) {
        const phone = raw.trim(), digits = phone.replace(/\D/g, '');
        if (/^\+?[\d ()-]+$/.test(phone) && digits.length >= 7 && digits.length <= 15 && !/^(?:91)?0+$/.test(digits)) {
          if (!groups[team].some(p => p.replace(/\D/g, '') === digits)) groups[team].push(phone);
        }
      }
    });
  }
  let email = fest.contactEmail || '';
  const result = {};
  for (const key of ['publicity', 'sponsorship']) {
    const assigned = !fest[key] && email.toLowerCase().includes(key) && groups[key].length > 0;
    result[key] = fest[key] || { email: assigned ? email : '', phones: groups[key] };
    if (assigned) email = '';
  }
  return { ...result, contactEmail: email, contactPhone: groups.general[0] || '', additionalPhones: groups.general.slice(1) };
}

export function contactGroups(fest) {
  if (!fest) return [];
  return [
    { label: 'Sponsorship', ...fest.sponsorship },
    { label: 'Publicity', ...fest.publicity },
    { label: 'General enquiries', email: fest.contactEmail, phones: [fest.contactPhone, ...(fest.additionalPhones || [])].filter(Boolean) },
  ].filter(group => group.email || group.phones?.length);
}
