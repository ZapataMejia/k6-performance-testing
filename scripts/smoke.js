import http from 'k6/http';
import { sleep } from 'k6';
import { ENDPOINTS, THRESHOLDS } from '../lib/config.js';
import { checkResponse, checkListResponse } from '../lib/helpers.js';

export const options = {
  vus: 1,
  duration: '30s',
  thresholds: THRESHOLDS.smoke,
  tags: { testType: 'smoke' },
};

export default function () {
  // GET all posts
  const postsRes = http.get(ENDPOINTS.posts, { tags: { name: 'GET /posts' } });
  checkListResponse(postsRes, 'GET /posts');
  sleep(1);

  // GET single post
  const postRes = http.get(ENDPOINTS.post(1), { tags: { name: 'GET /posts/1' } });
  checkResponse(postRes, 'GET /posts/1');
  sleep(1);

  // GET all users
  const usersRes = http.get(ENDPOINTS.users, { tags: { name: 'GET /users' } });
  checkListResponse(usersRes, 'GET /users');
  sleep(1);

  // GET all comments
  const commentsRes = http.get(ENDPOINTS.comments, { tags: { name: 'GET /comments' } });
  checkListResponse(commentsRes, 'GET /comments');
  sleep(1);
}
