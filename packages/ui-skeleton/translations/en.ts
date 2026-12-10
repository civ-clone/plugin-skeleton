import i18next from 'i18next';

i18next.addResources('en', 'addon', {
  'skeleton.name': 'Skeleton',
  'skeleton.description':
    'Cities gather lore, and Scribes record it: the smallest plugin that touches everything.',
});

i18next.addResources('en', 'unit', {
  'Scribe.name': 'Scribe',
  'Action.Chronicle.name': 'Chronicle the city',
});

i18next.addResources('en', 'yield', {
  'Lore.name': 'Lore',
});

i18next.addResources('en', 'default', {
  'Civilopedia.name.Lore': 'Lore',
  'Civilopedia.text.Lore':
    'Every city gathers a point of lore a turn. A Scribe in one of your cities can chronicle it, adding 10 lore and retiring.',
});
