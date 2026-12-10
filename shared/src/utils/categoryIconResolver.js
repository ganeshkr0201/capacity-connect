const TRUSTED_ICON_HOSTS = new Set(['cdn-icons-png.flaticon.com', 'img.icons8.com']);

const TOPIC_ENTRIES = [
  {
    aliases: ['javascript', 'js', 'ecmascript'],
    title: 'JavaScript',
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/5968/5968292.png',
  },
  {
    aliases: ['artificial intelligence', 'ai', 'generative ai', 'genai', 'agentic ai'],
    title: 'Artificial Intelligence',
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/8637/8637099.png',
  },
  {
    aliases: ['python', 'py'],
    title: 'Python',
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/5968/5968350.png',
  },
  {
    aliases: ['react', 'reactjs', 'react.js'],
    title: 'React',
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/1126/1126012.png',
  },
  {
    aliases: ['node', 'nodejs', 'node.js'],
    title: 'Node.js',
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/919/919825.png',
  },
  {
    aliases: ['java'],
    title: 'Java',
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/226/226777.png',
  },
  {
    aliases: ['c++', 'cpp'],
    title: 'C++',
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/6132/6132222.png',
  },
  {
    aliases: ['html', 'css', 'html/css', 'web development', 'frontend'],
    title: 'Web Development',
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/732/732212.png',
  },
  {
    aliases: ['sql', 'database', 'databases', 'database / sql', 'mongodb', 'postgresql'],
    title: 'Database / SQL',
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/4248/4248443.png',
  },
  {
    aliases: ['data science', 'data analytics', 'analytics'],
    title: 'Data Science',
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/2103/2103633.png',
  },
  {
    aliases: ['machine learning', 'ml', 'deep learning'],
    title: 'Machine Learning',
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/2103/2103658.png',
  },
  {
    aliases: ['cloud', 'cloud computing', 'cloud engineering', 'aws', 'azure', 'gcp'],
    title: 'Cloud Computing',
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/4116/4116358.png',
  },
  {
    aliases: ['devops', 'docker', 'kubernetes', 'ci/cd'],
    title: 'DevOps',
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/919/919853.png',
  },
  {
    aliases: ['cybersecurity', 'cyber security', 'security', 'cloud security'],
    title: 'Cybersecurity',
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/2092/2092663.png',
  },
  {
    aliases: ['ui/ux', 'ui ux', 'ux', 'design'],
    title: 'UI/UX Design',
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/1055/1055687.png',
  },
];

const TOPIC_BY_ALIAS = new Map();
for (const entry of TOPIC_ENTRIES) {
  for (const alias of entry.aliases) {
    TOPIC_BY_ALIAS.set(alias, entry);
  }
}

function normalizeTopic(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function findTopicEntry(raw) {
  const normalized = normalizeTopic(raw);
  if (!normalized) return null;
  if (TOPIC_BY_ALIAS.has(normalized)) {
    return TOPIC_BY_ALIAS.get(normalized);
  }
  for (const entry of TOPIC_ENTRIES) {
    if (entry.aliases.some((alias) => normalized.includes(alias) && alias.length >= 4)) {
      return entry;
    }
  }
  return null;
}

export function isTrustedIconUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' && TRUSTED_ICON_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

export function formatCategoryTitle(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  const entry = findTopicEntry(trimmed);
  if (entry && entry.title.toLowerCase() === normalizeTopic(trimmed)) {
    return entry.title;
  }
  return trimmed;
}

export function resolveCategoryIconUrl(raw) {
  const entry = findTopicEntry(raw);
  if (!entry) return null;
  return isTrustedIconUrl(entry.iconUrl) ? entry.iconUrl : null;
}
