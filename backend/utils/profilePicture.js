const seedPictureMap = {
  'Trainer': 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=faces',
  'Layla Mansour': 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop&crop=faces',
};

function hashString(value = '') {
  return String(value)
    .split('')
    .reduce((acc, char) => ((acc << 5) - acc) + char.charCodeAt(0), 0);
}

function buildFallbackProfilePicture(name = 'Trainer') {
  const normalizedName = String(name || 'Trainer').trim() || 'Trainer';
  if (seedPictureMap[normalizedName]) {
    return seedPictureMap[normalizedName];
  }

  const hash = Math.abs(hashString(normalizedName));
  const gender = hash % 2 === 0 ? 'men' : 'women';
  const index = (hash % 90) + 1;
  return `https://randomuser.me/api/portraits/${gender}/${index}.jpg`;
}

function resolveProfilePicture({ trainerPicture, userPicture, name }) {
  return trainerPicture || userPicture || buildFallbackProfilePicture(name);
}

module.exports = {
  buildFallbackProfilePicture,
  resolveProfilePicture,
};
