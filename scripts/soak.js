import http from 'k6/http';
import { sleep } from 'k6';
import { Trend, Rate, Counter } from 'k6/metrics';
import { ENDPOINTS, THRESHOLDS } from '../lib/config.js';
import { checkResponse, checkListResponse, thinkTime } from '../lib/helpers.js';

const soakReqDuration = new Trend('soak_req_duration', true);
const soakErrors = new Rate('soak_error_rate');
const soakIterations = new Counter('soak_iterations');

export const options = {
  stages: [
    { duration: '2m', target: 30 },    // ramp up
    { duration: '26m', target: 30 },   // sustained load
    { duration: '2m', target: 0 },     // ramp down
  ],
  thresholds: {
    ...THRESHOLDS.soak,
    soak_error_rate: ['rate<0.01'],
    soak_req_duration: ['p(95)<800'],
  },
  tags: { testType: 'soak' },
};

export default function () {
  // Simulate realistic user browsing pattern

  // 1. Browse posts list
  const postsRes = http.get(ENDPOINTS.posts, { tags: { name: 'GET /posts' } });
  checkListResponse(postsRes, 'GET /posts');
  soakReqDuration.add(postsRes.timings.duration);
  soakErrors.add(postsRes.status !== 200);
  sleep(thinkTime(2, 4));

  // 2. View a specific post
  const postId = Math.ceil(Math.random() * 100);
  const postRes = http.get(ENDPOINTS.post(postId), { tags: { name: 'GET /posts/{id}' } });
  checkResponse(postRes, 'GET /posts/{id}');
  soakReqDuration.add(postRes.timings.duration);
  soakErrors.add(postRes.status !== 200);
  sleep(thinkTime(3, 6));

  // 3. Read comments
  const commentsRes = http.get(`${ENDPOINTS.posts}/${postId}/comments`, {
    tags: { name: 'GET /posts/{id}/comments' },
  });
  checkListResponse(commentsRes, 'GET /posts/{id}/comments');
  soakReqDuration.add(commentsRes.timings.duration);
  soakErrors.add(commentsRes.status !== 200);
  sleep(thinkTime(2, 5));

  // 4. Check user profile
  const userId = Math.ceil(Math.random() * 10);
  const userRes = http.get(ENDPOINTS.user(userId), { tags: { name: 'GET /users/{id}' } });
  checkResponse(userRes, 'GET /users/{id}');
  soakReqDuration.add(userRes.timings.duration);
  soakErrors.add(userRes.status !== 200);
  sleep(thinkTime(1, 3));

  soakIterations.add(1);
}
