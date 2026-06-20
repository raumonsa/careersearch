import express from 'express'
import {
  getUsers, getPasswords, createUser, getLocations, addLocation, whatToStudy,
  getUserFirstStage,
  academicPreferences,
  userScores,
  calculateScore,
  getScores,
  getUserProfileData,
  getCareers,
  getSimulations,
  getLastSimulations,
  setInterests,
  getHomeCareers,
  getInterestAreas,
  getUserCareers,
  login,
  changeScores,
  getInterests,
  editUser,
  getPuntajeHistorico,
  getNews,
  changePassword,
  getUserInterests,
  sendRecoveryPasswordEmail,
  recoverPassword,
  compareSimulations,
  getAcreditacionInfo,
  getBecasInfo,
  getCareersInfo,
  getAdmisionEspecial,
  getRecommendation,
  getAcceptRecommendation,
  generateRecommendationNarrative,
  getUserPlan,
  cancelPlan,
  getSegmentacion,
  setSoftSkills,
  setSegmentacion,
  setOtherRegions,
  createNews,
  getEvents,
  editNews,
  deleteNews,
  getUser
} from '../controllers/users/users.js'

const router = express.Router()

const baseUrl = '/users'
router.get(`${baseUrl}`, getUsers)
router.get(`${baseUrl}/find/:email`, getUser)
router.get(`${baseUrl}/profile/:email`, getUserProfileData)
router.get(`${baseUrl}/first/:email`, getUserFirstStage)
router.post(`${baseUrl}/create`, createUser)
router.put(`${baseUrl}/update/:actualEmail`, editUser)
router.get(`${baseUrl}/pass`, getPasswords)
router.put(`${baseUrl}/change-password/:email`, changePassword)
router.get(`${baseUrl}/interest-areas`, getInterestAreas)
router.get(`${baseUrl}/interests/:email`, getUserInterests)
router.get(`${baseUrl}/interests`, getInterests)
router.put(`${baseUrl}/interests/:email`, setInterests)
router.get(`${baseUrl}/location`, getLocations)
router.put(`${baseUrl}/add-location/:email`, addLocation)
router.put(`${baseUrl}/add-academic-preferences/:email`, academicPreferences)
router.put(`${baseUrl}/what-to-study/:email`, whatToStudy)
router.post(`${baseUrl}/scores/:email`, userScores)
router.put(`${baseUrl}/scores/:email`, changeScores)
router.get(`${baseUrl}/scores/:email`, getScores)
router.post(`${baseUrl}/home/:email`, calculateScore)
router.get(`${baseUrl}/careers/:email`, getUserCareers)
router.get(`${baseUrl}/careers`, getCareers)
router.get(`${baseUrl}/acreditacion`, getAcreditacionInfo)
router.get(`${baseUrl}/simulations/:email`, getSimulations)
router.get(`${baseUrl}/homecareers/:email`, getHomeCareers)
router.get(`${baseUrl}/news`, getNews)
router.get(`${baseUrl}/simulations/last/:email`, getLastSimulations)
router.get(`${baseUrl}/events`, getEvents)
router.post(`${baseUrl}/news`, createNews)
router.put(`${baseUrl}/news/:id`, editNews)
router.delete(`${baseUrl}/news/:id`, deleteNews)
router.get(`${baseUrl}/news`, getNews)
router.get(`${baseUrl}/history-points/:id_carrera/:id_institucion/:comuna_sede`, getPuntajeHistorico)
router.post(`${baseUrl}/login`, login)
router.post(`${baseUrl}/recovery-password`, sendRecoveryPasswordEmail)
router.put(`${baseUrl}/recovery-password/:email`, recoverPassword)
router.get(`${baseUrl}/compare/:email`, compareSimulations)
router.get(`${baseUrl}/becas`, getBecasInfo)
router.get(`${baseUrl}/career-search`, getCareersInfo)
router.get(`${baseUrl}/admision-especial`, getAdmisionEspecial)
router.get(`${baseUrl}/generate-recommendation`, getRecommendation)
router.get(`${baseUrl}/accept-recommendation`, getAcceptRecommendation)
router.get(`${baseUrl}/recommendation-narrative`, generateRecommendationNarrative)
router.get(`${baseUrl}/plan/:email`, getUserPlan)
router.post(`${baseUrl}/cancel-plan`, cancelPlan)
router.get(`${baseUrl}/segmentacion`, getSegmentacion)
router.put(`${baseUrl}/soft-skills/:email`, setSoftSkills)
router.put(`${baseUrl}/segment/:email`, setSegmentacion)
router.put(`${baseUrl}/other-regions/:email`, setOtherRegions)

const users = router
export default users
