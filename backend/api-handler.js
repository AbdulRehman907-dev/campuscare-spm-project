/* api-handler.js - Authentication and complaint API operations */
const { loadStore, saveStore, makeHash, timestamp, nextIdentifier } = require('./storage');

const categories = ['Classroom', 'Laboratory', 'Furniture', 'Electricity', 'Internet', 'Other'];
const priorities = ['Low', 'Medium', 'High'];
const statuses = ['Pending', 'In Progress', 'Resolved', 'Rejected'];
const publicRoutes = new Set(['POST /api/register', 'POST /api/login']);

function createToken(account) {
  return `${account.id}.${makeHash(account.id + account.password)}`;
}

function requireCondition(condition, status, message) {
  if (!condition) {
    throw { status, error: message };
  }
}

function appendHistory(store, complaint, actorName, note) {
  store.status_updates.push({
    id: nextIdentifier(store.status_updates),
    complaintId: complaint.id,
    status: complaint.status,
    remark: note,
    by: actorName,
    at: complaint.updatedAt
  });
}

const handlers = {
  'POST /api/register': ({ body, store }) => {
    const name = String(body.name || '').trim();
    const regNo = String(body.regNo || '').trim().toUpperCase();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    requireCondition(name && regNo && email && password, 400, 'All fields are required');
    requireCondition(/^\S+@\S+\.\S+$/.test(email), 400, 'Please enter a valid email address');
    requireCondition(password.length >= 6, 400, 'Password must be at least 6 characters');
    requireCondition(!store.users.some(account => account.email === email), 409, 'This email is already registered');

    store.users.push({
      id: nextIdentifier(store.users),
      name,
      regNo,
      email,
      password: makeHash(password),
      role: 'student',
      createdAt: timestamp()
    });

    return [201, { message: 'Account created. Please sign in.' }];
  },

  'POST /api/login': ({ body, store }) => {
    const email = String(body.email || '').trim().toLowerCase();
    const account = store.users.find(user =>
      user.email === email && user.password === makeHash(String(body.password || ''))
    );

    requireCondition(account, 401, 'Invalid email or password');
    const { password, ...visibleAccount } = account;
    return [200, { token: createToken(account), user: visibleAccount }];
  },

  'GET /api/complaints': ({ account, store }) => {
    const complaints = store.complaints
      .filter(item => account.role === 'admin' || item.studentId === account.id)
      .map(item => {
        const owner = store.users.find(user => user.id === item.studentId) || {};
        return {
          ...item,
          studentName: owner.name,
          regNo: owner.regNo,
          history: store.status_updates.filter(entry => entry.complaintId === item.id)
        };
      })
      .reverse();

    return [200, complaints];
  },

  'POST /api/complaints': ({ body, account, store }) => {
    requireCondition(account.role === 'student', 403, 'Only students can submit complaints');

    const title = String(body.title || '').trim();
    const location = String(body.location || '').trim();
    const description = String(body.description || '').trim();
    const category = body.category;
    const priority = body.priority || 'Medium';

    requireCondition(title && location && description, 400, 'Title, location and description are required');
    requireCondition(categories.includes(category), 400, 'Please select a valid category');
    requireCondition(priorities.includes(priority), 400, 'Please select a valid priority');

    const createdAt = timestamp();
    const complaint = {
      id: nextIdentifier(store.complaints, 1001),
      studentId: account.id,
      title,
      category,
      location,
      description,
      priority,
      status: 'Pending',
      remark: '',
      createdAt,
      updatedAt: createdAt
    };

    store.complaints.push(complaint);
    appendHistory(store, complaint, account.name, 'Complaint submitted');
    return [201, complaint];
  },

  'PATCH /api/complaints/:id': ({ body, account, store, id }) => {
    requireCondition(account.role === 'admin', 403, 'Only the administrator can update complaints');

    const complaint = store.complaints.find(item => item.id === id);
    requireCondition(complaint, 404, 'Complaint not found');
    requireCondition(statuses.includes(body.status), 400, 'Please select a valid status');

    complaint.status = body.status;
    complaint.remark = String(body.remark || '').trim();
    complaint.updatedAt = timestamp();
    appendHistory(store, complaint, account.name, complaint.remark);

    return [200, complaint];
  }
};

module.exports = function dispatch(method, url, body, authorizationToken) {
  const normalizedUrl = url.replace(/\/\d+$/, '/:id');
  const routeKey = `${method} ${normalizedUrl}`;
  const store = loadStore();

  const account = store.users.find(user => createToken(user) === authorizationToken);
  requireCondition(handlers[routeKey], 404, 'Route not found');
  requireCondition(account || publicRoutes.has(routeKey), 401, 'Please sign in first');

  const identifier = Number(url.split('/')[3]);
  const output = handlers[routeKey]({ body, account, store, id: identifier });

  if (method !== 'GET') saveStore(store);
  return output;
};
