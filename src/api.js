const BASE = 'http://localhost:5000/api';

export async function apiRegister(name, email, password) {
  const initials = name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
  const res = await fetch(`${BASE}/auth/register`, {
    method: 'POST', headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ name, email, password, initials }),
  });
  return res.json();
}
export async function apiLogin(email, password) {
  const res = await fetch(`${BASE}/auth/login`, {
    method: 'POST', headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ email, password }),
  });
  return res.json();
}
export async function apiGetUsers() {
  const res = await fetch(`${BASE}/auth/users`);
  return res.json();
}
export async function apiGetColumns() {
  const res = await fetch(`${BASE}/columns`);
  return res.json();
}
export async function apiCreateCard(card) {
  const res = await fetch(`${BASE}/cards`, {
    method: 'POST', headers: {'Content-Type':'application/json'},
    body: JSON.stringify(card),
  });
  return res.json();
}
export async function apiUpdateCard(id, data) {
  const res = await fetch(`${BASE}/cards/${id}`, {
    method: 'PUT', headers: {'Content-Type':'application/json'},
    body: JSON.stringify(data),
  });
  return res.json();
}
export async function apiUpdateProfile(id, name, email) {
  const res = await fetch(`${BASE}/auth/profile/${id}`, {
    method: 'PUT', headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ name, email }),
  });
  return res.json();
}
export async function apiDeleteUser(id) {
  const res = await fetch(`${BASE}/auth/user/${id}`, { method: 'DELETE' });
  return res.json();
}