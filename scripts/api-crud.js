import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate, Counter } from 'k6/metrics';
import { BASE_URL, ENDPOINTS } from '../lib/config.js';
import { generatePost, generateComment, checkResponse, thinkTime } from '../lib/helpers.js';

const createDuration = new Trend('crud_create_duration', true);
const readDuration = new Trend('crud_read_duration', true);
const updateDuration = new Trend('crud_update_duration', true);
const deleteDuration = new Trend('crud_delete_duration', true);
const crudErrors = new Rate('crud_error_rate');
const crudOps = new Counter('crud_operations');

const JSON_HEADERS = { headers: { 'Content-Type': 'application/json' } };

export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '2m', target: 25 },
    { duration: '1m', target: 50 },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'],
    http_req_failed: ['rate<0.05'],
    crud_error_rate: ['rate<0.05'],
    crud_create_duration: ['p(95)<800'],
    crud_read_duration: ['p(95)<500'],
    crud_update_duration: ['p(95)<800'],
    crud_delete_duration: ['p(95)<800'],
  },
  tags: { testType: 'crud' },
};

export default function () {
  // ── CREATE ──
  const newPost = generatePost();
  const createRes = http.post(
    ENDPOINTS.posts,
    JSON.stringify(newPost),
    { ...JSON_HEADERS, tags: { name: 'POST /posts', operation: 'create' } }
  );

  const created = check(createRes, {
    'CREATE - status is 201': (r) => r.status === 201,
    'CREATE - has id': (r) => JSON.parse(r.body).id !== undefined,
    'CREATE - title matches': (r) => JSON.parse(r.body).title === newPost.title,
  });

  createDuration.add(createRes.timings.duration);
  crudErrors.add(!created);
  crudOps.add(1);

  const createdId = JSON.parse(createRes.body).id;
  sleep(thinkTime(1, 2));

  // ── READ ──
  const readRes = http.get(ENDPOINTS.post(createdId), {
    tags: { name: 'GET /posts/{id}', operation: 'read' },
  });

  const read = check(readRes, {
    'READ - status is 200': (r) => r.status === 200,
    'READ - body is not empty': (r) => r.body && r.body.length > 0,
  });

  readDuration.add(readRes.timings.duration);
  crudErrors.add(!read);
  crudOps.add(1);
  sleep(thinkTime(1, 2));

  // ── UPDATE (PUT) ──
  const updatedPost = {
    id: createdId,
    title: `Updated: ${newPost.title}`,
    body: `Updated body at ${Date.now()}`,
    userId: newPost.userId,
  };

  const updateRes = http.put(
    ENDPOINTS.post(createdId),
    JSON.stringify(updatedPost),
    { ...JSON_HEADERS, tags: { name: 'PUT /posts/{id}', operation: 'update' } }
  );

  const updated = check(updateRes, {
    'UPDATE - status is 200': (r) => r.status === 200,
    'UPDATE - title updated': (r) => JSON.parse(r.body).title === updatedPost.title,
  });

  updateDuration.add(updateRes.timings.duration);
  crudErrors.add(!updated);
  crudOps.add(1);
  sleep(thinkTime(1, 2));

  // ── PATCH ──
  const patchRes = http.patch(
    ENDPOINTS.post(createdId),
    JSON.stringify({ title: `Patched: ${newPost.title}` }),
    { ...JSON_HEADERS, tags: { name: 'PATCH /posts/{id}', operation: 'update' } }
  );

  check(patchRes, {
    'PATCH - status is 200': (r) => r.status === 200,
  });

  crudOps.add(1);
  sleep(thinkTime(0, 1));

  // ── DELETE ──
  const deleteRes = http.del(ENDPOINTS.post(createdId), null, {
    tags: { name: 'DELETE /posts/{id}', operation: 'delete' },
  });

  const deleted = check(deleteRes, {
    'DELETE - status is 200': (r) => r.status === 200,
  });

  deleteDuration.add(deleteRes.timings.duration);
  crudErrors.add(!deleted);
  crudOps.add(1);
  sleep(thinkTime(1, 2));

  // ── CREATE + READ comment ──
  const newComment = generateComment(1);
  const commentRes = http.post(
    `${ENDPOINTS.posts}/1/comments`,
    JSON.stringify(newComment),
    { ...JSON_HEADERS, tags: { name: 'POST /posts/1/comments', operation: 'create' } }
  );

  check(commentRes, {
    'CREATE COMMENT - status is 201': (r) => r.status === 201,
  });

  crudOps.add(1);
  sleep(thinkTime(1, 2));
}
