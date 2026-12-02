const router = require("express").Router();

const authRouter = require("./auth.routes")
router.use("/auth", authRouter)

const placesRouter = require("./places.routes")
router.use("/places", placesRouter)

const uploadRouter = require("./upload.routes")
router.use("/upload", uploadRouter)

// the reviews router goes on "/" because its routes start with /places/:placeId/reviews and /reviews/:reviewId
const reviewsRouter = require("./reviews.routes")
router.use("/", reviewsRouter)

module.exports = router;
