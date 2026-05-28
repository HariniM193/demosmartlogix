import apiClient from '../apiClient'
import type { AxiosResponse } from 'axios'

// Auth endpoints go through gateway at /api/auth (no StripPrefix)
const AUTH = '/api/auth'
// RBAC endpoints go directly to auth service via /auth/rbac (Vite proxy → localhost:8081)
const RBAC = '/auth/rbac'

export const authService = {
  // Auth
  login: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(`${AUTH}/login`, body),
  // body: RegisterRequest { username, password, role }
  register: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(`${AUTH}/register`, body),
  validateToken: (token: string): Promise<AxiosResponse<any>> => apiClient.get(`${AUTH}/validate`, { params: { token } }),

  // RBAC — Roles
  getAllRoles: (): Promise<AxiosResponse<any>> => apiClient.get(`${RBAC}/roles`),
  getRole: (id: string | number): Promise<AxiosResponse<any>> => apiClient.get(`${RBAC}/roles/${id}`),
  getRoleByName: (name: string): Promise<AxiosResponse<any>> => apiClient.get(`${RBAC}/roles/name/${name}`),
  // body: RoleRequest
  createRole: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(`${RBAC}/roles`, body),
  updateRole: (id: string | number, body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.put(`${RBAC}/roles/${id}`, body),
  deleteRole: (id: string | number): Promise<AxiosResponse<any>> => apiClient.delete(`${RBAC}/roles/${id}`),
  getRolePermissions: (roleName: string): Promise<AxiosResponse<any>> =>
    apiClient.get(`${RBAC}/roles/${roleName}/permissions`),

  // User Management (admin only)
  getAllUsers: (): Promise<AxiosResponse<any>> => apiClient.get(`${AUTH}/users`),
  updateUserRole: (username: string, role: string): Promise<AxiosResponse<any>> =>
    apiClient.patch(`${AUTH}/users/${encodeURIComponent(username)}/role`, null, { params: { role } }),
  deleteUser: (username: string): Promise<AxiosResponse<any>> =>
    apiClient.delete(`${AUTH}/users/${encodeURIComponent(username)}`),

  // RBAC — Permissions
  getAllPermissions: (): Promise<AxiosResponse<any>> => apiClient.get(`${RBAC}/permissions`),
  // body: PermissionRequest
  createPermission: (body: Record<string, any>): Promise<AxiosResponse<any>> => apiClient.post(`${RBAC}/permissions`, body),
  getPermissionsByModule: (module: string): Promise<AxiosResponse<any>> =>
    apiClient.get(`${RBAC}/permissions/module/${module}`),
}
