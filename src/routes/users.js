import express from 'express'
import {
  getUsers, getUserRoles, getRoles, getPermissions, getPermissionsByrole, postUser, postRolePermission, postRoles, getUnappUsers, getPasswords, createUser, getLocations, addLocation, whatToStudy,
  whatToStudyUpdate,
  getUserFirstStage
} from '../controllers/users/users.js'

const router = express.Router()

const baseUrl = '/users'
router.get(`${baseUrl}`, getUsers)
router.get(`${baseUrl}/first/:email`, getUserFirstStage)
router.get(`${baseUrl}/unapp`, getUnappUsers)
router.post(`${baseUrl}/create`, createUser)
router.get(`${baseUrl}/users-roles`, getUserRoles)
router.get(`${baseUrl}/roles`, getRoles)
router.post(`${baseUrl}/roles`, postRoles)
router.get(`${baseUrl}/permissions`, getPermissions)
router.get(`${baseUrl}/permissions-by-role`, getPermissionsByrole)
router.post(`${baseUrl}/permissions-by-role`, postRolePermission)
router.get(`${baseUrl}/pass`, getPasswords)
router.get(`${baseUrl}/location`, getLocations)
router.put(`${baseUrl}/add-location/:email`, addLocation)
router.post(`${baseUrl}/what-to-study/:email`, whatToStudy)
router.put(`${baseUrl}/what-to-study/:email`, whatToStudyUpdate)


const users = router
export default users
