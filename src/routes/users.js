import express from 'express'
import {
  getUsers, getUserRoles, getRoles, getPermissions, getPermissionsByrole, postUser, postRolePermission, postRoles, getUnappUsers, getPasswords, createUser
} from '../controllers/users/users.js'

const router = express.Router()

const baseUrl = '/users'
router.get(`${baseUrl}`, getUsers)
router.get(`${baseUrl}/unapp`, getUnappUsers)
router.post(`${baseUrl}/crea`, createUser)
router.get(`${baseUrl}/users-roles`, getUserRoles)
router.get(`${baseUrl}/roles`, getRoles)
router.post(`${baseUrl}/roles`, postRoles)
router.get(`${baseUrl}/permissions`, getPermissions)
router.get(`${baseUrl}/permissions-by-role`, getPermissionsByrole)
router.post(`${baseUrl}/permissions-by-role`, postRolePermission)
router.get(`${baseUrl}/pass`, getPasswords)

const users = router
export default users
