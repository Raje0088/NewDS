const express = require("express")
const router = express.Router()
const {getRemainders,getAllRemainderForAssignTask} = require("../controllers/remainderController")

router.get("/remainder",getRemainders)
router.get("/get-assign-remainder",getAllRemainderForAssignTask)
module.exports = router