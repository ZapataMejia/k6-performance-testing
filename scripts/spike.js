import http from 'k6/http';
import { sleep } from 'k6';
import { Trend, Rate, Counter } from 'k6/metrics';
import { ENDPOINTS, THRESHOLDS } from '../lib/config.js';
import { checkResponse, checkListResponse, thinkTime } from '../lib/helpers.js';

const spikeReqDuration = new Trend('spike_req_duration', true);
const spikeErrors = new Rate('spike_error_rate');
const spikeRequests = new Counter('spike_total_requests');

export const options = {
  stages: [
    { duration: '30s', target: 10 },   // warm up
    { duration: '1m', target: 10 },    // baseline
    { duration: '10s', target: 150 },  // spike!
    { duration: '2m', target: 150 },   // hold spike
    { duration: '10s', target: 10 },   // drop back
    { duration: '1m', target: 10 },    // recovery
    { duration: '30s', target: 0 },    // cool down
  ],
  thresholds: {
    ...THRESHOLDS.spike,
    spike_error_rate: ['rate<0.15'],
  },
  tags: { testType: 'spike' },
};

export default function () {
  const res = http.get(ENDPOINTS.posts, { tags: { name: 'GET /posts' } });
  checkListResponse(res, 'GET /posts');

  spikeReqDuration.add(res.timings.duration);
  spikeErrors.add(res.status !== 200);
  spikeRequests.add(1);

  sleep(thinkTime(1, 2));

  const postId = Math.ceil(Math.random() * 100);
  const postRes = http.get(ENDPOINTS.post(postId), { tags: { name: 'GET /posts/{id}' } });
  checkResponse(postRes, 'GET /posts/{id}');

  spikeReqDuration.add(postRes.timings.duration);
  spikeErrors.add(postRes.status !== 200);
  spikeRequests.add(1);

  sleep(thinkTime(0, 1));

  const todosRes = http.get(ENDPOINTS.todos, { tags: { name: 'GET /todos' } });
  checkListResponse(todosRes, 'GET /todos');

  spikeReqDuration.add(todosRes.timings.duration);
  spikeErrors.add(todosRes.status !== 200);
  spikeRequests.add(1);

  sleep(thinkTime(1, 2));
}
