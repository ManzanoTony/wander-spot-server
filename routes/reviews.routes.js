const router = require("express").Router();

const { isValidObjectId } = require("mongoose");

const { verifyToken } = require("../middlewares/auth.middlewares");

const Place = require("../models/Place.model");
const Review = require("../models/Review.model");


// => sends all the reviews of one place, with the username of who wrote them
router.get("/places/:placeId/reviews", async (req, res, next) => {
  const { placeId } = req.params;

  if (!isValidObjectId(placeId)) {
    res.status(400).json({ message: "Sorry, this place link is not valid" });
    return;
  }

  try {
    const reviews = await Review.find({ place: placeId })
      .populate("author", "username")
      .sort({ createdAt: -1 });

    res.status(200).json(reviews);
  } catch (error) {
    next(error);
  }
});

//  => creates a review for a place. Each user can only review a place once.
router.post("/places/:placeId/reviews", verifyToken, async (req, res, next) => {
  const { placeId } = req.params;

  if (!isValidObjectId(placeId)) {
    res.status(400).json({ message: "Sorry, this place link is not valid" });
    return;
  }

  if (!req.body) {
    res.status(400).json({ message: "Body not received" });
    return;
  }

  const { rating, comment } = req.body;

  //* Backend validations
  if (!rating || !comment) {
    res.status(400).json({ message: "Please choose a rating and write a comment" });
    return;
  }

  try {
    // cheking a place exists before adding a review to it
    const place = await Place.findById(placeId);

    if (!place) {
      res.status(404).json({ message: "Sorry, we couldn't find this place" });
      return;
    }

    // checking if I already reviewed this place
    const foundReview = await Review.findOne({ place: placeId, author: req.payload._id });

    if (foundReview) {
      res.status(400).json({ message: "You already reviewed this place. You can edit your review instead" });
      return;
    }

    const newReview = await Review.create({
      rating,
      comment,
      author: req.payload._id, // taking the user from the token.
      place: placeId, // taking the place from the URL
    });

    res.status(201).json(newReview);
  } catch (error) {
    // if the data breaks a rule from the model, like a rating of 7, they get 400 with the message
    if (error.name === "ValidationError") {
      const firstError = Object.values(error.errors)[0];
      res.status(400).json({ message: firstError.message });
      return;
    }
    next(error);
  }
});

// => edits a review, only the user who wrote it can edit it.
router.put("/reviews/:reviewId", verifyToken, async (req, res, next) => {
  const { reviewId } = req.params;

  if (!isValidObjectId(reviewId)) {
    res.status(400).json({ message: "Sorry, this review link is not valid" });
    return;
  }

  if (!req.body) {
    res.status(400).json({ message: "Body not received" });
    return;
  }

  const { rating, comment } = req.body;

  //* Backend validations
  if (!rating || !comment) {
    res.status(400).json({ message: "Please choose a rating and write a comment" });
    return;
  }

  try {
    const review = await Review.findById(reviewId);

    if (!review) {
      res.status(404).json({ message: "Sorry, we couldn't find this review" });
      return;
    }

    // check if the review is mine (author is an ObjectId, so I turn it into text first)
    if (review.author.toString() !== req.payload._id) {
      res.status(403).json({ message: "You can only edit your own reviews" });
      return;
    }

    const updatedReview = await Review.findByIdAndUpdate(
      reviewId,
      { rating, comment }, // author and place are not here, so nobody can change them
      { returnDocument: "after", runValidators: true }
    );

    res.status(200).json(updatedReview);
  } catch (error) {
    if (error.name === "ValidationError") {
      const firstError = Object.values(error.errors)[0];
      res.status(400).json({ message: firstError.message });
      return;
    }
    next(error);
  }
});

// => deletes a review. Only the user who wrote it can delete it.
router.delete("/reviews/:reviewId", verifyToken, async (req, res, next) => {
  const { reviewId } = req.params;

  if (!isValidObjectId(reviewId)) {
    res.status(400).json({ message: "Sorry, this review link is not valid" });
    return;
  }

  try {
    const review = await Review.findById(reviewId);

    if (!review) {
      res.status(404).json({ message: "Sorry, we couldn't find this review" });
      return;
    }

    if (review.author.toString() !== req.payload._id) {
      res.status(403).json({ message: "You can only delete your own reviews" });
      return;
    }

    await Review.findByIdAndDelete(reviewId);

    res.status(200).json({ message: "Your review was deleted" });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
