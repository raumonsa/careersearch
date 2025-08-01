import express from 'express'
import {
  getUsers, getUserRoles, getRoles, getPermissions, getPermissionsByrole, postUser, postRolePermission, postRoles, getPasswords, createUser, getLocations, addLocation, whatToStudy,
  getUserFirstStage,
  academicPreferences,
  userScores,
  calculateScore,
  getScores,
  getUserProfileData,
  getCareers,
  getSimulations,
  setInterests,
  getHomeCareers,
  getInterestAreas,
  getUserCareers,
  login,
  changeScores,
  getInterests,
  editUser,
  getPuntajeHistorico
} from '../controllers/users/users.js'

const router = express.Router()

const baseUrl = '/users'
router.get(`${baseUrl}`, getUsers)
router.get(`${baseUrl}/profile/:email`, getUserProfileData)
router.get(`${baseUrl}/first/:email`, getUserFirstStage)
router.post(`${baseUrl}/create`, createUser)
router.put(`${baseUrl}/update/:actualEmail`, editUser)
router.get(`${baseUrl}/users-roles`, getUserRoles)
router.get(`${baseUrl}/roles`, getRoles)
router.post(`${baseUrl}/roles`, postRoles)
router.get(`${baseUrl}/permissions`, getPermissions)
router.get(`${baseUrl}/permissions-by-role`, getPermissionsByrole)
router.post(`${baseUrl}/permissions-by-role`, postRolePermission)
router.get(`${baseUrl}/pass`, getPasswords)
router.get(`${baseUrl}/interest-areas`, getInterestAreas)
router.get(`${baseUrl}/interests`, getInterests)
router.put(`${baseUrl}/interests/:email`, setInterests)
router.get(`${baseUrl}/location`, getLocations)
router.put(`${baseUrl}/add-location/:email`, addLocation)
router.put(`${baseUrl}/add-academic-preferences/:email`, academicPreferences)
router.put(`${baseUrl}/what-to-study/:email`, whatToStudy)
router.post(`${baseUrl}/scores/:email`, userScores)
router.put(`${baseUrl}/scores/:email`, changeScores)
router.get(`${baseUrl}/scores/:email`, getScores)
router.post(`${baseUrl}/home/:email`, calculateScore )
router.get(`${baseUrl}/careers/:email`, getUserCareers )
router.get(`${baseUrl}/careers`, getCareers )
router.get(`${baseUrl}/simulations/:email`, getSimulations )
router.get(`${baseUrl}/homecareers/:email`, getHomeCareers )
router.get(`${baseUrl}/history-points/:id_carrera/:id_institucion/:comuna_sede`, getPuntajeHistorico )
router.post(`${baseUrl}/login`, login)



const users = router
export default users
