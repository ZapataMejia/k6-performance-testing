import { check } from 'k6';
import { Counter } from 'k6/metrics';

const errorCounter = new Counter('custom_errors');

export function generateUser() {
  const id = Math.floor(Math.random() * 100000);
  return {
    name: `User ${id}`,
    username: `user_${id}`,
    email: `user${id}@test.com`,
    phone: `555-${String(id).padStart(4, '0').slice(0, 4)}`,
    website: `user${id}.test.com`,
    address: {
      street: `${id} Test Street`,
      suite: `Apt. ${id % 100}`,
      city: 'Testville',
      zipcode: `${String(id).padStart(5, '0').slice(0, 5)}`,
    },
    company: {
      name: `Company ${id}`,
      catchPhrase: 'Testing all the things',
      bs: 'performance testing',
    },
  };
}

export function generatePost(userId) {
  const id = Math.floor(Math.random() * 100000);
  return {
    title: `Performance Test Post ${id}`,
    body: `This is an automated post created during performance testing. ID: ${id}. Timestamp: ${Date.now()}`,
    userId: userId || Math.ceil(Math.random() * 10),
  };
}

export function generateComment(postId) {
  const id = Math.floor(Math.random() * 100000);
  return {
    postId: postId || Math.ceil(Math.random() * 100),
    name: `Comment ${id}`,
    email: `commenter${id}@test.com`,
    body: `Automated comment for performance testing. ID: ${id}`,
  };
}

export function checkResponse(res, name, expectedStatus = 200) {
  const success = check(res, {
    [`${name} - status is ${expectedStatus}`]: (r) => r.status === expectedStatus,
    [`${name} - response time < 2s`]: (r) => r.timings.duration < 2000,
    [`${name} - body is not empty`]: (r) => r.body && r.body.length > 0,
  });

  if (!success) {
    errorCounter.add(1);
  }

  return success;
}

export function checkListResponse(res, name) {
  const success = check(res, {
    [`${name} - status is 200`]: (r) => r.status === 200,
    [`${name} - response time < 2s`]: (r) => r.timings.duration < 2000,
    [`${name} - returns array`]: (r) => {
      try {
        return Array.isArray(JSON.parse(r.body));
      } catch (_) {
        return false;
      }
    },
    [`${name} - array is not empty`]: (r) => {
      try {
        return JSON.parse(r.body).length > 0;
      } catch (_) {
        return false;
      }
    },
  });

  if (!success) {
    errorCounter.add(1);
  }

  return success;
}

export function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function thinkTime(min = 1, max = 3) {
  return randomInt(min, max);
}
