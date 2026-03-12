import http from 'k6/http';
import { sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';
import { ENDPOINTS, THRESHOLDS } from '../lib/config.js';
import { checkResponse, checkListResponse, thinkTime } from '../lib/helpers.js';

const stressReqDuration = new Trend('stress_req_duration', true);
const stressErrors = new Rate('stress_error_rate');

export const options = {
  stages: [
    { duration: '1m', target: 50 },    // below normal
    { duration: '2m', target: 50 },    // stay at 50
    { duration: '1m', target: 100 },   // normal peak
    { duration: '2m', target: 100 },   // stay at 100
    { duration: '1m', target: 150 },   // above normal
    { duration: '2m', target: 150 },   // stay at 150
    { duration: '1m', target: 200 },   // breaking point?
    { duration: '2m', target: 200 },   // stay at 200
    { duration: '2m', target: 0 },     // ramp down / recovery
  ],
  thresholds: {
    ...THRESHOLDS.stress,
    stress_error_rate: ['rate<0.10'],
  },
  tags: { testType: 'stress' },
};

export default function () {
  const res = http.get(ENDPOINTS.posts, { tags: { name: 'GET /posts' } });
  checkListResponse(res, 'GET /posts');

  stressReqDuration.add(res.timings.duration);
  stressErrors.add(res.status !== 200);

  sleep(thinkTime(1, 2));

  const userId = Math.ceil(Math.random() * 10);
  const userRes = http.get(ENDPOINTS.user(userId), { tags: { name: 'GET /users/{id}' } });
  checkResponse(userRes, 'GET /users/{id}');

  stressReqDuration.add(userRes.timings.duration);
  stressErrors.add(userRes.status !== 200);

  sleep(thinkTime(0, 1));

  const postId = Math.ceil(Math.random() * 100);
  const postRes = http.get(ENDPOINTS.post(postId), { tags: { name: 'GET /posts/{id}' } });
  checkResponse(postRes, 'GET /posts/{id}');

  stressReqDuration.add(postRes.timings.duration);
  stressErrors.add(postRes.status !== 200);

  sleep(thinkTime(0, 1));
}
