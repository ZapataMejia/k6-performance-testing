export const BASE_URL = __ENV.BASE_URL || 'https://jsonplaceholder.typicode.com';

export const THRESHOLDS = {
  smoke: {
    http_req_duration: ['p(95)<500', 'p(99)<1000'],
    http_req_failed: ['rate<0.01'],
  },
  load: {
    http_req_duration: ['p(95)<500', 'p(99)<1500'],
    http_req_failed: ['rate<0.01'],
    http_reqs: ['rate>10'],
  },
  stress: {
    http_req_duration: ['p(95)<1000', 'p(99)<2000'],
    http_req_failed: ['rate<0.05'],
  },
  spike: {
    http_req_duration: ['p(95)<2000'],
    http_req_failed: ['rate<0.10'],
  },
  soak: {
    http_req_duration: ['p(95)<500', 'p(99)<1500'],
    http_req_failed: ['rate<0.01'],
  },
};

export const ENDPOINTS = {
  posts: `${BASE_URL}/posts`,
  comments: `${BASE_URL}/comments`,
  users: `${BASE_URL}/users`,
  todos: `${BASE_URL}/todos`,
  post: (id) => `${BASE_URL}/posts/${id}`,
  user: (id) => `${BASE_URL}/users/${id}`,
};
