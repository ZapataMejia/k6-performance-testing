import http from 'k6/http';
import { sleep } from 'k6';
import { Trend, Rate, Counter } from 'k6/metrics';
import { ENDPOINTS, THRESHOLDS } from '../lib/config.js';
import { checkResponse, checkListResponse, thinkTime } from '../lib/helpers.js';

const postsDuration = new Trend('posts_duration', true);
const postsFailRate = new Rate('posts_fail_rate');
const requestCount = new Counter('total_requests');

export const options = {
  stages: [
    { duration: '1m', target: 25 },   // ramp up
    { duration: '3m', target: 50 },   // steady state
    { duration: '1m', target: 0 },    // ramp down
  ],
  thresholds: {
    ...THRESHOLDS.load,
    posts_duration: ['p(95)<600'],
    posts_fail_rate: ['rate<0.02'],
  },
  tags: { testType: 'load' },
};

export default function () {
  const responses = http.batch([
    ['GET', ENDPOINTS.posts, null, { tags: { name: 'GET /posts' } }],
    ['GET', ENDPOINTS.users, null, { tags: { name: 'GET /users' } }],
  ]);

  checkListResponse(responses[0], 'GET /posts');
  checkListResponse(responses[1], 'GET /users');

  postsDuration.add(responses[0].timings.duration);
  postsFailRate.add(responses[0].status !== 200);
  requestCount.add(2);

  sleep(thinkTime(1, 2));

  // Simulate browsing a specific post
  const postId = Math.ceil(Math.random() * 100);
  const postRes = http.get(ENDPOINTS.post(postId), { tags: { name: 'GET /posts/{id}' } });
  checkResponse(postRes, 'GET /posts/{id}');

  postsDuration.add(postRes.timings.duration);
  postsFailRate.add(postRes.status !== 200);
  requestCount.add(1);

  sleep(thinkTime(1, 3));

  // Fetch comments for that post
  const commentsRes = http.get(`${ENDPOINTS.posts}/${postId}/comments`, {
    tags: { name: 'GET /posts/{id}/comments' },
  });
  checkListResponse(commentsRes, 'GET /posts/{id}/comments');
  requestCount.add(1);

  sleep(thinkTime(1, 2));
}
