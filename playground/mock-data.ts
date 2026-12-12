export const mockData = {
  users: [
    { id: 1, name: 'Ada Lovelace', role: 'Engineering lead', status: 'online' },
    { id: 2, name: 'Linus Torvalds', role: 'Kernel maintainer', status: 'away' },
    { id: 3, name: 'Grace Hopper', role: 'Compiler engineer', status: 'online' },
    { id: 4, name: 'Margaret Hamilton', role: 'Flight software', status: 'offline' },
    { id: 5, name: 'Alan Turing', role: 'Research', status: 'online' },
  ],
  profile: {
    name: 'Ada Lovelace',
    role: 'Engineering lead',
    email: 'ada@analytical.engine',
    location: 'London, UK',
    bio: 'Writes the first algorithms anyone has ever run. Reviews every pull request twice.',
  },
  cart: [
    { id: 'seat', title: 'Pro seat', qty: 3, price: 12 },
    { id: 'storage', title: 'Extra storage (100 GB)', qty: 1, price: 5 },
  ],
  stats: [
    { label: 'Monthly active collaborators', value: '1,284' },
    { label: 'Average first response', value: '2h 14m' },
    { label: 'Pull requests awaiting review', value: '37' },
    { label: 'Deploys this week', value: '52' },
  ],
};
