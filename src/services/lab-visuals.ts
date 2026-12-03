// Visual hints only: the provider remains the source of all clinical information.
export type LabVisual = { icon: string; foreground: string; background: string; highlight: string };

const rules: { match: RegExp; icon: string; foreground: string; background: string; highlight: string }[] = [
  { match: /glucose|blood sugar|hba1c|diabet/i, icon: 'diabetes', foreground: '#D94B2B', background: '#FFF0E7', highlight: '#FFC0A6' },
  { match: /haemoglobin|hemoglobin|anaemia|anemia|blood|cbc|haemat|hemat/i, icon: 'water', foreground: '#D82748', background: '#FFE8EE', highlight: '#FFC4D0' },
  { match: /heart|cardiac|cholesterol|lipid/i, icon: 'heart-pulse', foreground: '#D42B57', background: '#FDE8F0', highlight: '#FFB7C9' },
  { match: /kidney|renal|creatinine|urine|uric/i, icon: 'water-sync', foreground: '#1689B7', background: '#E1F4FA', highlight: '#A4DFEF' },
  { match: /liver|hepatic|hepatitis/i, icon: 'medical-bag', foreground: '#C6542D', background: '#FFF0E4', highlight: '#FFD0A5' },
  { match: /thyroid|hormone/i, icon: 'molecule', foreground: '#7F40C5', background: '#F1E5FC', highlight: '#DCBDF7' },
  { match: /vitamin|nutrition|calcium|iron/i, icon: 'pill', foreground: '#D36E11', background: '#FFF0D9', highlight: '#FFCF86' },
  { match: /infection|virus|bacteria|dengue|malaria/i, icon: 'bacteria', foreground: '#9042CC', background: '#F0E4FC', highlight: '#DAB6F6' },
  { match: /women|female|pregnan|antenatal|fertility/i, icon: 'human-female', foreground: '#CD3C88', background: '#FCE7F3', highlight: '#F5B8DB' },
  { match: /bone|arthritis|joint/i, icon: 'bone', foreground: '#5B65C6', background: '#E9ECFF', highlight: '#C4CCFF' },
  { match: /allergy|asthma|lung|respiratory/i, icon: 'lungs', foreground: '#008C87', background: '#E1F7F4', highlight: '#A1E2DA' },
  { match: /package|full body|wellness|health check/i, icon: 'clipboard-pulse', foreground: '#7540C2', background: '#EFE7FC', highlight: '#D1BCF3' },
];

const fallback: LabVisual = { icon: 'test-tube', foreground: '#7420A1', background: '#F1E6F9', highlight: '#DDBCF0' };

export function labVisual(name: string, category = ''): LabVisual {
  // Test name takes precedence; categories fill in when the name is generic.
  const find = (value: string) => rules.find(rule => rule.match.test(value));
  const rule = find(name || '') || find(category || '');
  return rule ? { icon: rule.icon, foreground: rule.foreground, background: rule.background, highlight: rule.highlight } : fallback;
}
